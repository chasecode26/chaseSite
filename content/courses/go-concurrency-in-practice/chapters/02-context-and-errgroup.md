---
title: "第 2 章：context 取消与错误聚合"
date: "2026-11-16"
description: "让取消信号贯穿整条调用链，并用 errgroup 在首个失败时收拢并发任务。"
tags: ["Go", "context"]
category: "course"
draft: false
---

## 取消要传到底

`context.Background()` 出现在请求处理链路中间，通常意味着取消信号断了。所有可能阻塞的函数都应该接收 `ctx` 作为第一个参数。

```go title="internal/fetch/fetch.go" {2-4}
func FetchAll(ctx context.Context, ids []string) ([]Item, error) {
    group, ctx := errgroup.WithContext(ctx)
    items := make([]Item, len(ids))
    for i, id := range ids {
        i, id := i, id
        group.Go(func() error {
            item, err := fetchOne(ctx, id)
            if err != nil { return err }
            items[i] = item
            return nil
        })
    }
    return items, group.Wait()
}
```

## 为什么要用 errgroup

手写 `WaitGroup` 时，一个子任务失败，其他任务还会继续跑完。用户已经收到错误响应了，后端却还在打下游——这是资源浪费。`errgroup.WithContext` 在第一个错误返回时取消其余任务。

## 超时分层

给整条链路一个 800ms 的 deadline，给每个下游调用一个 200ms 的 deadline。内层超时要先触发，这样外层还能有时间做降级。

## 验证方式

注入一个固定失败的下游，观察其他请求是否在 50ms 内被取消，而不是各自跑满 200ms。
