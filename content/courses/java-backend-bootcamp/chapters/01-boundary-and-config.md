---
title: "第 1 章：划清边界与配置治理"
date: "2026-10-10"
description: "从依赖倒置开始重构订单服务，并把散落的配置收敛为启动期校验。"
tags: ["Java", "工程化"]
category: "course"
draft: false
---

## 本章目标

把订单服务里直接依赖 MyBatis Mapper 的 Controller 改成依赖接口，并让所有环境变量在应用启动时完成校验。

## 依赖倒置的落点

Controller 只声明它需要什么能力，不关心能力由谁实现：

```java title="src/main/java/demo/order/OrderController.java" {4-7}
@RestController
public class OrderController {
    private final OrderUseCase useCase;

    public OrderController(OrderUseCase useCase) {
        this.useCase = useCase;
    }

    @PostMapping("/orders")
    public OrderDTO create(@RequestBody @Valid CreateOrderCommand cmd) {
        return OrderDTO.from(useCase.create(cmd));
    }
}
```

`OrderUseCase` 是领域层接口，`OrderService` 实现它。测试时用一个内存实现替换即可，不需要启动数据库。

## 配置 fail fast

配置分散在代码各处，最坏的情况是服务启动成功、跑到某个分支才抛空指针。统一收口到一个记录类：

```java title="src/main/java/demo/config/AppConfig.java"
public record AppConfig(String dbUrl, String redisUrl, int maxPoolSize) {
    public AppConfig {
        Objects.requireNonNull(dbUrl, "DB_URL 不能为空");
        Objects.requireNonNull(redisUrl, "REDIS_URL 不能为空");
        if (maxPoolSize <= 0) throw new IllegalArgumentException("连接池大小必须为正");
    }
}
```

## 验证方式

运行 `mvn test`，本章的 6 个测试应当全部通过。其中两个专门验证：缺少 `DB_URL` 时启动失败、Controller 在只注入内存实现时能正常创建订单。
