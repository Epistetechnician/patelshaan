import { useState } from 'react'
import { Demo } from './Demos'
import { InteractiveFigure } from './components/InteractiveFigure'
import { ManimFilm } from './components/ManimFilm'
import { MechanismStepper } from './components/MechanismStepper'
import { RichText } from './components/RichText'
import type { Figure } from './essays'
import { PostAnimCanvas } from './viz/ResearchAnims'

const chipLabel = { pass: 'pass', fail: 'fail', stop: 'stop', open: 'open' }

function SnippetFigure({
  kind,
  title,
  lang,
  content,
  caption,
}: {
  kind: 'code' | 'terminal'
  title: string
  lang?: string
  content: string
  caption: string
}) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      /* clipboard unavailable */
    }
  }
  return (
    <figure className={`ef ef-snippet ef-snippet--${kind}`}>
      <div className="ef-snippet__head">
        <span>
          <span className="demo-tag">{kind === 'terminal' ? 'output' : lang ?? 'code'}</span>
          {title}
        </span>
        <button type="button" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>
        <code>{content}</code>
      </pre>
      <figcaption>
        <RichText text={caption} />
      </figcaption>
    </figure>
  )
}

function fmtPlotVal(v: number, unit?: string): string {
  const abs = Math.abs(v)
  let s: string
  if (unit === 'B') {
    if (abs >= 1_000_000) s = `${(v / 1_048_576).toFixed(abs >= 10_000_000 ? 1 : 2)} MB`
    else if (abs >= 10_000) s = `${(v / 1024).toFixed(1)} KB`
    else s = `${Math.round(v).toLocaleString('en-US')} B`
    return s
  }
  if (unit === '×') return `${v.toFixed(abs >= 10 ? 1 : 2)}×`
  if (abs >= 1_000_000_000) s = `${(v / 1_000_000_000).toFixed(2)}B`
  else if (abs >= 1_000_000) s = `${(v / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`
  else if (abs >= 10_000) s = `${(v / 1_000).toFixed(0)}k`
  else if (Number.isInteger(v)) s = v.toLocaleString('en-US')
  else if (abs < 0.01 && abs > 0) s = v.toExponential(1)
  else if (abs < 1) s = v.toFixed(3)
  else s = v.toFixed(abs >= 10 ? 1 : 2)
  return unit ? `${s}${unit}` : s
}

function niceTicks(lo: number, hi: number, isLog: boolean): number[] {
  if (isLog) {
    const start = Math.floor(Math.log10(Math.max(lo, 1e-12)))
    const end = Math.ceil(Math.log10(Math.max(hi, 1e-12)))
    const out: number[] = []
    for (let e = start; e <= end; e++) {
      const v = 10 ** e
      if (v >= lo * 0.98 && v <= hi * 1.02) out.push(v)
    }
    if (out.length < 3) {
      const mults = [1, 2, 5]
      const dense: number[] = []
      for (let e = start; e <= end; e++) {
        for (const m of mults) {
          const v = m * 10 ** e
          if (v >= lo * 0.98 && v <= hi * 1.02) dense.push(v)
        }
      }
      return dense.slice(0, 7)
    }
    return out.length > 7 ? out.filter((_, i) => i % 2 === 0 || i === out.length - 1) : out
  }
  const span = hi - lo || 1
  const rough = span / 4
  const mag = 10 ** Math.floor(Math.log10(rough))
  const norm = rough / mag
  const step = norm <= 1 ? mag : norm <= 2 ? 2 * mag : norm <= 5 ? 5 * mag : 10 * mag
  const start = Math.ceil(lo / step) * step
  const ticks: number[] = []
  for (let v = start; v <= hi + step * 0.001; v += step) {
    ticks.push(Number(v.toPrecision(6)))
  }
  return ticks
}

const toneColor = (tone?: 'good' | 'bad' | 'warn' | 'muted') =>
  tone === 'good'
    ? 'var(--plot-good)'
    : tone === 'bad'
      ? 'var(--plot-bad)'
      : tone === 'warn'
        ? 'var(--plot-warn)'
        : tone === 'muted'
          ? 'var(--plot-muted)'
          : 'var(--plot-accent)'

function ScatterFigure({ fig }: { fig: Extract<Figure, { kind: 'scatter' }> }) {
  const [active, setActive] = useState<number | null>(null)
  const W = 640
  const H = 300
  const pad = { top: 20, right: 24, bottom: 48, left: 62 }
  const innerW = W - pad.left - pad.right
  const innerH = H - pad.top - pad.bottom

  const xs = fig.points.map((p) => p.x)
  const ys = fig.points.map((p) => p.y)
  const rawXLo = fig.xDomain?.[0] ?? Math.min(...xs)
  const rawXHi = fig.xDomain?.[1] ?? Math.max(...xs)
  const rawYLo = fig.yDomain?.[0] ?? Math.min(...ys)
  const rawYHi = fig.yDomain?.[1] ?? Math.max(...ys)

  const tx = (v: number) => (fig.xLog ? Math.log10(Math.max(v, 1e-12)) : v)
  const ty = (v: number) => (fig.yLog ? Math.log10(Math.max(v, 1e-12)) : v)
  const xPad = (tx(rawXHi) - tx(rawXLo) || 1) * (fig.xDomain ? 0 : 0.1)
  const yPad = (ty(rawYHi) - ty(rawYLo) || 1) * (fig.yDomain ? 0 : 0.12)
  const x0 = tx(rawXLo) - xPad
  const x1 = tx(rawXHi) + xPad
  const y0 = ty(rawYLo) - yPad
  const y1 = ty(rawYHi) + yPad
  const sx = (v: number) => pad.left + ((tx(v) - x0) / (x1 - x0 || 1)) * innerW
  const sy = (v: number) => pad.top + innerH - ((ty(v) - y0) / (y1 - y0 || 1)) * innerH

  const xTicks = niceTicks(fig.xLog ? 10 ** x0 : x0, fig.xLog ? 10 ** x1 : x1, Boolean(fig.xLog))
  const yTicks = niceTicks(fig.yLog ? 10 ** y0 : y0, fig.yLog ? 10 ** y1 : y1, Boolean(fig.yLog))
  const paretoPts = fig.points.filter((p) => p.pareto).sort((a, b) => a.x - b.x)
  const paretoPath =
    paretoPts.length >= 2
      ? paretoPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')
      : ''
  const selected = active != null ? fig.points[active] : fig.points.find((p) => p.tone === 'good') ?? fig.points[0]

  return (
    <figure className="ef ef-plot">
      <h4><RichText text={fig.title} /></h4>
      <svg
        className="ef-plot__svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${fig.title}: ${fig.points.map((p) => `${p.label} (${fmtPlotVal(p.x, fig.xUnit)}, ${fmtPlotVal(p.y, fig.yUnit)})`).join('; ')}`}
      >
        {yTicks.map((t) => (
          <g key={`y-${t}`}>
            <line x1={pad.left} x2={W - pad.right} y1={sy(t)} y2={sy(t)} className="ef-plot__grid" />
            <text x={pad.left - 8} y={sy(t) + 4} textAnchor="end" className="ef-plot__tick">
              {fmtPlotVal(t, fig.yUnit)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={`x-${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={pad.top} y2={H - pad.bottom} className="ef-plot__grid ef-plot__grid--v" />
            <text x={sx(t)} y={H - pad.bottom + 18} textAnchor="middle" className="ef-plot__tick">
              {fmtPlotVal(t, fig.xUnit)}
            </text>
          </g>
        ))}
        <line x1={pad.left} x2={W - pad.right} y1={H - pad.bottom} y2={H - pad.bottom} className="ef-plot__axis" />
        <line x1={pad.left} x2={pad.left} y1={pad.top} y2={H - pad.bottom} className="ef-plot__axis" />
        {paretoPath ? <path d={paretoPath} className="ef-plot__pareto" /> : null}
        {fig.points.map((p, i) => {
          const cx = sx(p.x)
          const cy = sy(p.y)
          const isAct = active === i
          const alignRight = cx > W - pad.right - 125
          return (
            <g
              key={p.label}
              role="button"
              tabIndex={0}
              className="ef-plot__pt"
              aria-label={`${p.label}: ${fmtPlotVal(p.x, fig.xUnit)}, ${fmtPlotVal(p.y, fig.yUnit)}`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(i)}
            >
              <circle cx={cx} cy={cy} r={isAct ? 13 : 10} fill="transparent" />
              {p.pareto ? <circle cx={cx} cy={cy} r={isAct ? 9 : 7.5} fill="none" stroke={toneColor(p.tone)} strokeWidth={1.3} opacity={0.55} /> : null}
              <circle cx={cx} cy={cy} r={isAct ? 6 : 4.8} fill={toneColor(p.tone)} stroke="var(--plot-ring)" strokeWidth={1.5} />
              <text
                x={alignRight ? cx - 10 : cx + 10}
                y={cy < pad.top + 16 ? cy + 16 : cy - 8}
                textAnchor={alignRight ? 'end' : 'start'}
                className="ef-plot__label"
              >
                {p.label}
              </text>
            </g>
          )
        })}
        <text x={pad.left + innerW / 2} y={H - 10} textAnchor="middle" className="ef-plot__axis-label">
          {fig.xLabel}
        </text>
        <text
          x={15}
          y={pad.top + innerH / 2}
          textAnchor="middle"
          transform={`rotate(-90 15 ${pad.top + innerH / 2})`}
          className="ef-plot__axis-label"
        >
          {fig.yLabel}
        </text>
      </svg>
      {selected ? (
        <div className="ef-plot__readout" aria-live="polite">
          <strong>{selected.label}</strong>
          <span>{fmtPlotVal(selected.x, fig.xUnit)} · {fmtPlotVal(selected.y, fig.yUnit)}</span>
          {selected.note ? <small>{selected.note}</small> : null}
        </div>
      ) : null}
      <figcaption><RichText text={fig.caption} /></figcaption>
    </figure>
  )
}

function CurveFigure({ fig }: { fig: Extract<Figure, { kind: 'curve' }> }) {
  const [active, setActive] = useState<{ s: number; p: number } | null>(null)
  const W = 640
  const H = 290
  const pad = { top: 24, right: 24, bottom: 48, left: 64 }
  const innerW = W - pad.left - pad.right
  const innerH = H - pad.top - pad.bottom

  const allPts = fig.series.flatMap((s) => s.points)
  const xs = allPts.map((p) => p.x)
  const ys = allPts.map((p) => p.y)
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  const rawYLo = fig.yDomain?.[0] ?? Math.min(...ys)
  const rawYHi = fig.yDomain?.[1] ?? Math.max(...ys)

  const ty = (v: number) => (fig.yLog ? Math.log10(Math.max(v, 1e-12)) : v)
  const yPad = (ty(rawYHi) - ty(rawYLo) || 1) * (fig.yDomain ? 0 : 0.1)
  const y0 = ty(rawYLo) - yPad
  const y1 = ty(rawYHi) + yPad
  const sx = (v: number) => pad.left + ((v - x0) / (x1 - x0 || 1)) * innerW
  const sy = (v: number) => pad.top + innerH - ((ty(v) - y0) / (y1 - y0 || 1)) * innerH

  const yTicks = niceTicks(fig.yLog ? 10 ** y0 : y0, fig.yLog ? 10 ** y1 : y1, Boolean(fig.yLog))
  const xTicks = fig.xTicks ?? niceTicks(x0, x1, false).map((v) => ({ at: v, label: fmtPlotVal(v) }))

  const buildPath = (s: (typeof fig.series)[number]) =>
    s.points
      .map((p, i) => {
        if (i === 0) return `M${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`
        if (s.step) {
          const prev = s.points[i - 1]
          return `H${sx(p.x).toFixed(1)}V${sy(p.y).toFixed(1)}${p.x === prev.x ? '' : ''}`
        }
        return `L${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`
      })
      .join(' ')

  const readoutSeries = active ? fig.series[active.s] : fig.series[0]
  const readoutPt = active ? readoutSeries.points[active.p] : readoutSeries.points[readoutSeries.points.length - 1]

  return (
    <figure className="ef ef-plot">
      <h4><RichText text={fig.title} /></h4>
      {fig.series.length > 1 ? (
        <div className="ef-legend">
          {fig.series.map((s) => (
            <span key={s.label}>
              <i style={{ background: toneColor(s.tone) }} />
              {s.label}
            </span>
          ))}
        </div>
      ) : null}
      <svg
        className="ef-plot__svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${fig.title}: ${fig.series.map((s) => `${s.label} from ${fmtPlotVal(s.points[0].y, fig.yUnit)} to ${fmtPlotVal(s.points[s.points.length - 1].y, fig.yUnit)}`).join('; ')}`}
      >
        {yTicks.map((t) => (
          <g key={`y-${t}`}>
            <line x1={pad.left} x2={W - pad.right} y1={sy(t)} y2={sy(t)} className="ef-plot__grid" />
            <text x={pad.left - 8} y={sy(t) + 4} textAnchor="end" className="ef-plot__tick">
              {fmtPlotVal(t, fig.yUnit)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={`x-${t.at}`}>
            <line x1={sx(t.at)} x2={sx(t.at)} y1={pad.top} y2={H - pad.bottom} className="ef-plot__grid ef-plot__grid--v" />
            <text x={sx(t.at)} y={H - pad.bottom + 18} textAnchor="middle" className="ef-plot__tick">
              {t.label}
            </text>
          </g>
        ))}
        <line x1={pad.left} x2={W - pad.right} y1={H - pad.bottom} y2={H - pad.bottom} className="ef-plot__axis" />
        <line x1={pad.left} x2={pad.left} y1={pad.top} y2={H - pad.bottom} className="ef-plot__axis" />
        {fig.series.map((s, si) => {
          const d = buildPath(s)
          const area = `${d} L${sx(s.points[s.points.length - 1].x).toFixed(1)},${H - pad.bottom} L${sx(s.points[0].x).toFixed(1)},${H - pad.bottom} Z`
          return (
            <g key={s.label}>
              {fig.series.length === 1 ? <path d={area} fill={toneColor(s.tone)} opacity={0.11} /> : null}
              <path d={d} fill="none" stroke={toneColor(s.tone)} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
              {s.points.map((p, pi) => {
                const isAct = active?.s === si && active?.p === pi
                return (
                  <g
                    key={`${si}-${pi}`}
                    role="button"
                    tabIndex={0}
                    className="ef-plot__pt"
                    aria-label={`${s.label} at ${p.x}: ${fmtPlotVal(p.y, fig.yUnit)}`}
                    onMouseEnter={() => setActive({ s: si, p: pi })}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive({ s: si, p: pi })}
                    onBlur={() => setActive(null)}
                  >
                    <circle cx={sx(p.x)} cy={sy(p.y)} r={9} fill="transparent" />
                    <circle
                      cx={sx(p.x)}
                      cy={sy(p.y)}
                      r={isAct ? 5.2 : 2.8}
                      fill={toneColor(s.tone)}
                      stroke="var(--plot-ring)"
                      strokeWidth={isAct ? 1.6 : 0.9}
                    />
                  </g>
                )
              })}
            </g>
          )
        })}
        {fig.annotations?.map((a) => {
          const ax = sx(a.x)
          const ay = sy(a.y)
          const anchor = ax > W - pad.right - 95 ? 'end' : ax < pad.left + 70 ? 'start' : 'middle'
          return (
            <g key={a.label} pointerEvents="none">
              <text x={ax} y={ay + (a.dy ?? -10)} textAnchor={anchor} className="ef-plot__label">
                {a.label}
              </text>
            </g>
          )
        })}
        <text x={pad.left + innerW / 2} y={H - 10} textAnchor="middle" className="ef-plot__axis-label">
          {fig.xLabel}
        </text>
        <text
          x={15}
          y={pad.top + innerH / 2}
          textAnchor="middle"
          transform={`rotate(-90 15 ${pad.top + innerH / 2})`}
          className="ef-plot__axis-label"
        >
          {fig.yLabel}
        </text>
      </svg>
      {readoutPt ? (
        <div className="ef-plot__readout" aria-live="polite">
          <strong>{readoutSeries.label}</strong>
          <span>step {readoutPt.x} · {fmtPlotVal(readoutPt.y, fig.yUnit)}</span>
          {readoutPt.note ? <small>{readoutPt.note}</small> : null}
        </div>
      ) : null}
      <figcaption><RichText text={fig.caption} /></figcaption>
    </figure>
  )
}

export function EssayFigure({ fig }: { fig: Figure }) {
  switch (fig.kind) {
    case 'replay':
      return null
    case 'demo':
      return <Demo id={fig.id} />
    case 'anim':
      return <PostAnimCanvas id={fig.id} variant="inline" />
    case 'film':
      return <ManimFilm film={fig} />
    case 'stepper':
      return <MechanismStepper fig={fig} />
    case 'interactive':
      return <InteractiveFigure fig={fig} />
    case 'drawer':
      return (
        <details className="ef ef-drawer">
          <summary>
            <span><RichText text={fig.title} /></span>
            <span className="ef-drawer__hint">Expand</span>
          </summary>
          <div className="ef-drawer__body">
            {fig.summary ? <p className="ef-drawer__intro"><RichText text={fig.summary} /></p> : null}
            {fig.figures.map((inner, idx) => (
              <EssayFigure key={idx} fig={inner} />
            ))}
          </div>
        </details>
      )
    case 'code':
      return (
        <SnippetFigure
          kind="code"
          title={fig.title}
          lang={fig.lang}
          content={fig.code}
          caption={fig.caption}
        />
      )
    case 'terminal':
      return (
        <SnippetFigure
          kind="terminal"
          title={fig.title}
          content={fig.output}
          caption={fig.caption}
        />
      )
    case 'plate':
      return (
        <figure className="ef ef-plate">
          <h4><RichText text={fig.title} /></h4>
          <div className="ef-plate__frame">
            <img src={fig.src} alt={fig.alt} loading="lazy" />
          </div>
          {fig.legend?.length ? (
            <dl className="ef-plate__legend">
              {fig.legend.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd><RichText text={item.detail} /></dd>
                </div>
              ))}
            </dl>
          ) : null}
          <figcaption><RichText text={fig.caption} /></figcaption>
        </figure>
      )
    case 'roadmap':
      return (
        <figure className="ef">
          <h4><RichText text={fig.title} /></h4>
          <div className="roadmap">
            {([['done', 'Done', fig.done], ['next', 'Next', fig.next], ['blocked', 'Blocked or open', fig.blocked]] as const).map(([k, h, items]) => (
              <div key={k} className={k}>
                <h5>{h}</h5>
                <ul>
                  {items.map((i) => (
                    <li key={i}><RichText text={i} /></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <figcaption><RichText text={fig.caption} /></figcaption>
        </figure>
      )
    case 'bars':
      return (
        <figure className="ef">
          <h4>{fig.title}</h4>
          <div className="ef-bars">
            {fig.rows.map((r) => (
              <div key={r.label} className="ef-row">
                <span>{r.label}</span>
                <div className="ef-track">
                  <div
                    className={`ef-fill ${r.tone ?? 'good'}`}
                    style={{ width: `${Math.min(100, (r.value / fig.max) * 100)}%` }}
                  />
                </div>
                <b>{r.value}</b>
                {r.note && <small>{r.note}</small>}
              </div>
            ))}
          </div>
          <figcaption>{fig.caption}</figcaption>
        </figure>
      )
    case 'compare':
      return (
        <figure className="ef">
          <div className="ef-compare">
            {fig.items.map((i) => (
              <div key={i.label} className={i.tone ?? ''}>
                <strong>{i.value}</strong>
                <span>{i.label}</span>
              </div>
            ))}
          </div>
          <figcaption>{fig.caption}</figcaption>
        </figure>
      )
    case 'chips':
      return (
        <figure className="ef">
          <h4>{fig.title}</h4>
          <ul className="ef-chips">
            {fig.rows.map((r) => (
              <li key={r.label}>
                <span className={`ef-chip ${r.status}`}>{chipLabel[r.status]}</span>
                <b>{r.label}</b>
                {r.note ? <em>{r.note}</em> : null}
              </li>
            ))}
          </ul>
          <figcaption>{fig.caption}</figcaption>
        </figure>
      )
    case 'matrix':
      return (
        <figure className="ef">
          <h4>{fig.title}</h4>
          <div className="ef-scroll">
            <div className="ef-matrix" style={{ gridTemplateColumns: `5rem repeat(${fig.cols.length}, minmax(5.5rem, 1fr))` }}>
              <span />
              {fig.cols.map((c) => (
                <span key={c} className="ef-colhead">
                  {c}
                </span>
              ))}
              {fig.rows.map((r) => (
                <div key={r.label} className="ef-matrix-row">
                  <span className="ef-rowhead">{r.label}</span>
                  {r.cells.map((c, i) => (
                    <span key={i} className={`ef-cell ${c}`}>
                      {c === 'clear' ? 'no regression' : c}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <figcaption>{fig.caption}</figcaption>
        </figure>
      )
    case 'flow':
      return (
        <figure className="ef">
          <h4>{fig.title}</h4>
          <ol className="ef-flow">
            {fig.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="ef-tail">{fig.tail}</p>
          <figcaption>{fig.caption}</figcaption>
        </figure>
      )
    case 'ladder':
      return (
        <figure className="ef">
          <h4>{fig.title}</h4>
          <ol className="ef-ladder">
            {fig.levels.map((l, i) => (
              <li key={l} className={i === fig.at ? 'here' : i < fig.at ? 'done' : ''}>
                {l}
                {i === fig.at ? <small>we are here</small> : null}
              </li>
            ))}
          </ol>
          <figcaption>{fig.caption}</figcaption>
        </figure>
      )
    case 'table': {
      const cellRank = new Map<string, 'best' | 'second'>()
      fig.highlight?.forEach((h) => cellRank.set(`${h.row}:${h.col}`, h.rank))
      const hlRows = new Set(fig.highlightRows ?? [])
      const numCols = new Set(fig.numericCols ?? [])
      return (
        <figure className="ef">
          <h4><RichText text={fig.title} /></h4>
          <div className="ef-scroll">
            <table className="ef-table">
              <thead>
                <tr>
                  {fig.head.map((h, ci) => (
                    <th key={h} className={numCols.has(ci) ? 'ef-num' : undefined}><RichText text={h} /></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {fig.rows.map((r, ri) => (
                  <tr key={`${ri}-${r[0]}`} className={hlRows.has(ri) ? 'ef-row-hl' : undefined}>
                    {r.map((c, ci) => {
                      const rank = cellRank.get(`${ri}:${ci}`)
                      const cls = [
                        numCols.has(ci) ? 'ef-num' : '',
                        rank === 'best' ? 'ef-cell-best' : rank === 'second' ? 'ef-cell-second' : '',
                      ].filter(Boolean).join(' ')
                      return (
                        <td key={ci} className={cls || undefined}><RichText text={c} /></td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <figcaption><RichText text={fig.caption} /></figcaption>
        </figure>
      )
    }
    case 'scatter':
      return <ScatterFigure fig={fig} />
    case 'curve':
      return <CurveFigure fig={fig} />
  }
}
