import { COOL, MID, MONO_S, SANS_B, label, legend, rgb, smooth, type PointerState, type ThemeColors } from './postAnim'

type Memory = { harnesses: Record<string, { arm: string; correct: number; total: number }[]> }
type Channel = { arm: string; accuracy_pct: number; mean_payload_bytes: number; mean_wall_ms: number }
type Estimate = { mean: number; std: number }
type Pair = { student: string; control: boolean; n: number; refusal: Estimate[]; loss: Estimate[] }
type Trial = Memory | { channels: Channel[] } | { arms: string[]; pairs: Pair[] }
const names: Record<string, string> = {
  none: 'No memory', fts: 'Native FTS', scan: 'Native scan', mirror: 'Mirror',
  english: 'English', neuralese_kv_inject: 'Direct KV', playbox_dense_hybrid: 'Hybrid',
}

type Comparison = {
  title: string
  series: string[]
  rows: { name: string; values: number[]; annotations?: string[] }[]
  unit: string
  max: number
  log?: boolean
}

export function comparison(raw: unknown, mode: string): Comparison {
  const data = raw as Trial
  if ('harnesses' in data) {
    if (mode === 'both') {
      const series = Object.keys(data.harnesses)
      const arms = Object.values(data.harnesses)
      return {
        title: 'Model-judged correct answers / tasks. Each environment has a different task set.',
        series, unit: '%', max: 100,
        rows: [['none'], ['fts', 'scan'], ['mirror']].map((keys, i) => {
          const results = arms.map(rows => rows.find(row => keys.includes(row.arm))!)
          return {
            name: ['No memory', 'Native', 'Mirror'][i],
            values: results.map(r => 100 * r.correct / r.total),
            annotations: results.map(r => `${r.correct} / ${r.total}`),
          }
        }),
      }
    }
    const rows = data.harnesses[mode]
    return {
      title: `${mode}: model-judged correct answers`, series: ['Accuracy'], unit: '%', max: 100,
      rows: rows.map(r => ({ name: names[r.arm], values: [100 * r.correct / r.total], annotations: [`${r.correct} / ${r.total}`] })),
    }
  }
  if ('channels' in data) {
    const payload = mode === 'mean_payload_bytes'
    const latency = mode === 'mean_wall_ms'
    const key = payload ? 'mean_payload_bytes' : latency ? 'mean_wall_ms' : 'accuracy_pct'
    return {
      title: payload ? 'Mean message size (log scale)' : latency ? 'Mean wall time' : 'Task accuracy',
      series: [payload ? 'Bytes (log scale)' : latency ? 'Milliseconds' : 'Correct'],
      unit: payload ? ' B' : latency ? ' ms' : '%', log: payload,
      max: payload ? 1e7 : latency ? Math.ceil(Math.max(...data.channels.map(c => c.mean_wall_ms)) / 1000) * 1000 : 100,
      rows: data.channels.map(c => ({ name: names[c.arm], values: [c[key]] })),
    }
  }
  const loss = mode === 'loss'
  const rows = data.pairs.map(pair => {
    const estimates = loss ? pair.loss : pair.refusal
    const value = (x: number) => loss ? x : Number((100 * x).toFixed(2))
    return {
      name: pair.control ? 'Control' : pair.student.split('/').pop()!.replace(/^Meta-/, '').split(/[-\d]/)[0],
      values: estimates.map(e => value(e.mean)),
      annotations: estimates.map(e => `${value(e.mean)} ± ${value(e.std)}`),
    }
  })
  return {
    title: `${loss ? 'Task loss (NLL)' : 'Refusal (%)'}, mean ± SD over seeds`,
    series: data.arms, rows, max: loss ? Math.ceil(Math.max(...rows.flatMap(r => r.values))) : 100, unit: loss ? '' : '%',
  }
}

export function renderPublication(ctx: CanvasRenderingContext2D, w: number, h: number, p: number,
  colors: ThemeColors, raw: unknown, _ptr: PointerState, mode: string) {
  const { rows, series, unit, max, log } = comparison(raw, mode)
  const paired = series.length === 2
  const palette = paired ? [MID, COOL] : [COOL]
  const left = w < 400 ? 86 : 112
  const right = w - 12
  const pitch = (h - 66) / rows.length
  const x = (v: number) => left + (right - left) * (log ? Math.log10(v) / Math.log10(max) : v / max)
  const color = (j: number) => mode === 'both' && !j ? colors.mute : rgb(palette[j])
  legend(ctx, series.map((name, j) => ({ label: name, c: color(j) })), w / 2, 16, colors)
  for (const tick of log ? [1, 1000, 1000000] : [0, max / 2, max]) {
    ctx.fillStyle = colors.line
    ctx.fillRect(x(tick), 38, 1, h - 65)
    const text = log ? tick.toLocaleString('en-US', { notation: 'compact' }) : String(tick)
    label(ctx, text + unit, x(tick), h - 12, colors.mute, MONO_S, tick === max ? 'right' : 'center')
  }
  rows.forEach((row, i) => {
    const y = 38 + (i + 0.5) * pitch
    label(ctx, row.name, left - 9, y, colors.fg, SANS_B, 'right')
    row.values.forEach((v, j) => {
      const cy = y + (paired ? (j ? 10 : -10) : 0)
      const end = x(v)
      const text = mode === 'both' ? row.annotations![j] : v.toLocaleString('en-US', { maximumFractionDigits: 4 }) + unit
      ctx.font = MONO_S
      const inside = end + 10 + ctx.measureText(text).width > right
      ctx.save()
      ctx.globalAlpha = 0.25 + 0.75 * smooth(Math.max(0, Math.min(1, p * 2 - i * 0.25)))
      ctx.fillStyle = color(j)
      ctx.fillRect(left, cy - 1, end - left, 2)
      ctx.beginPath()
      ctx.arc(end, cy, 4, 0, 2 * Math.PI)
      ctx.fill()
      ctx.restore()
      label(ctx, text, inside ? end - 7 : end + 7, inside ? cy - 8 : cy, colors.fg, MONO_S, inside ? 'right' : 'left')
    })
  })
}
