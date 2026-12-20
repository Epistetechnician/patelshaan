import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArchDiagram } from '../ArchDiagram'
import { archs } from '../arch'
import { fieldStrands, getField } from '../field'
import { essayNotes, threadById } from '../humanities'
import { researchRepos } from '../research'
import {
  formatWritingCitation,
  getWritingBySlug,
  loadWritingHtml,
  writings,
  type WritingEntry,
} from '../lib/writings'
import { WorkList } from './WorkList'
import './WritingReader.css'

const inquiryName = (slug: string) =>
  researchRepos.find((r) => r.slug === slug)?.name ??
  getField(slug)?.name ??
  fieldStrands.find((f) => f.slug === slug)?.name ??
  slug

type TocItem = {
  id: string
  title: string
  level: 2 | 3
}

function slugifyHeading(text: string, used: Map<string, number>): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 56) || 'section'
  const count = used.get(base) ?? 0
  used.set(base, count + 1)
  return count === 0 ? base : `${base}-${count + 1}`
}

function prepareArticleHtml(rawHtml: string): { html: string; toc: TocItem[] } {
  if (!rawHtml) return { html: '', toc: [] }
  const doc = new DOMParser().parseFromString(`<div id="root">${rawHtml}</div>`, 'text/html')
  const container = doc.getElementById('root')
  if (!container) return { html: rawHtml, toc: [] }

  const used = new Map<string, number>()
  const toc: TocItem[] = []
  container.querySelectorAll('h2, h3').forEach((heading) => {
    const label = heading.textContent?.replace(/\s+/g, ' ').trim() ?? ''
    if (!label) return
    const id = heading.id || slugifyHeading(label, used)
    heading.id = id
    heading.classList.add('wr-heading')
    const anchor = doc.createElement('a')
    anchor.className = 'wr-anchor'
    anchor.href = `#${id}`
    anchor.dataset.anchorId = id
    anchor.setAttribute('aria-label', `Copy link to section ${label}`)
    anchor.textContent = '#'
    heading.appendChild(anchor)
    toc.push({ id, title: label, level: heading.tagName === 'H3' ? 3 : 2 })
  })

  return { html: container.innerHTML, toc }
}

function EssayNotesBlock({
  slug,
  onOpenWiki,
  onCloseModal,
}: {
  slug: string
  onOpenWiki?: (id: string) => void
  onCloseModal?: () => void
}) {
  const notes = essayNotes[slug]
  if (!notes) return null
  return (
    <footer className="reader-after">
      <h3>Beside this essay</h3>
      <p className="reader-chips">
        {notes.threads.map((t) =>
          onOpenWiki ? (
            <button
              key={t}
              type="button"
              className="reader-chip-btn"
              onClick={() => {
                onCloseModal?.()
                onOpenWiki(t)
              }}
            >
              [[{threadById(t).title}]]
            </button>
          ) : (
            <a key={t} className="reader-chip-btn" href={`#/research?t=${t}`}>
              [[{threadById(t).title}]]
            </a>
          ),
        )}
      </p>
      {notes.inquiries?.length ? (
        <>
          <h4>Related research</h4>
          <ul>
            {notes.inquiries.map((s) => (
              <li key={s}>
                <a href={`#/research/${s}`}>{inquiryName(s)}</a>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <h4>Further reading</h4>
      <WorkList ids={notes.reading} />
    </footer>
  )
}

export function WritingReader({
  writing,
  mode,
  initialSection,
  onClose,
  onOpenWiki,
  onSelectWriting,
}: {
  writing: WritingEntry
  mode: 'modal' | 'page'
  initialSection?: string
  onClose?: () => void
  onOpenWiki?: (id: string) => void
  onSelectWriting: (writing: WritingEntry) => void
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const scrollRef = useRef<HTMLElement | null>(null)
  const proseRef = useRef<HTMLDivElement | null>(null)

  const [loadedHtml, setLoadedHtml] = useState<{ slug: string; html: string; toc: TocItem[] } | null>(null)
  const [progress, setProgress] = useState(0)
  const [activeId, setActiveId] = useState('')
  const [copiedState, setCopiedState] = useState<'link' | 'cite' | 'anchor' | null>(null)

  const isLoading = loadedHtml?.slug !== writing.slug
  const prepared = useMemo(
    () => (loadedHtml?.slug === writing.slug ? loadedHtml : { slug: writing.slug, html: '', toc: [] }),
    [loadedHtml, writing.slug],
  )

  const neighbors = useMemo(() => {
    const idx = writings.findIndex((w) => w.slug === writing.slug)
    if (idx === -1) return null
    return {
      prev: writings[(idx - 1 + writings.length) % writings.length],
      next: writings[(idx + 1) % writings.length],
    }
  }, [writing.slug])

  useEffect(() => {
    let alive = true
    loadWritingHtml(writing.slug).then((raw) => {
      if (!alive) return
      const next = prepareArticleHtml(raw)
      setLoadedHtml({ slug: writing.slug, ...next })
      setActiveId(next.toc[0]?.id ?? '')
    })
    return () => {
      alive = false
    }
  }, [writing.slug])

  useEffect(() => {
    const previous = document.title
    document.title = `${writing.title} | Shaan Patel`
    return () => {
      document.title = previous
    }
  }, [writing.title])

  useEffect(() => {
    if (mode === 'modal') {
      scrollRef.current?.scrollTo({ top: 0 })
    } else if (!initialSection) {
      window.scrollTo({ top: 0 })
    }
    const raf = window.requestAnimationFrame(() => setProgress(0))
    return () => window.cancelAnimationFrame(raf)
  }, [writing.slug, mode, initialSection])

  useEffect(() => {
    if (!initialSection || isLoading) return
    const target = proseRef.current?.querySelector<HTMLElement>(`#${CSS.escape(initialSection)}`)
    if (target) {
      window.requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant', block: 'start' }))
    }
  }, [initialSection, isLoading])

  useEffect(() => {
    if (mode !== 'modal') return
    closeBtnRef.current?.focus({ preventScroll: true })
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleEscape)
    }
  }, [mode, onClose])

  useEffect(() => {
    const scroller = mode === 'modal' ? scrollRef.current : null
    let ticking = false

    const update = () => {
      if (mode === 'modal' && scroller) {
        const max = Math.max(1, scroller.scrollHeight - scroller.clientHeight)
        setProgress(Math.min(100, Math.max(0, (scroller.scrollTop / max) * 100)))
        if (prepared.toc.length && proseRef.current) {
          const trigger = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.28
          let current = prepared.toc[0].id
          for (const item of prepared.toc) {
            const el = proseRef.current.querySelector<HTMLElement>(`#${CSS.escape(item.id)}`)
            if (el && el.getBoundingClientRect().top <= trigger) current = item.id
          }
          setActiveId(current)
        }
      } else {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        setProgress(Math.min(100, Math.max(0, (window.scrollY / max) * 100)))
        if (prepared.toc.length && proseRef.current) {
          const trigger = window.innerHeight * 0.3
          let current = prepared.toc[0].id
          for (const item of prepared.toc) {
            const el = proseRef.current.querySelector<HTMLElement>(`#${CSS.escape(item.id)}`)
            if (el && el.getBoundingClientRect().top <= trigger) current = item.id
          }
          setActiveId(current)
        }
      }
      ticking = false
    }

    const onScroll = () => {
      if (!ticking) {
        ticking = true
        window.requestAnimationFrame(update)
      }
    }

    const target: EventTarget = scroller ?? window
    target.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    update()
    return () => {
      target.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [mode, prepared.toc, isLoading])

  const flashCopied = useCallback((kind: 'link' | 'cite' | 'anchor') => {
    setCopiedState(kind)
    window.setTimeout(() => {
      setCopiedState((curr) => (curr === kind ? null : curr))
    }, 1600)
  }, [])

  const copySectionUrl = useCallback(
    async (sectionId?: string) => {
      const url = sectionId
        ? `${window.location.origin}/#/writing/${writing.slug}?s=${encodeURIComponent(sectionId)}`
        : `${window.location.origin}/#/writing/${writing.slug}`
      try {
        await navigator.clipboard.writeText(url)
        flashCopied(sectionId ? 'anchor' : 'link')
      } catch {
        /* clipboard unavailable */
      }
    },
    [writing.slug, flashCopied],
  )

  const handleCopyCitation = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(formatWritingCitation(writing))
      flashCopied('cite')
    } catch {
      /* clipboard unavailable */
    }
  }, [writing, flashCopied])

  const handleProseClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const target = event.target instanceof Element ? event.target.closest('a.wr-anchor') : null
      if (!target) return
      event.preventDefault()
      const anchorId = target.getAttribute('data-anchor-id')
      if (!anchorId) return
      const heading = proseRef.current?.querySelector<HTMLElement>(`#${CSS.escape(anchorId)}`)
      heading?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setActiveId(anchorId)
      if (mode === 'page') {
        window.history.replaceState(null, '', `#/writing/${writing.slug}?s=${encodeURIComponent(anchorId)}`)
      }
      void copySectionUrl(anchorId)
    },
    [copySectionUrl, mode, writing.slug],
  )

  const jumpToSection = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
      event.preventDefault()
      const el = proseRef.current?.querySelector<HTMLElement>(`#${CSS.escape(sectionId)}`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setActiveId(sectionId)
      if (mode === 'page') {
        window.history.replaceState(null, '', `#/writing/${writing.slug}?s=${encodeURIComponent(sectionId)}`)
      }
    },
    [mode, writing.slug],
  )

  const articleContent = (
    <>
      <div className="wr-progress" aria-hidden="true">
        <div className="wr-progress__bar" style={{ transform: `scaleX(${progress / 100})` }} />
      </div>

      <div className={mode === 'page' ? 'wr-layout wr-layout--page' : 'wr-layout'}>
        <div className="wr-main">
          <header className="reader-modal__header wr-header">
            <p className="reader-modal__eyebrow">{writing.meta}</p>
            {mode === 'page' ? (
              <h1 id={`writing-title-${writing.slug}`}>{writing.title}</h1>
            ) : (
              <h2 id={`writing-title-${writing.slug}`}>{writing.title}</h2>
            )}
            <p className="reader-modal__lede">{writing.summary}</p>
            <div className="wr-meta-row">
              <time dateTime={writing.sortKey}>{writing.date}</time>
              <span>{writing.readMin} min read</span>
              <span>Updated {writing.updated}</span>
              <a
                href={`#/writing/${writing.slug}`}
                className="wr-permalink"
                onClick={(e) => {
                  e.preventDefault()
                  void copySectionUrl()
                }}
              >
                {copiedState === 'anchor' ? 'Section link copied' : copiedState === 'link' ? 'Essay link copied' : 'Permalink'}
              </a>
            </div>
          </header>

          {prepared.toc.length >= 2 && (
            <details className="wr-toc-mobile">
              <summary>Sections ({prepared.toc.length})</summary>
              <nav aria-label="Essay sections">
                {prepared.toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`wr-toc-link${item.level === 3 ? ' is-sub' : ''}${activeId === item.id ? ' is-active' : ''}`}
                    onClick={(e) => jumpToSection(e, item.id)}
                  >
                    {item.title}
                  </a>
                ))}
              </nav>
            </details>
          )}

          {isLoading ? (
            <div className="wr-skeleton" aria-busy="true" aria-label="Loading essay">
              <span />
              <span />
              <span />
              <span className="is-short" />
            </div>
          ) : (
            <div
              ref={proseRef}
              className="reader-modal__prose wr-prose"
              onClick={handleProseClick}
              dangerouslySetInnerHTML={{ __html: prepared.html }}
            />
          )}

          {archs[writing.slug] ? <ArchDiagram slug={writing.slug} /> : null}
          <EssayNotesBlock
            slug={writing.slug}
            onOpenWiki={onOpenWiki}
            onCloseModal={mode === 'modal' ? onClose : undefined}
          />

          <section className="wr-cite" aria-label="Cite this essay">
            <div className="wr-cite__head">
              <span>Cite this essay</span>
              <button type="button" className="reader-modal__copy" onClick={handleCopyCitation}>
                {copiedState === 'cite' ? 'Copied BibTeX' : 'Copy BibTeX'}
              </button>
            </div>
            <pre><code>{formatWritingCitation(writing)}</code></pre>
          </section>

          {neighbors ? (
            <nav className="reader-modal__neighbors" aria-label="Adjacent essays">
              <button
                type="button"
                className="reader-modal__neighbor"
                onClick={() => onSelectWriting(neighbors.prev)}
              >
                <span>← Previous</span>
                <strong>{neighbors.prev.title}</strong>
              </button>
              <button
                type="button"
                className="reader-modal__neighbor reader-modal__neighbor--next"
                onClick={() => onSelectWriting(neighbors.next)}
              >
                <span>Next →</span>
                <strong>{neighbors.next.title}</strong>
              </button>
            </nav>
          ) : null}
        </div>

        {prepared.toc.length >= 2 && (
          <aside className="wr-rail" aria-label="On this page">
            <p className="wr-rail__label">On this page</p>
            <nav>
              {prepared.toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`wr-toc-link${item.level === 3 ? ' is-sub' : ''}${activeId === item.id ? ' is-active' : ''}`}
                  onClick={(e) => jumpToSection(e, item.id)}
                >
                  {item.title}
                </a>
              ))}
            </nav>
            <div className="wr-rail__pct" aria-hidden="true">
              {Math.round(progress)}% read
            </div>
          </aside>
        )}
      </div>
    </>
  )

  if (mode === 'page') {
    return (
      <div className="wr-page">
        <header className="wr-topbar">
          <a href="#writings" className="wr-topbar__back">
            ← Archive
          </a>
          <div className="wr-topbar__actions">
            <span className="reader-modal__meta-top">
              <time dateTime={writing.sortKey}>{writing.date}</time> · {writing.readMin} min
            </span>
            <button type="button" className="reader-modal__copy" onClick={() => void copySectionUrl()}>
              {copiedState === 'link' ? 'Copied' : 'Copy link'}
            </button>
            <button type="button" className="reader-modal__copy" onClick={() => window.print()}>
              Print
            </button>
            <a href="#/research" className="reader-modal__copy wr-topbar__link">
              Research
            </a>
          </div>
        </header>
        <article className="wr-page__article">{articleContent}</article>
      </div>
    )
  }

  return (
    <div
      className="reader-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`writing-title-${writing.slug}`}
      onClick={onClose}
    >
      <div className="reader-modal__backdrop" />

      <div className="reader-modal__sheet reader-modal__sheet--wide" onClick={(event) => event.stopPropagation()}>
        <div className="reader-modal__bar">
          <button
            ref={closeBtnRef}
            type="button"
            className="reader-modal__back"
            onClick={onClose}
            aria-label={`Close ${writing.title}`}
          >
            ← Back to archive
          </button>
          <div className="reader-modal__bar-actions">
            <span className="reader-modal__meta-top">
              <time dateTime={writing.sortKey}>{writing.date}</time> · {writing.readMin} min
            </span>
            <button type="button" className="reader-modal__copy" onClick={() => void copySectionUrl()}>
              {copiedState === 'link' ? 'Copied' : 'Copy link'}
            </button>
            <button type="button" className="reader-modal__copy wr-hide-sm" onClick={() => window.print()}>
              Print
            </button>
            <a href={`#/writing/${writing.slug}`} className="reader-modal__copy wr-hide-sm">
              Full page ↗
            </a>
          </div>
        </div>

        <article ref={scrollRef} className="reader-modal__body wr-modal-body">
          {articleContent}
        </article>
      </div>
    </div>
  )
}

export default function StandaloneWritingPage({
  slug,
  section,
}: {
  slug: string
  section?: string
}) {
  const writing = getWritingBySlug(slug)

  if (!writing) {
    return (
      <div className="wr-page">
        <header className="wr-topbar">
          <a href="#writings" className="wr-topbar__back">← Archive</a>
          <a href="#/research" className="reader-modal__copy wr-topbar__link">Research</a>
        </header>
        <main className="wr-missing">
          <h1>Essay not found</h1>
          <p>No essay matched <code>{slug}</code>.</p>
          <a href="#writings">Return to the writing index →</a>
        </main>
      </div>
    )
  }

  return (
    <WritingReader
      writing={writing}
      mode="page"
      initialSection={section}
      onSelectWriting={(next) => {
        window.location.hash = `#/writing/${next.slug}`
      }}
    />
  )
}
