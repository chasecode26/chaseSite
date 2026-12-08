---
title: "第 3 章：可观测性与发布兜底"
date: "2026-11-06"
description: "补齐指标、日志与链路追踪，并给每次上线准备可验证的回滚路径。"
tags: ["Java", "运维", "稳定性"]
category: "course"
draft: false
---

## 本章目标

在订单服务里接入 requestId 贯穿的日志、四个核心指标，以及灰度发布时的回滚开关。

## 日志串联

入口生成 requestId 放入 MDC，异步线程通过装饰器传递：

```java title="src/main/java/demo/web/RequestIdFilter.java" {5-7}
@Override
protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                FilterChain chain) {
    String id = Optional.ofNullable(req.getHeader("X-Request-Id"))
                        .orElse(UUID.randomUUID().toString());
    MDC.put("requestId", id);
    res.setHeader("X-Request-Id", id);
    try { chain.doFilter(req, res); } finally { MDC.clear(); }
}
```

## 四个核心指标

请求量、错误率、P99 延迟、饱和度。它们是判断服务是否健康的充分集合，其余指标都属于排查细节。

```yaml title="config/metrics.yaml"
metrics:
  - name: http_requests_total
    labels: [method, route, status]
  - name: http_request_duration_seconds
    buckets: [0.05, 0.1, 0.3, 1, 3]
```

## 回滚路径

发布前确认三件事：上一版本的镜像 tag 仍在仓库、数据库迁移可向前兼容、功能开关默认关闭新逻辑。缺任何一件都不要发布。

## 验证方式

制造一次下游超时，观察错误率曲线是否在 10 秒内被熔断压回，且日志里同一 requestId 能串起全部调用链。
