import { execSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SITE = resolve(__dirname, '..')
const WRITINGS_DIR = join(SITE, 'src/content/writings')
const GENERATED_DIR = join(SITE, 'src/generated')
const PUBLIC_DIR = join(SITE, 'public')
const SITE_URL = 'https://shaan4d.xyz'

const WRITING_ORDER = [
  'epistemic-engineering-vision-paper',
  'approaching-breakthroughs-across-systems',
  'evidence-bounded-intelligence',
  'statebooks-convergence-with-coherence',
  'ai-research-map-evolution-intelligence-safety-security',
  'continual-learning-and-alignment-benchmarks',
  'hybrid-synthetic-data-and-evaluation',
  'mechanistic-interpretability-negative-results',
  'verifiable-ai-agents',
  'zero-knowledge-mpc-and-post-quantum-security',
  'modular-privacy-note',
  'decentralized-compute-and-data-provenance',
  'architecture-unsecured-credit',
  'sacred-economics-crypto',
  'dao-capital-flows',
  'mrv-onchain',
  'p2p-humanitarian',
  'gitcoin-grants',
  'civic-innovation-genz',
]

const FEATURED_SLUGS = new Set([
  'epistemic-engineering-vision-paper',
  'approaching-breakthroughs-across-systems',
  'evidence-bounded-intelligence',
  'statebooks-convergence-with-coherence',
  'mechanistic-interpretability-negative-results',
  'continual-learning-and-alignment-benchmarks',
  'sacred-economics-crypto',
])

const CATEGORY_BY_SLUG = {
  'epistemic-engineering-vision-paper': 'ai',
  'approaching-breakthroughs-across-systems': 'ai',
  'evidence-bounded-intelligence': 'ai',
  'statebooks-convergence-with-coherence': 'markets',
  'ai-research-map-evolution-intelligence-safety-security': 'ai',
  'continual-learning-and-alignment-benchmarks': 'ai',
  'hybrid-synthetic-data-and-evaluation': 'ai',
  'mechanistic-interpretability-negative-results': 'ai',
  'verifiable-ai-agents': 'crypto',
  'zero-knowledge-mpc-and-post-quantum-security': 'crypto',
  'modular-privacy-note': 'crypto',
  'decentralized-compute-and-data-provenance': 'crypto',
  'architecture-unsecured-credit': 'markets',
  'sacred-economics-crypto': 'markets',
  'dao-capital-flows': 'markets',
  'mrv-onchain': 'commons',
  'p2p-humanitarian': 'commons',
  'gitcoin-grants': 'commons',
  'civic-innovation-genz': 'commons',
}

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
}

function stripTags(html) {
  return decodeEntities(html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function gitDate(relPath, mode = 'modified') {
  try {
    const flag = mode === 'added' ? '--diff-filter=A ' : ''
    const out = execSync(`git log ${flag}--format=%ad --date=short -1 -- "${relPath}"`, {
      cwd: SITE,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : ''
  } catch {
    return ''
  }
}

function extractBalancedDiv(html, className) {
  const startRe = new RegExp(`<div[^>]*class=["'][^"']*\\b${className}\\b[^"']*["'][^>]*>`, 'i')
  const match = startRe.exec(html)
  if (!match) return ''
  let i = match.index + match[0].length
  let depth = 1
  const tagRe = /<\/?div\b[^>]*>/gi
  tagRe.lastIndex = i
  let tag
  while ((tag = tagRe.exec(html))) {
    if (tag[0].startsWith('</')) {
      depth -= 1
      if (depth === 0) return html.slice(i, tag.index)
    } else if (!tag[0].endsWith('/>')) {
      depth += 1
    }
  }
  return html.slice(i)
}

function toRfc822(dateStr) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T00:00:00Z`).toUTCString()
  }
  if (/^\d{4}$/.test(dateStr)) {
    return new Date(`${dateStr}-01-01T00:00:00Z`).toUTCString()
  }
  return new Date('2026-12-13T00:00:00Z').toUTCString()
}

function buildWritingsIndex() {
  const files = readdirSync(WRITINGS_DIR).filter((f) => f.endsWith('.html'))
  const entries = files.map((file) => {
    const slug = file.replace(/\.html$/, '')
    const relPath = `src/content/writings/${file}`
    const raw = readFileSync(join(WRITINGS_DIR, file), 'utf8')
    const titleMatch = raw.match(/<h1[^>]*class=["'][^"']*article-title[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i)
    const metaMatch = raw.match(/<p[^>]*class=["'][^"']*article-meta[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)
    const contentRaw = extractBalancedDiv(raw, 'article-content')
    const firstPMatch = contentRaw.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)

    const title = titleMatch ? stripTags(titleMatch[1]) : slug.replace(/-/g, ' ')
    const meta = metaMatch ? stripTags(metaMatch[1]) : 'Essay'
    const fullText = stripTags(contentRaw)
    const wordCount = fullText ? fullText.split(' ').length : 0
    const readMin = Math.max(2, Math.round(wordCount / 225))
    const summary = firstPMatch ? stripTags(firstPMatch[1]) : ''

    const yearMatch = meta.match(/\b(20\d{2})\b/)
    const metaYear = yearMatch?.[1] ?? '2026'
    const added = gitDate(relPath, 'added')
    const updated = gitDate(relPath, 'modified') || added || `${metaYear}-01-01`
    // Only stamp an exact YYYY-MM-DD publication date when the git history matches the essay's own year;
    // pre-repo 2023-2025 essays keep their honest year to avoid mislabeling git import dates as publication dates.
    const date = added && added.startsWith(metaYear) ? added : metaYear
    const sortKey = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : `${date}-01-01`

    return {
      slug,
      title,
      meta,
      year: metaYear,
      date,
      updated,
      sortKey,
      readMin,
      summary,
      featured: FEATURED_SLUGS.has(slug),
      category: CATEGORY_BY_SLUG[slug] ?? 'commons',
    }
  })

  entries.sort((a, b) => {
    const byDate = b.sortKey.localeCompare(a.sortKey)
    if (byDate !== 0) return byDate
    const li = WRITING_ORDER.indexOf(a.slug)
    const ri = WRITING_ORDER.indexOf(b.slug)
    const nl = li === -1 ? Number.MAX_SAFE_INTEGER : li
    const nr = ri === -1 ? Number.MAX_SAFE_INTEGER : ri
    return nl - nr
  })

  return entries
}

function extractResearchSlugs() {
  const researchSrc = readFileSync(join(SITE, 'src/research.ts'), 'utf8')
  const fieldSrc = readFileSync(join(SITE, 'src/field.ts'), 'utf8')
  const editorial = JSON.parse(readFileSync(join(SITE, 'src/editorial.json'), 'utf8'))

  const collect = (src) => {
    const items = []
    const re = /slug:\s*'([a-z0-9-]+)'[\s\S]{0,1200}?name:\s*'([^']+)'/g
    let m
    while ((m = re.exec(src))) {
      const slug = m[1]
      const name = decodeEntities(m[2])
      if (!items.some((x) => x.slug === slug)) {
        const brief = editorial[slug]
        items.push({
          slug,
          name,
          summary: brief?.finding ?? '',
          limit: brief?.limit ?? '',
        })
      }
    }
    return items
  }

  return [...collect(researchSrc), ...collect(fieldSrc)]
}

function extractChangelogSummary() {
  const src = readFileSync(join(SITE, 'src/data/epistemicLedger.ts'), 'utf8')
  const start = src.indexOf('export const EVIDENCE_CHANGELOG')
  const end = start === -1 ? -1 : src.indexOf('\n]', start)
  const block = start === -1 || end === -1 ? src : src.slice(start, end)
  const items = []
  const re = /id:\s*'([^']+)'[\s\S]{0,120}?date:\s*'(\d{4}-\d{2}-\d{2})'[\s\S]{0,120}?status:\s*'([^']+)'[\s\S]{0,200}?title:\s*'([^']+)'[\s\S]{0,400}?summary:\s*'([^']+)'/g
  let m
  while ((m = re.exec(block))) {
    items.push({ id: m[1], date: m[2], status: m[3], title: m[4], summary: m[5] })
  }
  return items
}

function writeFeed(writings, studies, changelog) {
  const latestDate = [...writings.map((w) => w.updated), ...changelog.map((c) => c.date)]
    .filter(Boolean)
    .sort()
    .at(-1) ?? '2026-12-13'

  const writingItems = [...writings]
    .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
    .map((w) => `    <item>
      <title>${escapeXml(w.title)}</title>
      <link>${SITE_URL}/#/writing/${encodeURIComponent(w.slug)}</link>
      <guid isPermaLink="true">${SITE_URL}/#/writing/${encodeURIComponent(w.slug)}</guid>
      <pubDate>${escapeXml(toRfc822(w.date))}</pubDate>
      <category>${escapeXml(w.category)}</category>
      <description>${escapeXml(w.summary)}</description>
    </item>`)

  const changelogItems = changelog.slice(0, 8).map((c) => `    <item>
      <title>${escapeXml(`[${c.status}] ${c.title}`)}</title>
      <link>${SITE_URL}/#/research?section=changelog</link>
      <guid isPermaLink="false">${SITE_URL}/#changelog/${encodeURIComponent(c.id)}</guid>
      <pubDate>${escapeXml(toRfc822(c.date))}</pubDate>
      <category>evidence-ledger</category>
      <description>${escapeXml(c.summary)}</description>
    </item>`)

  const studyItems = studies.slice(0, 6).filter((s) => s.summary).map((s) => `    <item>
      <title>${escapeXml(`Study: ${s.name}`)}</title>
      <link>${SITE_URL}/#/research/${encodeURIComponent(s.slug)}</link>
      <guid isPermaLink="true">${SITE_URL}/#/research/${encodeURIComponent(s.slug)}</guid>
      <pubDate>${escapeXml(toRfc822(latestDate))}</pubDate>
      <category>research</category>
      <description>${escapeXml(s.limit ? `${s.summary} Limit: ${s.limit}` : s.summary)}</description>
    </item>`)

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Shaan Patel — Research, Essays &amp; Evidence Ledger</title>
    <link>${SITE_URL}/</link>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Empirical studies, formal kernels, negative results, long-form essays, and live evidence status updates from Shaan Patel.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(toRfc822(latestDate))}</lastBuildDate>
${[...changelogItems, ...writingItems, ...studyItems].join('\n')}
  </channel>
</rss>
`
  writeFileSync(join(PUBLIC_DIR, 'feed.xml'), xml, 'utf8')
}

function writeSitemap(writings, studies) {
  const latestDate = writings.map((w) => w.updated).sort().at(-1) ?? '2026-12-13'
  const urls = [
    { loc: `${SITE_URL}/`, lastmod: latestDate, priority: '1.0' },
    { loc: `${SITE_URL}/#/research`, lastmod: latestDate, priority: '0.9' },
    { loc: `${SITE_URL}/#/research?section=challenges`, lastmod: latestDate, priority: '0.8' },
    { loc: `${SITE_URL}/#/research?section=changelog`, lastmod: latestDate, priority: '0.8' },
    { loc: `${SITE_URL}/#/grants/holistic-ai-safety`, lastmod: latestDate, priority: '0.7' },
    { loc: `${SITE_URL}/feed.xml`, lastmod: latestDate, priority: '0.5' },
    { loc: `${SITE_URL}/llms.txt`, lastmod: latestDate, priority: '0.5' },
    ...writings.map((w) => ({
      loc: `${SITE_URL}/#/writing/${w.slug}`,
      lastmod: w.updated,
      priority: w.featured ? '0.8' : '0.7',
    })),
    ...studies.map((s) => ({
      loc: `${SITE_URL}/#/research/${s.slug}`,
      lastmod: latestDate,
      priority: '0.7',
    })),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`
  writeFileSync(join(PUBLIC_DIR, 'sitemap.xml'), xml, 'utf8')
}

function writeLlmsTxt(writings, studies, changelog) {
  const lines = [
    '# Shaan Patel — Epistemic Engineering & Verifiable Systems',
    '',
    '> Independent research, formal Rust/Lean kernels, self-aligning AI, coherent markets, and computational humanities. Every positive claim ships beside its scope ceiling, honest nulls, and cryptographic receipts.',
    '',
    `- Site: ${SITE_URL}/`,
    `- Research Archive: ${SITE_URL}/#/research`,
    `- Evidence Changelog & Retractions: ${SITE_URL}/#/research?section=changelog`,
    `- Open Falsification Challenges: ${SITE_URL}/#/research?section=challenges`,
    `- SHA-256 Data Manifest: ${SITE_URL}/viz-data/viz-manifest.json`,
    `- RSS Feed: ${SITE_URL}/feed.xml`,
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    `- Browser OS: https://os.shaan4d.xyz`,
    '',
    '## Epistemic Status Summary',
    ...changelog.map((c) => `- [${c.date}] (${c.status}) ${c.title}: ${c.summary}`),
    '',
    '## Essays & Field Notes',
    ...writings.map((w) => `- [${w.title}](${SITE_URL}/#/writing/${w.slug}) (${w.date}, ${w.readMin} min, ${w.category}): ${w.summary}`),
    '',
    '## Research Studies & Monographs',
    ...studies.map((s) => {
      const suffix = s.summary ? `: ${s.summary}${s.limit ? ` [Limit: ${s.limit}]` : ''}` : ''
      return `- [${s.name}](${SITE_URL}/#/research/${s.slug})${suffix}`
    }),
    '',
  ]
  writeFileSync(join(PUBLIC_DIR, 'llms.txt'), lines.join('\n'), 'utf8')
}

mkdirSync(GENERATED_DIR, { recursive: true })
mkdirSync(PUBLIC_DIR, { recursive: true })

const writings = buildWritingsIndex()
const studies = extractResearchSlugs()
const changelog = extractChangelogSummary()

writeFileSync(join(GENERATED_DIR, 'writings-index.json'), `${JSON.stringify(writings, null, 2)}\n`, 'utf8')
writeFeed(writings, studies, changelog)
writeSitemap(writings, studies)
writeLlmsTxt(writings, studies, changelog)

console.log(
  `generated discovery: ${writings.length} writings, ${studies.length} studies, ${changelog.length} changelog entries`,
)
