---
title: "Go 并发编程实战"
date: "2026-09-28"
subtitle: "从 goroutine 泄漏到 context 取消，把并发问题变成可复现的工程问题"
category: "course"
tags: []
draft: false
price: "¥299"
status: "published"
cover: ""
highlights:
  - name: "泄漏定位"
    desc: "用 pprof 与 runtime 指标定位 goroutine 泄漏，找到阻塞的接收端。"
  - name: "取消传播"
    desc: "context 贯穿整条调用链，子任务随父请求结束而退出，不残留。"
  - name: "通道边界"
    desc: "明确谁关闭通道、谁负责接收，避免关闭已关闭通道的 panic。"
  - name: "并发安全"
    desc: "互斥锁、原子值与不可变数据的适用场景对照，附压测数据。"
  - name: "限流控制"
    desc: "用带缓冲通道实现信号量，给每个下游依赖设独立并发上限。"
  - name: "错误聚合"
    desc: "errgroup 收集并发错误并统一取消，失败时不再等待全部任务。"
  - name: "竞态检测"
    desc: "把 -race 接入 CI，数据竞争在合并前就被拦下而不是线上暴露。"
  - name: "调度观测"
    desc: "读懂 GODEBUG 调度跟踪，解释为什么高负载下延迟突然抬升。"
---

并发是 Go 最锋利的工具，也是最容易留下隐性故障的地方。这门课从两个真实事故出发：一个忘记退出的 goroutine 把内存吃到 8GB，一个被关闭两次的通道让服务每分钟 panic 一次。

我们不用抽象例子，所有代码都来自可运行的压测程序，你能看到修复前后的 goroutine 数量和 P99 延迟。
