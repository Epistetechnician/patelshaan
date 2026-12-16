import { useEffect, useMemo, useRef, useState } from 'react'
import { EssayFigure } from './EssayFigure'
import { type Essay } from './essays'
import { getEssay } from './essays-extra'
import { ArchDiagram } from './ArchDiagram'
import { archs } from './arch'
import { Demo } from './Demos'
import { ReplayWindow } from './Replay'
import { repoUrl, researchRepos, type ResearchRepo } from './research'
import { RichText, type SidenoteRegistry } from './components/RichText'
import { ReceiptVerifier } from './components/ReceiptVerifier'
import { studyData } from './studies'
import editorial from './editorial.json'
import { CitationBlock } from './components/CitationBlock'
import { WorkList } from './components/WorkList'
import { fieldStrands, getField, type FieldStrand } from './field'
import { threads } from './humanities'
import { lineage, type Lineage } from './lineage'
import { PostAnimCanvas } from './viz/ResearchAnims'

type CollectedNote = {
  id: string
  num: number
  text: string
  anchorSelector: string
}

type Summary = {question: string; finding: string; limit?: string}
const summaries: Record<string, Summary> = editorial

/* ---------- Nathan.rs scroll-spy TOC hook (33% viewport trigger) ---------- */
function useActiveToc(sectionIds: string[]): string {
  const [active, setActive] = useState(sectionIds[0] ?? '')
  useEffect(() => {
    if (!sectionIds.length) return
    let ticking = false
    const update = () => {
      const trigger = window.scrollY + window.innerHeight * 0.33
      let cur = sectionIds[0]
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i])
        if (!el) continue
        const top = el.getBoundingClientRect().top + window.scrollY
        if (atEnd || trigger >= top) {
          cur = sectionIds[i]
          break
        }
      }
      setActive(cur)
      ticking = false
    }
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(update)
        ticking = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    update()
    return () => window.removeEventListener('scroll', onScroll)
  }, [sectionIds])
  return active
}

/* ---------- Nathan.rs collision-free Tufte sidenotes (post-enhancements.js) ---------- */
function useSidenotePositions(
  gridRef: React.RefObject<HTMLDivElement | null>,
  contentRef: React.RefObject<HTMLDivElement | null>,
  notes: CollectedNote[],
) {
  const [tops, setTops] = useState<Record<string, number>>({})
  const noteRefs = useRef<Record<string, HTMLDivElement | null>>({})

  useEffect(() => {
    if (!notes.length) return
    const layout = () => {
      const grid = gridRef.current
      const content = contentRef.current
      if (!grid || !content || window.matchMedia('(max-width: 1100px)').matches) {
        setTops({})
        return
      }
      const gridTop = grid.getBoundingClientRect().top + window.scrollY
      const placed: { top: number; height: number }[] = []
      const next: Record<string, number> = {}
      notes.forEach((n) => {
        const anchor = content.querySelector(n.anchorSelector)
        if (!anchor) return
        const refTop = anchor.getBoundingClientRect().top + window.scrollY - gridTop
        const last = placed[placed.length - 1]
        const top = last ? Math.max(refTop, last.top + last.height + 18) : Math.max(0, refTop)
        const h = noteRefs.current[n.id]?.offsetHeight || 68
        next[n.id] = top
        placed.push({ top, height: h })
      })
      setTops(next)
    }

    const raf = window.requestAnimationFrame(layout)
    const t = window.setTimeout(layout, 450)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(layout) : null
    if (ro && contentRef.current) ro.observe(contentRef.current)
    window.addEventListener('resize', layout)
    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(t)
      ro?.disconnect()
      window.removeEventListener('resize', layout)
    }
  }, [gridRef, contentRef, notes])

  return { tops, noteRefs }
}

function collectEssayNotes(essay: Essay): { notes: CollectedNote[]; registry: SidenoteRegistry } {
  const notes: CollectedNote[] = []
  const map = new Map<string, number>()
  essay.sections.forEach((sec, idx) => {
    if (sec.sidenotes) {
      sec.sidenotes.forEach((sn) => {
        const num = notes.length + 1
        map.set(sn.id, num)
        notes.push({
          id: sn.id,
          num,
          text: sn.text,
          anchorSelector: `[data-fn-ref="${sn.id}"]`,
        })
      })
    }
    if (sec.aside) {
      const id = `aside-s${idx + 1}`
      const num = notes.length + 1
      notes.push({
        id,
        num,
        text: sec.aside,
        anchorSelector: `#s${idx + 1} h2`,
      })
    }
  })
  return {
    notes,
    registry: { indexFor: (id: string) => map.get(id) },
  }
}

/* ---------- Nathan.rs sticky frosted top nav with top-right ☼ / ☾ toggle ---------- */
function TopBar() {
  const [light, setLight] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return localStorage.getItem('rp-theme-v2') === 'light'
    } catch {
      return false
    }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('light-mode', light)
    const themeMeta = document.getElementById('theme-color-meta')
    if (themeMeta) {
      themeMeta.setAttribute('content', light ? '#fdfcfa' : '#14171c')
    }
    try {
      localStorage.setItem('rp-theme-v2', light ? 'light' : 'dark')
    } catch {
      /* storage unavailable */
    }
  }, [light])

  return (
    <header className="site-top-nav">
      <nav className="site-top-nav-inner" aria-label="Primary">
        <a href="#/" className="site-top-nav-brand">
          shaan4d.xyz
        </a>
        <div className="site-top-nav-links">
          <a href="#/research">Research</a>
          <a
            href="#frontiers"
            onClick={() => {
              window.location.hash = '#frontiers'
            }}
          >
            Frontiers
          </a>
          <a href="https://github.com/Epistetechnician" target="_blank" rel="noreferrer">
            GitHub
          </a>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setLight((v) => !v)}
            aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
            title={light ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {light ? '☾' : '☼'}
          </button>
        </div>
      </nav>
    </header>
  )
}

function StudyHeading({ study, limitsId }: { study: FieldStrand | ResearchRepo; limitsId: string }) {
  const brief = summaries[study.slug]
  const repo = 'repo' in study ? study : null
  const restricted = repo?.repo === 'patelshaan-lab' || ('restricted' in study && study.restricted)
  const primary = 'primary' in study && study.primary
  const question = brief?.question ?? study.question
  const boundary = brief?.limit ?? study.notShown
  return (
    <header className="post-masthead">
      <div className="post-byline">
        <span>{'format' in study && study.format === 'Paper' ? study.people : 'Shaan Patel'}{'year' in study && study.year && ` · ${study.year}`}</span>
        {'format' in study && study.format && <span>{study.format}</span>}
        <span>{topics[study.category ?? 'humanities']}</span>
      </div>
      <h1>{study.name}</h1>
      <p className="post-question"><RichText text={question} /></p>
      <div className="study-brief">
        <p><span>Finding</span><RichText text={brief?.finding ?? study.tagline} /></p>
        <p><span>Scope</span><RichText text={boundary} /></p>
      </div>
      <div className="study-links">
        {primary && <a href={primary.url} target="_blank" rel="noreferrer">{primary.label} ↗</a>}
        {!repo && restricted && <span>Restricted code</span>}
        {repo?.docs.filter(d => d.path.endsWith('/PAPER.md')).map(d =>
          <a key={d.path} href={`${repoUrl(repo.repo)}/${d.path}`} target="_blank" rel="noreferrer">{d.label} ↗</a>)}
        {repo?.docs.filter(d => d.path.startsWith('/publications/')).map(d =>
          <a href={d.path} key={d.path}>{d.label}</a>)}
        {repo && (restricted ? <span>Restricted code</span> :
          <a href={repoUrl(repo.repo)} target="_blank" rel="noreferrer">Code ↗</a>)}
        <a href={`#/research/${study.slug}?section=${limitsId}`}>Limitations ↓</a>
        <a href={`#/research/${study.slug}?section=evidence`}>
          {studyData[study.slug] ? 'Data & verification' : 'Sources'} ↓
        </a>
        <a href={`#/research/${study.slug}?section=citation`}>Cite ↓</a>
      </div>
    </header>
  )
}

function CopyBlock({ command }: { command: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard unavailable */
    }
  }
  return (
    <div className="rp-code">
      <code>{command}</code>
      <button type="button" onClick={copy} aria-label="Copy command">
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}

function Install({ repo }: { repo: ResearchRepo }) {
  const [tab, setTab] = useState(0)
  const active = repo.install[tab]
  return (
    <div>
      <div className="rp-tabs" role="tablist">
        {repo.install.map((item, i) => (
          <button
            key={item.label}
            type="button"
            role="tab"
            aria-selected={i === tab}
            onClick={() => setTab(i)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {active.note ? <p className="rp-note">{active.note}</p> : null}
      <CopyBlock command={active.command} />
    </div>
  )
}

function EssaySections({ essay, sidenotes }: { essay: Essay; sidenotes: SidenoteRegistry }) {
  return (
    <>
      {essay.sections.map((sec, i) => (
        <section key={sec.title} id={`s${i + 1}`} className="post-section">
          <h2>
            <RichText text={sec.title} sidenotes={sidenotes} />
          </h2>
          {sec.body.map((p) => (
            <p key={p.slice(0, 40)}>
              <RichText text={p} sidenotes={sidenotes} />
            </p>
          ))}
          {sec.aside ? (
            <aside className="post-aside-mobile">
              <RichText text={sec.aside} sidenotes={sidenotes} />
            </aside>
          ) : null}
          {sec.sidenotes?.length ? (
            <div className="post-footnotes-mobile">
              {sec.sidenotes.map((sn) => (
                <p key={sn.id} id={`fn-${sn.id}`}>
                  <span className="post-sidenote-number">{sidenotes.indexFor(sn.id)}</span>
                  <RichText text={sn.text} />
                </p>
              ))}
            </div>
          ) : null}
          {sec.figures?.map((f, j) => (
            <EssayFigure key={j} fig={f} />
          ))}
        </section>
      ))}
    </>
  )
}

function ReadingGrid({
  toc,
  slug,
  notes,
  children,
}: {
  toc: { id: string; title: string }[]
  slug: string
  notes: CollectedNote[]
  children: React.ReactNode
}) {
  const gridRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const ids = useMemo(() => toc.map((t) => t.id), [toc])
  const activeId = useActiveToc(ids)
  const { tops, noteRefs } = useSidenotePositions(gridRef, contentRef, notes)

  return (
    <div ref={gridRef} className="post-reading-grid">
      <aside className="post-toc" aria-label="Table of contents">
        <nav>
          <ul>
            {toc.map((item) => (
              <li key={item.id}>
                <a
                  href={`#/research/${slug}?section=${item.id}`}
                  className={activeId === item.id ? 'active' : undefined}
                  aria-current={activeId === item.id ? 'location' : undefined}
                >
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div ref={contentRef} className="book-post-content">
        <details className="mobile-toc">
          <summary>On this page</summary>
          {toc.map(item => (
            <a key={item.id} href={`#/research/${slug}?section=${item.id}`}
              onClick={e => { e.currentTarget.closest('details')!.open = false }}>
              {item.title}
            </a>
          ))}
        </details>
        {children}
      </div>

      <aside className="post-sidenotes" aria-label="Footnotes">
        {notes.map((n) => (
          <div
            key={n.id}
            id={`margin-${n.id}`}
            ref={(el) => {
              noteRefs.current[n.id] = el
            }}
            className="post-sidenote"
            style={tops[n.id] !== undefined ? { top: `${tops[n.id]}px`, opacity: 1 } : { opacity: 0 }}
          >
            <span className="post-sidenote-number">{n.num}</span>
            <RichText text={n.text} />
          </div>
        ))}
      </aside>
    </div>
  )
}

function LineageBlock({ data, id }: { data: Lineage; id: string }) {
  return (
    <section id={id} className="post-section">
      <h2>Older versions of the question</h2>
      {data.epigraph ? (
        <figure className="post-epigraph">
          <blockquote lang={data.epigraph.lang}>{data.epigraph.text}</blockquote>
          {data.epigraph.gloss ? <p className="post-epigraph-gloss">{data.epigraph.gloss}</p> : null}
          <figcaption>{data.epigraph.by}</figcaption>
        </figure>
      ) : null}
      {data.sections.map((sec) => (
        <div key={sec.title}>
          <h3>{sec.title}</h3>
          {sec.body.map((p) => (
            <p key={p.slice(0, 40)}>
              <RichText text={p} />
            </p>
          ))}
        </div>
      ))}
      <h3>On the shelf</h3>
      <WorkList ids={data.shelf} />
    </section>
  )
}

function Sources({ sources }: { sources?: { label: string; url: string; why: string }[] }) {
  if (!sources?.length) return null
  return (
    <ul className="post-sources">
      {sources.map((src) => (
        <li key={src.url}>
          {src.url.startsWith(repoUrl('patelshaan-lab') + '/') ? <span>{src.label} (restricted)</span> : <a href={src.url} target="_blank" rel="noreferrer">
            {src.label}
          </a>}
          <em>
            <RichText text={src.why} />
          </em>
        </li>
      ))}
    </ul>
  )
}

const topics = {
  evaluation: 'Evaluation & self-improvement',
  interpretability: 'Interpretability & alignment',
  security: 'Security & verifiable computing',
  humanities: 'Computational humanities',
  economics: 'Economics & public goods',
}
const entries = [...researchRepos, ...fieldStrands].map((study) => {
  const topic = study.category ?? 'humanities'
  const year = 'year' in study && study.year || '2026'
  const brief = summaries[study.slug]
  const text = [study.name, study.slug, study.question, study.headline, study.tagline,
    brief?.question, brief?.finding, brief?.limit, study.notShown, studyData[study.slug]?.label,
    ...study.results.flatMap(r => [r.value, r.label]), topics[topic], year, 'format' in study ? study.format : '',
    'people' in study ? study.people : ''].join(' ').toLowerCase()
  return { study, topic, text, year }
})

const featured = ['platos-key', 'echelon-nullspace', 'agent-memory', 'idiolect', 'arc-membrane', 'holdout-ledger',
  'neo', 'mech-interp-unified', 'temporal-grid-safety', 'sacred-geography-kailas']
const econHub = 'https://github.com/Epistetechnician/EconHub/blob/gh-pages'
const earlierResearch = [
  { year: '2024', title: 'Environmental Economics Research Thesis', url: 'https://epistetechnician.github.io/EconHub/econtheses.html',
    note: 'Research design and data preparation for the India project.' },
  { year: '2022', title: 'Environmental Economics in India', url: `${econHub}/Econ_Final_Project.pdf`,
    note: 'Course project on air pollution, water quality and infant mortality.' },
  { year: '2022', title: 'Kenya: Population, Health and Environment', url: `${econHub}/KenyaIR3.pdf`,
    note: 'Research Report 3, with Henrique Mittlestat.' },
]

export function ResearchIndex({ thread }: { thread?: string }) {
  const [query, setQuery] = useState<string>(() => history.state?.researchQuery ?? '')
  const [topic, setTopic] = useState<string>(() => history.state?.researchTopic ?? '')
  const [dataOnly, setDataOnly] = useState<boolean>(() => history.state?.researchData ?? false)
  const [showFilters, setShowFilters] = useState(Boolean(topic || dataOnly))
  useEffect(() => {
    history.replaceState({...history.state, researchQuery: query, researchTopic: topic, researchData: dataOnly}, '')
  }, [query, topic, dataOnly])
  const [showCommonplace, setShowCommonplace] = useState(Boolean(thread))

  useEffect(() => {
    if (!thread) return
    window.requestAnimationFrame(() => document.getElementById(`thread-${thread}`)?.scrollIntoView())
  }, [thread])

  const q = query.trim().toLowerCase()
  const filtered = Boolean(q || topic || dataOnly)
  const words = q.split(/\s+/)
  const results = entries.filter((e) =>
    (!topic || e.topic === topic) && (!dataOnly || studyData[e.study.slug]) &&
    words.every(word => e.text.includes(word)))
  const earlier = earlierResearch.filter(item => !dataOnly && (!topic || topic === 'economics') &&
    words.every(word => `earlier research economics ${item.year} ${item.title} ${item.note}`.toLowerCase().includes(word)))
  const count = results.length + earlier.length
  const groups = Object.entries(topics).map(([key, title]) => ({
    title,
    items: results.filter(e => e.topic === key).sort((a, b) => b.year.localeCompare(a.year)),
  }))
  if (!filtered) {
    groups.unshift({
      title: 'Featured',
      items: featured.flatMap(slug => results.filter(e => e.study.slug === slug)),
    })
  }

  return (
    <div className="rp site-modern">
      <TopBar />
      <main className="site-page-shell">
        <article className="markdown site-home-grid">
          <div className="site-home-main">
            <header className="library-head">
              <figure className="home-vignette-wrap">
                <img
                  className="home-vignette-spiral"
                  src="/illustrations/fibonacci-spiral-vignette.webp"
                  width="1430" height="828"
                  alt="Illuminated Fibonacci spiral by Anita Chowdry, 2012"
                />
              </figure>
              <h1>Research</h1>
              <p className="home-intro">
                Research notes and systems by <a href="#/">Shaan Patel</a> across evaluation integrity,
                self-compiling agents, mechanistic interpretability, verifiable compute, and computational humanities.
                The studies report what worked, what failed, and what the evidence leaves open.
              </p>
            </header>

            <section className="site-writing-index" id="writing">
              <div className="catalog-tools" role="search">
                <label className="writing-search">
                  <input
                    type="search"
                    className="writing-search-input"
                    placeholder="Search research..."
                    aria-label="Search research posts"
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <details open={showFilters} onToggle={e => setShowFilters(e.currentTarget.open)}>
                  <summary>Filters</summary>
                  <div className="catalog-filters">
                    <select aria-label="Research area" value={topic} onChange={e => setTopic(e.target.value)}>
                      <option value="">All areas</option>
                      {Object.entries(topics).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                    <label><input type="checkbox" checked={dataOnly} onChange={e => setDataOnly(e.target.checked)} /> With data</label>
                  </div>
                </details>
              </div>
              {filtered && <div className="catalog-count">
                <span role="status">{count ? `${count} ${count === 1 ? 'entry' : 'entries'}` : 'No matching studies. Try a broader search.'}</span>
                <button onClick={() => {setQuery(''); setTopic(''); setDataOnly(false)}}>Clear filters</button>
              </div>}
              <div className="writing-blocks">
                {groups.map(({ title, items }) => items.length > 0 && (
                  <section className="writing-block" key={title}>
                    <h2>{title}</h2>
                    <ul className="block-list">
                      {items.map(({ study, year }, i) => (
                        <li key={study.slug}>
                          <span className="block-year">{items[i-1]?.year !== year && year}</span>
                          <div className="catalog-row">
                            <div>
                              <a className="block-entry" href={`#/research/${study.slug}`}>{study.name}</a>
                              {'format' in study && study.format && <span className="entry-format">{study.format}</span>}
                            </div>
                            {studyData[study.slug] && (
                              <a className="catalog-data" aria-label={`Check data for ${study.name}`} href={`#/research/${study.slug}?section=evidence`}>Data ↗</a>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
                {earlier.length > 0 && <section className="writing-block">
                  <h2>Earlier Research</h2>
                  <ul className="block-list">
                    {earlier.map(({year, title, note, url}, i) => (
                      <li key={url}>
                        <span className="block-year">{earlier[i-1]?.year !== year && year}</span>
                        <div><a href={url} target="_blank" rel="noreferrer">{title} ↗</a><small>{note}</small></div>
                      </li>
                    ))}
                  </ul>
                </section>}
              </div>
            </section>

            <footer className="site-index-footer">
              <a className="index-manifest" href="/viz-data/viz-manifest.json">Data manifest ↗</a>
              <details open={showCommonplace} onToggle={(e) => setShowCommonplace(e.currentTarget.open)}>
                <summary>Commonplace book &amp; reading threads ({threads.length})</summary>
                <div className="commonplace-drawer">
                  {threads.map((t) => (
                    <article key={t.id} id={`thread-${t.id}`} className="commonplace-item">
                      <h4>{t.title}</h4>
                      <p className="commonplace-q">{t.question}</p>
                      {t.essay.map((p) => (
                        <p key={p.slice(0, 40)}>
                          <RichText text={p} />
                        </p>
                      ))}
                      <WorkList ids={t.works} />
                    </article>
                  ))}
                </div>
              </details>
            </footer>
          </div>
        </article>
      </main>
    </div>
  )
}

/* ============================================================================
   FIELD STUDY MONOGRAPH PAGE (#/research/sacred-geography-kailas)
   ============================================================================ */
function FieldPage({ field }: { field: FieldStrand }) {
  const essay = field.essay
  const base = essay.sections.length
  const totalCount = researchRepos.length + fieldStrands.length
  const hasArch = Boolean(archs[field.slug])
  const showHero = field.hasHero !== false
  const { notes, registry } = useMemo(() => collectEssayNotes(essay), [essay])
  const tocItems = useMemo(
    () => [
      { id: 'introduction', title: 'Introduction' },
      ...essay.sections.map((x, i) => ({ id: `s${i + 1}`, title: x.title })),
      ...(hasArch ? [{ id: `s${base + 1}`, title: 'Architecture' }] : []),
      ...(field.shelf.length ? [{ id: `s${base + 2}`, title: 'Older versions' }] : []),
      { id: `s${base + 3}`, title: 'What this does not show' },
      { id: 'evidence', title: 'Sources & verification' },
      { id: 'citation', title: 'Citation' },
    ],
    [essay, base, hasArch, field.shelf.length],
  )
  const id = (i: number) => `s${i + 1}`

  return (
    <div className="rp site-modern site-post-page" data-paper={field.slug}>
      <TopBar />
      <article className="markdown book-post">
        <StudyHeading study={field} limitsId={id(base + 2)} />

        {showHero ? (
          <div className="post-hero">
            <PostAnimCanvas key={field.slug} id={field.slug} variant="hero" />
          </div>
        ) : null}

        <ReadingGrid toc={tocItems} slug={field.slug} notes={notes}>
          <div id="introduction" className="post-intro-block">
            <p className="post-lead">
              <RichText text={essay.callout} />
            </p>
            <dl className="post-metrics">
              {field.results.map((r) => (
                <div key={r.label}>
                  <dt>{r.value}</dt>
                  <dd>{r.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <EssaySections essay={essay} sidenotes={registry} />

          {hasArch ? (
            <section id={id(base)} className="post-section">
              <h2>Architecture</h2>
              <ArchDiagram slug={field.slug} />
            </section>
          ) : null}

          {field.shelf.length ? (
            <section id={id(base + 1)} className="post-section">
              <h2>Older versions of the question</h2>
              <p>
                Pilgrimage has been studied by historians, anthropologists and the pilgrims themselves for a long time.
                The books below are the ones the study stands on, or coded directly.
              </p>
              <WorkList ids={field.shelf} />
            </section>
          ) : null}

          <section id={id(base + 2)} className="post-section">
            <h2>What this does not show</h2>
            <p>
              <RichText text={field.notShown} />
            </p>
            <ul>
              {field.limits.map((l) => (
                <li key={l}>
                  <RichText text={l} />
                </li>
              ))}
            </ul>
          </section>

          <section id="evidence" className="post-section post-appendix">
            <h2>Sources &amp; verification</h2>
            <ReceiptVerifier key={field.slug} slug={field.slug} />
            {PI5_VERIFY_TARGET[field.slug] ? (
              <p className="rp-links">
                <a
                  href="#install"
                  onClick={(e) => {
                    e.preventDefault()
                    launchPi5Verify(PI5_VERIFY_TARGET[field.slug])
                  }}
                >
                  Verify live on VM (<code>verify {PI5_VERIFY_TARGET[field.slug]}</code>) ↗
                </a>
              </p>
            ) : null}
            <Sources sources={field.sources} />
            <div id="citation">
              {field.format === 'Paper' && <p>This citation is for Shaan Patel’s reading note. For the paper, use the full author credit in the linked PDF.</p>}
              <CitationBlock slug={field.slug} title={field.format === 'Paper' ? `Reading note: ${field.name}` : field.name} year={field.year} />
            </div>
            <p className="post-back-link">
              <a href="#/research">← All {totalCount} research posts</a>
            </p>
          </section>
        </ReadingGrid>
      </article>
    </div>
  )
}

const PI5_VERIFY_TARGET: Record<string, string> = {
  'arc-membrane': 'arc-membrane',
  'holdout-ledger': 'holdout-ledger',
  formasec: 'formasec',
  'security-alignment-os': 'formasec',
  psychohistory: 'psychohistory',
  'sacred-geography-kailas': 'kailas-corpus',
  'kailas-corpus': 'kailas-corpus',
  'track-b': 'track-b',
}

function launchPi5Verify(target: string) {
  try {
    window.sessionStorage.setItem('spatel_pending_cmd', `verify ${target}`)
  } catch {
    /* ignore storage errors */
  }
  window.location.hash = '#install'
}

/* ============================================================================
   REPOSITORY MONOGRAPH PAGE (#/research/<slug>): Pure nathan.rs/posts style
   ============================================================================ */
function RepoPage({ repo }: { repo: ResearchRepo }) {
  const essay = useMemo(() => getEssay(repo.slug), [repo.slug])
  const lin = lineage[repo.slug]
  const url = repoUrl(repo.repo)
  const restricted = repo.repo === 'patelshaan-lab'
  const totalCount = researchRepos.length + fieldStrands.length
  const { notes, registry } = useMemo(() => collectEssayNotes(essay), [essay])

  const base = essay.sections.length
  const archIdx = base
  const lineIdx = lin ? base + 1 : -1
  const buildIdx = base + 1 + (lin ? 1 : 0)
  const id = (i: number) => `s${i + 1}`

  const tocItems = useMemo(() => {
    const list = [
      { id: 'introduction', title: 'Introduction' },
      ...essay.sections.map((x, i) => ({ id: `s${i + 1}`, title: x.title })),
      { id: `s${archIdx + 1}`, title: 'Architecture' },
    ]
    if (lin) list.push({ id: `s${lineIdx + 1}`, title: 'Older versions' })
    list.push({ id: 'evidence', title: 'Data & reproduction' })
    list.push({ id: `s${buildIdx + 2}`, title: 'What this does not show' })
    list.push({ id: 'sources', title: 'Sources & artifacts' }, { id: 'citation', title: 'Citation' })
    return list
  }, [essay, lin, archIdx, lineIdx, buildIdx])

  return (
    <div className="rp site-modern site-post-page" data-paper={repo.slug}>
      <TopBar />
      <article className="markdown book-post">
        <StudyHeading study={repo} limitsId={id(buildIdx + 1)} />

        <div className="post-hero">
          <PostAnimCanvas key={repo.slug} id={repo.slug} variant="hero" />
        </div>

        <ReadingGrid toc={tocItems} slug={repo.slug} notes={notes}>
          <div id="introduction" className="post-intro-block">
            <p className="post-lead">
              <RichText text={essay.callout} />
            </p>
            {essay.tldr ? (
              <div className="tldr-card">
                <div className="tldr-card__eyebrow">Study overview</div>
                <div className="tldr-card__grid">
                  <div className="tldr-card__item">
                    <strong>Question</strong>
                    <RichText text={essay.tldr.problem} />
                  </div>
                  <div className="tldr-card__item">
                    <strong>Method</strong>
                    <RichText text={essay.tldr.fix} />
                  </div>
                  <div className="tldr-card__item">
                    <strong>Evidence</strong>
                    <RichText text={essay.tldr.proof} />
                  </div>
                  <div className="tldr-card__item">
                    <strong>Limitations</strong>
                    <RichText text={essay.tldr.boundary} />
                  </div>
                </div>
              </div>
            ) : null}
            <dl className="post-metrics">
              {repo.results.slice(0, 4).map((r) => (
                <div key={r.label}>
                  <dt>{r.value}</dt>
                  <dd>{r.label}</dd>
                </div>
              ))}
            </dl>
            {repo.slug === 'theseus-lab' ? <Demo id="netswap" /> : null}
            <ReplayWindow slug={repo.slug} repo={repo.repo} />
          </div>

          <EssaySections essay={essay} sidenotes={registry} />

          <section id={id(archIdx)} className="post-section">
            <h2>Architecture</h2>
            <ArchDiagram slug={repo.slug} />
          </section>

          {lin ? <LineageBlock data={lin} id={id(lineIdx)} /> : null}

          <section id="evidence" className="post-section">
            <h2>Data &amp; reproduction</h2>
            <ReceiptVerifier key={repo.slug} slug={repo.slug} />
            <p>{restricted ? 'The commands below require access to the lab repository. You can check the public extract without it.' : 'To rerun the checks locally, start with the repository setup.'}</p>
            <Install repo={repo} />
            {repo.usage.map((u) => (
              <div key={u.title}>
                <p className="rp-note">
                  <strong>{u.title}.</strong> {u.note}
                </p>
                <CopyBlock command={u.code} />
              </div>
            ))}
            <p className="rp-note">Verify:</p>
            <CopyBlock command={repo.reproduce} />
            {PI5_VERIFY_TARGET[repo.slug] ? (
              <p className="rp-links">
                <a
                  href="#install"
                  onClick={(e) => {
                    e.preventDefault()
                    launchPi5Verify(PI5_VERIFY_TARGET[repo.slug])
                  }}
                >
                  Verify live on VM (<code>verify {PI5_VERIFY_TARGET[repo.slug]}</code>) ↗
                </a>
              </p>
            ) : null}
            {repo.custody ? <p className="rp-note">{repo.custody}</p> : null}
          </section>

          <section id={id(buildIdx + 1)} className="post-section">
            <h2>What this does not show</h2>
            <p>
              <RichText text={repo.notShown} />
            </p>
            <ul>
              {repo.limits.map((l) => (
                <li key={l}>
                  <RichText text={l} />
                </li>
              ))}
            </ul>
          </section>

          <section id="sources" className="post-section post-appendix">
            <h2>Sources &amp; artifacts</h2>
            <Sources sources={essay.sources} />
            <p className="rp-links">
              {repo.docs.filter(d => !d.path.startsWith(repoUrl('patelshaan-lab') + '/') && (!restricted || /^(https?:|\/)/.test(d.path))).map((d) => (
                <a
                  key={d.label}
                  href={
                    d.path.startsWith('http') || d.path.startsWith('/')
                      ? d.path
                      : d.path.startsWith('#')
                        ? `${url}${d.path}`
                        : `${url}/${d.path}`
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {d.label}
                </a>
              ))}
              {!restricted && <a href={url} target="_blank" rel="noreferrer">
                GitHub
              </a>}
            </p>
            <div id="citation"><CitationBlock slug={repo.slug} title={repo.name} /></div>
            <p className="post-back-link">
              <a href="#/research">← All {totalCount} research posts</a>
            </p>
          </section>
        </ReadingGrid>
      </article>
    </div>
  )
}

export default function ResearchRoute({ slug, thread, section }: { slug?: string; thread?: string; section?: string }) {
  useEffect(() => {
    const original = document.title
    const study = entries.find(e => e.study.slug === slug)
    document.title = `${study?.study.name ?? 'Research'} | Shaan Patel`
    return () => {document.title = original}
  }, [slug])
  useEffect(() => {
    if (!slug || !section) return
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(section)
      if (!target) return
      target.tabIndex = -1
      target.focus({preventScroll: true})
      // Let scroll anchoring follow the section as figures above it finish loading.
      target.scrollIntoView({ behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [slug, section])
  return slug ? <ResearchPage slug={slug} /> : <ResearchIndex thread={thread} />
}

export function ResearchPage({ slug }: { slug: string }) {
  const field = getField(slug)
  const repo = researchRepos.find((r) => r.slug === slug)
  if (field) return <FieldPage field={field} />
  if (!repo) return <ResearchIndex />
  return <RepoPage repo={repo} />
}
