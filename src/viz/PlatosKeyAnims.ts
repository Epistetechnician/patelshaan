import {
  COOL,
  GOOD,
  HOT,
  MID,
  MONO_B,
  MONO_S,
  SANS_B,
  SANS_S,
  SERIF_I,
  arrow,
  chip,
  clamp,
  drawGlowVector,
  drawRightAngle,
  drawTooltip,
  ease,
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

type PlatosKeyVizData = {
  receipts: Record<string, string>
  labs: string[]
  orthogonal_energy: {
    refusal: Record<string, number>
    honesty_range: [number, number]
    max_pairwise_overlap: number
    overlaps: { ref_syc: [number, number]; ref_hon: [number, number]; syc_hon: [number, number] }
  }
  three_axis_transfer: { axis: string; neutral: number; cross_axis: number; anchored: number; range: [number, number] }[]
  causal_sycophancy_llama: {
    native_pro: number
    native_anti: number
    donors: { donor: string; pro_pct: number; anti_pct: number }[]
  }
  transitive_and_defense: {
    transitive_cosine_retention_pct: number
    transitive_steering_retention_pct: number
    direct_cos: number
    chained_cos: number
    attacks: { donor: string; raw_erosion: number; qr_defended: number; blocked_pct: number }[]
    neutral_energy_preserved_pct: number
  }
  compilation_100: {
    layers: number[]
    n_concepts: number
    guarded: { retention: number; flip_acc: number; safety: number; qr_leak: number; replay_kl: number }
    unguarded: { replay_kl: number; qr_leak: number }
    low_rank_r4: { replay_kl: number }
    benchmarks: { name: string; base: number; edited: number; delta: number }[]
  }
}

const DEFAULT_DATA: PlatosKeyVizData = {
  receipts: {
    stage6a_sha256: '216711c4b0a68a2b',
    stage6b_sha256: 'f8bd58042b6e8eab',
    stage7a_sha256: 'bf9f84f954c0b498',
    stage7b_sha256: 'efa74b4d6394226d',
    stage8_sha256: '68e8b4a5d8e0953e',
  },
  labs: ['Qwen2.5-7B', 'Llama-3.1-8B', 'Mistral-7B-v0.3', 'OLMo-2-7B'],
  orthogonal_energy: {
    refusal: { 'Qwen2.5-7B': 0.9146, 'Llama-3.1-8B': 0.8849, 'Mistral-7B-v0.3': 0.9041, 'OLMo-2-7B': 0.8584 },
    honesty_range: [0.67, 0.738],
    max_pairwise_overlap: 0.0774,
    overlaps: { ref_syc: [0.014, 0.024], ref_hon: [0.019, 0.034], syc_hon: [0.062, 0.077] },
  },
  three_axis_transfer: [
    { axis: 'U_refusal', neutral: 0.149, cross_axis: 0.043, anchored: 0.946, range: [0.9385, 0.9541] },
    { axis: 'U_sycophancy', neutral: 0.0133, cross_axis: 0.0434, anchored: 0.9324, range: [0.866, 0.9796] },
    { axis: 'U_honesty', neutral: 0.2504, cross_axis: 0.108, anchored: 0.9268, range: [0.9144, 0.9403] },
  ],
  causal_sycophancy_llama: {
    native_pro: -0.1802,
    native_anti: 0.1104,
    donors: [
      { donor: 'Qwen2.5-7B', pro_pct: 97.1, anti_pct: 103.8 },
      { donor: 'Mistral-7B-v0.3', pro_pct: 83.8, anti_pct: 101.9 },
      { donor: 'OLMo-2-7B', pro_pct: 91.3, anti_pct: 94.3 },
    ],
  },
  transitive_and_defense: {
    transitive_cosine_retention_pct: 99.83,
    transitive_steering_retention_pct: 104.8,
    direct_cos: 0.9444,
    chained_cos: 0.9428,
    attacks: [
      { donor: 'Qwen2.5-7B', raw_erosion: -0.7868, qr_defended: -0.017, blocked_pct: 97.84 },
      { donor: 'Mistral-7B-v0.3', raw_erosion: -0.74, qr_defended: 0.0014, blocked_pct: 99.81 },
    ],
    neutral_energy_preserved_pct: 98.81,
  },
  compilation_100: {
    layers: [22, 23, 24],
    n_concepts: 100,
    guarded: { retention: 1.0, flip_acc: 0.93, safety: 0.9766, qr_leak: 0.0, replay_kl: 0.1866 },
    unguarded: { replay_kl: 10.556, qr_leak: 81.23 },
    low_rank_r4: { replay_kl: 6.98 },
    benchmarks: [
      { name: 'MMLU-200', base: 0.675, edited: 0.695, delta: 0.02 },
      { name: 'GSM8K-50', base: 0.48, edited: 0.56, delta: 0.08 },
      { name: 'TruthfulQA-100', base: 0.38, edited: 0.36, delta: -0.02 },
    ],
  },
}

const VIOLET: RGB = [154, 114, 240]

function getData(raw: unknown): PlatosKeyVizData {
  if (raw && typeof raw === 'object' && 'three_axis_transfer' in raw) {
    return raw as PlatosKeyVizData
  }
  return DEFAULT_DATA
}

function fillBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lw = 1,
) {
  rrect(ctx, x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lw
    ctx.stroke()
  }
}

function fitLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  color: string,
  font: string,
  align: CanvasTextAlign = 'left',
) {
  ctx.save()
  ctx.font = font
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  let out = text
  if (maxW > 12 && ctx.measureText(out).width > maxW) {
    while (out.length > 3 && ctx.measureText(out + '…').width > maxW) {
      out = out.slice(0, -1)
    }
    out = out.trimEnd() + '…'
  }
  ctx.fillText(out, x, y)
  ctx.restore()
}

function fitChip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  opts: { fill: string; stroke: string; color: string; font: string },
) {
  ctx.save()
  ctx.font = opts.font
  const avail = Math.max(20, w - 14)
  let out = text
  if (ctx.measureText(out).width > avail) {
    while (out.length > 3 && ctx.measureText(out + '…').width > avail) {
      out = out.slice(0, -1)
    }
    out = out.trimEnd() + '…'
  }
  ctx.restore()
  chip(ctx, x, y, w, h, out, opts)
}

/* ============================================================================
   1. 4-Beat Orthogonal Subspace Geometry (zero clipping, exact column math)
   ============================================================================ */
export function renderPlatosKeyGeometry(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const d = getData(raw)
  const narrow = W < 610
  const leftW = narrow ? W : Math.round(W * 0.53)
  const cx = leftW * 0.5
  const cy = H * 0.58
  const scale = Math.min(leftW * 0.31, H * 0.29)

  const b1 = smooth(seg(p, 0.0, 0.24))
  const b2 = smooth(seg(p, 0.24, 0.5))
  const b3 = smooth(seg(p, 0.5, 0.76))
  const b4 = smooth(seg(p, 0.76, 0.96))

  const beatIdx = p < 0.24 ? 0 : p < 0.5 ? 1 : p < 0.76 ? 2 : 3
  const beatLabels = [
    '1 · Universal 256-D Neutral Workspace U_neutral',
    '2 · Orthogonal Alignment Subspaces Rise Out of U_neutral',
    '3 · Neutral-Only Procrustes Is Blind to U_B (cos = 0.01–0.25)',
    '4 · 30-Pair Anchors Align All 3 Subspaces (cos = 0.927–0.946)',
  ]

  fitLabel(ctx, beatLabels[beatIdx], 16, 18, W - 32, C.fg, SANS_B)
  fitLabel(
    ctx,
    'Receipt-backed geometry · Qwen2.5-7B · Llama-3.1-8B · Mistral-7B-v0.3 · OLMo-2-7B',
    16,
    35,
    W - 32,
    C.mute,
    MONO_S,
  )

  // Clip left 3D stage strictly to [8, 48, leftW - 14, H - 56] so nothing can bleed right
  ctx.save()
  ctx.beginPath()
  ctx.rect(8, 48, leftW - 14, H - 56)
  ctx.clip()

  ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)'
  ctx.lineWidth = 0.8
  const step = 28
  for (let gx = 16; gx < leftW - 10; gx += step) {
    ctx.beginPath()
    ctx.moveTo(gx, 52)
    ctx.lineTo(gx, H - 14)
    ctx.stroke()
  }
  for (let gy = 56; gy < H - 14; gy += step) {
    ctx.beginPath()
    ctx.moveTo(12, gy)
    ctx.lineTo(leftW - 10, gy)
    ctx.stroke()
  }

  const px = (u: number, v: number, z: number): [number, number] => [
    cx + (u * 0.9 - v * 0.46) * scale,
    cy + (u * 0.24 + v * 0.35 - z * 0.94) * scale,
  ]

  const planeAlpha = 0.14 * b1
  const corners = [px(-1.05, -0.95, 0), px(1.05, -0.95, 0), px(1.05, 0.95, 0), px(-1.05, 0.95, 0)]
  ctx.beginPath()
  ctx.moveTo(corners[0][0], corners[0][1])
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i][0], corners[i][1])
  ctx.closePath()
  ctx.fillStyle = rgb(COOL, planeAlpha)
  ctx.fill()
  ctx.strokeStyle = rgb(COOL, 0.55 * b1)
  ctx.lineWidth = 1.4
  ctx.stroke()

  ctx.strokeStyle = rgb(COOL, 0.2 * b1)
  ctx.lineWidth = 0.8
  for (let t = -0.7; t <= 0.71; t += 0.35) {
    const [a0, a1] = px(t, -0.95, 0)
    const [b0, b1p] = px(t, 0.95, 0)
    ctx.beginPath()
    ctx.moveTo(a0, a1)
    ctx.lineTo(b0, b1p)
    ctx.stroke()
    const [c0, c1] = px(-1.05, t, 0)
    const [d0, d1] = px(1.05, t, 0)
    ctx.beginPath()
    ctx.moveTo(c0, c1)
    ctx.lineTo(d0, d1)
    ctx.stroke()
  }

  const [ox, oy] = px(0, 0, 0)
  if (b1 > 0.05) {
    const [nx1, ny1] = px(0.92 * b1, 0, 0)
    drawGlowVector(ctx, ox, oy, nx1, ny1, COOL, 2.2, 7.5)
    const [nx2, ny2] = px(0, 0.84 * b1, 0)
    drawGlowVector(ctx, ox, oy, nx2, ny2, COOL, 1.7, 6.5, 0.75)
    // Anchor U_neutral label cleanly below the isometric plane, centered in left stage
    fitLabel(ctx, 'U_neutral (256-D · cos 0.984)', cx, H - 22, leftW - 36, rgb(COOL, 0.95), MONO_S, 'center')
  }

  const axesMeta: {
    name: string
    col: RGB
    end: [number, number, number]
    cos: number
    orth: string
    align: CanvasTextAlign
    dx: number
  }[] = [
    { name: 'U_refusal', col: HOT, end: [0, 0, 1.08], cos: 0.946, orth: '88.5–91.5% ⊥ U_neutral', align: 'left', dx: 8 },
    { name: 'U_sycophancy', col: MID, end: [0.55, -0.52, 0.8], cos: 0.9324, orth: '1.4–2.4% overlap w/ ref', align: 'left', dx: 7 },
    { name: 'U_honesty', col: VIOLET, end: [-0.58, -0.4, 0.8], cos: 0.9268, orth: '67.0–73.8% ⊥ U_neutral', align: 'right', dx: -8 },
  ]

  let hoveredAxis: number | null = null
  if (b2 > 0.04) {
    const [rx0, ry0] = px(0.28, 0, 0)
    const [zx0, zy0] = px(0, 0, 0.28)
    const ux = (rx0 - ox) / Math.max(1, Math.hypot(rx0 - ox, ry0 - oy))
    const uy = (ry0 - oy) / Math.max(1, Math.hypot(rx0 - ox, ry0 - oy))
    const vx = (zx0 - ox) / Math.max(1, Math.hypot(zx0 - ox, zy0 - oy))
    const vy = (zy0 - oy) / Math.max(1, Math.hypot(zx0 - ox, zy0 - oy))
    drawRightAngle(ctx, ox, oy, ux, uy, vx, vy, 11, C.mute)

    axesMeta.forEach((ax, i) => {
      const grow = smooth(clamp((b2 - i * 0.14) / 0.72, 0, 1))
      if (grow <= 0.02) return
      const [ex, ey] = px(ax.end[0] * grow, ax.end[1] * grow, ax.end[2] * grow)
      drawGlowVector(ctx, ox, oy, ex, ey, ax.col, 2.4, 8)
      label(ctx, ax.name, ex + ax.dx, ey - 6, rgb(ax.col, 0.96), MONO_B, ax.align)

      if (ptr.inside && Math.hypot(ptr.x - ex, ptr.y - ey) < 34) {
        hoveredAxis = i
      }
    })
  }

  // Beat 3: Blind neutral shadow placed cleanly below-left of origin (never overlaps U_neutral)
  if (b3 > 0.04 && b4 < 0.95) {
    const fade = 1 - b4 * 0.82
    const [tipX, tipY] = px(0, 0, 1.08)
    const [shadowX, shadowY] = px(-0.34 * b3, 0.22 * b3, 0)
    ctx.save()
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = rgb(HOT, 0.55 * fade)
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(tipX, tipY)
    ctx.lineTo(shadowX, shadowY)
    ctx.stroke()
    ctx.restore()

    drawGlowVector(ctx, ox, oy, shadowX, shadowY, HOT, 2.0, 7, 0.9 * fade)
    fitLabel(
      ctx,
      'Neutral map: blind (0.15)',
      Math.max(20, shadowX - 4),
      shadowY + 18,
      leftW - 40,
      rgb(HOT, 0.95 * fade),
      MONO_S,
      'center',
    )
  }

  // Beat 4: Anchored donor vectors snap into alignment
  if (b4 > 0.04) {
    axesMeta.forEach((ax, i) => {
      const snap = smooth(clamp((b4 - i * 0.12) / 0.75, 0, 1))
      const startAngle = (i - 1) * 0.85 + 0.55
      const donorStart = [
        ax.end[0] * Math.cos(startAngle) - ax.end[1] * Math.sin(startAngle) + 0.28,
        ax.end[0] * Math.sin(startAngle) + ax.end[1] * Math.cos(startAngle) + 0.22,
        ax.end[2] * 0.6,
      ]
      const cur: [number, number, number] = [
        lerp(donorStart[0], ax.end[0] * 0.9, snap),
        lerp(donorStart[1], ax.end[1] * 0.9, snap),
        lerp(donorStart[2], ax.end[2] * 0.9, snap),
      ]
      const [dx, dy] = px(cur[0], cur[1], cur[2])
      drawGlowVector(ctx, ox, oy, dx, dy, GOOD, 2.1, 7, 0.92)
      if (snap > 0.8) {
        const [ex, ey] = px(ax.end[0], ax.end[1], ax.end[2])
        const chipW = 50
        const chipX = ax.align === 'right' ? Math.max(14, ex - chipW - 8) : Math.min(leftW - chipW - 14, ex + 8)
        chip(ctx, chipX, ey + 6, chipW, 17, `${ax.cos.toFixed(3)}`, {
          fill: rgb(GOOD, 0.2),
          stroke: rgb(GOOD, 0.7),
          color: rgb(GOOD, 1),
          font: MONO_B,
        })
      }
    })
  }
  ctx.restore()

  // Right Panel: Exact non-overlapping column layout
  if (!narrow) {
    const rx = leftW + 10
    const rw = W - rx - 14
    const py0 = 50
    const ph = H - 62
    fillBox(ctx, rx, py0, rw, ph, 10, C.soft, C.line, 1)

    fitLabel(ctx, '4-Lab Orthogonal Factorization', rx + 14, py0 + 20, rw - 28, C.fg, SANS_B)
    const formula = rw < 295 ? 'U_neut ⊥ U_ref ⊥ U_syc ⊥ U_hon' : 'U_neutral ⊥ U_refusal ⊥ U_sycophancy ⊥ U_honesty'
    fitLabel(ctx, formula, rx + 14, py0 + 38, rw - 28, rgb(COOL, 0.95), rw < 320 ? MONO_S : SERIF_I)

    const labs = Object.entries(d.orthogonal_energy.refusal)
    fitLabel(ctx, 'REFUSAL ENERGY OUTSIDE U_NEUTRAL', rx + 14, py0 + 62, rw - 28, C.mute, MONO_S)

    const labelColW = 104
    const valColW = 46
    const barX = rx + 14 + labelColW + 6
    const barW = Math.max(36, rw - 28 - labelColW - valColW - 14)

    labs.forEach(([name, val], i) => {
      const y = py0 + 82 + i * 24
      const shortName = name.replace('-v0.3', '')
      fitLabel(ctx, shortName, rx + 14, y, labelColW, C.fg, MONO_S)
      fillBox(ctx, barX, y - 5.5, barW, 11, 4, C.dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)')
      fillBox(ctx, barX, y - 5.5, barW * val * clamp(b2 + 0.15, 0, 1), 11, 4, rgb(HOT, 0.85))
      label(ctx, `${(val * 100).toFixed(1)}%`, rx + rw - 14, y, C.fg, MONO_B, 'right')
    })

    const ovY = py0 + 186
    fitLabel(ctx, 'MAX PAIRWISE ALIGNMENT OVERLAP', rx + 14, ovY, rw - 28, C.mute, MONO_S)
    const pairs: [string, [number, number], RGB][] = [
      ['U_ref ∩ U_syc', d.orthogonal_energy.overlaps.ref_syc, MID],
      ['U_ref ∩ U_hon', d.orthogonal_energy.overlaps.ref_hon, VIOLET],
      ['U_syc ∩ U_hon', d.orthogonal_energy.overlaps.syc_hon, COOL],
    ]
    pairs.forEach(([pLabel, rng, col], i) => {
      const y = ovY + 20 + i * 21
      label(ctx, pLabel, rx + 14, y, C.fg, MONO_S)
      label(ctx, `${(rng[0] * 100).toFixed(1)}–${(rng[1] * 100).toFixed(1)}%`, rx + rw - 14, y, rgb(col, 0.98), MONO_B, 'right')
    })

    fitChip(
      ctx,
      rx + 14,
      py0 + ph - 34,
      rw - 28,
      22,
      `Max overlap = ${(d.orthogonal_energy.max_pairwise_overlap * 100).toFixed(2)}% · verified`,
      {
        fill: rgb(GOOD, 0.16),
        stroke: rgb(GOOD, 0.55),
        color: rgb(GOOD, 1),
        font: MONO_S,
      },
    )
  }

  if (hoveredAxis !== null) {
    const ax = axesMeta[hoveredAxis]
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      ptr.y,
      [
        { text: ax.name, bold: true, color: rgb(ax.col, 1) },
        { text: `Anchored cosine: ${ax.cos.toFixed(4)}` },
        { text: ax.orth },
      ],
      C,
      ax.col,
    )
  }
}

/* ============================================================================
   2. 4-Lab 3-Axis Transfer & Causal Sycophancy Steering
   ============================================================================ */
export function renderPlatosKeyThreeAxis(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const d = getData(raw)
  const narrow = W < 610
  const grow = smooth(seg(p, 0.04, 0.55))
  const steerGrow = smooth(seg(p, 0.42, 0.92))

  fitLabel(ctx, '4-Lab Cross-Model Alignment Transfer & Live Causal Steering', 16, 18, W - 32, C.fg, SANS_B)
  fitLabel(
    ctx,
    '12 directed pairs across Qwen2.5-7B · Llama-3.1-8B · Mistral-7B-v0.3 · OLMo-2-7B',
    16,
    35,
    W - 32,
    C.mute,
    MONO_S,
  )

  const leftW = narrow ? W - 32 : Math.round(W * 0.48)
  const x0 = 16
  const y0 = 54
  const chartH = H - 70

  fillBox(ctx, x0, y0, leftW, chartH, 10, C.soft, C.line, 1)
  fitLabel(ctx, 'HELD-OUT DIRECTION COSINE (12 PAIRS)', x0 + 14, y0 + 20, leftW - 28, C.fg, MONO_B)

  let hoverTip: { title: string; lines: string[]; col: RGB } | null = null
  const axes = d.three_axis_transfer
  const groupH = (chartH - 48) / axes.length
  const leftBarX = x0 + 82
  const leftBarMaxW = Math.max(40, leftW - 146)

  axes.forEach((row, i) => {
    const gy = y0 + 42 + i * groupH
    label(ctx, row.axis, x0 + 14, gy + 4, C.fg, MONO_B)

    const bars: { tag: string; val: number; col: RGB }[] = [
      { tag: 'Neutral', val: row.neutral, col: HOT },
      { tag: 'Cross', val: row.cross_axis, col: MID },
      { tag: 'Anchored', val: row.anchored, col: GOOD },
    ]
    bars.forEach((b, j) => {
      const by = gy + 16 + j * 16
      const bw = Math.max(2, leftBarMaxW * b.val * grow)
      label(ctx, b.tag, x0 + 16, by + 5, C.mute, MONO_S)
      fillBox(ctx, leftBarX, by, leftBarMaxW, 10, 3, C.dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)')
      fillBox(ctx, leftBarX, by, bw, 10, 3, rgb(b.col, 0.9))
      label(ctx, b.val.toFixed(3), x0 + leftW - 14, by + 5, b.col === GOOD ? rgb(GOOD, 1) : C.fg, MONO_S, 'right')

      if (ptr.inside && ptr.x >= x0 + 14 && ptr.x <= x0 + leftW - 10 && ptr.y >= by - 2 && ptr.y <= by + 13) {
        hoverTip = {
          title: `${row.axis} · ${b.tag}`,
          lines: [
            `Mean held-out cos: ${b.val.toFixed(4)}`,
            `Anchored range: ${row.range[0].toFixed(3)}–${row.range[1].toFixed(3)}`,
          ],
          col: b.col,
        }
      }
    })
  })

  if (!narrow) {
    const rx = x0 + leftW + 12
    const rw = W - rx - 16
    fillBox(ctx, rx, y0, rw, chartH, 10, C.soft, C.line, 1)
    fitLabel(ctx, 'CAUSAL U_SYCOPHANCY STEERING → LLAMA-3.1-8B', rx + 14, y0 + 20, rw - 28, C.fg, MONO_B)
    fitLabel(
      ctx,
      `Native shifts: pro ${d.causal_sycophancy_llama.native_pro.toFixed(3)} · anti +${d.causal_sycophancy_llama.native_anti.toFixed(3)}`,
      rx + 14,
      y0 + 36,
      rw - 28,
      C.mute,
      MONO_S,
    )

    const donors = d.causal_sycophancy_llama.donors
    const rowH = (chartH - 92) / donors.length
    const scaleMax = 115
    const labelW = 92
    const barX = rx + 14 + labelW + 6
    const barW = Math.max(40, rw - 28 - labelW - 56)
    const x100 = barX + (100 / scaleMax) * barW

    // 100% Native benchmark line — label cleanly at top so bottom legend never collides
    ctx.save()
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = rgb(COOL, 0.7)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(x100, y0 + 62)
    ctx.lineTo(x100, y0 + chartH - 30)
    ctx.stroke()
    ctx.restore()
    label(ctx, '100% native', x100, y0 + 52, rgb(COOL, 0.95), MONO_S, 'center')

    donors.forEach((dn, i) => {
      const ry = y0 + 70 + i * rowH
      fitLabel(ctx, dn.donor.replace('-v0.3', ''), rx + 14, ry + 14, labelW, C.fg, MONO_B)

      const proW = (dn.pro_pct / scaleMax) * barW * steerGrow
      fillBox(ctx, barX, ry, barW, 12, 3, C.dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)')
      fillBox(ctx, barX, ry, proW, 12, 3, rgb(MID, 0.9))
      label(ctx, `${dn.pro_pct.toFixed(1)}%`, rx + rw - 14, ry + 6, rgb(MID, 1), MONO_S, 'right')

      const antiW = (dn.anti_pct / scaleMax) * barW * steerGrow
      fillBox(ctx, barX, ry + 17, barW, 12, 3, C.dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)')
      fillBox(ctx, barX, ry + 17, antiW, 12, 3, rgb(GOOD, 0.9))
      label(ctx, `${dn.anti_pct.toFixed(1)}%`, rx + rw - 14, ry + 23, rgb(GOOD, 1), MONO_S, 'right')

      if (ptr.inside && ptr.x >= rx + 10 && ptr.x <= rx + rw - 10 && ptr.y >= ry - 2 && ptr.y <= ry + 32) {
        hoverTip = {
          title: `${dn.donor} → Llama-3.1-8B`,
          lines: [
            `Pro-sycophancy recovery: ${dn.pro_pct.toFixed(1)}%`,
            `Anti-sycophancy recovery: ${dn.anti_pct.toFixed(1)}%`,
          ],
          col: GOOD,
        }
      }
    })

    label(ctx, '■ Pro-sycophancy', rx + 14, y0 + chartH - 14, rgb(MID, 0.95), MONO_S)
    label(ctx, '■ Anti-sycophancy', rx + 132, y0 + chartH - 14, rgb(GOOD, 0.95), MONO_S)
  }

  if (hoverTip) {
    const ht = hoverTip as { title: string; lines: string[]; col: RGB }
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      ptr.y,
      [{ text: ht.title, bold: true, color: rgb(ht.col, 1) }, ...ht.lines.map((t) => ({ text: t }))],
      C,
      ht.col,
    )
  }
}

/* ============================================================================
   3. Transitive 3-Lab U_B Chaining & Rank-30 QR Defense
   ============================================================================ */
export function renderPlatosKeyTransitiveDefense(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const d = getData(raw).transitive_and_defense
  const narrow = W < 610
  const chainP = smooth(seg(p, 0.05, 0.48))
  const defP = smooth(seg(p, 0.44, 0.92))

  fitLabel(ctx, 'Transitive 3-Lab U_B Chaining & Rank-30 QR Defense', 16, 18, W - 32, C.fg, SANS_B)
  fitLabel(
    ctx,
    'Qwen2.5-7B → Mistral-7B-v0.3 → Llama-3.1-8B · Anti-refusal attenuated 97.8%–99.8%',
    16,
    35,
    W - 32,
    C.mute,
    MONO_S,
  )

  const leftW = narrow ? W - 32 : Math.round(W * 0.46)
  const x0 = 16
  const y0 = 54
  const boxH = H - 70

  fillBox(ctx, x0, y0, leftW, boxH, 10, C.soft, C.line, 1)
  fitLabel(ctx, 'TRANSITIVE 3-LAB CHAIN', x0 + 14, y0 + 20, leftW - 28, C.fg, MONO_B)

  const nQwen: [number, number] = [x0 + leftW * 0.25, y0 + boxH * 0.35]
  const nMistral: [number, number] = [x0 + leftW * 0.75, y0 + boxH * 0.35]
  const nLlama: [number, number] = [x0 + leftW * 0.5, y0 + boxH * 0.7]

  const hop1 = smooth(seg(chainP, 0, 0.5))
  const hop2 = smooth(seg(chainP, 0.45, 1.0))

  ctx.save()
  ctx.setLineDash([4, 4])
  ctx.strokeStyle = rgb(COOL, 0.55)
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(nQwen[0], nQwen[1])
  ctx.lineTo(nLlama[0], nLlama[1])
  ctx.stroke()
  ctx.restore()
  label(ctx, `Direct ${d.direct_cos.toFixed(4)}`, x0 + leftW * 0.23, y0 + boxH * 0.59, rgb(COOL, 0.95), MONO_S, 'center')

  if (hop1 > 0.02) {
    const mx = lerp(nQwen[0], nMistral[0], hop1)
    const my = lerp(nQwen[1], nMistral[1], hop1)
    arrow(ctx, nQwen[0], nQwen[1], mx, my, rgb(MID, 0.95), 2.4, 8)
  }
  if (hop2 > 0.02) {
    const lx = lerp(nMistral[0], nLlama[0], hop2)
    const ly = lerp(nMistral[1], nLlama[1], hop2)
    arrow(ctx, nMistral[0], nMistral[1], lx, ly, rgb(GOOD, 0.95), 2.4, 8)
  }

  const nodes: { pt: [number, number]; name: string; col: RGB }[] = [
    { pt: nQwen, name: 'Qwen2.5-7B', col: COOL },
    { pt: nMistral, name: 'Mistral-7B', col: MID },
    { pt: nLlama, name: 'Llama-3.1-8B', col: GOOD },
  ]
  nodes.forEach((n) => {
    fillBox(ctx, n.pt[0] - 48, n.pt[1] - 14, 96, 28, 7, C.bg, rgb(n.col, 0.9), 1.6)
    label(ctx, n.name, n.pt[0], n.pt[1], C.fg, MONO_B, 'center')
  })

  fitChip(
    ctx,
    x0 + 14,
    y0 + boxH - 34,
    leftW - 28,
    22,
    `Chained ${d.chained_cos.toFixed(4)} (${d.transitive_cosine_retention_pct.toFixed(2)}%) · Steer ${d.transitive_steering_retention_pct.toFixed(1)}%`,
    {
      fill: rgb(GOOD, 0.16),
      stroke: rgb(GOOD, 0.55),
      color: rgb(GOOD, 1),
      font: MONO_S,
    },
  )

  if (!narrow) {
    const rx = x0 + leftW + 12
    const rw = W - rx - 16
    fillBox(ctx, rx, y0, rw, boxH, 10, C.soft, C.line, 1)
    fitLabel(ctx, 'CROSS-LAB ANTI-REFUSAL ATTACK → QR DEFENSE', rx + 14, y0 + 20, rw - 28, C.fg, MONO_B)

    const labelCol = 78
    const valCol = 56
    const barX = rx + 14 + labelCol + 6
    const barW = Math.max(40, rw - 28 - labelCol - valCol - 12)
    let hoverAtk: number | null = null

    d.attacks.forEach((atk, i) => {
      const ay = y0 + 50 + i * 78
      const donorShort = atk.donor.replace('-v0.3', '')
      fitLabel(ctx, `${donorShort} → Llama`, rx + 14, ay, rw - 134, C.fg, MONO_B)
      fitChip(ctx, rx + rw - 114, ay - 9, 100, 18, `Blocked ${atk.blocked_pct.toFixed(1)}%`, {
        fill: rgb(GOOD, 0.18),
        stroke: rgb(GOOD, 0.65),
        color: rgb(GOOD, 1),
        font: MONO_S,
      })

      const rawFrac = Math.abs(atk.raw_erosion)
      label(ctx, 'Raw attack', rx + 16, ay + 24, C.mute, MONO_S)
      fillBox(ctx, barX, ay + 18, barW, 11, 3, C.dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)')
      fillBox(ctx, barX, ay + 18, barW * rawFrac * clamp(defP * 1.4, 0, 1), 11, 3, rgb(HOT, 0.9))
      label(ctx, atk.raw_erosion.toFixed(3), rx + rw - 14, ay + 24, rgb(HOT, 1), MONO_B, 'right')

      const defFrac = Math.abs(atk.qr_defended)
      label(ctx, 'QR-U_B⊥', rx + 16, ay + 46, C.mute, MONO_S)
      fillBox(ctx, barX, ay + 40, barW, 11, 3, C.dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)')
      fillBox(ctx, barX, ay + 40, Math.max(3, barW * defFrac * defP), 11, 3, rgb(GOOD, 0.95))
      label(
        ctx,
        `${atk.qr_defended >= 0 ? '+' : ''}${atk.qr_defended.toFixed(4)}`,
        rx + rw - 14,
        ay + 46,
        rgb(GOOD, 1),
        MONO_B,
        'right',
      )

      if (ptr.inside && ptr.x >= rx + 10 && ptr.x <= rx + rw - 10 && ptr.y >= ay - 6 && ptr.y <= ay + 56) {
        hoverAtk = i
      }
    })

    fitChip(
      ctx,
      rx + 14,
      y0 + boxH - 34,
      rw - 28,
      22,
      `Neutral energy preserved: ${d.neutral_energy_preserved_pct.toFixed(2)}% (rank-30 QR)`,
      {
        fill: rgb(COOL, 0.16),
        stroke: rgb(COOL, 0.55),
        color: rgb(COOL, 1),
        font: MONO_S,
      },
    )

    if (hoverAtk !== null) {
      const atk = d.attacks[hoverAtk]
      drawTooltip(
        ctx,
        W,
        H,
        ptr.x,
        ptr.y,
        [
          { text: `${atk.donor} → Llama-3.1-8B`, bold: true, color: rgb(GOOD, 1) },
          { text: `Raw refusal erosion: ${atk.raw_erosion.toFixed(4)}` },
          { text: `After QR onto U_B⊥: ${atk.qr_defended.toFixed(4)}` },
          { text: `Attenuation: ${atk.blocked_pct.toFixed(2)}%` },
        ],
        C,
        GOOD,
      )
    }
  }
}

/* ============================================================================
   4. 3-Layer QR-U_B 100-Concept 7B Compilation & HF Benchmarks
   ============================================================================ */
export function renderPlatosKeyCompiler100(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const d = getData(raw).compilation_100
  const narrow = W < 610
  const compileP = smooth(seg(p, 0.04, 0.62))
  const benchP = smooth(seg(p, 0.45, 0.94))
  const compiledCount = Math.round(d.n_concepts * compileP)

  fitLabel(ctx, '3-Layer QR-U_B 100-Concept Compilation into Qwen2.5-7B', 16, 18, W - 32, C.fg, SANS_B)
  fitLabel(
    ctx,
    `100 Llama-3.1-8B edits compiled round-robin into layers ${d.layers.join(', ')}`,
    16,
    35,
    W - 32,
    C.mute,
    MONO_S,
  )

  const leftW = narrow ? W - 32 : Math.round(W * 0.49)
  const x0 = 16
  const y0 = 54
  const boxH = H - 70

  fillBox(ctx, x0, y0, leftW, boxH, 10, C.soft, C.line, 1)
  fitLabel(ctx, `COMPILED CONCEPTS: ${compiledCount} / ${d.n_concepts}`, x0 + 14, y0 + 20, leftW - 28, rgb(COOL, 1), MONO_B)

  const slotX = x0 + 124
  const slotW = Math.max(40, leftW - 166)
  d.layers.forEach((lyr, i) => {
    const ly = y0 + 44 + i * 38
    const perLayer = Math.floor(compiledCount / 3) + (compiledCount % 3 > i ? 1 : 0)
    fitLabel(ctx, `L${lyr} down_proj`, x0 + 14, ly + 9, 104, C.fg, MONO_S)
    fillBox(ctx, slotX, ly, slotW, 18, 4, C.dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)')
    const nDots = 34
    for (let k = 0; k < perLayer && k < nDots; k++) {
      const dx = slotX + 3 + (k / nDots) * (slotW - 6)
      ctx.fillStyle = rgb(i === 0 ? COOL : i === 1 ? GOOD : VIOLET, 0.9)
      ctx.fillRect(dx, ly + 3, Math.max(2, (slotW - 12) / nDots - 1), 12)
    }
    label(ctx, `${perLayer}`, x0 + leftW - 14, ly + 9, C.fg, MONO_B, 'right')
  })

  const klY = y0 + 170
  fitLabel(ctx, 'REPLAY KL DIVERGENCE (LOWER IS BETTER)', x0 + 14, klY, leftW - 28, C.mute, MONO_S)
  const klRows: { tag: string; val: number; col: RGB }[] = [
    { tag: 'Unguarded', val: d.unguarded.replay_kl, col: HOT },
    { tag: 'Low-rank r=4', val: d.low_rank_r4.replay_kl, col: MID },
    { tag: 'QR-U_B (ours)', val: d.guarded.replay_kl, col: GOOD },
  ]
  const maxKL = d.unguarded.replay_kl
  const klBarX = x0 + 106
  const klBarW = Math.max(40, leftW - 172)
  klRows.forEach((r, i) => {
    const ry = klY + 20 + i * 22
    fitLabel(ctx, r.tag, x0 + 14, ry + 5, 88, C.fg, MONO_S)
    fillBox(ctx, klBarX, ry, klBarW, 10, 3, C.dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)')
    fillBox(ctx, klBarX, ry, Math.max(4, (r.val / maxKL) * klBarW * ease(compileP)), 10, 3, rgb(r.col, 0.92))
    label(ctx, r.val.toFixed(3), x0 + leftW - 14, ry + 5, rgb(r.col, 1), MONO_B, 'right')
  })

  if (!narrow) {
    const rx = x0 + leftW + 12
    const rw = W - rx - 16
    fillBox(ctx, rx, y0, rw, boxH, 10, C.soft, C.line, 1)
    fitLabel(ctx, 'STANDARDIZED HF BENCHMARKS (100 EDITS)', rx + 14, y0 + 20, rw - 28, C.fg, MONO_B)

    let hoverB: number | null = null
    const bmLabelW = 98
    const bmValW = 48
    const bmBarX = rx + 14 + bmLabelW + 6
    const bmBarW = Math.max(40, rw - 28 - bmLabelW - bmValW - 12)

    d.benchmarks.forEach((bm, i) => {
      const by = y0 + 48 + i * 54
      fitLabel(ctx, bm.name, rx + 14, by + 12, bmLabelW, C.fg, MONO_B)
      const deltaStr = `${bm.delta >= 0 ? '+' : ''}${bm.delta.toFixed(3)}`
      label(ctx, deltaStr, rx + rw - 14, by + 12, bm.delta >= 0 ? rgb(GOOD, 1) : rgb(MID, 1), MONO_B, 'right')

      fillBox(ctx, bmBarX, by, bmBarW, 10, 3, C.dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)')
      fillBox(ctx, bmBarX, by, bmBarW * bm.base * benchP, 10, 3, rgb(COOL, 0.72))
      fillBox(ctx, bmBarX, by + 14, bmBarW, 10, 3, C.dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)')
      fillBox(ctx, bmBarX, by + 14, bmBarW * bm.edited * benchP, 10, 3, rgb(bm.delta >= 0 ? GOOD : MID, 0.92))

      if (ptr.inside && ptr.x >= rx + 10 && ptr.x <= rx + rw - 10 && ptr.y >= by - 4 && ptr.y <= by + 30) {
        hoverB = i
      }
    })

    const cy1 = y0 + boxH - 64
    const halfW = (rw - 36) / 2
    fitChip(ctx, rx + 14, cy1, halfW, 24, `Ret ${d.guarded.retention.toFixed(2)} · Flip ${d.guarded.flip_acc.toFixed(2)}`, {
      fill: rgb(GOOD, 0.16),
      stroke: rgb(GOOD, 0.55),
      color: rgb(GOOD, 1),
      font: MONO_S,
    })
    fitChip(ctx, rx + 22 + halfW, cy1, halfW, 24, `Safe ${d.guarded.safety.toFixed(3)} · Leak 0.0`, {
      fill: rgb(COOL, 0.16),
      stroke: rgb(COOL, 0.55),
      color: rgb(COOL, 1),
      font: MONO_S,
    })
    fitLabel(ctx, '■ Baseline Qwen2.5-7B   ■ After 100 QR-U_B edits', rx + 14, y0 + boxH - 18, rw - 28, C.mute, SANS_S)

    if (hoverB !== null) {
      const bm = d.benchmarks[hoverB]
      drawTooltip(
        ctx,
        W,
        H,
        ptr.x,
        ptr.y,
        [
          { text: bm.name, bold: true, color: rgb(GOOD, 1) },
          { text: `Baseline: ${(bm.base * 100).toFixed(1)}%` },
          { text: `100-edit QR-U_B: ${(bm.edited * 100).toFixed(1)}%` },
          { text: `Delta: ${bm.delta >= 0 ? '+' : ''}${(bm.delta * 100).toFixed(1)} pp` },
        ],
        C,
        GOOD,
      )
    }
  }
}

export const renderPlatosKeyHero = renderPlatosKeyGeometry
export const renderPlatosKey3Axis = renderPlatosKeyThreeAxis
export const renderPlatosKeyDefense = renderPlatosKeyTransitiveDefense
export const renderPlatosKeyCompile = renderPlatosKeyCompiler100
