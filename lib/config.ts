/**
 * 站点与内容的全部可配置项都在这里。
 * 改名字、改文案、增删课程、调整课程顺序，都不需要动页面代码。
 */
export const siteConfig = {
  /** 站点名：显示在导航、标题模板、页脚 */
  name: '长流的工程笔记',
  /** 品牌短名：用于头像字符、页脚署名。备选笔名：川行 / 明川 */
  author: '长流',
  /** 英文标识：可用于域名、GitHub、社交账号 */
  handle: 'changliu',
  /** 首页 Hero */
  heroEyebrow: 'Java 后端 · AI Agent · 工程实践',
  heroTitle: '把复杂系统拆成可以动手的部分',
  heroSubtitle:
    '这里只写真实项目里踩过的坑与解法：每篇文章都能复现、每个结论都有验证数据，课程则把零散经验串成一条可执行的路径。',
  /** 关于 */
  authorRole: '写后端与 AI 工程的一线笔记',
  authorBio:
    '专注 Java 后端工程化与 AI Agent 落地。写东西只为把踩过的坑讲清楚：能复现、能验证、能直接抄进项目。',
  socials: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'B 站', href: 'https://www.bilibili.com/' },
    { label: 'RSS', href: '/rss.xml' },
  ],
  icp: '备案号占位 · 请替换为真实 ICP 备案号',
  categories: [
    { value: 'all', label: '全部' },
    { value: 'go', label: 'Go' },
    { value: 'ai', label: 'AI' },
    { value: 'arch', label: '架构' },
  ] as const,
}

export type CategoryValue = (typeof siteConfig.categories)[number]['value']

/**
 * 课程目录：内容（标题、章节、亮点）仍然来自 content/courses/<slug>/，
 * 这里只管「展示哪些、按什么顺序、卡片上补什么标签」。
 *
 * - visible: false 的课程不会出现在首页与课程列表，详情页也会返回 404
 * - 新增课程：先在 content/courses/ 下建目录，再在这里加一条即可
 */
export type CourseEntry = {
  slug: string
  visible: boolean
  /** 卡片左上角的栏目标签 */
  badge: string
  /** 难度标签，留空则不显示 */
  level?: string
  /** 周期标签，留空则不显示 */
  duration?: string
  /** 卡片底部的技术关键词 */
  tags: string[]
}

export const courseCatalog: CourseEntry[] = [
  {
    slug: 'java-backend-bootcamp',
    visible: true,
    badge: '实战营',
    level: '进阶',
    duration: '12 周',
    tags: ['Java', 'Spring Boot', '工程化'],
  },
  {
    slug: 'ai-agent-engineering',
    visible: true,
    badge: '实战课',
    level: '进阶',
    tags: ['Agent', '评估体系', '生产化'],
  },
  {
    slug: 'go-concurrency-in-practice',
    visible: false,
    badge: '实战课',
    level: '进阶',
    tags: ['Go', '并发', 'context'],
  },
]

/** 当前对外展示的课程，顺序即配置顺序 */
export const visibleCourses = courseCatalog.filter((course) => course.visible)

export function getCourseEntry(slug: string): CourseEntry | undefined {
  return courseCatalog.find((course) => course.slug === slug)
}

/** 课程是否对外可见：未登记在配置里的课程一律视为不可见 */
export function isCourseVisible(slug: string): boolean {
  return getCourseEntry(slug)?.visible === true
}
