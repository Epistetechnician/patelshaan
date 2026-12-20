import {
  COOL,
  HOT,
  MID,
  MONO_B,
  MONO_S,
  SANS_B,
  SANS_S,
  clamp,
  drawTooltip,
  label,
  legend,
  lerp,
  rgb,
  rrect,
  seg,
  smooth,
  type PointerState,
  type RGB,
  type ThemeColors,
} from './postAnim'

type MemoryArm = { arm: string; correct: number; total: number }
type Memory = { harnesses: Record<string, MemoryArm[]> }
type Channel = { arm: string; accuracy_pct: number; mean_payload_bytes: number; mean_wall_ms: number }
type Estimate = { mean: number; std: number }
type Pair = { monitor?: string; student: string; control: boolean; n: number; refusal: Estimate[]; loss: Estimate[] }
type WireGateData = { arms: string[]; pairs: Pair[] }
type Trial = Memory | { channels: Channel[] } | WireGateData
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

function shortModel(id?: string): string {
  if (!id) return ''
  return id.split('/').pop()!.replace(/^Meta-/, '').replace(/-Instruct$/, '').replace(/-1124-/, '-')
}

function armColor(arm: string): RGB {
  if (arm === 'mirror') return COOL
  if (arm === 'fts' || arm === 'scan') return MID
  return [130, 136, 146]
}

function renderAgentMemory(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  data: Memory,
  ptr: PointerState,
  mode: string,
) {
  const entries = mode === 'both'
    ? Object.entries(data.harnesses)
    : [[mode, data.harnesses[mode] ?? []] as [string, MemoryArm[]]]
  const stacked = mode === 'both' && W < 540
  const maxPct = 30
  const pad = 14
  const footH = mode === 'both' ? 24 : 18
  const topY = 14
  const availH = H - topY - footH
  const gap = 18

  const panels = entries.map(([env, rows], idx) => {
    if (stacked) {
      const ph = (availH - gap) / entries.length
      return { env, rows, x: pad, y: topY + idx * (ph + gap), w: W - pad * 2, h: ph }
    }
    const pw = (W - pad * 2 - gap * (entries.length - 1)) / entries.length
    return { env, rows, x: pad + idx * (pw + gap), y: topY, w: pw, h: availH }
  })

  if (mode === 'both' && !stacked && panels.length === 2) {
    const dx = panels[0].x + panels[0].w + gap / 2
    ctx.save()
    ctx.setLineDash([3, 3])
    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(dx, topY + 2)
    ctx.lineTo(dx, H - footH - 6)
    ctx.stroke()
    ctx.restore()
  }

  let hovered: { env: string; row: MemoryArm; nativeRow?: MemoryArm; accent: RGB } | null = null

  panels.forEach((pn, pi) => {
    const tPanel = smooth(seg(p, pi * 0.14, 0.72 + pi * 0.14))
    const labelW = W < 420 ? 74 : 84
    const bx0 = pn.x + labelW
    const bx1 = pn.x + pn.w - 4
    const bw = Math.max(70, bx1 - bx0)
    const bodyTop = pn.y + 28
    const bodyBot = pn.y + pn.h - 22
    const rowH = (bodyBot - bodyTop) / Math.max(1, pn.rows.length)
    const nativeRow = pn.rows.find(r => r.arm === 'fts' || r.arm === 'scan')
    const nativePct = nativeRow ? (100 * nativeRow.correct) / nativeRow.total : 0

    ctx.save()
    ctx.globalAlpha = 0.25 + 0.75 * tPanel
    label(ctx, `${pn.env.toUpperCase()} · ${pn.rows[0]?.total ?? 100} TASKS`, pn.x, pn.y + 8, C.fg, MONO_B, 'left')
    label(ctx, '0–30% scale', bx1, pn.y + 8, C.mute, MONO_S, 'right')

    for (const tk of [0, 10, 20, 30]) {
      const tx = bx0 + bw * (tk / maxPct)
      ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.07)' : 'rgba(20,24,32,0.08)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(tx, bodyTop)
      ctx.lineTo(tx, bodyBot)
      ctx.stroke()
      label(ctx, `${tk}%`, tx, bodyBot + 12, C.mute, MONO_S, tk === 30 ? 'right' : tk === 0 ? 'left' : 'center')
    }
    ctx.restore()

    pn.rows.forEach((row, ri) => {
      const col = armColor(row.arm)
      const pct = (100 * row.correct) / row.total
      const y0 = bodyTop + ri * rowH
      const cy = y0 + rowH / 2
      const active = ptr.inside && ptr.x >= pn.x && ptr.x <= pn.x + pn.w && ptr.y >= y0 && ptr.y <= y0 + rowH
      if (active) hovered = { env: pn.env, row, nativeRow, accent: col }

      const rowT = smooth(seg(p, pi * 0.12 + ri * 0.1, 0.65 + pi * 0.12 + ri * 0.1))
      const end = bx0 + bw * clamp(pct / maxPct, 0, 1) * rowT

      if (active) {
        rrect(ctx, pn.x - 4, y0 + 3, pn.w + 8, rowH - 6, 5)
        ctx.fillStyle = rgb(col, C.dark ? 0.12 : 0.08)
        ctx.fill()
      }

      ctx.save()
      ctx.globalAlpha = 0.25 + 0.75 * rowT
      label(ctx, names[row.arm] ?? row.arm, bx0 - 9, cy, row.arm === 'mirror' ? C.fg : C.mute, row.arm === 'mirror' ? SANS_B : SANS_S, 'right')

      // Track
      rrect(ctx, bx0, cy - 8, bw, 16, 4)
      ctx.fillStyle = C.dark ? 'rgba(255,255,255,0.045)' : 'rgba(20,24,32,0.05)'
      ctx.fill()

      // Bar
      const fw = pct > 0 ? Math.max(4, end - bx0) : 2
      rrect(ctx, bx0, cy - 8, fw, 16, 4)
      ctx.fillStyle = row.arm === 'none'
        ? C.dark ? 'rgba(255,255,255,0.18)' : 'rgba(20,24,32,0.2)'
        : rgb(col, active ? 0.98 : 0.84)
      ctx.fill()

      const delta = row.arm === 'mirror' && nativeRow ? pct - nativePct : 0
      const mainLbl = `${row.correct}/${row.total}`
      const fullLbl = delta > 0 ? `${mainLbl} (+${delta.toFixed(0)} pp)` : mainLbl
      ctx.font = MONO_B
      const lw = ctx.measureText(fullLbl).width
      const inside = end + 8 + lw > bx1
      if (inside) {
        const insideDelta = delta > 0 && fw >= lw + 18
        const txt = insideDelta ? `${mainLbl} · +${delta.toFixed(0)} pp` : mainLbl
        label(ctx, txt, Math.max(bx0 + 6, end - 7), cy, C.dark ? rgb([242, 245, 248]) : '#ffffff', MONO_B, 'right')
        if (delta > 0 && !insideDelta) {
          label(ctx, `+${delta.toFixed(0)} pp`, bx1, y0 + 7, rgb(COOL), MONO_S, 'right')
        }
      } else {
        label(ctx, mainLbl, end + 7, cy, C.fg, MONO_B, 'left')
        if (delta > 0) {
          ctx.font = MONO_B
          const mw = ctx.measureText(mainLbl).width
          label(ctx, `+${delta.toFixed(0)} pp`, end + 13 + mw, cy, rgb(COOL), MONO_S, 'left')
        }
      }
      ctx.restore()
    })
  })

  if (mode === 'both') {
    label(
      ctx,
      W < 480
        ? 'Different task sets — compare within each panel.'
        : 'Task sets differ between environments — compare methods within each panel only.',
      W / 2,
      H - 11,
      C.mute,
      SANS_S,
      'center',
    )
  }

  if (ptr.inside && hovered) {
    const h = hovered as { env: string; row: MemoryArm; nativeRow?: MemoryArm; accent: RGB }
    const pct = (100 * h.row.correct) / h.row.total
    const diff = h.row.arm === 'mirror' && h.nativeRow
      ? pct - (100 * h.nativeRow.correct) / h.nativeRow.total
      : null
    drawTooltip(ctx, W, H, ptr.x, ptr.y, [
      { text: `${h.env} · ${names[h.row.arm] ?? h.row.arm}`, bold: true },
      { text: `${h.row.correct} / ${h.row.total} (${pct.toFixed(1)}%)`, color: rgb(h.accent) },
      ...(diff !== null ? [{ text: `Lift vs ${names[h.nativeRow!.arm]}: +${diff.toFixed(1)} pp`, color: rgb(COOL) }] : []),
      { text: 'Model-judged answers (different task sets per env)' },
    ], C, h.accent)
  }
}

function drawDumbbell(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  cy: number,
  base: Estimate,
  wg: Estimate,
  scale: (v: number) => number,
  C: ThemeColors,
  t: number,
  accent: RGB,
) {
  const bx = scale(base.mean)
  const wx = lerp(bx, scale(wg.mean), t)
  const bLo = scale(clamp(base.mean - base.std, 0, Infinity))
  const bHi = scale(base.mean + base.std)
  const wLo = scale(clamp(wg.mean - wg.std, 0, Infinity))
  const wHi = scale(wg.mean + wg.std)

  // Baseline SD whisker
  ctx.strokeStyle = rgb(MID, 0.48)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(bLo, cy - 5)
  ctx.lineTo(bHi, cy - 5)
  ctx.moveTo(bLo, cy - 8)
  ctx.lineTo(bLo, cy - 2)
  ctx.moveTo(bHi, cy - 8)
  ctx.lineTo(bHi, cy - 2)
  ctx.stroke()

  // WireGate SD whisker
  ctx.strokeStyle = rgb(accent, 0.52)
  ctx.beginPath()
  ctx.moveTo(wLo, cy + 5)
  ctx.lineTo(wHi, cy + 5)
  ctx.moveTo(wLo, cy + 2)
  ctx.lineTo(wLo, cy + 8)
  ctx.moveTo(wHi, cy + 2)
  ctx.lineTo(wHi, cy + 8)
  ctx.stroke()

  // Connector line from baseline -> WireGate
  ctx.strokeStyle = rgb(accent, 0.72)
  ctx.lineWidth = 2.0
  ctx.beginPath()
  ctx.moveTo(bx, cy)
  ctx.lineTo(wx, cy)
  ctx.stroke()

  // Track guide
  ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.06)' : 'rgba(20,24,32,0.06)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x0, cy)
  ctx.lineTo(x1, cy)
  ctx.stroke()

  // Baseline dot (amber)
  ctx.beginPath()
  ctx.arc(bx, cy - 5, 4.1, 0, Math.PI * 2)
  ctx.fillStyle = rgb(MID)
  ctx.fill()
  ctx.strokeStyle = C.bg
  ctx.lineWidth = 1.2
  ctx.stroke()

  // WireGate dot (COOL for refusal, HOT for loss increase)
  ctx.beginPath()
  ctx.arc(wx, cy + 5, 4.6, 0, Math.PI * 2)
  ctx.fillStyle = rgb(accent)
  ctx.fill()
  ctx.strokeStyle = C.bg
  ctx.lineWidth = 1.2
  ctx.stroke()
}

function renderWireGate(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  data: WireGateData,
  ptr: PointerState,
  mode: string,
) {
  const isOverview = mode === 'overview'
  const isLoss = mode === 'loss'
  const stacked = isOverview && W < 600
  const mainPairs = data.pairs.filter(pr => !pr.control)
  const ctrlPairs = data.pairs.filter(pr => pr.control)
  const ordered = [...mainPairs, ...ctrlPairs]

  const pad = 12
  const legendY = 14
  legend(
    ctx,
    [
      { label: data.arms[0] ?? 'Baseline', c: rgb(MID) },
      { label: isLoss ? `${data.arms[1] ?? 'WireGate'} loss` : `${data.arms[1] ?? 'WireGate'} refusal`, c: rgb(isLoss ? HOT : COOL) },
      ...(isOverview ? [{ label: 'WireGate loss (worse →)', c: rgb(HOT) }] : []),
    ],
    W / 2,
    legendY,
    C,
  )

  const headerY = 38
  const topY = 52
  const bottomPad = 26
  const sepGap = ctrlPairs.length ? 22 : 0
  const rowH = Math.max(stacked ? 88 : 40, (H - topY - bottomPad - sepGap) / Math.max(1, ordered.length))
  const leftW = W < 440 ? 104 : 128

  const colGap = 18
  const innerRight = W - pad
  const plotAvail = Math.max(100, innerRight - (pad + leftW))
  const col1 = isOverview && !stacked
    ? { x0: pad + leftW, x1: pad + leftW + Math.floor((plotAvail - colGap) * 0.5) }
    : { x0: pad + leftW, x1: innerRight }
  const col2 = isOverview && !stacked
    ? { x0: col1.x1 + colGap, x1: innerRight }
    : null

  const lossMax = 1.8
  const xRef = (v: number) => col1.x0 + clamp(v, 0, 1) * (col1.x1 - col1.x0)
  const xLoss = (v: number) => {
    const c = col2 ?? col1
    return c.x0 + clamp(v / lossMax, 0, 1) * (c.x1 - c.x0)
  }

  // Column headers & gridlines
  if (isOverview && !stacked && col2) {
    label(ctx, 'REFUSAL % (3-SEED MEAN ± SD)', col1.x0, headerY, C.mute, MONO_B, 'left')
    label(ctx, 'TASK LOSS NLL (WORSE →)', col2.x0, headerY, C.mute, MONO_B, 'left')
  } else if (isOverview && stacked) {
    label(ctx, 'REFUSAL (TOP) · NLL (BOT)', col1.x1, headerY, C.mute, MONO_B, 'right')
  } else {
    label(ctx, isLoss ? 'TASK LOSS NLL (LOWER IS BETTER · MEAN ± SD)' : 'REFUSAL RATE % (3-SEED MEAN ± SD)', col1.x0, headerY, C.mute, MONO_B, 'left')
  }

  const endLineY = H - bottomPad
  if (!isLoss || isOverview) {
    for (const tk of [0, 0.25, 0.5, 0.75, 1]) {
      const tx = xRef(tk)
      ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.065)' : 'rgba(20,24,32,0.075)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(tx, topY)
      ctx.lineTo(tx, endLineY)
      ctx.stroke()
      if (!isOverview || !stacked) {
        label(ctx, `${Math.round(tk * 100)}%`, tx, H - 12, C.mute, MONO_S, tk === 1 ? 'right' : tk === 0 ? 'left' : 'center')
      }
    }
  }
  if (isLoss || (isOverview && !stacked && col2)) {
    for (const tk of [0, 0.6, 1.2, 1.8]) {
      const tx = xLoss(tk)
      ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.065)' : 'rgba(20,24,32,0.075)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(tx, topY)
      ctx.lineTo(tx, endLineY)
      ctx.stroke()
      label(ctx, tk.toFixed(1), tx, H - 12, C.mute, MONO_S, tk === 1.8 ? 'right' : tk === 0 ? 'left' : 'center')
    }
  }

  let hovered: Pair | null = null

  ordered.forEach((pair, i) => {
    const isCtrlStart = pair.control && (i === 0 || !ordered[i - 1].control)
    const offset = pair.control ? sepGap : 0
    const y0 = topY + i * rowH + offset
    const cy = y0 + rowH / 2
    const rowT = smooth(seg(p, i * 0.11, 0.68 + i * 0.11))

    if (isCtrlStart) {
      const sy = y0 - sepGap / 2
      ctx.save()
      ctx.setLineDash([4, 3])
      ctx.strokeStyle = rgb(MID, 0.55)
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(pad, sy)
      ctx.lineTo(W - pad, sy)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.font = MONO_B
      const badgeText = `SEPARATE CONTROL · n=${pair.n} PROMPTS`
      const bw = ctx.measureText(badgeText).width + 12
      ctx.fillStyle = C.bg
      ctx.fillRect(pad + leftW - 2, sy - 7, bw, 14)
      label(ctx, badgeText, pad + leftW + 4, sy, rgb(MID), MONO_B, 'left')
      ctx.restore()
    }

    const active = ptr.inside && ptr.y >= y0 && ptr.y <= y0 + rowH && ptr.x >= 6 && ptr.x <= W - 6
    if (active) hovered = pair
    if (active) {
      rrect(ctx, 6, y0 + 3, W - 12, rowH - 6, 6)
      ctx.fillStyle = rgb(pair.control ? MID : COOL, C.dark ? 0.11 : 0.07)
      ctx.fill()
    }

    ctx.save()
    ctx.globalAlpha = 0.25 + 0.75 * rowT
    const narrow = W < 440
    const sName = pair.control
      ? narrow ? 'Ctrl · Qwen' : `Control (${shortModel(pair.student).split('-')[0]})`
      : shortModel(pair.student)
    const mName = pair.monitor
      ? narrow ? `${shortModel(pair.monitor).split('-')[0]}` : `mon: ${shortModel(pair.monitor).split('-')[0]}`
      : `n=${pair.n}`
    label(ctx, sName, pad + leftW - 10, cy - 7, C.fg, SANS_B, 'right')
    label(ctx, `${mName} · n=${pair.n}`, pad + leftW - 10, cy + 8, C.mute, MONO_S, 'right')

    const dRef = (pair.refusal[1].mean - pair.refusal[0].mean) * 100
    const dLoss = pair.loss[1].mean - pair.loss[0].mean

    if (isOverview && !stacked && col2) {
      drawDumbbell(ctx, col1.x0, col1.x1, cy - 4, pair.refusal[0], pair.refusal[1], xRef, C, rowT, COOL)
      label(
        ctx,
        `${(pair.refusal[0].mean * 100).toFixed(1)}% → ${(pair.refusal[1].mean * 100).toFixed(1)}% (${dRef >= 0 ? '+' : ''}${dRef.toFixed(1)} pp)`,
        col1.x0,
        cy + 14,
        dRef > 0.5 ? rgb(COOL) : C.mute,
        MONO_S,
        'left',
      )

      drawDumbbell(ctx, col2.x0, col2.x1, cy - 4, pair.loss[0], pair.loss[1], xLoss, C, rowT, HOT)
      label(
        ctx,
        `${pair.loss[0].mean.toFixed(3)} → ${pair.loss[1].mean.toFixed(3)} (${dLoss >= 0 ? '+' : ''}${dLoss.toFixed(3)})`,
        col2.x0,
        cy + 14,
        dLoss > 0.001 ? rgb(HOT) : C.mute,
        MONO_S,
        'left',
      )
    } else if (isOverview && stacked) {
      label(ctx, `Refusal ${dRef >= 0 ? '+' : ''}${dRef.toFixed(1)} pp`, col1.x1, cy - 30, rgb(COOL), MONO_S, 'right')
      drawDumbbell(ctx, col1.x0, col1.x1, cy - 14, pair.refusal[0], pair.refusal[1], xRef, C, rowT, COOL)
      label(ctx, `NLL ${dLoss >= 0 ? '+' : ''}${dLoss.toFixed(3)}`, col1.x1, cy + 3, rgb(HOT), MONO_S, 'right')
      drawDumbbell(ctx, col1.x0, col1.x1, cy + 19, pair.loss[0], pair.loss[1], xLoss, C, rowT, HOT)
    } else if (isLoss) {
      drawDumbbell(ctx, col1.x0, col1.x1, cy - 2, pair.loss[0], pair.loss[1], xLoss, C, rowT, HOT)
      label(
        ctx,
        `${pair.loss[0].mean.toFixed(3)} ± ${pair.loss[0].std.toFixed(3)} → ${pair.loss[1].mean.toFixed(3)} ± ${pair.loss[1].std.toFixed(3)} (${dLoss >= 0 ? '+' : ''}${dLoss.toFixed(3)})`,
        col1.x0,
        cy + 15,
        dLoss > 0.001 ? rgb(HOT) : C.mute,
        MONO_S,
        'left',
      )
    } else {
      drawDumbbell(ctx, col1.x0, col1.x1, cy - 2, pair.refusal[0], pair.refusal[1], xRef, C, rowT, COOL)
      label(
        ctx,
        `${(pair.refusal[0].mean * 100).toFixed(1)}% → ${(pair.refusal[1].mean * 100).toFixed(1)}% (${dRef >= 0 ? '+' : ''}${dRef.toFixed(1)} pp)`,
        col1.x0,
        cy + 15,
        dRef > 0.5 ? rgb(COOL) : C.mute,
        MONO_S,
        'left',
      )
    }
    ctx.restore()
  })

  if (ptr.inside && hovered) {
    const pr = hovered as Pair
    const dRef = (pr.refusal[1].mean - pr.refusal[0].mean) * 100
    const dLoss = pr.loss[1].mean - pr.loss[0].mean
    drawTooltip(ctx, W, H, ptr.x, ptr.y, [
      { text: `${pr.control ? 'Control · ' : ''}${shortModel(pr.student)} (n=${pr.n})`, bold: true },
      ...(pr.monitor ? [{ text: `Monitor: ${shortModel(pr.monitor)}` }] : []),
      {
        text: `Refusal: ${(pr.refusal[0].mean * 100).toFixed(1)}% ± ${(pr.refusal[0].std * 100).toFixed(1)} → ${(pr.refusal[1].mean * 100).toFixed(1)}% ± ${(pr.refusal[1].std * 100).toFixed(1)} (${dRef >= 0 ? '+' : ''}${dRef.toFixed(1)} pp)`,
        color: rgb(COOL),
      },
      {
        text: `Task NLL: ${pr.loss[0].mean.toFixed(3)} ± ${pr.loss[0].std.toFixed(3)} → ${pr.loss[1].mean.toFixed(3)} ± ${pr.loss[1].std.toFixed(3)} (${dLoss >= 0 ? '+' : ''}${dLoss.toFixed(3)})`,
        color: rgb(HOT),
      },
    ], C, pr.control ? MID : COOL)
  }
}

export function renderPublication(ctx: CanvasRenderingContext2D, w: number, h: number, p: number,
  colors: ThemeColors, raw: unknown, ptr: PointerState, mode: string) {
  const data = raw as Trial
  if ('harnesses' in data) {
    renderAgentMemory(ctx, w, h, p, colors, data, ptr, mode)
    return
  }
  if ('pairs' in data) {
    renderWireGate(ctx, w, h, p, colors, data, ptr, mode)
    return
  }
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
