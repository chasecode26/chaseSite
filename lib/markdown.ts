import matter from 'gray-matter'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkRehype from 'remark-rehype'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypePrettyCode from 'rehype-pretty-code'
import rehypeKatex from 'rehype-katex'
import rehypeStringify from 'rehype-stringify'
import { visit } from 'unist-util-visit'
import { z } from 'zod'
import { extractToc, type TocItem } from './toc'

export const frontMatterSchema = z.object({
  title: z.string().min(1, 'title 不能为空'),
  date: z.union([z.string(), z.date()]),
  description: z.string().optional(),
  tags: z.array(z.string()).optional().default([]),
  category: z.string().optional(),
  draft: z.boolean().optional().default(false),
})

export type FrontMatter = z.infer<typeof frontMatterSchema>

export type RenderedMarkdown = {
  meta: FrontMatter
  body: string
  html: string
  toc: TocItem[]
  summary: string
  readMinutes: number
}

/** 本地 Markdown 虽可信，仍过滤脚本节点与危险属性，防止意外注入 */
function rehypeSafeHtml() {
  return (tree: unknown) => {
    visit(tree as never, 'element', (node: never) => {
      const el = node as {
        tagName: string
        properties?: Record<string, unknown>
        children?: unknown[]
      }
      if (['script', 'iframe', 'object', 'embed', 'form'].includes(el.tagName)) {
        el.tagName = 'span'
        el.properties = {}
        el.children = []
        return
      }
      if (!el.properties) return
      for (const key of Object.keys(el.properties)) {
        if (/^on/i.test(key)) {
          delete el.properties[key]
          continue
        }
        if (key === 'href' || key === 'src') {
          const value = String(el.properties[key] ?? '')
          if (/^\s*javascript:/i.test(value)) delete el.properties[key]
        }
      }
    })
  }
}

let processorPromise: Promise<ReturnType<typeof buildProcessor>> | null = null

function buildProcessor() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, {
      behavior: 'append',
      properties: { className: ['heading-anchor'], ariaLabel: '锚点链接' },
      content: {
        type: 'element',
        tagName: 'span',
        properties: {},
        children: [{ type: 'text', value: '#' }],
      },
    })
    .use(rehypePrettyCode, {
      theme: { light: 'github-light', dark: 'github-dark' },
      keepBackground: false,
    })
    .use(rehypeKatex)
    .use(rehypeSafeHtml)
    .use(rehypeStringify)
}

/** 解析器单例：避免每个请求重复初始化 Shiki / KaTeX */
async function getProcessor() {
  if (!processorPromise) processorPromise = Promise.resolve(buildProcessor())
  return processorPromise
}

export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/[*_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 中文 400 字/分钟，英文 200 词/分钟，向上取整且最少 1 分钟 */
export function readingMinutes(text: string): number {
  const plain = stripMarkdown(text)
  const chinese = (plain.match(/[\u4e00-\u9fa5]/g) ?? []).length
  const rest = plain.replace(/[\u4e00-\u9fa5]/g, ' ')
  const english = (rest.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? []).length
  return Math.max(1, Math.ceil(chinese / 400 + english / 200))
}

export async function renderMarkdown(raw: string): Promise<RenderedMarkdown> {
  const { data, content } = matter(raw)
  const meta = frontMatterSchema.parse(data)
  const processor = await getProcessor()
  const tree = processor.parse(content)
  const toc = extractToc(tree as never)
  const hast = await processor.run(tree as never)
  const html = String(processor.stringify(hast as never))
  const plain = stripMarkdown(content)
  const summary = meta.description?.trim() || plain.slice(0, 120)
  return {
    meta,
    body: content,
    html,
    toc,
    summary,
    readMinutes: readingMinutes(content),
  }
}

export function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value)
}
