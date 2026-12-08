import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--bg)',
        foreground: 'var(--fg)',
        muted: 'var(--muted)',
        line: 'var(--border)',
        soft: 'var(--soft)',
        surface: 'var(--surface)',
        codebg: 'var(--code-bg)',
        accent: {
          DEFAULT: '#2563eb',
          soft: '#dbeafe',
        },
        accent2: {
          DEFAULT: '#0f766e',
          soft: '#ccfbf1',
        },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', 'sans-serif', 'Microsoft YaHei'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      maxWidth: {
        prose: '72ch',
      },
    },
  },
  plugins: [],
}

export default config
