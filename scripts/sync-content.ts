import { prisma } from '../lib/db'
import { syncAllContent } from '../lib/content-sync'

async function main() {
  const summary = await syncAllContent()
  console.log(
    `同步完成：新增 ${summary.created} / 更新 ${summary.updated} / 下线 ${summary.offline} / 标签 ${summary.tags}`,
  )
}

main()
  .catch((error) => {
    console.error('内容同步失败：', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
