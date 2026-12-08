---
title: "熔断与降级：把依赖故障关在笼子里"
date: "2026-12-02"
description: "从状态机、滑动窗口到舱壁隔离，给出一套能在生产环境落地的容错设计。"
tags: ["架构", "稳定性", "微服务"]
category: "arch"
draft: false
---

## 为什么超时不够

一个下单接口依赖库存、优惠券、风控三个服务。风控接口抖动，线程池被慢请求占满，下单接口整体不可用。**超时只保护调用方不等太久，不保护调用方不被拖垮。** 熔断器要做的就是快速失败，把资源留给还能工作的路径。

## 状态机是核心

熔断器只有三个状态：

1. **Closed**：正常放行，同时统计失败率。
2. **Open**：直接拒绝，不再打到下游，等待冷却窗口。
3. **Half-Open**：放少量探测请求，成功则回到 Closed，失败则重新 Open。

```go title="internal/breaker/breaker.go" {8-11}
func (b *Breaker) Allow() bool {
    switch b.state.Load() {
    case StateOpen:
        if time.Since(b.openedAt) < b.cooldown {
            return false
        }
        b.state.CompareAndSwap(StateOpen, StateHalfOpen)
        return true
    case StateHalfOpen:
        return b.probeSlots.Add(-1) >= 0
    default:
        return true
    }
}
```

Half-Open 一定要限制探测请求数。一次放 100 个探测进去，下游刚恢复就会被打回去，形成震荡。

## 统计窗口怎么选

固定窗口实现简单，但在窗口边界会出现"两半窗口各自 40% 失败率，合起来 80%"的漏判。滑动窗口更准，代价是维护成本。

我们的生产配置是：**10 秒滑动窗口，最小样本 20 次，失败率阈值 50%，冷却 30 秒**。样本量下限很关键，流量低的时候两个失败就把服务熔断，是典型的误伤。

```yaml title="config/breaker.yaml"
breaker:
  window: 10s
  minRequests: 20
  failureRate: 0.5
  cooldown: 30s
  halfOpenProbes: 3
```

## 降级不是返回 null

熔断之后要有兜底。好的降级策略分三类：

- **返回缓存**：商品详情可以返回上一次成功的价格，但要标注"价格可能滞后"。
- **返回默认值**：推荐位为空时展示运营配置的固定内容。
- **拒绝并给出明确提示**：涉及资金的操作不能猜，直接告诉用户"稍后重试"。

第三类最重要：**不要让用户在不知情的情况下拿到一个错误结果**。

## 舱壁隔离

熔断解决的是"别再打坏掉的下游"，舱壁解决的是"别让一个下游占满全部资源"。给每个依赖分配独立线程池或信号量：

```go title="internal/breaker/bulkhead.go"
sem := make(chan struct{}, 32) // 风控最多 32 个并发
select {
case sem <- struct{}{}:
    defer func() { <-sem }()
    return callRisk(ctx)
case <-ctx.Done():
    return ErrRejected
}
```

## 观测指标

上线后至少要看四个指标：熔断次数、Half-Open 成功率、被拒绝请求数、降级占比。把它们做成面板，比在日志里翻 `circuit open` 有用得多。

容错设计的目标不是消灭故障，而是让故障有一个明确的、可观测的边界。
