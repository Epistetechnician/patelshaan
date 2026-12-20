import { COOL, MID, MONO_S, SANS_B, drawTooltip, label, legend, rgb, smooth, type PointerState, type ThemeColors } from './postAnim'

type Scores = Record<'domains' | 'axes', Record<string, number>>
export type Evaluation = {
  scores: Record<string, Scores>
  example: {model: string; text: string; scenario_id: string; sample: number}[]
}

export function comparisons(data: Evaluation, mode: string) {
  const key = mode === 'axes' ? 'axes' : 'domains'
  const before = data.scores['claude-sonnet-5'][key]
  const after = data.scores['idiolect-14b'][key]
  return Object.entries(before).map(([name, value]) => ({name, value, rewrite: after[name]}))
}

export function renderIdiolect(ctx: CanvasRenderingContext2D, w: number, h: number, p: number,
  colors: ThemeColors, raw: unknown, ptr: PointerState, mode: string) {
  const data = raw as Evaluation
  const rows = comparisons(data, mode)
  const max = Math.ceil(Math.max(...Object.values(data.scores).flatMap(scores =>
    [...Object.values(scores.domains), ...Object.values(scores.axes)])) / 10) * 10
  const left = w < 400 ? 90 : 120
  const width = w - left - 46
  const botY = h - 38
  const pitch = (botY - 42) / rows.length
  legend(ctx, [{label: 'Claude Sonnet 5', c: rgb(MID)}, {label: 'Idiolect-14B', c: rgb(COOL)}], w/2, 18, colors)
  const ticks = 4
  for (let i = 0; i <= ticks; i++) {
    const x = left + width * i / ticks
    ctx.fillStyle = colors.line
    ctx.fillRect(x, 42, 1, botY - 42)
    const val = (max * i) / ticks
    label(ctx, Number.isInteger(val) ? String(val) : val.toFixed(1), x, botY + 12, colors.mute, MONO_S, 'center')
  }
  label(ctx, `Slop Index (shared 0–${max} scale · lower = closer to reference)`, left + width / 2, h - 10, colors.mute, MONO_S, 'center')
  const hovered = Math.floor((ptr.y - 42) / pitch)
  rows.forEach(({name, value, rewrite}, i) => {
    const y = 42 + (i + 0.5) * pitch
    label(ctx, name, left-10, y, colors.fg, SANS_B, 'right')
    for (const [j, score] of [value, rewrite].entries()) {
      const length = width * score/max * smooth(Math.min(1, Math.max(0, p*2 - i*0.12)))
      const cy = y + (j ? 8 : -8)
      ctx.fillStyle = rgb(j ? COOL : MID)
      ctx.fillRect(left, cy-5, length, 10)
      label(ctx, score.toFixed(1), left+length+6, cy, colors.fg, MONO_S)
    }
  })
  const row = rows[hovered]
  if (ptr.inside && row) drawTooltip(ctx, w, h, ptr.x, ptr.y, [
    {text: row.name, bold: true}, {text: `Change: ${(row.rewrite-row.value).toFixed(1)} points`},
  ], colors, COOL)
}
