import writingsIndex from '../generated/writings-index.json'

export type WritingCategory = 'all' | 'featured' | 'ai' | 'crypto' | 'markets' | 'commons'

export type WritingEntry = {
  slug: string
  title: string
  meta: string
  year: string
  date: string
  updated: string
  sortKey: string
  readMin: number
  summary: string
  featured: boolean
  category: Exclude<WritingCategory, 'all' | 'featured'>
}

const rawWritingLoaders = import.meta.glob('../content/writings/*.html', {
  import: 'default',
  query: '?raw',
}) as Record<string, () => Promise<string>>

const contentCache = new Map<string, string>()

export const writings: WritingEntry[] = writingsIndex as WritingEntry[]

export const writingCategories: { id: WritingCategory; label: string; count?: number }[] = [
  { id: 'featured', label: 'Featured', count: writings.filter((w) => w.featured).length },
  { id: 'all', label: 'All Essays', count: writings.length },
  { id: 'ai', label: 'AI & Verification', count: writings.filter((w) => w.category === 'ai').length },
  { id: 'crypto', label: 'Crypto & Compute', count: writings.filter((w) => w.category === 'crypto').length },
  { id: 'markets', label: 'Markets & Coherence', count: writings.filter((w) => w.category === 'markets').length },
  { id: 'commons', label: 'Commons & Governance', count: writings.filter((w) => w.category === 'commons').length },
]

export function getWritingBySlug(slug: string): WritingEntry | null {
  return writings.find((entry) => entry.slug === slug) ?? null
}

export function getWritingFromHash(hash: string): WritingEntry | null {
  const match = hash.match(/^#writings?\/([\w-]+)(?:\?.*)?$/)
  if (!match?.[1]) return null
  return getWritingBySlug(match[1])
}

export function getStandaloneWritingFromHash(hash: string): { slug: string; section?: string } | null {
  const match = hash.match(/^#\/writings?\/([\w-]+)(?:\?(.*))?$/)
  if (!match?.[1]) return null
  const params = new URLSearchParams(match[2])
  return { slug: match[1], section: params.get('s') ?? undefined }
}

export async function loadWritingHtml(slug: string): Promise<string> {
  const cached = contentCache.get(slug)
  if (cached !== undefined) return cached
  const key = `../content/writings/${slug}.html`
  const loader = rawWritingLoaders[key]
  if (!loader) return ''
  const rawHtml = await loader()
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html')
  const content = doc.querySelector('.article-content')
  // First paragraph serves as the lede rendered in the reader header.
  content?.querySelector('p')?.remove()
  const html = content?.innerHTML.trim() ?? ''
  contentCache.set(slug, html)
  return html
}

export function formatWritingCitation(writing: WritingEntry): string {
  const year = writing.year
  const key = `patel${year}${writing.slug.replace(/[^a-z0-9]/gi, '').slice(0, 14)}`
  return `@misc{${key},
  author = {Patel, Shaan},
  title = {${writing.title}},
  year = {${year}},
  note = {${writing.meta}},
  url = {https://shaan4d.xyz/#/writing/${writing.slug}}
}`
}
