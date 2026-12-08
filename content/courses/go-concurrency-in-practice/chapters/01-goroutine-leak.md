---
title: "第 1 章：goroutine 泄漏的定位与修复"
date: "2026-11-02"
description: "用 pprof 找到没有接收方的通道，并给每个后台任务加上退出条件。"
tags: ["Go", "并发"]
category: "course"
draft: false
---

## 事故现场

一个日志采集服务运行三天后内存涨到 8GB。重启能暂时缓解，但根因一直在：生产者往无缓冲通道写日志，消费者因为下游超时退出了，生产者永远阻塞在发送语句上。

```go title="internal/collector/worker.go" {5-8}
for {
    select {
    case entry := <-source:
        outgoing <- entry // 消费者退出后，这里永久阻塞
    case <-ctx.Done():
        return
    }
}
```

## 定位方法

第一步不是读代码，而是看数据：

```bash title="terminal"
go tool pprof -http=:8080 http://localhost:6060/debug/pprof/goroutine
```

在 goroutine 剖面里看到 12 万个协程停在 `chansend`，基本可以确认是通道阻塞。

## 修复

发送也必须响应取消信号：

```go title="internal/collector/worker.go"
select {
case outgoing <- entry:
case <-ctx.Done():
    return
}
```

## 验证

压测脚本运行 5 分钟后，goroutine 数量应稳定在 20 以内；用 `-race` 重跑一遍，不应出现数据竞争告警。
