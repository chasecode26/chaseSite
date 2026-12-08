/**
 * 进程内固定窗口限流。单实例足够；多实例部署需换成共享存储。
 * 返回 true 表示本次请求应被拒绝。
 */
export function createRateLimiter(options: { limit: number; windowMs: number }) {
  const buckets = new Map<string, { count: number; resetAt: number }>()

  return function hit(key: string): boolean {
    const now = Date.now()
    const bucket = buckets.get(key)

    // 顺手清理过期记录，避免 Map 无限增长
    if (buckets.size > 5000) {
      for (const [k, value] of buckets) {
        if (value.resetAt <= now) buckets.delete(k)
      }
    }

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs })
      return false
    }
    bucket.count += 1
    return bucket.count > options.limit
  }
}
