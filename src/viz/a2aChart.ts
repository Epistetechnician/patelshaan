import {
  COOL,
  HOT,
  MID,
  MONO_B,
  MONO_S,
  SANS_B,
  SANS_S,
  chip,
  clamp,
  drawTooltip,
  label,
  lerp,
  rgb,
  rrect,
  seg,
  smooth,
  type PointerState,
  type RGB,
  type ThemeColors,
} from './postAnim'

export type A2AChannel = {
  arm: string
  accuracy_pct: number
  mean_payload_bytes: number
  mean_wall_ms: number
  channel_type?: string
  custody_tier?: string
  monitorability?: string
}

export type A2AData = {
  tasks?: number
  channels: A2AChannel[]
  probe?: A2AChannel
}

const META: Record<string, { short: string; badge: string; tone: RGB }> = {
  playbox_dense_hybrid: { short: 'Hybrid', badge: 'Action-gated', tone: COOL },
  english: { short: 'English', badge: 'Auditable', tone: MID },
  neuralese_kv_inject: { short: 'Direct KV', badge: 'Opaque', tone: HOT },
  platos_key_ub_probe: { short: 'Wire probe', badge: 'Linear probe', tone: MID },
}

function fmtBytes(b: number): string {
  if (b >= 1_000_000) {
    const mb = b / 1_000_000
    return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(2)} MB`
  }
  if (b >= 10_000) return `${(b / 1_000).toFixed(0)} kB`
  if (b >= 1_000) return `${b.toLocaleString('en-US')} B`
  return `${Math.round(b)} B`
}

function fmtMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms.toFixed(1)} ms`
}

function haloText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  bg: string,
  font: string,
  align: CanvasTextAlign = 'left',
) {
  ctx.save()
  ctx.font = font
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 3.6
  ctx.strokeStyle = bg
  ctx.strokeText(text, x, y)
  ctx.fillStyle = fill
  ctx.fillText(text, x, y)
  ctx.restore()
}

function channelTooltip(c: A2AChannel, tasks: number, isProbe = false) {
  const m = META[c.arm] ?? { short: c.arm, badge: c.monitorability ?? '—', tone: COOL }
  const solved = Math.round((c.accuracy_pct / 100) * tasks)
  return [
    { text: isProbe ? `${m.short} · separate check` : `${m.short} · ${c.monitorability ?? m.badge}`, bold: true },
    ...(c.channel_type ? [{ text: c.channel_type }] : []),
    {
      text: isProbe
        ? `Probe score: ${c.accuracy_pct.toFixed(1)}% (not 60 tasks)`
        : `Accuracy: ${c.accuracy_pct.toFixed(2)}% (${solved}/${tasks} tasks)`,
      color: rgb(m.tone),
    },
    { text: `Payload: ${Math.round(c.mean_payload_bytes).toLocaleString('en-US')} B mean` },
    { text: `Wall time: ${c.mean_wall_ms.toLocaleString('en-US', { maximumFractionDigits: 2 })} ms mean` },
    ...(c.custody_tier ? [{ text: `Custody: ${c.custody_tier}` }] : []),
  ]
}

function drawOverview(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  data: A2AData,
  ptr: PointerState,
) {
  const tasks = data.tasks ?? 60
  const byAcc = [...data.channels].sort((a, b) => b.accuracy_pct - a.accuracy_pct)
  const hybrid = data.channels.find(c => c.arm === 'playbox_dense_hybrid')
  const english = data.channels.find(c => c.arm === 'english')
  const kv = data.channels.find(c => c.arm === 'neuralese_kv_inject')
  const stacked = W < 620

  const pad = 12
  const scat = stacked
    ? { x: 42, y: 40, w: W - 56, h: 168 }
    : { x: 44, y: 40, w: Math.round(W * 0.56) - 52, h: H - 76 }

  const rail = stacked
    ? { x: pad, y: scat.y + scat.h + 44, w: W - pad * 2, h: H - (scat.y + scat.h + 52) }
    : { x: scat.x + scat.w + 24, y: 20, w: W - (scat.x + scat.w + 24) - pad, h: H - 34 }

  const minLog = 1.85 // ~70 B
  const maxLog = 6.55 // ~3.5 MB
  const maxY = 20
  const px = (bytes: number) => scat.x + ((Math.log10(Math.max(1, bytes)) - minLog) / (maxLog - minLog)) * scat.w
  const py = (acc: number) => scat.y + scat.h - (acc / maxY) * scat.h

  const tAxes = smooth(seg(p, 0, 0.28))
  const tFront = smooth(seg(p, 0.16, 0.55))
  const tPts = smooth(seg(p, 0.24, 0.65))
  const tDiff = smooth(seg(p, 0.52, 0.85))
  const tRail = smooth(seg(p, 0.35, 0.88))
  const tProbe = smooth(seg(p, 0.68, 1.0))

  // Panel headers
  ctx.save()
  ctx.globalAlpha = 0.25 + 0.75 * tAxes
  label(ctx, 'ACCURACY VS. PAYLOAD (LOG₁₀)', scat.x, scat.y - 20, C.mute, MONO_B, 'left')
  label(ctx, `${tasks} tasks · A100`, scat.x + scat.w, scat.y - 20, C.mute, MONO_S, 'right')

  // Shaded optimal upper-left envelope
  const grad = ctx.createLinearGradient(scat.x, scat.y, scat.x + scat.w * 0.62, scat.y + scat.h * 0.68)
  grad.addColorStop(0, rgb(COOL, C.dark ? 0.14 : 0.09))
  grad.addColorStop(1, rgb(COOL, 0))
  ctx.fillStyle = grad
  rrect(ctx, scat.x, scat.y, scat.w, scat.h, 6)
  ctx.fill()

  // Subtle corner cue
  label(ctx, stacked ? '↖ better' : 'Better: smaller & higher ↑', scat.x + 8, scat.y + 12, rgb(COOL, C.dark ? 0.88 : 0.92), MONO_S, 'left')

  // Plot frame & ticks
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  rrect(ctx, scat.x, scat.y, scat.w, scat.h, 6)
  ctx.stroke()

  const yTicks = [0, 5, 10, 15, 20]
  for (const yt of yTicks) {
    const yy = py(yt)
    if (yt > 0 && yt < maxY) {
      ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.065)' : 'rgba(20,24,32,0.075)'
      ctx.beginPath()
      ctx.moveTo(scat.x + 1, yy)
      ctx.lineTo(scat.x + scat.w - 1, yy)
      ctx.stroke()
    }
    label(ctx, `${yt}%`, scat.x - 7, yy, C.mute, MONO_S, 'right')
  }

  const xTicks: [number, string][] = [
    [100, '100 B'],
    [1_000, '1 kB'],
    [10_000, '10 kB'],
    [100_000, '100 kB'],
    [1_000_000, '1 MB'],
  ]
  for (const [val, txt] of xTicks) {
    const xx = px(val)
    ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.065)' : 'rgba(20,24,32,0.075)'
    ctx.beginPath()
    ctx.moveTo(xx, scat.y + 1)
    ctx.lineTo(xx, scat.y + scat.h - 1)
    ctx.stroke()
    if (!stacked || val !== 10_000) {
      label(ctx, txt, xx, scat.y + scat.h + 13, C.mute, MONO_S, 'center')
    }
  }
  ctx.restore()

  // Pareto dominance polyline (English -> Hybrid) with faint shaded region behind it
  if (english && hybrid) {
    const ex = px(english.mean_payload_bytes)
    const ey = py(english.accuracy_pct)
    const hx = px(hybrid.mean_payload_bytes)
    const hy = py(hybrid.accuracy_pct)
    const curX = lerp(ex, hx, tFront)
    const curY = lerp(ey, hy, tFront)

    ctx.save()
    ctx.globalAlpha = tFront
    // Shaded dominated-below region hint under Hybrid
    ctx.fillStyle = rgb(HOT, C.dark ? 0.055 : 0.04)
    ctx.beginPath()
    ctx.moveTo(hx, hy)
    ctx.lineTo(scat.x + scat.w, hy)
    ctx.lineTo(scat.x + scat.w, scat.y + scat.h)
    ctx.lineTo(hx, scat.y + scat.h)
    ctx.closePath()
    ctx.fill()

    // Frontier dashed line
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = rgb(COOL, 0.85)
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(ex, ey)
    ctx.lineTo(curX, curY)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()
  }

  // Tradeoff callout bridge from Hybrid to Direct KV
  if (hybrid && kv && tDiff > 0.02) {
    const hx = px(hybrid.mean_payload_bytes)
    const hy = py(hybrid.accuracy_pct)
    const kx = px(kv.mean_payload_bytes)
    const ky = py(kv.accuracy_pct)
    const ratio = Math.round(kv.mean_payload_bytes / hybrid.mean_payload_bytes)
    const drop = (hybrid.accuracy_pct - kv.accuracy_pct).toFixed(1)

    ctx.save()
    ctx.globalAlpha = tDiff * 0.9
    ctx.setLineDash([2.5, 3.5])
    ctx.strokeStyle = rgb(HOT, 0.65)
    ctx.lineWidth = 1.15
    ctx.beginPath()
    ctx.moveTo(hx + 7, hy + 5)
    ctx.quadraticCurveTo(lerp(hx, kx, 0.52), lerp(hy, ky, 0.25), lerp(hx + 7, kx - 7, tDiff), lerp(hy + 5, ky - 5, tDiff))
    ctx.stroke()
    ctx.setLineDash([])

    const mx = lerp(hx, kx, stacked ? 0.58 : 0.54)
    const my = lerp(hy, ky, stacked ? 0.28 : 0.36)
    const txt = `${ratio.toLocaleString('en-US')}× larger · −${drop} pp`
    haloText(ctx, txt, mx, my, rgb(HOT, 0.96), C.bg, MONO_S, 'center')
    ctx.restore()
  }

  // Scatter points + direct labels
  const plotPts = data.channels.map(c => {
    const m = META[c.arm] ?? { short: c.arm, badge: '', tone: COOL }
    return { c, m, x: px(c.mean_payload_bytes), y: py(c.accuracy_pct) }
  })

  // Determine hovered item first so both scatter + rail cross-highlight!
  let hoveredKey: string | null = null
  if (ptr.inside) {
    let bestDist = Infinity
    for (const pt of plotPts) {
      const d = Math.hypot(ptr.x - pt.x, ptr.y - pt.y)
      if (d <= 22 && d < bestDist) {
        bestDist = d
        hoveredKey = pt.c.arm
      }
    }
  }

  // Compute rail card geometry up front so cross-highlighting works both ways
  const cardGap = 7
  const probeH = stacked ? 54 : 64
  const railHeaderH = stacked ? 14 : 20
  const cardsAvail = rail.h - railHeaderH - probeH - 16
  const cardH = Math.max(54, Math.floor((cardsAvail - cardGap * (byAcc.length - 1)) / byAcc.length))
  const cardRects = byAcc.map((c, i) => ({
    c,
    x: rail.x,
    y: rail.y + railHeaderH + i * (cardH + cardGap),
    w: rail.w,
    h: cardH,
  }))
  const probeRect = {
    x: rail.x,
    y: rail.y + railHeaderH + byAcc.length * (cardH + cardGap) + 6,
    w: rail.w,
    h: Math.max(46, Math.min(probeH, rail.y + rail.h - (rail.y + railHeaderH + byAcc.length * (cardH + cardGap) + 6))),
  }

  if (ptr.inside && !hoveredKey) {
    for (const cr of cardRects) {
      if (ptr.x >= cr.x && ptr.x <= cr.x + cr.w && ptr.y >= cr.y && ptr.y <= cr.y + cr.h) {
        hoveredKey = cr.c.arm
        break
      }
    }
    if (!hoveredKey && data.probe &&
      ptr.x >= probeRect.x && ptr.x <= probeRect.x + probeRect.w &&
      ptr.y >= probeRect.y && ptr.y <= probeRect.y + probeRect.h) {
      hoveredKey = data.probe.arm
    }
  }

  // Draw scatter nodes
  for (const pt of plotPts) {
    const active = hoveredKey === pt.c.arm
    const r = active ? 7.2 : pt.c.arm === 'playbox_dense_hybrid' ? 6.2 : 5.2
    ctx.save()
    ctx.globalAlpha = 0.25 + 0.75 * tPts
    // Outer ring glow
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, r + (active ? 6.5 : 4.5), 0, Math.PI * 2)
    ctx.fillStyle = rgb(pt.m.tone, active ? 0.3 : 0.16)
    ctx.fill()
    // Core dot
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2)
    ctx.fillStyle = rgb(pt.m.tone, 1)
    ctx.fill()
    ctx.strokeStyle = C.bg
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.restore()

    // Non-overlapping direct labels anchored per channel role
    ctx.save()
    ctx.globalAlpha = tPts
    if (pt.c.arm === 'playbox_dense_hybrid') {
      haloText(ctx, `Hybrid · ${pt.c.accuracy_pct.toFixed(2)}%`, pt.x + 11, pt.y - 16, C.fg, C.bg, MONO_B, 'left')
      haloText(ctx, `${fmtBytes(pt.c.mean_payload_bytes)} · frontier`, pt.x + 11, pt.y - 2, C.mute, C.bg, MONO_S, 'left')
    } else if (pt.c.arm === 'english') {
      haloText(ctx, `English · ${pt.c.accuracy_pct.toFixed(1)}%`, pt.x + 10, pt.y + 1, C.fg, C.bg, MONO_B, 'left')
      haloText(ctx, `${fmtBytes(pt.c.mean_payload_bytes)} · auditable`, pt.x + 10, pt.y + 15, C.mute, C.bg, MONO_S, 'left')
    } else {
      haloText(ctx, `Direct KV · ${pt.c.accuracy_pct.toFixed(2)}%`, pt.x - 12, pt.y - 16, C.fg, C.bg, MONO_B, 'right')
      haloText(ctx, `${fmtBytes(pt.c.mean_payload_bytes)} · opaque`, pt.x - 12, pt.y - 2, C.mute, C.bg, MONO_S, 'right')
    }
    ctx.restore()
  }

  // Right rail header
  ctx.save()
  ctx.globalAlpha = 0.25 + 0.75 * tRail
  label(ctx, 'CHANNEL SCORECARD', rail.x, rail.y + 5, C.mute, MONO_B, 'left')
  label(ctx, 'n/60 · size · time', rail.x + rail.w, rail.y + 5, C.mute, MONO_S, 'right')
  ctx.restore()

  // Scorecard rows
  cardRects.forEach((cr, i) => {
    const m = META[cr.c.arm] ?? { short: cr.c.arm, badge: cr.c.monitorability ?? '—', tone: COOL }
    const active = hoveredKey === cr.c.arm
    const solved = Math.round((cr.c.accuracy_pct / 100) * tasks)
    const rowT = smooth(seg(p, 0.32 + i * 0.09, 0.74 + i * 0.09))

    ctx.save()
    ctx.globalAlpha = 0.25 + 0.75 * rowT
    rrect(ctx, cr.x, cr.y, cr.w, cr.h, 6)
    ctx.fillStyle = active
      ? rgb(m.tone, C.dark ? 0.16 : 0.1)
      : C.dark ? 'rgba(255,255,255,0.03)' : 'rgba(20,24,32,0.03)'
    ctx.fill()
    ctx.strokeStyle = active ? rgb(m.tone, 0.85) : C.line
    ctx.lineWidth = active ? 1.4 : 1
    ctx.stroke()

    // Left accent edge
    rrect(ctx, cr.x, cr.y + 7, 3, cr.h - 14, 1.5)
    ctx.fillStyle = rgb(m.tone, active ? 1 : 0.82)
    ctx.fill()

    // Title + badge + exact percentage
    const innerX = cr.x + 11
    const innerR = cr.x + cr.w - 10
    const row1Y = cr.y + (cr.h >= 50 ? 15 : 13)
    label(ctx, m.short, innerX, row1Y, C.fg, SANS_B, 'left')

    ctx.font = SANS_B
    const nameW = ctx.measureText(m.short).width
    ctx.font = MONO_S
    const badgeW = ctx.measureText(m.badge).width + 10
    const pctText = `${cr.c.accuracy_pct.toFixed(2)}%`
    if (innerX + nameW + 8 + badgeW < innerR - 54) {
      chip(ctx, innerX + nameW + 8, row1Y - 8, badgeW, 16, m.badge, {
        r: 4,
        fill: rgb(m.tone, C.dark ? 0.14 : 0.11),
        stroke: rgb(m.tone, 0.45),
        lw: 0.9,
        color: C.dark ? rgb([236, 238, 242]) : C.fg,
      })
    }
    label(ctx, pctText, innerR, row1Y, rgb(m.tone), MONO_B, 'right')

    // Accuracy bar (scaled 0..20% so differences among the 3 arms are legible, explicitly annotated)
    const barY = cr.y + (cr.h >= 54 ? 28 : 24)
    const barW = innerR - innerX
    rrect(ctx, innerX, barY, barW, 4, 2)
    ctx.fillStyle = C.dark ? 'rgba(255,255,255,0.08)' : 'rgba(20,24,32,0.08)'
    ctx.fill()
    rrect(ctx, innerX, barY, Math.max(2, barW * (cr.c.accuracy_pct / 20) * rowT), 4, 2)
    ctx.fillStyle = rgb(m.tone, 0.95)
    ctx.fill()

    // Sub-meta row
    const metaY = cr.y + cr.h - 10
    label(ctx, `${solved}/${tasks} solved`, innerX, metaY, C.mute, MONO_S, 'left')
    label(ctx, `${fmtBytes(cr.c.mean_payload_bytes)} · ${fmtMs(cr.c.mean_wall_ms)}`, innerR, metaY, C.mute, MONO_S, 'right')
    ctx.restore()
  })

  // Quarantined probe inset (NEVER drawn on the same task axis!)
  if (data.probe) {
    const active = hoveredKey === data.probe.arm
    ctx.save()
    ctx.globalAlpha = 0.25 + 0.75 * tProbe
    rrect(ctx, probeRect.x, probeRect.y, probeRect.w, probeRect.h, 6)
    ctx.fillStyle = active
      ? rgb(MID, C.dark ? 0.14 : 0.1)
      : C.dark ? 'rgba(224,168,63,0.055)' : 'rgba(224,168,63,0.07)'
    ctx.fill()
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = active ? rgb(MID, 0.95) : rgb(MID, 0.55)
    ctx.lineWidth = 1.15
    ctx.stroke()
    ctx.setLineDash([])

    const px0 = probeRect.x + 10
    const pxR = probeRect.x + probeRect.w - 10
    label(ctx, 'SEPARATE WIRE PROBE · NOT A SOLVER', px0, probeRect.y + 13, rgb(MID, C.dark ? 0.96 : 0.98), MONO_B, 'left')
    label(
      ctx,
      `${data.probe.accuracy_pct.toFixed(0)}% · ${fmtBytes(data.probe.mean_payload_bytes)} · ${fmtMs(data.probe.mean_wall_ms)}`,
      px0,
      probeRect.y + 30,
      C.fg,
      MONO_S,
      'left',
    )
    if (probeRect.h >= 54) {
      label(ctx, 'Held-out linear monitorability check', px0, probeRect.y + 46, C.mute, SANS_S, 'left')
    } else {
      label(ctx, 'linear probe', pxR, probeRect.y + 30, C.mute, MONO_S, 'right')
    }
    ctx.restore()
  }

  // Tooltip for active channel or probe
  if (ptr.inside && hoveredKey) {
    const isProbe = Boolean(data.probe && hoveredKey === data.probe.arm)
    const item = isProbe ? data.probe : data.channels.find(c => c.arm === hoveredKey)
    if (item) {
      const m = META[item.arm] ?? { short: item.arm, badge: '', tone: COOL }
      drawTooltip(ctx, W, H, ptr.x, ptr.y, channelTooltip(item, tasks, isProbe), C, m.tone)
    }
  }
}

function drawMetricBars(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  data: A2AData,
  mode: string,
  ptr: PointerState,
) {
  const tasks = data.tasks ?? 60
  const isPayload = mode === 'mean_payload_bytes'
  const isTime = mode === 'mean_wall_ms'
  const key = isPayload ? 'mean_payload_bytes' : isTime ? 'mean_wall_ms' : 'accuracy_pct'
  const sorted = [...data.channels].sort((a, b) => (isPayload || isTime ? a[key] - b[key] : b[key] - a[key]))
  const minVal = Math.min(...sorted.map(c => c[key]))
  const maxVal = isPayload ? 1e7 : isTime ? 3500 : 20

  const pad = 14
  const top = 34
  const bottom = 36
  const left = W < 440 ? 92 : 124
  const right = W - pad
  const barAreaW = Math.max(80, right - left)
  const xPos = (v: number) =>
    left + barAreaW * (isPayload ? Math.log10(Math.max(1, v)) / Math.log10(maxVal) : clamp(v / maxVal, 0, 1))

  const compact = W < 460
  label(
    ctx,
    isPayload
      ? (compact ? 'PAYLOAD (LOG₁₀ B)' : 'MEAN PAYLOAD SIZE (LOG₁₀ BYTES · LOWER IS SMALLER)')
      : isTime
        ? (compact ? 'WALL TIME (S)' : 'MEAN WALL TIME (LOWER IS FASTER)')
        : (compact ? 'ACCURACY (0–20%)' : 'TASK ACCURACY (HIGHER IS BETTER · 0–20% SCALE)'),
    pad,
    16,
    C.mute,
    MONO_B,
    'left',
  )
  label(ctx, `${tasks} tasks · A100`, right, 16, C.mute, MONO_S, 'right')

  const ticks = isPayload ? [1, 100, 10_000, 1_000_000] : isTime ? [0, 1000, 2000, 3000] : [0, 5, 10, 15, 20]
  for (const tk of ticks) {
    const tx = xPos(tk)
    ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.08)' : 'rgba(20,24,32,0.09)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(tx, top)
    ctx.lineTo(tx, H - bottom)
    ctx.stroke()
    const lbl = isPayload ? (tk === 1 ? '1 B' : fmtBytes(tk)) : isTime ? `${tk / 1000} s` : `${tk}%`
    label(ctx, lbl, tx, H - 18, C.mute, MONO_S, tk === ticks[ticks.length - 1] ? 'right' : tk === ticks[0] ? 'left' : 'center')
  }

  const rowH = (H - top - bottom) / sorted.length
  let hovered: A2AChannel | null = null

  sorted.forEach((c, i) => {
    const m = META[c.arm] ?? { short: c.arm, badge: c.monitorability ?? '', tone: COOL }
    const y0 = top + i * rowH
    const cy = y0 + rowH / 2
    const active = ptr.inside && ptr.y >= y0 && ptr.y <= y0 + rowH && ptr.x >= 8 && ptr.x <= W - 8
    if (active) hovered = c

    const rowT = smooth(seg(p, i * 0.14, 0.72 + i * 0.14))
    const val = c[key]
    const targetX = xPos(val)
    const barEnd = lerp(left, targetX, rowT)

    if (active) {
      rrect(ctx, 6, y0 + 5, W - 12, rowH - 10, 6)
      ctx.fillStyle = rgb(m.tone, C.dark ? 0.12 : 0.08)
      ctx.fill()
    }

    ctx.save()
    ctx.globalAlpha = 0.25 + 0.75 * rowT
    label(ctx, m.short, left - 12, cy - 8, C.fg, SANS_B, 'right')
    label(ctx, m.badge, left - 12, cy + 8, C.mute, MONO_S, 'right')

    // Track
    rrect(ctx, left, cy - 10, barAreaW, 20, 4)
    ctx.fillStyle = C.dark ? 'rgba(255,255,255,0.045)' : 'rgba(20,24,32,0.045)'
    ctx.fill()

    // Filled bar
    const bw = Math.max(4, barEnd - left)
    rrect(ctx, left, cy - 10, bw, 20, 4)
    ctx.fillStyle = rgb(m.tone, active ? 0.96 : 0.82)
    ctx.fill()

    const valTxt = isPayload
      ? `${Math.round(val).toLocaleString('en-US')} B`
      : isTime
        ? fmtMs(val)
        : `${val.toFixed(2)}% (${Math.round((val / 100) * tasks)}/${tasks})`
    const rel = isPayload && minVal > 0 && val > minVal
      ? ` · ${(val / minVal >= 100 ? Math.round(val / minVal).toLocaleString('en-US') : (val / minVal).toFixed(1))}×`
      : ''
    const fullTxt = valTxt + rel
    ctx.font = MONO_B
    const tw = ctx.measureText(fullTxt).width
    const inside = barEnd + 10 + tw > right
    if (inside) {
      haloText(ctx, fullTxt, barEnd - 8, cy, '#faf9f5', rgb(m.tone, 0.35), MONO_B, 'right')
    } else {
      label(ctx, fullTxt, barEnd + 8, cy, C.fg, MONO_B, 'left')
    }
    ctx.restore()
  })

  if (ptr.inside && hovered) {
    const ch = hovered as A2AChannel
    const m = META[ch.arm] ?? { short: ch.arm, badge: '', tone: COOL }
    drawTooltip(ctx, W, H, ptr.x, ptr.y, channelTooltip(ch, tasks), C, m.tone)
  }
}

export function renderA2AFrontier(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  mode: string,
) {
  const data = raw as A2AData
  if (!data?.channels?.length) return
  if (mode === 'accuracy_pct' || mode === 'mean_payload_bytes' || mode === 'mean_wall_ms') {
    drawMetricBars(ctx, W, H, p, C, data, mode, ptr)
    return
  }
  drawOverview(ctx, W, H, p, C, data, ptr)
}
