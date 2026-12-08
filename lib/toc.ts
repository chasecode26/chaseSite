import GithubSlugger from 'github-slugger'

export type TocItem = {
  id: string
  text: string
  depth: 2 | 3
  children: TocItem[]
}

type NodeLike = {
  type: string
  value?: string
  depth?: number
  children?: NodeLike[]
}

export function nodeText(node: NodeLike): string {
  if (typeof node.value === 'string') return node.value
  if (Array.isArray(node.children)) return node.children.map(nodeText).join('')
  return ''
}

/** 使用与 rehype-slug 相同的 github-slugger 算法，确保目录锚点与正文标题 id 一致 */
export function extractToc(tree: NodeLike): TocItem[] {
  const slugger = new GithubSlugger()
  const root: TocItem[] = []
  const stack: TocItem[] = []

  const walk = (node: NodeLike) => {
    if (node.type === 'heading' && (node.depth === 2 || node.depth === 3)) {
      const text = nodeText(node).trim()
      const item: TocItem = {
        id: slugger.slug(text),
        text,
        depth: node.depth,
        children: [],
      }
      if (node.depth === 2) {
        root.push(item)
        stack.length = 0
        stack.push(item)
      } else {
        const parent = stack[stack.length - 1]
        if (parent) parent.children.push(item)
        else root.push(item)
      }
      return
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child)
    }
  }

  walk(tree)
  return root
}

export function flattenToc(items: TocItem[]): TocItem[] {
  return items.flatMap((item) => [item, ...flattenToc(item.children)])
}

/** 从已渲染 HTML 中还原目录，避免详情页重复跑一遍 Shiki 高亮 */
export function tocFromHtml(html: string): TocItem[] {
  const root: TocItem[] = []
  const pattern = /<h([23])[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(html)) !== null) {
    const depth = Number(match[1]) as 2 | 3
    const id = decodeURIComponent(match[2])
    const text = match[3]
      .replace(/<[^>]+>/g, '')
      .replace(/#$/, '')
      .trim()
    const item: TocItem = { id, text, depth, children: [] }
    if (depth === 2) root.push(item)
    else {
      const parent = root[root.length - 1]
      if (parent) parent.children.push(item)
      else root.push(item)
    }
  }
  return root
}
