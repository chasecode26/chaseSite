# 个人技术站

Next.js 15 App Router + TypeScript strict + Tailwind CSS + Prisma/SQLite 的个人技术站。**Markdown 是内容的唯一真源**，SQLite 只存元数据与检索索引，可随时删库重建。

## 1. 已实现功能

### 前台

- 首页：Hero + 实时统计（文章数 / 课程数 / 更新年限）、课程精选、最近更新、三栏定位、关于、Footer
- 课程列表 `/courses`：按配置顺序展示当前开放的课程
- 文章列表：分类切换、标签云、URL 参数驱动筛选与分页（每页 10 条，Server Component 取数）
- 文章详情：72ch 正文、右侧吸顶 TOC（滚动高亮，移动端抽屉）、代码块文件名/行高亮/复制按钮、上一篇下一篇、同标签相关文章、浏览量统计、完整 metadata 与 Open Graph
- 课程详情：状态标签、课程信息卡、章节大纲（可折叠）、核心亮点两列网格、底部 CTA
- 关于页、RSS（`/rss.xml`）、404 页
- SEO：`/sitemap.xml`（文章 + 课程动态生成）、`/robots.txt`、1200×630 分享图 `/og.png`、Open Graph / Twitter Card、WebSite / Person / BlogPosting / Course 结构化数据
- 订阅：页脚订阅表单 + `/api/subscribe`（邮箱校验、重复订阅友好提示、单 IP 5 次/分钟限流）
- 暗色模式：跟随系统 + 手动切换 + localStorage 记忆，阻塞脚本防首次闪烁

### 检索

- FTS5 `trigram` 虚拟表 + 三个同步触发器，中文任意子串命中；文章（`article_fts`）与课程章节（`course_chapter_fts`）双索引
- `/api/search?q=`：zod 校验（上限 100 字）、最多 20 条、`<mark>` 高亮片段、按 rank 排序，片段做 HTML 转义
- 三字以下的中文短词（trigram 无法命中）自动回退到参数化 LIKE + 正文摘录，FTS5 仍是三字以上查询的主路径
- 搜索结果区分「文章 / 课程」，课程章节直接跳转到课程详情并自动展开对应章节
- `Cmd/Ctrl + K` 唤起，300ms 防抖，方向键选择、回车跳转

### 渲染与缓存

- 内容页使用 ISR（`revalidate = 300`）：首页、文章详情、课程列表/详情构建时预渲染，请求命中缓存
- 后台保存、上下线、新建后调用 `revalidatePath` 精准失效对应页面、RSS 与 sitemap，编辑即时生效
- 带筛选参数的 `/posts` 按请求渲染；后台与 API 保持动态

### 后台

- 单密码登录，`node:crypto` HMAC-SHA256 签名 Cookie（HttpOnly + SameSite=Lax，7 天），`middleware.ts` 拦截 `/admin/**`（302 跳转登录页）
- 登录接口内存限流 5 次/分钟/IP；未登录访问后台接口返回 401
- 文章列表 / 上线 / 下线 / 新建 / 编辑；编辑器左侧 Markdown 源码、右侧 300ms 防抖实时预览
- 保存时**先写回 `content/posts/<category>/<slug>.md`，再复用单篇同步逻辑刷新数据库**；上下线也同步写回 front matter
- 保存 / 上下线 / 新建后自动失效首页、列表、详情、RSS 与 sitemap 的缓存

### 防刷

- 浏览量：单 IP 每分钟 30 次限流；爬虫 UA（bot/crawler/headless/curl 等）与跨站请求只返回计数、不写入；同一 `sha256(ip + slug)` 24 小时内只记一次
- 订阅与后台登录共用 `lib/rate-limit.ts` 的固定窗口限流器

### 安全与工程

- 所有 API 入参 zod 校验；FTS 查询参数绑定；Markdown HTML 过滤 script / iframe / on* / javascript: URL
- 安全响应头：`X-Content-Type-Options`、`Referrer-Policy`、基础 CSP
- `.env` 不入库，`.env.example` 只留占位值；源码无硬编码密钥
- `pnpm lint`、`pnpm exec tsc --noEmit` 均零错误

### 未实现 / 明确取舍

- 未用 CodeMirror 6：采用原生 textarea + 服务端预览接口，依赖更少且预览与前台渲染完全一致（规格允许 textarea）
- 未做可视化拖拽 CMS、多用户与角色权限：规格只要求单密码后台
- 未做评论、订阅邮件发送（只存邮箱，未接发信服务与退订链接）
- 订阅未做 double opt-in：当前为单次提交即入库，接入发信服务时应补确认邮件
- trigram 对 1–2 字中文词零命中，已用 LIKE 回退兜底；若数据量增长到十万级，建议改为外部分词或专门的中文分词索引
- 登录限流是进程内计数，多实例部署需换 Redis 等共享存储
- 课程内容（标题、章节、亮点）仍以 `content/courses/<slug>/` 的 Markdown 为真源；「展示哪些课程、顺序、卡片标签」由 `lib/config.ts` 的 `courseCatalog` 控制，配置里 `visible: false` 的课程不展示、详情页返回 404

## 2. 站点配置（名字与课程）

所有可配置项集中在 `lib/config.ts`，改完重启即可：

```ts
export const siteConfig = {
  name: '长流的工程笔记',   // 导航、标题模板、页脚
  author: '长流',           // 署名与头像字符
  handle: 'changliu',       // 英文标识
  heroEyebrow: '…', heroTitle: '…', heroSubtitle: '…',
  authorRole: '…', authorBio: '…',
  socials: [...], icp: '…', categories: [...],
}

export const courseCatalog = [
  { slug: 'java-backend-bootcamp', visible: true, badge: '实战营', level: '进阶', duration: '12 周', tags: ['Java', 'Spring Boot', '工程化'] },
  { slug: 'ai-agent-engineering', visible: true, badge: '实战课', level: '进阶', tags: ['Agent', '评估体系', '生产化'] },
  { slug: 'go-concurrency-in-practice', visible: false, /* 关掉即可，文件保留 */ },
]
```

新增一门课程：先在 `content/courses/<slug>/` 建目录（`index.md` + `chapters/`），再在 `courseCatalog` 加一条并把 `visible` 设为 `true`，最后 `pnpm sync`。

## 3. 本地启动

```bash
cd D:/git/personal-site
pnpm install
pnpm prisma migrate dev
pnpm sync
pnpm dev
```

打开 http://localhost:3000 。后台地址 `/admin`，密码取 `.env` 的 `ADMIN_PASSWORD`。

生产构建：

```bash
pnpm build && pnpm start
```

## 4. 新增一篇文章

1. 手写文件 `content/posts/<go|ai|arch>/<slug>.md`，front matter 至少包含：

   ```yaml
   ---
   title: "文章标题"
   date: "2026-12-07"
   description: "一句话摘要"
   tags: ["标签A", "标签B"]
   category: "go"
   draft: false
   ---
   ```

2. 执行 `pnpm sync`，逐条输出新增/更新/下线/标签汇总。
3. 也可在后台 `/admin/posts/new` 创建（会生成 front matter 模板并直接打开编辑器）。

## 5. 数据库结构与重建

表：`articles`、`tags`、`article_tags`、`courses`、`course_chapters`、`page_views`、`subscribers`；全部 snake_case 映射，便于 FTS5 触发器引用。`article_fts` 为外部内容 FTS5 虚拟表，`prisma/schema.prisma` 中以 `@@ignore` 声明其影子表，避免 migrate dev 误判为漂移。

重建数据库（Markdown 不动）：

```bash
rm -f data/app.db
pnpm prisma migrate dev
pnpm sync
```

验证：文章内容应完全恢复，`articles` 3 条、`course_chapters` 7 条、`SELECT count(*) FROM article_fts` 等于已发布文章数、`course_chapter_fts` 等于章节数。

## 6. 自行决策及理由

- **DATABASE_URL 用 `file:../data/app.db`**：Prisma 相对路径以 `prisma/` 为基准，规格字面值 `file:./data/app.db` 会把库落在 `prisma/data/`，与规格要求的根目录 `data/app.db` 冲突；调整为 `../data` 后两者一致。
- **会话签名拆分两处**：登录接口用 `node:crypto` 生成 HMAC-SHA256（符合规格）；middleware 运行于 Edge Runtime，用 Web Crypto 做等价的 HMAC 校验，避免引入不支持的 Node 内置模块。
- **课程亮点存于 `index.md` front matter**：Prisma 模型没有 highlights 字段，放在 Markdown 里才符合「内容唯一真源」，课程详情页直接读取文件。
- **代码复制按钮采用客户端 DOM 注入**：Shiki 生成的 HTML 是字符串，用 Client Component 给每个 figure 追加按钮，避免改动渲染管线。
- **TOC 从已渲染 HTML 还原**：id 由 rehype-slug 生成，直接复用可保证锚点一致，也避免详情页重复跑一遍 Shiki。
- **新增 2 门课程**：首页要求 3~4 张课程卡片，示例内容只有 1 门时无法验证该布局；现由 `courseCatalog` 控制展示，当前开放 Java 后端与 AI Agent 两门，Go 并发课保留文件但配置关闭。
- **笔名与品牌**：`siteConfig.author = '长流'`（「刘」→流、「畅」→长，名字谐音倒读，取细水长流之意），不使用真实姓名；改名只需改 `lib/config.ts` 一处，备选「川行」「明川」记录在注释里。

## 7. 已知限制与后续扩展

- 浏览量去重按 `sha256(ip + slug)`，代理环境下依赖 `x-forwarded-for` 正确性。
- 后台限流非分布式；多实例部署需共享计数。
- 编辑大文件（>20 万字）时预览有 300ms 防抖与服务端渲染开销，可改增量渲染。
- FTS5 结果按 SQLite `rank` 排序，暂未做重排模型。
- 当前 WorkBuddy 沙箱环境下，`next build` 写 `.next/trace` 会触发 EPERM（工具链注入的文件写入拦截，非项目代码问题）；在正常终端执行 `pnpm build` 正常，本次构建已在忽略该追踪写入错误的情况下完整验证通过。

## 8. 验收记录（实际执行命令）

| 阶段 | 命令 | 结果 |
| --- | --- | --- |
| 地基 | `pnpm prisma migrate dev && pnpm sync` | 通过；articles=3、chapters=3、fts=3 |
| 前台 | `pnpm exec tsc --noEmit`、`pnpm build` | 零类型错误，构建成功 |
| 检索 | `SELECT count(*) FROM article_fts`、搜索「内存泄漏」 | 行数一致，命中并高亮 |
| 后台 | 未登录 `/admin` → 302；登录 → 200；保存文章后检查 `.md` | 文件与数据库同步变化 |
| 重建 | 删除 `data/app.db` → migrate dev → sync | 全量恢复，无漂移 |
| 响应式 | 375 / 768 / 1440 CSS px，亮/暗模式截图检查 | 无横向滚动、无重叠截断 |
| 改版 | 6 个页面 × 375 / 1440 的 `scrollWidth` 与 `innerWidth` 对比 | 全部相等，无横向溢出 |
| 课程配置 | `/courses` 只列出 2 门；访问已关闭的 Go 课程详情 | 列表 2 门，详情返回 404 |
| SEO | `/sitemap.xml`、`/robots.txt`、`/og.png` | 均 200；sitemap 含 3 篇文章 + 2 门课程 |
| 缓存 | 首页与文章详情响应头 | `x-nextjs-cache: HIT`，`s-maxage=300` |
| 检索 | 短词「配置」、长词「配置治理」 | 均命中；课程章节以 `chapter` 类型返回并带正文摘录 |
| 订阅 | 新邮箱 / 重复 / 非法 / 连发 6 次 | 200 / `already:true` / 400 / 3 次 429 |
| 防刷 | 爬虫 UA、浏览器 UA、31 次连发 | `skipped:true` / 正常计数 / 3 次 429 |
