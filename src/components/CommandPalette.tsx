import { useEffect, useMemo, useRef, useState } from 'react'
import { fieldStrands } from '../field'
import { threads } from '../humanities'
import { writings } from '../lib/writings'
import { researchRepos } from '../research'
import studyDataJson from '../studyData.json'
import './CommandPalette.css'

type StudyDatum = { label: string }
const studyData = studyDataJson as Record<string, StudyDatum>

type Kind = 'all' | 'research' | 'writing' | 'thread' | 'action'

type PaletteItem = {
  id: string
  kind: Exclude<Kind, 'all'>
  title: string
  subtitle: string
  meta: string
  badge?: string
  keywords: string
  run: () => void
}

const TOPIC_LABELS: Record<string, string> = {
  evaluation: 'Evaluation',
  interpretability: 'Interpretability',
  security: 'Security & PQC',
  humanities: 'Humanities',
  economics: 'Economics',
}

function isEditable(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

function navigateToHash(hash: string) {
  window.location.hash = hash
}

export function CommandPalette({
  open,
  onOpen,
  onClose,
  onToggleTheme,
  onOpenWriting,
  onOpenWiki,
}: {
  open: boolean
  onOpen: () => void
  onClose: () => void
  onToggleTheme?: () => void
  onOpenWriting?: (slug: string) => void
  onOpenWiki?: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<Kind>('all')
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (open) {
          onClose()
        } else {
          onOpen()
        }
        return
      }
      if (!open && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditable(e.target)) {
        e.preventDefault()
        onOpen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpen, onClose])

  useEffect(() => {
    if (!open) return
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = prevOverflow
      prevFocusRef.current?.focus({ preventScroll: true })
    }
  }, [open])

  const items = useMemo<PaletteItem[]>(() => {
    const goHash = (hash: string) => {
      onClose()
      navigateToHash(hash)
    }

    const researchItems: PaletteItem[] = [...researchRepos, ...fieldStrands].map((s) => {
      const cat = TOPIC_LABELS[s.category ?? 'humanities'] ?? 'Research'
      const year = 'year' in s && s.year ? s.year : '2026'
      const hasData = Boolean(studyData[s.slug])
      return {
        id: `research:${s.slug}`,
        kind: 'research',
        title: s.name,
        subtitle: s.question,
        meta: `${cat} · ${year}`,
        badge: hasData ? 'Data' : undefined,
        keywords: `${s.name} ${s.slug} ${s.question} ${s.headline} ${s.tagline} ${cat} ${year} ${hasData ? 'sha256 verified receipt data' : ''}`.toLowerCase(),
        run: () => goHash(`#/research/${s.slug}`),
      }
    })

    const writingItems: PaletteItem[] = writings.map((w) => ({
      id: `writing:${w.slug}`,
      kind: 'writing',
      title: w.title,
      subtitle: w.summary,
      meta: `${w.date} · ${w.readMin} min`,
      badge: w.featured ? 'Featured' : undefined,
      keywords: `${w.title} ${w.slug} ${w.meta} ${w.date} ${w.summary} ${w.category} essay writing`.toLowerCase(),
      run: () => {
        onClose()
        if (onOpenWriting) {
          onOpenWriting(w.slug)
        } else {
          navigateToHash(`#/writing/${w.slug}`)
        }
      },
    }))

    const threadItems: PaletteItem[] = threads.map((t) => ({
      id: `thread:${t.id}`,
      kind: 'thread',
      title: t.title,
      subtitle: t.question,
      meta: 'Commonplace thread',
      keywords: `${t.title} ${t.id} ${t.question} commonplace reading thread`.toLowerCase(),
      run: () => goHash(`#/research?t=${t.id}`),
    }))

    const osUrl = import.meta.env.VITE_OS_URL || 'https://os.shaan4d.xyz'
    const actionItems: PaletteItem[] = [
      {
        id: 'action:research',
        kind: 'action',
        title: 'Open Research Index',
        subtitle: 'All monographs, field strands, sortable ledger & interactive lab',
        meta: '#/research',
        keywords: 'research index monographs studies catalog papers',
        run: () => goHash('#/research'),
      },
      {
        id: 'action:changelog',
        kind: 'action',
        title: 'Open Evidence Changelog & Retractions',
        subtitle: '3-seed verifications, 1-seed demotions & audit withdrawals',
        meta: '#/research?section=changelog',
        keywords: 'changelog retractions revisions status ledger demoted sha256 evidence',
        run: () => goHash('#/research?section=changelog'),
      },
      {
        id: 'action:challenges',
        kind: 'action',
        title: 'Open Falsification Challenges',
        subtitle: 'Exact baselines to beat & replay commands',
        meta: '#/research?section=challenges',
        keywords: 'challenges open problems falsify benchmark baseline replay',
        run: () => goHash('#/research?section=challenges'),
      },
      {
        id: 'action:rss',
        kind: 'action',
        title: 'Subscribe via RSS (feed.xml)',
        subtitle: 'Essays, monographs & evidence changelog feed',
        meta: 'XML ↗',
        keywords: 'rss feed atom xml subscribe sitemap llms',
        run: () => {
          onClose()
          window.open('/feed.xml', '_blank', 'noopener,noreferrer')
        },
      },
      {
        id: 'action:nulls',
        kind: 'action',
        title: 'Jump to Verified Proofs & Honest Nulls',
        subtitle: 'Strongest GPU, Lean 4, TDX & PQC results beside negative results',
        meta: '#frontiers',
        keywords: 'proofs honest nulls negative results verification pqc arc holdout',
        run: () => goHash('#frontiers'),
      },
      {
        id: 'action:terminal',
        kind: 'action',
        title: 'Open Live Terminal (spatel)',
        subtitle: 'Read-only sandboxed VM, verification commands & Ether Portals',
        meta: '#install',
        keywords: 'terminal cli spatel vm ether portals verify',
        run: () => goHash('#install'),
      },
      {
        id: 'action:manifest',
        kind: 'action',
        title: 'Open SHA-256 Data Manifest',
        subtitle: 'Inspect cryptographic hashes for all indexed datasets',
        meta: 'JSON ↗',
        keywords: 'manifest sha256 data hashes json verify receipt',
        run: () => {
          onClose()
          window.open('/viz-data/viz-manifest.json', '_blank', 'noopener,noreferrer')
        },
      },
      {
        id: 'action:os',
        kind: 'action',
        title: 'Launch shaanOS',
        subtitle: 'Full browser Linux environment & living archive',
        meta: 'os.shaan4d.xyz ↗',
        keywords: 'shaanos os linux browser desktop',
        run: () => {
          onClose()
          window.open(osUrl, '_blank', 'noopener,noreferrer')
        },
      },
    ]

    if (onOpenWiki) {
      actionItems.splice(1, 0, {
        id: 'action:wiki',
        kind: 'action',
        title: 'Open [[Wiki]] Knowledge Graph',
        subtitle: 'Explore linked concepts, research strands & backlinks',
        meta: 'Graph',
        keywords: 'wiki knowledge graph backlinks notes',
        run: () => {
          onClose()
          onOpenWiki('graph')
        },
      })
    }

    if (onToggleTheme) {
      actionItems.push({
        id: 'action:theme',
        kind: 'action',
        title: 'Toggle Light / Dark Theme',
        subtitle: 'Switch between charcoal dark paper and warm light paper',
        meta: 'Theme',
        keywords: 'theme dark light mode paper toggle appearance',
        run: () => {
          onToggleTheme()
          onClose()
        },
      })
    }

    return [...actionItems, ...researchItems, ...writingItems, ...threadItems]
  }, [onClose, onOpenWriting, onOpenWiki, onToggleTheme])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const words = q ? q.split(/\s+/) : []
    const scoped = kind === 'all' ? items : items.filter((i) => i.kind === kind)
    if (!words.length) {
      if (kind === 'all') {
        const actions = scoped.filter((i) => i.kind === 'action').slice(0, 5)
        const studies = scoped.filter((i) => i.kind === 'research').slice(0, 6)
        const essays = scoped.filter((i) => i.kind === 'writing').slice(0, 5)
        return [...actions, ...studies, ...essays]
      }
      return scoped
    }
    return scoped
      .filter((i) => words.every((w) => i.keywords.includes(w) || i.title.toLowerCase().includes(w)))
      .slice(0, 32)
  }, [items, kind, query])

  const clampedIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1))

  useEffect(() => {
    if (!open) return
    const activeEl = listRef.current?.children[clampedIdx] as HTMLElement | undefined
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [clampedIdx, open])

  if (!open) return null

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === 'Enter' && filtered[clampedIdx]) {
      e.preventDefault()
      filtered[clampedIdx].run()
    }
  }

  const tabs: { id: Kind; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: items.length },
    { id: 'research', label: 'Research', count: items.filter((i) => i.kind === 'research').length },
    { id: 'writing', label: 'Writing', count: items.filter((i) => i.kind === 'writing').length },
    { id: 'thread', label: 'Threads', count: items.filter((i) => i.kind === 'thread').length },
    { id: 'action', label: 'Actions', count: items.filter((i) => i.kind === 'action').length },
  ]

  return (
    <div
      className="cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search site"
      onClick={onClose}
      onKeyDown={onKeyDown}
    >
      <div className="cmdk-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cmdk-head">
          <span className="cmdk-icon" aria-hidden="true">/</span>
          <input
            ref={inputRef}
            type="search"
            className="cmdk-input"
            placeholder="Search research, essays, receipts, actions..."
            aria-label="Search research, essays, receipts, and actions"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIdx(0)
            }}
          />
          <button type="button" className="cmdk-esc" onClick={onClose} aria-label="Close search">
            Esc
          </button>
        </div>

        <div className="cmdk-tabs" role="tablist" aria-label="Result categories">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={kind === t.id}
              className={`cmdk-tab${kind === t.id ? ' is-active' : ''}`}
              onClick={() => {
                setKind(t.id)
                setActiveIdx(0)
              }}
            >
              {t.label} <span>{t.count}</span>
            </button>
          ))}
        </div>

        <ul ref={listRef} className="cmdk-list" role="listbox" aria-label="Search results">
          {filtered.length === 0 ? (
            <li className="cmdk-empty">No matching results. Try a broader term or switch category.</li>
          ) : (
            filtered.map((item, idx) => (
              <li
                key={item.id}
                role="option"
                aria-selected={idx === clampedIdx}
                className={`cmdk-item${idx === clampedIdx ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => item.run()}
              >
                <div className="cmdk-item__main">
                  <div className="cmdk-item__title-row">
                    <span className={`cmdk-kind cmdk-kind--${item.kind}`}>
                      {item.kind === 'research' ? 'Study' : item.kind === 'writing' ? 'Essay' : item.kind === 'thread' ? 'Note' : 'Go'}
                    </span>
                    <strong className="cmdk-item__title">{item.title}</strong>
                    {item.badge ? <span className="cmdk-badge">{item.badge}</span> : null}
                  </div>
                  <span className="cmdk-item__sub">{item.subtitle}</span>
                </div>
                <span className="cmdk-item__meta">{item.meta}</span>
              </li>
            ))
          )}
        </ul>

        <div className="cmdk-foot" aria-hidden="true">
          <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>esc</kbd> close</span>
          <span className="cmdk-foot__right">Shaan Patel · Index</span>
        </div>
      </div>
    </div>
  )
}
