import { memo, useRef, useState } from 'react'
import type { EchelonJson } from './ResearchAnims'
import type { PlatosKeyVizData } from './PlatosKeyAnims'
import type { Evaluation } from './idiolectChart'
import { comparison } from './publicationChart'

const ink = '#14171c'
const slate = '#53616c'
const steel = '#3b7699'
const steelDeep = '#1f445c'
const bronze = '#8a5a2b'
const bronzeLight = '#c49056'
const rule = '#c7cdd0'
const paper = '#fdfcfa'
const book = 'Palatino, Georgia, serif'

// Stepped two-tone ramp with t^0.85 curve matching the ASCII renderer's palette LUT.
function rampStep(shadow: string, highlight: string, t: number, steps = 6): string {
  const q = Math.round(Math.max(0, Math.min(1, t)) * (steps - 1)) / (steps - 1)
  const k = Math.pow(q, 0.85)
  const parse = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const a = parse(shadow)
  const b = parse(highlight)
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`
}

function plateFor(id: string, data: unknown) {
  if (id === 'platos-key') {
    const rows = (data as PlatosKeyVizData).three_axis_transfer
    const x = (v: number) => 318 + 548 * v
    return {
      study: "Plato's Key", title: 'What changes when the map has anchors?',
      note: 'Mean held-out cosine, 0 to 1. The control uses refusal anchors on the other axes.',
      graphic: <>
        <text x="64" y="202">Axis / pairs</text>
        <text x="318" y="202">Neutral to anchored</text>
        <text x="1136" y="202" textAnchor="end">Refusal control</text>
        {rows.map((r, i) => <g key={r.axis} transform={`translate(0 ${264 + i * 90})`}>
          <text x="64" y="8">{r.axis.slice(2)} / {r.pairs}</text>
          <path d="M318 0H866" stroke={rule} strokeWidth="2"/>
          <path d={`M${x(r.neutral)} 0H${x(r.anchored)}`} stroke={steel} strokeWidth="4"/>
          <circle cx={x(r.neutral)} r="8" fill={paper} stroke={slate} strokeWidth="4"/>
          <circle cx={x(r.anchored)} r="10" fill={steel}/>
          <text x={x(r.neutral)} y="-16" textAnchor="middle">{r.neutral}</text>
          <text x={x(r.anchored)} y="-16" textAnchor="middle">{r.anchored}</text>
          <text x="1136" y="8" textAnchor="end">{r.cross_axis ?? 'Not measured'}</text>
        </g>)}
      </>,
    }
  }
  if (id === 'echelon-nullspace') {
    const race = (data as EchelonJson).fleet_scale?.nodes.h100_long_text?.lm_wallclock_race
    if (!race) return null
    const arms = Object.values(race.arms)
    const max = Math.max(...arms.map(a => a.wall_sec))
    return {
      study: 'Echelon', title: 'Less time does not mean lower loss',
      note: `FineWeb-Edu, ${race.spec.n_steps.toLocaleString('en-US')} steps on one H100. Lower is better for both measures.`,
      graphic: <>
        <text x="64" y="202">Optimizer</text>
        <text x="314" y="202">Whole run (seconds)</text>
        <text x="1136" y="202" textAnchor="end">Validation loss</text>
        {arms.map((a, i) => <g key={a.label} transform={`translate(0 ${260 + i * 62})`}>
          <text x="64" y="8">{a.label.split(' (')[0]}</text>
          <rect x="314" y="-9" width={476 * a.wall_sec / max} height="18" fill={rampStep(steelDeep, steel, 1 - a.wall_sec / max)}/>
          <text x="934" y="8" textAnchor="end">{a.wall_sec.toFixed(4)}</text>
          <text x="1136" y="8" textAnchor="end">{a.final_val_loss.toFixed(4)}</text>
        </g>)}
      </>,
    }
  }
  if (id === 'agent-memory') {
    const chart = comparison(data, 'both')
    return {
      study: 'Agent Memory', title: 'How often did search find enough to answer?',
      note: 'Model-judged answers. Each environment uses its own tasks; compare rows, not agents.',
      graphic: chart.series.map((s, j) => {
        const tone = j === 0 ? [steelDeep, steel] : [bronze, bronzeLight]
        return <g key={s} transform={`translate(${64 + j * 568} 0)`}>
          <text y="204" fill={tone[0]}>{s}</text>
          {chart.rows.map((row, i) => <g key={row.name} transform={`translate(0 ${254 + i * 84})`}>
            <text>{row.name}</text>
            <text x="504" textAnchor="end">{row.annotations?.[j]}</text>
            <rect y="15" width="504" height="12" fill={rule}/>
            <rect y="15" width={504 * row.values[j] / chart.max} height="12" fill={rampStep(tone[0], tone[1], 1 - row.values[j] / chart.max * 0.45)}/>
          </g>)}
        </g>
      }),
    }
  }
  if (id === 'idiolect') {
    const { example, scores } = data as Evaluation
    const phrases = example.map(r => r.text.match(/(?:about )?\d+ weeks/)?.[0])
    if (phrases.some(p => !p)) return null
    return {
      study: 'Idiolect', title: 'The number survived. The qualifier did not.',
      note: 'One negotiation email. The Slop Index is a corpus average, not a rating of this pair.',
      graphic: example.map(({ model }, i) => <g key={model} transform={`translate(${64 + i * 568} 0)`}>
        <text y="215">{i ? 'Rewrite' : 'Draft'} / {model}</text>
        <text y="330" fontFamily={book} fontSize="76" fill={ink}>{phrases[i]}</text>
        <path d="M0 364H504" stroke={rule} strokeWidth="2"/>
        <text y="426">Slop Index</text>
        <text y="426" x="504" textAnchor="end" fill={steel} fontSize="40">{scores[model].domains.Overall}</text>
      </g>),
    }
  }
  return null
}

// Serialize the same self-contained SVG for print, vector and raster editions.
async function download(svg: SVGSVGElement, id: string, width?: number) {
  const link = document.createElement('a')
  link.download = width ? `${id}-${width}.png` : `${id}.svg`
  const source = new XMLSerializer().serializeToString(svg)
  link.href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`
  if (width) {
    const image = new Image()
    image.src = link.href
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = width === 1200 ? 630 : width * 9 / 16
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, width, canvas.height)
    const height = width * 630 / 1200
    ctx.drawImage(image, 0, (canvas.height - height) / 2, width, height)
    link.href = canvas.toDataURL()
  }
  link.click()
}

export const EvidencePlate = memo(function EvidencePlate({ id, data, file }: { id: string; data: unknown; file: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const plate = plateFor(id, data)
  if (!plate) return null
  const save = (width?: number) => {
    setError(false)
    download(svg.current!, id, width).catch(() => setError(true))
  }
  return <div className="evidence-plate">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>View &amp; download the figure plate</button>
    <div className="plate-editions">
      <div className="plate-preview" role="region" aria-label={plate.title} tabIndex={0}>
        <svg ref={svg} xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"
          fontFamily="Menlo, Consolas, monospace" fontSize="23" fill={slate}>
          <title>{plate.title}</title>
          <rect width="1200" height="630" fill={paper}/>
          <text x="64" y="60" letterSpacing="2">SHAAN PATEL / RESEARCH</text>
          <text x="1136" y="60" textAnchor="end">{plate.study}</text>
          <text x="64" y="133" fontFamily={book} fontSize="52" fill={ink}>{plate.title}</text>
          <path d="M64 160H1136M64 494H1136" stroke={rule} strokeWidth="2"/>
          {plate.graphic}
          <text x="64" y="541" fontFamily={book} fontSize="26" fill={ink}>{plate.note}</text>
          <text x="64" y="590" fontSize="20">shaan4d.xyz/viz-data/{file}</text>
        </svg>
      </div>
      <div className="plate-actions">
        <button type="button" onClick={() => save()}>Vector SVG</button>
        <button type="button" onClick={() => save(1200)}>Social PNG · 1200 × 630</button>
        <button type="button" onClick={() => save(1600)}>Announcement · 1600 × 900</button>
        <button type="button" onClick={() => save(1920)}>Slide · 1920 × 1080</button>
        {error && <span role="alert">Export failed. Try the vector edition.</span>}
      </div>
    </div>
  </div>
})
