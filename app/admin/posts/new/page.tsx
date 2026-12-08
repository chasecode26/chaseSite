import { Button } from '@/components/ui/button'
import { createArticleAction } from '@/app/admin/actions'

export default function NewPostPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight">新建文章</h1>
      <p className="mt-2 text-sm text-muted">先创建 Markdown 文件与 front matter 模板，随后进入编辑器写正文。</p>

      <form action={createArticleAction} className="mt-8 space-y-5 rounded-xl border border-line p-6">
        <div>
          <label htmlFor="title" className="mb-1.5 block text-sm font-medium">标题</label>
          <input
            id="title"
            name="title"
            required
            minLength={2}
            className="h-11 w-full rounded-lg border border-line bg-background px-3 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label htmlFor="slug" className="mb-1.5 block text-sm font-medium">
            Slug <span className="font-normal text-muted">（小写字母、数字与连字符）</span>
          </label>
          <input
            id="slug"
            name="slug"
            required
            pattern="[a-z0-9][a-z0-9-]{1,60}"
            placeholder="my-new-post"
            className="h-11 w-full rounded-lg border border-line bg-background px-3 font-mono text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label htmlFor="category" className="mb-1.5 block text-sm font-medium">分类</label>
          <select
            id="category"
            name="category"
            defaultValue="go"
            className="h-11 w-full rounded-lg border border-line bg-background px-3 text-sm outline-none focus:border-accent"
          >
            <option value="go">go</option>
            <option value="ai">ai</option>
            <option value="arch">arch</option>
          </select>
        </div>
        <div>
          <label htmlFor="description" className="mb-1.5 block text-sm font-medium">一句话摘要 <span className="font-normal text-muted">（可留空）</span></label>
          <input
            id="description"
            name="description"
            className="h-11 w-full rounded-lg border border-line bg-background px-3 text-sm outline-none focus:border-accent"
          />
        </div>
        <Button type="submit">创建并进入编辑器</Button>
      </form>
    </div>
  )
}
