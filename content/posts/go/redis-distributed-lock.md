---
title: "Redis 分布式锁：从 SETNX 到可重入的正确实现"
date: "2026-11-18"
description: "用一次真实的库存超卖事故，讲清分布式锁的原子性、续期、释放与可重入边界。"
tags: ["Go", "Redis", "分布式"]
category: "go"
draft: false
---

## 事故是怎么发生的

大促前夜的压测里，库存扣减出现了 12 件超卖。当时的"锁"看起来没问题：

```go title="internal/stock/service.go" {6-8}
func (s *Service) Deduct(ctx context.Context, skuID string, n int) error {
    ok, err := s.redis.SetNX(ctx, "lock:"+skuID, "1", 0).Result()
    if err != nil || !ok {
        return ErrBusy
    }
    defer s.redis.Del(ctx, "lock:"+skuID) // 没有校验持有者
    return s.repo.Deduct(ctx, skuID, n)
}
```

问题出在最后一行：goroutine A 的业务逻辑超过 30 秒，锁被 Redis 主动过期；goroutine B 拿到锁后，A 执行 `defer` 把 B 的锁删掉了。于是第三个请求 C 也进来了。这类问题像内存泄漏一样，早期几乎没有任何症状，只有流量上来才暴露。

## 三个必须成立的条件

分布式锁不是"加个键"就完事，它至少要满足三件事：

1. **加锁原子性**：设置值与过期时间必须在一条命令里完成。
2. **解锁原子性**：只有持有者本人才能删锁，校验和删除要在一个 Lua 脚本里。
3. **续期或足够保守的过期时间**：业务没做完锁就过期，锁就失去了意义。

### 加锁：用 SET 的 NX/EX 组合

`SETNX` 之后再 `EXPIRE` 是两条命令，进程在中间崩溃就会留下永不过期的键。Redis 2.6.12 之后直接支持：

```go title="internal/lock/redis_lock.go" {3-5}
ok, err := rdb.Set(ctx, key, token, 10*time.Second).Result()
// Set 的第三个参数是过期时间；NX 语义由 SetNX 参数控制
// 实际写法：rdb.SetNX(ctx, key, token, ttl)
```

Go 客户端里更直接的写法是 `SetNX(ctx, key, token, ttl)`，它对应 `SET key value EX ttl NX`，一条命令完成。

### 解锁：Lua 脚本校验 token

```lua title="internal/lock/unlock.lua" {2}
if redis.call('get', KEYS[1]) == ARGV[1] then
  return redis.call('del', KEYS[1])
end
return 0
```

token 必须是每次加锁生成的随机串（例如 `uuid.NewString()`），不能放机器名或 goroutine ID——后者在同一进程里不唯一。

## 要不要做续期

答案是取决于业务耗时分布。我们的做法是：给锁一个远大于 P99 耗时的 TTL，同时起一个看门狗 goroutine 每 TTL/3 续期一次，业务结束立刻停止续期并释放。

```go title="internal/lock/watchdog.go"
ticker := time.NewTicker(ttl / 3)
defer ticker.Stop()
for {
    select {
    case <-ticker.C:
        rdb.Expire(ctx, key, ttl) // 只看 token 匹配才续期，同样放 Lua 里
    case <-done:
        return
    }
}
```

> 注意：Redis 单实例的锁在主从切换时仍可能失效。对一致性要求极高的场景请用 Redlock 或直接把库存约束交给数据库的条件更新。

## 可重入：别急着自己造

同一协程嵌套调用同一把锁时，朴素实现会死锁。可重入方案是存一个哈希表：`field` 是 token，`value` 是重入次数，解锁时递减到 0 才真正删除。但复杂度陡增，我们的经验是：**在入口处加锁，内部函数不再加锁**，用代码约定替代机制。

## 上线后的验证

改动发布后，我们在压测环境重复了 100 万次扣减，超卖归零；锁等待的 P99 从 210ms 降到 47ms，主要收益来自去掉了业务结束后的无效删除竞争。

锁的正确性不难，难的是把"什么情况下锁会失效"写进代码注释里，让下一个接手的人知道边界在哪。

锁的过期时间应该按业务 P99 耗时来定，而不是拍脑袋填一个整数。
