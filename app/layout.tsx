import type { Metadata } from 'next'
import 'katex/dist/katex.min.css'
import './globals.css'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { JsonLd } from '@/components/json-ld'
import { siteConfig } from '@/lib/config'

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteConfig.name} · ${siteConfig.heroTitle}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.heroSubtitle,
  authors: [{ name: siteConfig.author, url: siteUrl }],
  creator: siteConfig.author,
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: siteConfig.name,
    url: '/',
    title: `${siteConfig.name} · ${siteConfig.heroTitle}`,
    description: siteConfig.heroSubtitle,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.heroSubtitle,
    images: ['/og.png'],
  },
}

const themeScript = `try{var t=localStorage.getItem('theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(e){}`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebSite',
                name: siteConfig.name,
                url: siteUrl,
                description: siteConfig.heroSubtitle,
                inLanguage: 'zh-CN',
              },
              {
                '@type': 'Person',
                name: siteConfig.author,
                alternateName: siteConfig.handle,
                url: `${siteUrl}/about`,
                description: siteConfig.authorBio,
              },
            ],
          }}
        />
        <SiteHeader />
        <main className="mx-auto min-h-[60vh] max-w-6xl px-4 py-12 sm:px-6 sm:py-16">{children}</main>
        <SiteFooter />
      </body>
    </html>
  )
}
