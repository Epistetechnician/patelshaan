import { useEffect, useMemo, useRef, useState } from 'react'
import { RichText } from './components/RichText'
import { kailas } from './field'
import {
  essayNotes,
  threadById,
  threads,
  works,
  type ThreadId,
} from './humanities'
import { lineage } from './lineage'
import { repoUrl, researchRepos } from './research'

export type WikiResolvedNode = {
  id: string
  kind: 'inquiry' | 'concept' | 'thread' | 'work'
  eyebrow: string
  title: string
  badge?: string
  subtitle: string
  body: string[]
  stats?: { value: string; label: string }[]
  ceiling?: string
  relatedIds: { id: string; label: string; kind: string }[]
  essaySlug?: string
  monographHref?: string
  externalHref?: string
  externalLabel?: string
  embedDispatchId?: string
}

type ConceptSpec = {
  id: string
  eyebrow: string
  title: string
  badge: string
  subtitle: string
  body: string[]
  stats: { value: string; label: string }[]
  ceiling: string
  relatedIds: string[]
  essaySlug?: string
  monographHref?: string
  externalHref?: string
  externalLabel?: string
  embedDispatchId?: string
}

const CONCEPT_NODES: Record<string, ConceptSpec> = {
  'evidence-bounded': {
    id: 'evidence-bounded',
    eyebrow: 'Position Paper · Research Spine',
    title: 'Evidence-Bounded Intelligence',
    badge: 'Thesis',
    subtitle:
      'Why operational authority over self-improving and autonomous AI systems must scale with adversarial verification receipts, never raw capability scores.',
    body: [
      'Across safety grading, learned module replacement, and self-improvement loops, single evaluators routinely disagree (15.4% vs 53.6% on identical model outputs) or miss high-order sensitivity drift (0.89 Jacobian error at 0.11 value error).',
      'An evidence-bounded architecture separates untrusted proposers from small formal/attested kernels, prices every holdout query in bits, and keeps null results and self-caught confounds in the permanent ledger.',
    ],
    stats: [
      { value: '15.4% vs 53.6%', label: 'Grader disagreement on identical outputs' },
      { value: '0 / 59,200', label: 'Holdout certificate violations under attack' },
      { value: '0 / 552', label: 'Hostile actions admitted by FormaSec kernel' },
    ],
    ceiling:
      'Establishes verifiable admission gates on bounded kernels, single-host TDX, and ≤8B open-weight models; does not claim solved open-world alignment.',
    relatedIds: ['holdout-ledger', 'formasec', 'failure', 'power', 'measure', 'feynman'],
    essaySlug: 'evidence-bounded-intelligence',
    monographHref: '#/research',
  },
  statebook: {
    id: 'statebook',
    eyebrow: 'Architecture & Live Receipt · Socio-Economics',
    title: 'Statebook: Coherence & Finality Clocks',
    badge: '72-pp Spec + Live Receipt',
    subtitle:
      'Normalizing federated contract terms into StateKeys, seven non-compensating completeness checks, and separated finality clocks before treating cross-venue positions as coherent.',
    body: [
      'Cross-venue markets routinely treat economically distinct claims as fungible collateral while conflating execution speed with legal or oracle settlement finality.',
      'A live read-only receipt across 13 Polymarket negRisk/cumulative events and 188 contracts surfaces a 6.30% max partition residual (3.90% gross Dutch-book gap prior to fees, 0.00% cumulative calendar inversion, 5.04 bps weighted half-spread) signed under SHA-256 + HMAC.',
    ],
    stats: [
      { value: '188 contracts', label: 'Live Polymarket partition audit (13 events)' },
      { value: '6.30%', label: 'Observed cross-outcome partition residual' },
      { value: '5.04 bps', label: 'Liquidity-weighted half-spread' },
    ],
    ceiling:
      'Read-only coherence and accounting specification; does not execute trades, custody collateral, or settle funds (historical cross-venue settlement logs remain next).',
    relatedIds: ['commons', 'trust', 'measure', 'hyperintel', 'ostrom', 'poovey'],
    essaySlug: 'statebooks-convergence-with-coherence',
    externalHref: '/publications/statebook-whitepaper.pdf',
    externalLabel: 'Whitepaper PDF ↗',
    embedDispatchId: 'statebook-coherence',
  },
  'ecdsa-fail': {
    id: 'ecdsa-fail',
    eyebrow: 'Publication · arXiv:2609.09582',
    title: 'ECDSA.fail: Reversible Quantum Point Addition',
    badge: '−86.1% Q × T',
    subtitle:
      'Evaluator-verified open autoresearch loop optimizing reversible secp256k1 elliptic-curve point-addition circuits inside Shor’s algorithm.',
    body: [
      'Every candidate circuit transformation must pass exact arithmetic equivalence, ancilla uncomputation, and phase-cleanliness gates before admission onto the public Pareto frontier.',
      'Reduced the width × T-count metric by 86.1% relative to published baselines (reaching 1.496B Q × T at paper cutoff and 1.259B post-cutoff).',
    ],
    stats: [
      { value: '−86.1%', label: 'Q × T reduction over baseline circuits' },
      { value: '1.259B', label: 'Post-cutoff verified Q × T frontier' },
      { value: '100%', label: 'Exactness & uncomputation gate enforcement' },
    ],
    ceiling:
      'Coherent windowed figures reflect per-call sensitivity models rather than full-Shor end-to-end fault-tolerant physical qubit estimates.',
    relatedIds: ['composed-zk-benchmark-os', 'holdout-ledger', 'measure', 'lakatos'],
    essaySlug: 'zero-knowledge-mpc-and-post-quantum-security',
    externalHref: 'https://arxiv.org/abs/2609.09582',
    externalLabel: 'Read arXiv:2609.09582 ↗',
    embedDispatchId: 'ecdsa-fail',
  },
  inspirations: {
    id: 'inspirations',
    eyebrow: 'Commonplace Graph · Intellectual Lineage',
    title: 'Inspirations & Commonplace Shelf',
    badge: 'Ribbonfarm + Shelf',
    subtitle:
      'The thinkers, essays, and canonical books behind the research — from Venkatesh Rao’s Ribbonfarm and psychohistory to the philosophy of identity, measurement, and commons.',
    body: [
      'Venkatesh Rao’s Ribbonfarm (and its psychohistory arc) is a recurring structural lens here: legibility vs. reality, tempo, and how institutions drift into legible mediocrity. We even turned that reading into a continual-learning experiment — training exact QR Null-Space deltas for Qwen/Qwen3-4B across 1,117 Ribbonfarm essays and cross-domain transfer pairs (30.4× lower WikiText KL than unprojected SFT, OOS PPL 20.29 → 16.71).',
      'Beside Ribbonfarm sits the commonplace shelf below: Plutarch, Hobbes, and Parfit on identity under replacement; Quine, Borges, and Luria on meaning and forgetting; Arendt, Ostrom, Poovey, Lakatos, and Feynman on promises, commons, accounting, and epistemic humility. Click any thread or reading below to traverse the full graph.',
    ],
    stats: [
      { value: '1,117 essays', label: 'Ribbonfarm corpus (QR-NS continual learning)' },
      { value: '30.4× lower KL', label: 'WikiText-50 drift vs unprojected SFT (Qwen3-4B)' },
      { value: `${Object.keys(works).length} works`, label: 'Canonical shelf entries linked to inquiries' },
    ],
    ceiling:
      'Only learned QR Null-Space weight deltas and eval manifests are published on Hugging Face; raw Ribbonfarm essays remain private.',
    relatedIds: [
      ...threads.map((t) => t.id),
      'evidence-bounded',
      'statebook',
      'parfit',
      'borges',
      'arendt',
      'ostrom',
      'feynman',
      'lakatos',
    ],
    externalHref: 'https://huggingface.co/Episte/ribbonfarm-qwen3-4b-qr-ns',
    externalLabel: 'Ribbonfarm QR-NS on Hugging Face ↗',
  },
}

const DISPATCH_EMBED_BY_SLUG: Record<string, string> = {
  'holdout-ledger': 'holdout-ledger',
  formasec: 'formasec-saos',
  'security-alignment-os': 'formasec-saos',
  caduceus: 'playbox-caduceus',
  playbox: 'playbox-caduceus',
  'mech-interp-unified': 'mech-interp-audit',
  'temporal-grid-safety': 'temporal-grid',
  'composed-zk-benchmark-os': 'composed-zk',
  'sacred-geography-kailas': 'kailas-corpus',
  'hsi-lab': 'temporal-grid',
  hyperintel: 'hyperintel-provenance',
}

function getNodeShortLabel(id: string): string {
  if (id === 'graph') return 'Wiki Graph'
  if (CONCEPT_NODES[id]) {
    const shortMap: Record<string, string> = {
      'evidence-bounded': 'Evidence-Bounded AI',
      statebook: 'Statebook',
      'ecdsa-fail': 'ECDSA.fail',
      inspirations: 'Inspirations',
    }
    return shortMap[id] ?? CONCEPT_NODES[id].title
  }
  const repo = researchRepos.find((r) => r.slug === id)
  if (repo) return repo.name
  if (id === kailas.slug) return 'Mount Kailash Study'
  const thread = threads.find((t) => t.id === id)
  if (thread) return thread.title
  const work = works[id]
  if (work) return `${work.by.split('&')[0].split(',')[0].trim()} (${work.year})`
  return id
}

function getNodeKindLabel(id: string): string {
  if (CONCEPT_NODES[id]) return 'Primitive'
  if (researchRepos.some((r) => r.slug === id)) return 'Inquiry'
  if (id === kailas.slug) return 'Field Study'
  if (threads.some((t) => t.id === id)) return 'Thread'
  if (works[id]) return 'Reading'
  return 'Node'
}

function resolveWikiNode(id: string): WikiResolvedNode | null {
  const concept = CONCEPT_NODES[id]
  if (concept) {
    return {
      id: concept.id,
      kind: 'concept',
      eyebrow: concept.eyebrow,
      title: concept.title,
      badge: concept.badge,
      subtitle: concept.subtitle,
      body: concept.body,
      stats: concept.stats,
      ceiling: concept.ceiling,
      relatedIds: concept.relatedIds.map((rid) => ({
        id: rid,
        label: getNodeShortLabel(rid),
        kind: getNodeKindLabel(rid),
      })),
      essaySlug: concept.essaySlug,
      monographHref: concept.monographHref,
      externalHref: concept.externalHref,
      externalLabel: concept.externalLabel,
      embedDispatchId: concept.embedDispatchId,
    }
  }

  if (id === kailas.slug) {
    const rel = [...kailas.threads, ...kailas.shelf.slice(0, 5)]
    return {
      id: kailas.slug,
      kind: 'inquiry',
      eyebrow: 'Computational Humanities · Open Corpus',
      title: kailas.name,
      badge: '2,626 Passages',
      subtitle: kailas.question,
      body: [kailas.headline],
      stats: kailas.results.slice(0, 3),
      ceiling: kailas.notShown,
      relatedIds: rel.map((rid) => ({
        id: rid,
        label: getNodeShortLabel(rid),
        kind: getNodeKindLabel(rid),
      })),
      essaySlug: 'approaching-breakthroughs-across-systems',
      monographHref: `#/research/${kailas.slug}`,
      externalHref: '/viz-data/kailas-two-clock.json',
      externalLabel: 'Verified dataset (JSON) ↗',
      embedDispatchId: 'kailas-corpus',
    }
  }

  const repo = researchRepos.find((r) => r.slug === id)
  if (repo) {
    const lin = lineage[repo.slug]
    const relIds: string[] = [
      ...(lin?.threads ?? []),
      ...(lin?.shelf.slice(0, 4) ?? []),
    ]
    const matchingEssay = Object.entries(essayNotes).find(([, note]) =>
      note.inquiries?.includes(repo.slug),
    )?.[0]

    return {
      id: repo.slug,
      kind: 'inquiry',
      eyebrow: `Research Inquiry · ${repo.category}`,
      title: repo.name,
      badge: repo.results[0]?.value,
      subtitle: repo.question,
      body: [repo.headline],
      stats: repo.results.slice(0, 3),
      ceiling: repo.notShown,
      relatedIds: relIds.map((rid) => ({
        id: rid,
        label: getNodeShortLabel(rid),
        kind: getNodeKindLabel(rid),
      })),
      essaySlug: matchingEssay,
      monographHref: `#/research/${repo.slug}`,
      externalHref: repoUrl(repo.repo),
      externalLabel: 'GitHub Repository ↗',
      embedDispatchId: DISPATCH_EMBED_BY_SLUG[repo.slug],
    }
  }

  const thread = threads.find((t) => t.id === (id as ThreadId))
  if (thread) {
    const relIds = [...thread.inquiries, ...thread.works.slice(0, 5)]
    const matchingEssay = Object.entries(essayNotes).find(([, note]) =>
      note.threads.includes(thread.id),
    )?.[0]
    return {
      id: thread.id,
      kind: 'thread',
      eyebrow: 'Commonplace Thread · Cross-Disciplinary Question',
      title: thread.title,
      badge: `${thread.inquiries.length} inquiries`,
      subtitle: thread.question,
      body: thread.essay,
      relatedIds: relIds.map((rid) => ({
        id: rid,
        label: getNodeShortLabel(rid),
        kind: getNodeKindLabel(rid),
      })),
      essaySlug: matchingEssay,
      monographHref: `#/research?t=${thread.id}`,
    }
  }

  const work = works[id]
  if (work) {
    const citingThreads = threads
      .filter((t) => t.works.includes(work.id))
      .map((t) => t.id)
    const citingInquiries = Object.entries(lineage)
      .filter(([, l]) => l.shelf.includes(work.id))
      .map(([slug]) => slug)
    const citingEssay = Object.entries(essayNotes).find(([, note]) =>
      note.reading.includes(work.id),
    )?.[0]
    const relIds = [...citingThreads, ...citingInquiries.slice(0, 4)]

    return {
      id: work.id,
      kind: 'work',
      eyebrow: `Canonical Shelf · ${work.year}`,
      title: `${work.by}: ${work.title}`,
      badge: work.year,
      subtitle: 'Why this work sits in the portfolio’s intellectual lineage:',
      body: [
        work.note,
        citingThreads.length
          ? `Connects directly to ${citingThreads.map((tid) => threadById(tid).title).join(', ')}.`
          : 'Referenced across verification and epistemic-humility notes.',
      ],
      relatedIds: relIds.map((rid) => ({
        id: rid,
        label: getNodeShortLabel(rid),
        kind: getNodeKindLabel(rid),
      })),
      essaySlug: citingEssay,
      monographHref: citingThreads[0] ? `#/research?t=${citingThreads[0]}` : '#/research',
      externalHref: work.url,
      externalLabel: work.url ? 'DOI / Source ↗' : undefined,
    }
  }

  return null
}

export function WikiChip({
  id,
  label,
  onOpen,
  className = '',
}: {
  id: string
  label?: string
  onOpen: (id: string) => void
  className?: string
}) {
  const text = label ?? getNodeShortLabel(id)
  return (
    <button
      type="button"
      className={`wiki-chip${className ? ` ${className}` : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        onOpen(id)
      }}
      title={`Inspect [[${text}]] in knowledge graph`}
    >
      <span className="wiki-chip__br" aria-hidden="true">
        [[
      </span>
      <span className="wiki-chip__label">{text}</span>
      <span className="wiki-chip__br" aria-hidden="true">
        ]]
      </span>
    </button>
  )
}

type GraphKind = 'concept' | 'inquiry' | 'thread' | 'work'

type GraphNodeItem = {
  id: string
  label: string
  title: string
  kind: GraphKind
  kindLabel: string
  badge?: string
  subtitle: string
  degree: number
  x: number
  y: number
}

type GraphEdge = {
  source: string
  target: string
}

const KIND_ORDER: GraphKind[] = ['concept', 'inquiry', 'thread', 'work']

const KIND_META: Record<GraphKind, { heading: string; color: string; short: string }> = {
  concept: { heading: 'Primitives & Spines', color: '#f59e0b', short: 'Primitives' },
  inquiry: { heading: 'Research Inquiries', color: '#38bdf8', short: 'Inquiries' },
  thread: { heading: 'Commonplace Threads', color: '#a78bfa', short: 'Threads' },
  work: { heading: 'Canonical Readings', color: '#34d399', short: 'Readings' },
}

function buildWikiGraph(): { nodes: GraphNodeItem[]; edges: GraphEdge[] } {
  const allIds: string[] = [
    ...Object.keys(CONCEPT_NODES),
    ...researchRepos.map((r) => r.slug),
    kailas.slug,
    ...threads.map((t) => t.id),
    ...Object.keys(works),
  ]

  const uniqueIds = Array.from(new Set(allIds))
  const resolvedMap = new Map<string, WikiResolvedNode>()
  for (const id of uniqueIds) {
    const r = resolveWikiNode(id)
    if (r) resolvedMap.set(id, r)
  }

  const edgeSet = new Set<string>()
  const edges: GraphEdge[] = []
  const degreeMap = new Map<string, number>()

  for (const [id, r] of resolvedMap.entries()) {
    for (const rel of r.relatedIds) {
      if (!resolvedMap.has(rel.id) || rel.id === id) continue
      const key = id < rel.id ? `${id}::${rel.id}` : `${rel.id}::${id}`
      if (edgeSet.has(key)) continue
      edgeSet.add(key)
      edges.push({ source: id, target: rel.id })
      degreeMap.set(id, (degreeMap.get(id) ?? 0) + 1)
      degreeMap.set(rel.id, (degreeMap.get(rel.id) ?? 0) + 1)
    }
  }

  // Deterministic Obsidian-style concentric + spring-relaxed layout
  const W = 760
  const H = 430
  const cx = W / 2
  const cy = H / 2
  const byKind: Record<GraphKind, string[]> = { concept: [], inquiry: [], thread: [], work: [] }
  for (const [id, r] of resolvedMap.entries()) {
    byKind[r.kind].push(id)
  }
  for (const k of KIND_ORDER) {
    byKind[k].sort((a, b) => getNodeShortLabel(a).localeCompare(getNodeShortLabel(b)))
  }

  const pos = new Map<string, { x: number; y: number }>()
  const rings: Record<GraphKind, { rx: number; ry: number; offset: number }> = {
    concept: { rx: 95, ry: 55, offset: -0.4 },
    thread: { rx: 185, ry: 112, offset: 0.25 },
    inquiry: { rx: 265, ry: 152, offset: 0.6 },
    work: { rx: 335, ry: 188, offset: 0.1 },
  }

  for (const k of KIND_ORDER) {
    const list = byKind[k]
    const ring = rings[k]
    list.forEach((id, i) => {
      const angle = (i / Math.max(1, list.length)) * Math.PI * 2 + ring.offset
      pos.set(id, {
        x: cx + Math.cos(angle) * ring.rx,
        y: cy + Math.sin(angle) * ring.ry,
      })
    })
  }

  // Light deterministic force relaxation (24 steps)
  const nodeIds = Array.from(resolvedMap.keys())
  for (let step = 0; step < 24; step++) {
    const disp = new Map<string, { dx: number; dy: number }>()
    for (const id of nodeIds) disp.set(id, { dx: 0, dy: 0 })

    for (let i = 0; i < nodeIds.length; i++) {
      const a = nodeIds[i]
      const pa = pos.get(a)!
      for (let j = i + 1; j < nodeIds.length; j++) {
        const b = nodeIds[j]
        const pb = pos.get(b)!
        const vx = pa.x - pb.x
        const vy = pa.y - pb.y
        const d2 = vx * vx + vy * vy + 16
        const d = Math.sqrt(d2)
        const f = 520 / d2
        const fx = (vx / d) * f
        const fy = (vy / d) * f
        disp.get(a)!.dx += fx
        disp.get(a)!.dy += fy
        disp.get(b)!.dx -= fx
        disp.get(b)!.dy -= fy
      }
    }

    for (const e of edges) {
      const pa = pos.get(e.source)!
      const pb = pos.get(e.target)!
      const vx = pb.x - pa.x
      const vy = pb.y - pa.y
      const d = Math.sqrt(vx * vx + vy * vy) + 1
      const f = (d - 95) * 0.018
      const fx = (vx / d) * f
      const fy = (vy / d) * f
      disp.get(e.source)!.dx += fx
      disp.get(e.source)!.dy += fy
      disp.get(e.target)!.dx -= fx
      disp.get(e.target)!.dy -= fy
    }

    for (const id of nodeIds) {
      const p = pos.get(id)!
      const d = disp.get(id)!
      // Gentle pull toward center so nothing drifts off-canvas
      d.dx += (cx - p.x) * 0.008
      d.dy += (cy - p.y) * 0.012
      p.x = Math.max(38, Math.min(W - 38, p.x + Math.max(-14, Math.min(14, d.dx))))
      p.y = Math.max(28, Math.min(H - 28, p.y + Math.max(-14, Math.min(14, d.dy))))
    }
  }

  const nodes: GraphNodeItem[] = nodeIds.map((id) => {
    const r = resolvedMap.get(id)!
    const p = pos.get(id)!
    return {
      id,
      label: getNodeShortLabel(id),
      title: r.title,
      kind: r.kind,
      kindLabel: getNodeKindLabel(id),
      badge: r.badge,
      subtitle: r.subtitle,
      degree: degreeMap.get(id) ?? 0,
      x: p.x,
      y: p.y,
    }
  })

  return { nodes, edges }
}

function WikiGraphOverview({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { nodes, edges } = useMemo(() => buildWikiGraph(), [])
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [kindFilter, setKindFilter] = useState<GraphKind | 'all'>('all')
  const [query, setQuery] = useState('')

  const neighborSet = useMemo(() => {
    if (!hoveredId) return null
    const set = new Set<string>([hoveredId])
    for (const e of edges) {
      if (e.source === hoveredId) set.add(e.target)
      else if (e.target === hoveredId) set.add(e.source)
    }
    return set
  }, [hoveredId, edges])

  const nodeById = useMemo(() => {
    const m = new Map<string, GraphNodeItem>()
    for (const n of nodes) m.set(n.id, n)
    return m
  }, [nodes])

  const q = query.trim().toLowerCase()
  const filteredNodes = useMemo(
    () =>
      nodes.filter((n) => {
        if (kindFilter !== 'all' && n.kind !== kindFilter) return false
        if (!q) return true
        return (
          n.label.toLowerCase().includes(q) ||
          n.title.toLowerCase().includes(q) ||
          n.subtitle.toLowerCase().includes(q)
        )
      }),
    [nodes, kindFilter, q],
  )

  const visibleIdSet = useMemo(() => new Set(filteredNodes.map((n) => n.id)), [filteredNodes])
  const hoveredNode = hoveredId ? nodeById.get(hoveredId) ?? null : null

  const grouped = useMemo(() => {
    return KIND_ORDER.map((kind) => ({
      kind,
      meta: KIND_META[kind],
      items: filteredNodes
        .filter((n) => n.kind === kind)
        .sort((a, b) => a.title.localeCompare(b.title)),
    })).filter((g) => g.items.length > 0)
  }, [filteredNodes])

  return (
    <div className="wiki-drawer__body wiki-graph-overview">
      <header className="wiki-drawer__head">
        <div className="wiki-drawer__kicker-row">
          <p className="wiki-drawer__eyebrow">Knowledge Graph · Obsidian View</p>
          <span className="wiki-drawer__badge">
            {nodes.length} nodes · {edges.length} links
          </span>
        </div>
        <h2 id="wiki-drawer-title">Commonplace &amp; Research Wiki</h2>
        <p className="wiki-drawer__subtitle">
          Hover any node to trace its neighborhood, or click to open its full note. Every primitive, inquiry, thread, and reading is indexed below.
        </p>
      </header>

      <div className="wiki-graph-controls">
        <div className="wiki-graph-filters" role="tablist" aria-label="Filter wiki nodes">
          <button
            type="button"
            className={`wiki-graph-filter${kindFilter === 'all' ? ' is-active' : ''}`}
            onClick={() => setKindFilter('all')}
          >
            All ({nodes.length})
          </button>
          {KIND_ORDER.map((k) => {
            const count = nodes.filter((n) => n.kind === k).length
            return (
              <button
                key={k}
                type="button"
                className={`wiki-graph-filter${kindFilter === k ? ' is-active' : ''}`}
                onClick={() => setKindFilter(k)}
              >
                <span className="wiki-graph-dot" style={{ background: KIND_META[k].color }} />
                {KIND_META[k].short} ({count})
              </button>
            )
          })}
        </div>

        <input
          type="search"
          className="wiki-graph-search"
          placeholder="Filter nodes…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Filter wiki nodes"
        />
      </div>

      <div className="wiki-graph-stage">
        <svg
          className="wiki-graph-svg"
          viewBox="0 0 760 430"
          role="img"
          aria-label="Interactive Obsidian-style wiki knowledge graph"
        >
          <g className="wiki-graph-edges">
            {edges.map((e) => {
              const a = nodeById.get(e.source)
              const b = nodeById.get(e.target)
              if (!a || !b) return null
              const inFilter = visibleIdSet.has(e.source) && visibleIdSet.has(e.target)
              const isHighlighted =
                hoveredId !== null && (e.source === hoveredId || e.target === hoveredId)
              const opacity = !inFilter
                ? 0.04
                : hoveredId
                  ? isHighlighted
                    ? 0.78
                    : 0.06
                  : 0.22
              return (
                <line
                  key={`${e.source}-${e.target}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isHighlighted ? KIND_META[a.kind].color : 'currentColor'}
                  strokeWidth={isHighlighted ? 1.5 : 0.85}
                  strokeOpacity={opacity}
                />
              )
            })}
          </g>

          <g className="wiki-graph-nodes">
            {nodes.map((n) => {
              const inFilter = visibleIdSet.has(n.id)
              const isHovered = hoveredId === n.id
              const isNeighbor = neighborSet?.has(n.id) ?? false
              const dimmed = !inFilter || (hoveredId !== null && !isNeighbor)
              const r = Math.min(10, 4.2 + Math.sqrt(n.degree) * 1.45)
              const showLabel =
                inFilter && (isHovered || isNeighbor || n.kind === 'concept' || n.degree >= 5)

              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)})`}
                  className={`wiki-graph-node${dimmed ? ' is-dimmed' : ''}${isHovered ? ' is-hovered' : ''}`}
                  onMouseEnter={() => setHoveredId(n.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onNavigate(n.id)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${n.title}`}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault()
                      onNavigate(n.id)
                    }
                  }}
                >
                  {isHovered ? (
                    <circle
                      r={r + 5}
                      fill={KIND_META[n.kind].color}
                      fillOpacity={0.2}
                    />
                  ) : null}
                  <circle
                    r={r}
                    fill={KIND_META[n.kind].color}
                    stroke="var(--bg, #0d0e11)"
                    strokeWidth={1.2}
                  />
                  {showLabel ? (
                    <text
                      y={r + 11}
                      textAnchor="middle"
                      className="wiki-graph-label"
                    >
                      {n.label}
                    </text>
                  ) : null}
                </g>
              )
            })}
          </g>
        </svg>

        <div className="wiki-graph-status">
          {hoveredNode ? (
            <>
              <span
                className="wiki-graph-dot"
                style={{ background: KIND_META[hoveredNode.kind].color }}
              />
              <strong>{hoveredNode.title}</strong>
              <span className="wiki-graph-status__meta">
                {hoveredNode.kindLabel} · {hoveredNode.degree} connections
              </span>
            </>
          ) : (
            <span className="wiki-graph-status__meta">
              Hover a node to inspect links · Click any node to open its page
            </span>
          )}
        </div>
      </div>

      <section className="wiki-index" aria-label="Sorted wiki pages">
        {grouped.map((group) => (
          <div key={group.kind} className="wiki-index__group">
            <h3 className="wiki-index__heading">
              <span className="wiki-graph-dot" style={{ background: group.meta.color }} />
              {group.meta.heading}
              <span className="wiki-index__count">{group.items.length}</span>
            </h3>
            <div className="wiki-index__grid">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="wiki-index__card"
                  onClick={() => onNavigate(item.id)}
                >
                  <div className="wiki-index__card-top">
                    <span className="wiki-index__card-title">[[{item.label}]]</span>
                    <span className="wiki-index__card-deg">{item.degree} links</span>
                  </div>
                  <p className="wiki-index__card-sub">{item.title}</p>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}

export function WikiDrawer({
  trail,
  onNavigate,
  onJumpToStep,
  onClose,
  onOpenEssay,
  onFocusDispatch,
}: {
  trail: string[]
  onNavigate: (id: string) => void
  onJumpToStep: (index: number) => void
  onClose: () => void
  onOpenEssay: (slug: string) => void
  onFocusDispatch: (dispatchId: string) => void
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const activeId = trail[trail.length - 1]
  const isGraphMode = activeId === 'graph'
  const node = useMemo(
    () => (activeId && !isGraphMode ? resolveWikiNode(activeId) : null),
    [activeId, isGraphMode],
  )

  useEffect(() => {
    if (!isGraphMode && !node) return
    closeBtnRef.current?.focus({ preventScroll: true })
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isGraphMode, node, onClose])

  if (!isGraphMode && !node) return null

  return (
    <div
      className="wiki-drawer-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wiki-drawer-title"
      onClick={onClose}
    >
      <div className="wiki-drawer__scrim" aria-hidden="true" />
      <aside
        className={`wiki-drawer${isGraphMode ? ' wiki-drawer--graph' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="wiki-drawer__topbar">
          <div className="wiki-drawer__nav">
            {trail.length > 1 ? (
              <button
                type="button"
                className="wiki-drawer__stepback"
                onClick={() => onJumpToStep(trail.length - 2)}
              >
                ← Back
              </button>
            ) : (
              <span className="wiki-drawer__tag">[[Wiki Graph]]</span>
            )}
            {!isGraphMode ? (
              <button
                type="button"
                className="wiki-drawer__stepback"
                onClick={() => onNavigate('graph')}
                title="View full Obsidian-style wiki graph"
              >
                ◈ Graph
              </button>
            ) : null}
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="wiki-drawer__close"
            onClick={onClose}
            aria-label="Close knowledge node"
          >
            Esc · Close
          </button>
        </div>

        {trail.length > 1 ? (
          <nav className="wiki-breadcrumbs" aria-label="Knowledge trail">
            {trail.map((stepId, idx) => {
              const isCurrent = idx === trail.length - 1
              return (
                <span key={`${stepId}-${idx}`} className="wiki-breadcrumbs__item">
                  <button
                    type="button"
                    className={`wiki-breadcrumbs__btn${isCurrent ? ' is-current' : ''}`}
                    onClick={() => onJumpToStep(idx)}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    {getNodeShortLabel(stepId)}
                  </button>
                  {!isCurrent ? <span aria-hidden="true">›</span> : null}
                </span>
              )
            })}
          </nav>
        ) : null}

        {isGraphMode ? (
          <WikiGraphOverview onNavigate={onNavigate} />
        ) : node ? (
        <div className="wiki-drawer__body">
          <header className="wiki-drawer__head">
            <div className="wiki-drawer__kicker-row">
              <p className="wiki-drawer__eyebrow">{node.eyebrow}</p>
              {node.badge ? <span className="wiki-drawer__badge">{node.badge}</span> : null}
            </div>
            <h2 id="wiki-drawer-title">{node.title}</h2>
            <p className="wiki-drawer__subtitle"><RichText text={node.subtitle} /></p>
          </header>

          {node.stats?.length ? (
            <dl className="wiki-drawer__stats">
              {node.stats.map((s) => (
                <div key={s.label}>
                  <dt>{s.value}</dt>
                  <dd><RichText text={s.label} /></dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="wiki-drawer__prose">
            {node.body.map((p, idx) => (
              <p key={idx}><RichText text={p} /></p>
            ))}
          </div>

          {node.ceiling ? (
            <div className="wiki-drawer__ceiling">
              <span>Scope ceiling: </span>
              <RichText text={node.ceiling} />
            </div>
          ) : null}

          {node.relatedIds.length > 0 ? (
            <section className="wiki-drawer__graph" aria-label="Connected nodes">
              <h3>Connected nodes (click to traverse)</h3>
              <div className="wiki-drawer__chips">
                {node.relatedIds.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    className="wiki-node-pill"
                    onClick={() => onNavigate(rel.id)}
                  >
                    <span className="wiki-node-pill__kind">{rel.kind}</span>
                    <span className="wiki-node-pill__label">[[{rel.label}]]</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <footer className="wiki-drawer__actions">
            {node.embedDispatchId ? (
              <button
                type="button"
                className="btn-primary wiki-drawer__cta"
                onClick={() => {
                  onClose()
                  onFocusDispatch(node.embedDispatchId!)
                }}
              >
                Open inline dispatch ↓
              </button>
            ) : null}

            {node.monographHref ? (
              <a
                href={node.monographHref}
                className="btn-quiet"
                onClick={onClose}
              >
                Research page →
              </a>
            ) : null}

            {node.essaySlug ? (
              <button
                type="button"
                className="btn-quiet"
                onClick={() => {
                  onClose()
                  onOpenEssay(node.essaySlug!)
                }}
              >
                Companion essay →
              </button>
            ) : null}

            {node.externalHref && node.externalLabel ? (
              <a
                href={node.externalHref}
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                {node.externalLabel}
              </a>
            ) : null}
          </footer>
        </div>
        ) : null}
      </aside>
    </div>
  )
}
