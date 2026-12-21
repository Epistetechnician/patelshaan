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
import { CommandPalette } from './components/CommandPalette'
import {
  EvidenceLedgerSection,
  InstrumentsAndChallengesSection,
} from './components/EvidenceLedgerSection'
import { writings } from './lib/writings'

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

/* ---------- Reading progress hairline for monographs ---------- */
function ReadingProgress() {
  const [pct, setPct] = useState(0)
  useEffect(() => {
    let ticking = false
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setPct(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0)
      ticking = false
    }
    const onScroll = () => {
      if (!ticking) {
        ticking = true
        requestAnimationFrame(update)
      }
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])
  return (
    <div className="rp-progress" aria-hidden="true">
      <span style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  )
}

/* ---------- Unified sticky frosted top nav + global Find (Cmd+K) ---------- */
function TopBar() {
  const [light, setLight] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return localStorage.getItem('rp-theme-v2') === 'light'
    } catch {
      return false
    }
  })
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('light-mode', light)
    const themeMeta = document.getElementById('theme-color-meta')
    if (themeMeta) {
      themeMeta.setAttribute('content', light ? '#ffffff' : '#141414')
    }
    try {
      localStorage.setItem('rp-theme-v2', light ? 'light' : 'dark')
    } catch {
      /* storage unavailable */
    }
  }, [light])

  const osUrl = import.meta.env.VITE_OS_URL || 'https://os.shaan4d.xyz'

  return (
    <>
      <header className="site-top-nav">
        <nav className="site-top-nav-inner" aria-label="Primary">
          <a href="#/" className="site-top-nav-brand">
            Shaan Patel
          </a>
          <div className="site-top-nav-links">
            <a href="#/research">Research</a>
            <a href="#writings" className="rp-hide-xs">Writing</a>
            <a href="#frontiers" className="rp-hide-xs">Proofs</a>
            <a href={osUrl} target="_blank" rel="noreferrer" className="rp-hide-sm">
              shaanOS ↗
            </a>
            <a href="https://github.com/Epistetechnician" target="_blank" rel="noreferrer" className="rp-hide-sm">
              GitHub
            </a>
            <button
              type="button"
              className="nav-find-btn"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search site"
              title="Search site (⌘K or /)"
            >
              <span>Find</span>
              <kbd>⌘K</kbd>
            </button>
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
      <CommandPalette
        open={paletteOpen}
        onOpen={() => setPaletteOpen(true)}
        onClose={() => setPaletteOpen(false)}
        onToggleTheme={() => setLight((v) => !v)}
      />
    </>
  )
}

function StudyNeighbors({ slug }: { slug: string }) {
  const ordered = useMemo(() => {
    const idx = entries.findIndex((e) => e.study.slug === slug)
    if (idx === -1) return null
    const prev = entries[(idx - 1 + entries.length) % entries.length]
    const next = entries[(idx + 1) % entries.length]
    return { prev, next }
  }, [slug])
  if (!ordered) return null
  return (
    <nav className="post-neighbors" aria-label="Adjacent research studies">
      <a className="post-neighbor" href={`#/research/${ordered.prev.study.slug}`}>
        <span className="post-neighbor__label">← Previous</span>
        <strong>{ordered.prev.study.name}</strong>
        <small>{topics[ordered.prev.topic]}</small>
      </a>
      <a className="post-neighbor post-neighbor--next" href={`#/research/${ordered.next.study.slug}`}>
        <span className="post-neighbor__label">Next →</span>
        <strong>{ordered.next.study.name}</strong>
        <small>{topics[ordered.next.topic]}</small>
      </a>
    </nav>
  )
}

function essayStats(essay: Essay) {
  let words = essay.callout.split(/\s+/).filter(Boolean).length
  let figures = 0
  for (const s of essay.sections) {
    words += s.title.split(/\s+/).filter(Boolean).length
    for (const p of s.body) words += p.split(/\s+/).filter(Boolean).length
    if (s.aside) words += s.aside.split(/\s+/).filter(Boolean).length
    figures += s.figures?.length ?? 0
  }
  return { words, readMin: Math.max(1, Math.round(words / 220)), sections: essay.sections.length, figures }
}

function StudyTldr({ tldr }: { tldr: NonNullable<Essay['tldr']> }) {
  return (
    <div className="tldr-card">
      <div className="tldr-card__eyebrow">Study overview</div>
      <div className="tldr-card__grid">
        <div className="tldr-card__item">
          <strong>Question</strong>
          <RichText text={tldr.problem} />
        </div>
        <div className="tldr-card__item">
          <strong>Method</strong>
          <RichText text={tldr.fix} />
        </div>
        <div className="tldr-card__item">
          <strong>Evidence</strong>
          <RichText text={tldr.proof} />
        </div>
        <div className="tldr-card__item">
          <strong>Limitations</strong>
          <RichText text={tldr.boundary} />
        </div>
      </div>
    </div>
  )
}

function StudyArtifacts({ study, limitsId }: { study: FieldStrand | ResearchRepo; limitsId: string }) {
  const repo = 'repo' in study ? study : null
  const restricted = repo?.repo === 'patelshaan-lab' || ('restricted' in study && study.restricted)
  const field = 'sources' in study ? study : null
  const items: { kind: string; label: string; meta: string; href: string; external?: boolean; onClick?: () => void }[] = []

  const pdfDoc = repo?.docs.find((d) => d.path.startsWith('/publications/') && d.path.endsWith('.pdf'))
  if (pdfDoc) {
    items.push({ kind: 'Paper PDF', label: pdfDoc.label, meta: 'Download full technical report', href: pdfDoc.path })
  } else if (field?.sources[0]?.url.endsWith('.pdf')) {
    const src = field.sources[0]
    items.push({
      kind: 'Paper PDF',
      label: src.label,
      meta: src.url.startsWith('/') ? 'Self-hosted PDF artifact' : 'External preprint PDF',
      href: src.url,
      external: /^https?:\/\//.test(src.url),
    })
  } else if (repo?.docs.find((d) => d.path.endsWith('/PAPER.md'))) {
    const pm = repo.docs.find((d) => d.path.endsWith('/PAPER.md'))!
    items.push({ kind: 'Paper', label: pm.label, meta: pm.path, href: `${repoUrl(repo.repo)}/${pm.path}`, external: true })
  } else if (field?.primary && !field.primary.url.endsWith('.pdf')) {
    items.push({
      kind: 'Primary',
      label: field.primary.label,
      meta: field.primary.url.replace(/^https?:\/\//, '').slice(0, 44),
      href: field.primary.url,
      external: /^https?:\/\//.test(field.primary.url),
    })
  }

  if (repo && !restricted) {
    items.push({ kind: 'Code', label: `Epistetechnician/${repo.repo}`, meta: 'Public repository & tests', href: repoUrl(repo.repo), external: true })
  } else if (field) {
    const codeSrc = field.sources.find((s) => s.url.includes('github.com/Epistetechnician/') && s !== field.primary && !s.url.endsWith('.md'))
    if (codeSrc) {
      items.push({ kind: 'Code', label: codeSrc.label, meta: codeSrc.url.replace('https://github.com/', ''), href: codeSrc.url, external: true })
    }
  }

  const hasData = Boolean(studyData[study.slug])
  if (hasData) {
    items.push({ kind: 'Evidence', label: 'SHA-256 Receipt & Data', meta: 'Verify locally via WebCrypto', href: `#/research/${study.slug}?section=evidence` })
  } else if (field?.sources.some((s) => s.url.startsWith('/evidence/'))) {
    const ev = field.sources.find((s) => s.url.startsWith('/evidence/'))!
    items.push({ kind: 'Evidence', label: ev.label, meta: ev.url, href: ev.url })
  } else if (field?.sources.some((s) => s.url.includes('huggingface.co/'))) {
    const hf = field.sources.find((s) => s.url.includes('huggingface.co/'))!
    items.push({ kind: 'Dataset', label: hf.label, meta: 'Pinned Hugging Face artifact', href: hf.url, external: true })
  }

  const vmTarget = PI5_VERIFY_TARGET[study.slug]
  if (vmTarget) {
    items.push({
      kind: 'Live Verify',
      label: `verify ${vmTarget}`,
      meta: 'Run replay check in sandbox',
      href: '#install',
      onClick: () => launchPi5Verify(vmTarget),
    })
  } else if (items.length < 4) {
    items.push({ kind: 'Scope', label: 'Limitations & non-claims', meta: 'What this study does not show', href: `#/research/${study.slug}?section=${limitsId}` })
  }

  if (items.length < 4) {
    items.push({ kind: 'Cite', label: 'BibTeX & citation', meta: 'Copy formatted reference', href: `#/research/${study.slug}?section=citation` })
  }

  return (
    <div className="study-artifacts" aria-label="Paper artifacts and resources">
      {items.slice(0, 4).map((it) => (
        <a
          key={`${it.kind}-${it.label}`}
          className="study-artifact"
          href={it.href}
          target={it.external ? '_blank' : undefined}
          rel={it.external ? 'noreferrer' : undefined}
          onClick={
            it.onClick
              ? (e) => {
                  e.preventDefault()
                  it.onClick!()
                }
              : undefined
          }
        >
          <span className="study-artifact__kind">{it.kind}{it.external ? ' ↗' : ''}</span>
          <span className="study-artifact__label">{it.label}</span>
          <span className="study-artifact__meta">{it.meta}</span>
        </a>
      ))}
    </div>
  )
}

function StudyHeading({ study, limitsId, essay }: { study: FieldStrand | ResearchRepo; limitsId: string; essay: Essay }) {
  const [copiedLink, setCopiedLink] = useState(false)
  const brief = summaries[study.slug]
  const repo = 'repo' in study ? study : null
  const restricted = repo?.repo === 'patelshaan-lab' || ('restricted' in study && study.restricted)
  const primary = 'primary' in study && study.primary
  const question = brief?.question ?? study.question
  const boundary = brief?.limit ?? study.notShown
  const topicKey = study.category ?? 'humanities'
  const hasData = Boolean(studyData[study.slug])
  const stats = useMemo(() => essayStats(essay), [essay])
  const statusLabel = hasData
    ? 'SHA-256 verified extract'
    : restricted
      ? 'Restricted code'
      : 'format' in study && study.format
        ? study.format
        : 'Open repository'
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/#/research/${study.slug}`)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }
  return (
    <header className="post-masthead">
      <div className="post-crumb">
        <a href="#/research">← Research</a>
        <span aria-hidden="true">/</span>
        <span>{topics[topicKey]}</span>
        {hasData && <span className="rp-verified-pill">SHA-256 Verified</span>}
      </div>
      <div className="post-byline">
        <span title={'dateNote' in study ? study.dateNote : undefined}>
          {'format' in study && study.format === 'Paper' ? study.people : 'Shaan Patel'}
          {formatDateRange(study.startedAt, study.updatedAt, 'year' in study ? study.year : undefined)
            ? ` · ${formatDateRange(study.startedAt, study.updatedAt, 'year' in study ? study.year : undefined)}`
            : ''}
        </span>
        {'format' in study && study.format && <span>{study.format}</span>}
      </div>
      <h1>{study.name}</h1>
      <p className="post-question"><RichText text={question} /></p>
      <div className="study-brief">
        <p><span>Finding</span><RichText text={brief?.finding ?? study.tagline} /></p>
        <p><span>Scope</span><RichText text={boundary} /></p>
      </div>
      <div className="study-meta-strip">
        <span><strong>{stats.readMin} min</strong> read</span>
        <span><strong>{stats.sections}</strong> sections</span>
        {stats.figures > 0 && <span><strong>{stats.figures}</strong> {stats.figures === 1 ? 'figure' : 'figures'}</span>}
        <span>Status: <strong>{statusLabel}</strong></span>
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
          {hasData ? 'Data & verification' : 'Sources'} ↓
        </a>
        <a href={`#/research/${study.slug}?section=citation`}>Cite ↓</a>
        <button type="button" className="study-copy-btn" onClick={copyLink}>
          {copiedLink ? 'Link copied' : 'Copy link'}
        </button>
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
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function dateSortKey(raw?: string): string {
  if (!raw) return '0000-00-00'
  const m = raw.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/)
  if (!m) return '0000-00-00'
  return `${m[1]}-${m[2] ?? '00'}-${m[3] ?? '00'}`
}

function formatDateShort(raw?: string): string {
  if (!raw) return ''
  const m = raw.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/)
  if (!m) return raw
  const [, y, mo, d] = m
  if (!mo) return y
  const label = MONTHS[Number(mo) - 1] ?? mo
  return d ? `${label} ${Number(d)}, ${y}` : `${label} ${y}`
}

function formatDateRange(start?: string, end?: string, fallbackYear?: string): string {
  const s = start ?? fallbackYear ?? ''
  const e = end ?? ''
  if (!s) return ''
  if (!e || e === s) return formatDateShort(s)
  const sm = s.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/)
  const em = e.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/)
  if (sm && em) {
    const [sy, smo, sd] = [sm[1], sm[2], sm[3]]
    const [ey, emo, ed] = [em[1], em[2], em[3]]
    if (sy === ey && smo && emo && sd && ed) {
      if (smo === emo) return `${MONTHS[Number(smo) - 1]} ${Number(sd)}–${Number(ed)}, ${sy}`
      return `${MONTHS[Number(smo) - 1]} ${Number(sd)}–${MONTHS[Number(emo) - 1]} ${Number(ed)}, ${sy}`
    }
    if (sy === ey && !smo && !emo) return sy
  }
  return `${formatDateShort(s)}–${formatDateShort(e)}`
}

const entries = [...researchRepos, ...fieldStrands]
  .map((study) => {
    const topic = study.category ?? 'humanities'
    const year = ('year' in study && study.year) || study.startedAt?.slice(0, 4) || '2026'
    const startedAt = study.startedAt ?? year
    const updatedAt = study.updatedAt ?? startedAt
    const dateNote = study.dateNote
    const startKey = dateSortKey(startedAt)
    const endKey = dateSortKey(updatedAt)
    const dateLabel = formatDateRange(startedAt, updatedAt, year)
    const brief = summaries[study.slug]
    const text = [study.name, study.slug, study.question, study.headline, study.tagline,
      brief?.question, brief?.finding, brief?.limit, study.notShown, studyData[study.slug]?.label,
      ...study.results.flatMap(r => [r.value, r.label]), topics[topic], year, startedAt, updatedAt, dateLabel,
      'format' in study ? study.format : '', 'people' in study ? study.people : ''].join(' ').toLowerCase()
    return { study, topic, text, year, startedAt, updatedAt, dateNote, startKey, endKey, dateLabel }
  })
  .sort((a, b) => b.startKey.localeCompare(a.startKey) || b.endKey.localeCompare(a.endKey) || a.study.name.localeCompare(b.study.name))

const econHub = 'https://github.com/Epistetechnician/EconHub/blob/gh-pages'
const earlierResearch = [
  { year: '2024', title: 'Environmental Economics Research Thesis', url: 'https://epistetechnician.github.io/EconHub/econtheses.html',
    note: 'Research design and data preparation for the India project.' },
  { year: '2022', title: 'Environmental Economics in India', url: `${econHub}/Econ_Final_Project.pdf`,
    note: 'Course project on air pollution, water quality and infant mortality.' },
  { year: '2022', title: 'Kenya: Population, Health and Environment', url: `${econHub}/KenyaIR3.pdf`,
    note: 'Research Report 3, with Henrique Mittlestat.' },
]

const topicShort: Record<keyof typeof topics, string> = {
  evaluation: 'Evaluation',
  interpretability: 'Interpretability',
  security: 'Security & PQC',
  humanities: 'Humanities',
  economics: 'Economics',
}

const spotlightSlugs = [
  'platos-key',
  'arc-membrane',
  'holdout-ledger',
  'zk-maverick-stack',
  'mech-interp-unified',
  'sacred-geography-kailas',
]

function readResearchParams() {
  const hash = window.location.hash
  const qIdx = hash.indexOf('?')
  return new URLSearchParams(qIdx >= 0 ? hash.slice(qIdx + 1) : '')
}

type SortMode = 'started' | 'oldest' | 'latest' | 'title' | 'verified'

function normalizeSortMode(raw: string | null | undefined): SortMode {
  if (raw === 'started' || raw === 'oldest' || raw === 'latest' || raw === 'title' || raw === 'verified') return raw
  return 'started'
}

export function ResearchIndex({ thread, section }: { thread?: string; section?: string }) {
  const [query, setQuery] = useState<string>(() => readResearchParams().get('q') ?? history.state?.researchQuery ?? '')
  const [topic, setTopic] = useState<string>(() => readResearchParams().get('topic') ?? history.state?.researchTopic ?? '')
  const [dataOnly, setDataOnly] = useState<boolean>(() => {
    const p = readResearchParams().get('data')
    return p === '1' ? true : p === '0' ? false : Boolean(history.state?.researchData)
  })
  const [sortBy, setSortBy] = useState<SortMode>(() => {
    const p = readResearchParams().get('sort')
    if (p) return normalizeSortMode(p)
    return normalizeSortMode(history.state?.researchSort)
  })
  const [viewMode, setViewMode] = useState<'list' | 'grid'>(() => {
    const p = readResearchParams().get('view')
    if (p === 'list' || p === 'grid') return p
    return history.state?.researchView ?? 'list'
  })
  useEffect(() => {
    const params = readResearchParams()
    if (query) params.set('q', query)
    else params.delete('q')
    if (topic) params.set('topic', topic)
    else params.delete('topic')
    if (dataOnly) params.set('data', '1')
    else params.delete('data')
    if (sortBy !== 'started') params.set('sort', sortBy)
    else params.delete('sort')
    if (viewMode !== 'list') params.set('view', viewMode)
    else params.delete('view')
    const qs = params.toString()
    const nextHash = `#/research${qs ? `?${qs}` : ''}`
    history.replaceState(
      {
        ...history.state,
        researchQuery: query,
        researchTopic: topic,
        researchData: dataOnly,
        researchSort: sortBy,
        researchView: viewMode,
      },
      '',
      nextHash,
    )
  }, [query, topic, dataOnly, sortBy, viewMode])
  const [showCommonplace, setShowCommonplace] = useState(Boolean(thread) || section === 'commonplace')

  useEffect(() => {
    if (thread) {
      window.requestAnimationFrame(() => document.getElementById(`thread-${thread}`)?.scrollIntoView())
      return
    }
    if (section) {
      window.requestAnimationFrame(() => document.getElementById(section)?.scrollIntoView({ behavior: 'instant' }))
    }
  }, [thread, section])

  const verifiedCount = useMemo(
    () => entries.filter((e) => Boolean(studyData[e.study.slug])).length,
    [],
  )
  const spotlight = useMemo(
    () =>
      spotlightSlugs
        .flatMap((slug) => entries.filter((e) => e.study.slug === slug))
        .sort((a, b) => b.startKey.localeCompare(a.startKey) || b.endKey.localeCompare(a.endKey)),
    [],
  )

  const q = query.trim().toLowerCase()
  const filtered = Boolean(q || topic || dataOnly)
  const words = useMemo(() => (q ? q.split(/\s+/) : []), [q])
  const results = useMemo(() => {
    const base = entries.filter(
      (e) =>
        (!topic || e.topic === topic) &&
        (!dataOnly || Boolean(studyData[e.study.slug])) &&
        words.every((word) => e.text.includes(word)),
    )
    return [...base].sort((a, b) => {
      if (sortBy === 'title') return a.study.name.localeCompare(b.study.name)
      if (sortBy === 'oldest') {
        return a.startKey.localeCompare(b.startKey) || a.endKey.localeCompare(b.endKey) || a.study.name.localeCompare(b.study.name)
      }
      if (sortBy === 'latest') {
        return b.endKey.localeCompare(a.endKey) || b.startKey.localeCompare(a.startKey) || a.study.name.localeCompare(b.study.name)
      }
      if (sortBy === 'verified') {
        const av = studyData[a.study.slug] ? 0 : 1
        const bv = studyData[b.study.slug] ? 0 : 1
        if (av !== bv) return av - bv
      }
      return b.startKey.localeCompare(a.startKey) || b.endKey.localeCompare(a.endKey) || a.study.name.localeCompare(b.study.name)
    })
  }, [topic, dataOnly, words, sortBy])

  const earlier = earlierResearch.filter(
    (item) =>
      !dataOnly &&
      (!topic || topic === 'economics') &&
      words.every((word) =>
        `earlier research economics ${item.year} ${item.title} ${item.note}`.toLowerCase().includes(word),
      ),
  )
  const count = results.length + earlier.length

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
              <span className="rp-eyebrow">Research Archive · Shaan Patel</span>
              <h1>Research</h1>
              <p className="home-intro">
                Empirical studies, formal kernels, and negative results across evaluation integrity,
                self-compiling agents, mechanistic interpretability, post-quantum security, and
                computational humanities. Every positive claim ships beside its scope ceiling and raw receipts.
              </p>
              <dl className="rp-stats" aria-label="Archive statistics">
                <div><dt>Studies</dt><dd>{entries.length}</dd></div>
                <div><dt>SHA-256 Verified</dt><dd>{verifiedCount}</dd></div>
                <div><dt>Essays</dt><dd>{writings.length}</dd></div>
                <div><dt>Threads</dt><dd>{threads.length}</dd></div>
              </dl>
              <nav className="rp-jumps" aria-label="Page sections">
                <a href="#featured" onClick={(e) => { e.preventDefault(); document.getElementById('featured')?.scrollIntoView({ behavior: 'smooth' }) }}><span>01</span> Featured</a>
                <a href="#writing" onClick={(e) => { e.preventDefault(); document.getElementById('writing')?.scrollIntoView({ behavior: 'smooth' }) }}><span>02</span> Full Index</a>
                <a href="#instruments" onClick={(e) => { e.preventDefault(); document.getElementById('instruments')?.scrollIntoView({ behavior: 'smooth' }) }}><span>03</span> Instruments</a>
                <a href="#challenges" onClick={(e) => { e.preventDefault(); document.getElementById('challenges')?.scrollIntoView({ behavior: 'smooth' }) }}><span>04</span> Challenges</a>
                <a href="#changelog" onClick={(e) => { e.preventDefault(); document.getElementById('changelog')?.scrollIntoView({ behavior: 'smooth' }) }}><span>05</span> Changelog</a>
                <a href="#commonplace" onClick={(e) => { e.preventDefault(); setShowCommonplace(true); document.getElementById('commonplace')?.scrollIntoView({ behavior: 'smooth' }) }}><span>06</span> Commonplace</a>
              </nav>
            </header>

            {!filtered && (
              <section className="rp-section" id="featured" aria-label="Featured research">
                <div className="rp-section-head">
                  <h2>Featured Monographs</h2>
                  <span>Flagship evidence strands</span>
                </div>
                <div className="rp-featured-grid">
                  {spotlight.map(({ study, topic: tKey, dateLabel, dateNote }) => {
                    const brief = summaries[study.slug]
                    const hasData = Boolean(studyData[study.slug])
                    return (
                      <a
                        key={study.slug}
                        className="rp-feature-card"
                        href={`#/research/${study.slug}`}
                      >
                        <div className="rp-feature-card__meta">
                          <span>{topicShort[tKey]}</span>
                          <span title={dateNote}>{dateLabel}</span>
                        </div>
                        <h3>{study.name}</h3>
                        <p>{brief?.finding ?? study.tagline}</p>
                        <div className="rp-feature-card__foot">
                          <span className="rp-feature-card__read">Read study →</span>
                          {hasData && <span className="rp-verified-pill">Data ✓</span>}
                        </div>
                      </a>
                    )
                  })}
                </div>
              </section>
            )}

            <section className="rp-section site-writing-index" id="writing" aria-label="All research index">
              <div className="rp-section-head">
                <h2>{filtered ? 'Filtered Results' : 'Complete Index'}</h2>
                <span role="status">
                  {count} {count === 1 ? 'entry' : 'entries'} · real start–end dates
                </span>
              </div>

              <div className="rp-controls" role="search">
                <div className="rp-controls__top">
                  <input
                    type="search"
                    className="writing-search-input"
                    placeholder="Filter by title, method, model, or claim..."
                    aria-label="Search research posts"
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <div className="rp-controls__right">
                    <select
                      aria-label="Sort research"
                      className="rp-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(normalizeSortMode(e.target.value))}
                    >
                      <option value="started">Started (newest)</option>
                      <option value="oldest">Started (oldest)</option>
                      <option value="latest">Last active</option>
                      <option value="verified">Verified first</option>
                      <option value="title">Title A–Z</option>
                    </select>
                    <div className="rp-view-toggle" role="group" aria-label="View layout">
                      <button
                        type="button"
                        aria-pressed={viewMode === 'list'}
                        className={viewMode === 'list' ? 'is-active' : ''}
                        onClick={() => setViewMode('list')}
                      >
                        List
                      </button>
                      <button
                        type="button"
                        aria-pressed={viewMode === 'grid'}
                        className={viewMode === 'grid' ? 'is-active' : ''}
                        onClick={() => setViewMode('grid')}
                      >
                        Grid
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rp-chips" role="tablist" aria-label="Filter by research area">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={topic === ''}
                    className={`rp-chip${topic === '' ? ' is-active' : ''}`}
                    onClick={() => setTopic('')}
                  >
                    All <span>{entries.length}</span>
                  </button>
                  {(Object.keys(topics) as (keyof typeof topics)[]).map((key) => {
                    const areaCount = entries.filter((e) => e.topic === key).length
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={topic === key}
                        className={`rp-chip${topic === key ? ' is-active' : ''}`}
                        onClick={() => setTopic(topic === key ? '' : key)}
                      >
                        {topicShort[key]} <span>{areaCount}</span>
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    aria-pressed={dataOnly}
                    className={`rp-chip rp-chip--data${dataOnly ? ' is-active' : ''}`}
                    onClick={() => setDataOnly((v) => !v)}
                  >
                    SHA-256 Data <span>{verifiedCount}</span>
                  </button>
                  {filtered && (
                    <button
                      type="button"
                      className="rp-chip rp-chip--clear"
                      onClick={() => {
                        setQuery('')
                        setTopic('')
                        setDataOnly(false)
                      }}
                    >
                      Clear ×
                    </button>
                  )}
                </div>
              </div>

              {results.length === 0 && earlier.length === 0 ? (
                <div className="rp-empty">
                  <p>No matching studies for those filters.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setTopic('')
                      setDataOnly(false)
                    }}
                  >
                    Reset all filters
                  </button>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="rp-card-grid">
                  {results.map(({ study, topic: tKey, dateLabel, dateNote }) => {
                    const brief = summaries[study.slug]
                    const hasData = Boolean(studyData[study.slug])
                    return (
                      <a key={study.slug} className="rp-grid-card" href={`#/research/${study.slug}`}>
                        <div className="rp-grid-card__top">
                          <span title={dateNote}>{dateLabel}</span>
                          <span>{topicShort[tKey]}</span>
                        </div>
                        <h3>{study.name}</h3>
                        <p>{brief?.finding ?? study.tagline}</p>
                        <div className="rp-grid-card__foot">
                          {'format' in study && study.format ? <span>{study.format}</span> : <span>Study</span>}
                          {hasData && <span className="rp-verified-pill">Data ✓</span>}
                        </div>
                      </a>
                    )
                  })}
                </div>
              ) : (
                <ul className="rp-ledger">
                  {results.map(({ study, topic: tKey, startedAt, updatedAt, dateNote }) => {
                    const brief = summaries[study.slug]
                    const hasData = Boolean(studyData[study.slug])
                    return (
                      <li key={study.slug} className="rp-ledger-row">
                        <span className="rp-ledger-year" title={dateNote}>
                          <span>{startedAt}</span>
                          {updatedAt !== startedAt && <span className="rp-ledger-end">→ {updatedAt}</span>}
                        </span>
                        <div className="rp-ledger-main">
                          <a className="rp-ledger-title" href={`#/research/${study.slug}`}>
                            {study.name}
                          </a>
                          <p className="rp-ledger-summary">{brief?.finding ?? study.tagline}</p>
                        </div>
                        <span className="rp-ledger-topic">{topicShort[tKey]}</span>
                        <div className="rp-ledger-action">
                          {hasData ? (
                            <a
                              className="rp-verified-link"
                              aria-label={`Check data for ${study.name}`}
                              href={`#/research/${study.slug}?section=evidence`}
                            >
                              Data ✓
                            </a>
                          ) : (
                            <span className="rp-ledger-fmt">
                              {'format' in study && study.format ? study.format : 'Note'}
                            </span>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}

              {earlier.length > 0 && (
                <section className="rp-earlier">
                  <h3>Earlier Research</h3>
                  <ul className="rp-ledger">
                    {earlier.map(({ year, title, note, url }) => (
                      <li key={url} className="rp-ledger-row">
                        <span className="rp-ledger-year">{year}</span>
                        <div className="rp-ledger-main">
                          <a className="rp-ledger-title" href={url} target="_blank" rel="noreferrer">
                            {title} ↗
                          </a>
                          <p className="rp-ledger-summary">{note}</p>
                        </div>
                        <span className="rp-ledger-topic">Economics</span>
                        <div className="rp-ledger-action">
                          <span className="rp-ledger-fmt">Archive</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </section>

            <InstrumentsAndChallengesSection />
            <EvidenceLedgerSection />

            <footer className="site-index-footer" id="commonplace">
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
      <ReadingProgress />
      <TopBar />
      <article className="markdown book-post">
        <StudyHeading study={field} limitsId={id(base + 2)} essay={essay} />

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
            {essay.tldr ? <StudyTldr tldr={essay.tldr} /> : null}
            <StudyArtifacts study={field} limitsId={id(base + 2)} />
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
            <StudyNeighbors slug={field.slug} />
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
      <ReadingProgress />
      <TopBar />
      <article className="markdown book-post">
        <StudyHeading study={repo} limitsId={id(buildIdx + 1)} essay={essay} />

        <div className="post-hero">
          <PostAnimCanvas key={repo.slug} id={repo.slug} variant="hero" />
        </div>

        <ReadingGrid toc={tocItems} slug={repo.slug} notes={notes}>
          <div id="introduction" className="post-intro-block">
            <p className="post-lead">
              <RichText text={essay.callout} />
            </p>
            {essay.tldr ? <StudyTldr tldr={essay.tldr} /> : null}
            <StudyArtifacts study={repo} limitsId={id(buildIdx + 1)} />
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
            <StudyNeighbors slug={repo.slug} />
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
  return slug ? <ResearchPage slug={slug} /> : <ResearchIndex thread={thread} section={section} />
}

export function ResearchPage({ slug }: { slug: string }) {
  const field = getField(slug)
  const repo = researchRepos.find((r) => r.slug === slug)
  if (field) return <FieldPage field={field} />
  if (!repo) return <ResearchIndex />
  return <RepoPage repo={repo} />
}
