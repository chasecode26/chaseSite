---
title: "第 2 章：并发控制与缓存一致性"
date: "2026-10-24"
description: "用版本号解决超卖，用延迟双删处理缓存与数据库的一致性窗口。"
tags: ["Java", "并发", "缓存"]
category: "course"
draft: false
---

## 本章目标

给库存扣减加上可靠的并发控制，并把商品详情缓存的脏读窗口压到毫秒级。

## 乐观锁 vs 悲观锁

低冲突场景用版本号，高冲突场景用 `SELECT FOR UPDATE`。判断依据是实测的冲突率，不是直觉：

```java title="src/main/java/demo/stock/StockRepository.java" {3-5}
@Update("UPDATE stock SET quantity = quantity - #{n}, version = version + 1 " +
        "WHERE sku_id = #{skuId} AND version = #{version} AND quantity >= #{n}")
int deductWithVersion(@Param("skuId") String skuId,
                      @Param("version") int version,
                      @Param("n") int n);
```

返回 0 表示版本冲突，重试最多三次，仍失败则返回"库存紧张"。

## 延迟双删

先删缓存、再更新数据库、休眠一小段时间后再删一次缓存。第二次删除兜住"更新期间被旧查询回填"的情况：

```java title="src/main/java/demo/cache/CacheInvalidator.java"
public void invalidateThenUpdate(String key, Runnable dbUpdate) {
    redis.del(key);
    dbUpdate.run();
    scheduler.schedule(() -> redis.del(key), 300, MILLISECONDS);
}
```

## 验证方式

本章附带一个 200 并发的压测脚本，运行后库存必须精确归零，不能出现负数，也不能出现剩余库存却扣减失败。
