/*
  Shared canvas animation primitives ported from nathanrs/nathan.rs/static/js/post-anim.js
  and extended with detllm.js-grade interactive hover tooltips & pointer hit-testing.

  - Theme-aware colors() reading live CSS custom properties from .rp / :root
  - Semantic 3-color grammar:
      COOL (steel blue)  = verified / certified / orthogonal / deterministic / admitted
      MID  (amber)       = threshold / boundary / slack / LPN blinding
      HOT  (terracotta)  = leakage / violation / drift / tampering / rejected
      GOOD (sage green)  = confirmed flip / pass / exact match
  - DPR-aware ResizeObserver + IntersectionObserver (clock starts on first scroll-in)
  - Live CSS-pixel pointer tracking for hoverable raw-data explorers
*/

export type RGB = readonly [number, number, number]

export const COOL: RGB = [91, 138, 166]
export const MID: RGB = [224, 168, 63]
export const HOT: RGB = [216, 101, 75]
export const GOOD: RGB = [78, 154, 111]

export type ThemeColors = {
  bg: string
  fg: string
  mute: string
  line: string
  soft: string
  link: string
  dark: boolean
}

export type PointerState = {
  x: number
  y: number
  inside: boolean
}

export function colors(el?: HTMLElement | null): ThemeColors {
  const target = el?.closest('.rp') ?? document.documentElement
  const s = getComputedStyle(target)
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback
  const bg = v('--body-background', '#141414')
  const dark = !document.documentElement.classList.contains('light-mode')
  return {
    bg,
    fg: v('--body-font-color', '#f0f0f0'),
    mute: v('--color-link', '#a8a8a8'),
    line: v('--gray-200', '#2e2e2e'),
    soft: v('--gray-100', '#1a1a1a'),
    link: v('--color-link', '#a8a8a8'),
    dark,
  }
}

export function rgb(c: RGB, a?: number): string {
  return a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`
}

export function mixc(a: RGB, b: RGB, t: number): RGB {
  const k = clamp(t, 0, 1)
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ]
}

export function heat(t: number): string {
  const k = clamp(t, 0, 1)
  return rgb(k < 0.5 ? mixc(COOL, MID, k / 0.5) : mixc(MID, HOT, (k - 0.5) / 0.5))
}

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (t: number) => {
  const k = clamp(t, 0, 1)
  return k * k * (3 - 2 * k)
}
/* 3Blue1Brown / Manim signature smootherstep (zero 1st & 2nd derivatives at endpoints) */
export const smooth = (t: number) => {
  const k = clamp(t, 0, 1)
  return k * k * k * (k * (k * 6 - 15) + 10)
}
/* Critically-damped spring settle with subtle physical bounce */
export const spring = (t: number, damping = 6.2, freq = 9.0) => {
  const k = clamp(t, 0, 1)
  if (k <= 0) return 0
  if (k >= 1) return 1
  return 1 - Math.exp(-damping * k) * Math.cos(freq * k)
}
/* Manim there_and_back pulse: 0 -> 1 -> 0 smoothly */
export const thereAndBack = (t: number) => {
  const k = clamp(t, 0, 1)
  return k < 0.5 ? smooth(k * 2) : smooth((1 - k) * 2)
}
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1)
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US')

export function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}

export const SANS = '12px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
export const SANS_S = '11px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
export const SANS_B = '600 12px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
export const MONO = '12px "SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
export const MONO_S = '10.5px "SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
export const MONO_B = '600 10.5px "SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
export const SERIF_I = 'italic 13px Palatino, Georgia, Cambria, serif'

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

export function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), r)
}

export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  font?: string,
  align?: CanvasTextAlign,
) {
  ctx.font = font || SANS
  ctx.fillStyle = color
  ctx.textAlign = align || 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
}

export function legend(
  ctx: CanvasRenderingContext2D,
  items: { label: string; c: string; outline?: boolean }[],
  cx: number,
  y: number,
  C: ThemeColors,
) {
  ctx.font = SANS_S
  ctx.textBaseline = 'middle'
  const sw = 10
  const g = 6
  const pad = 16
  const ws = items.map((it) => sw + g + ctx.measureText(it.label).width)
  const total = ws.reduce((a, b) => a + b, 0) + pad * Math.max(0, items.length - 1)
  let x = cx - total / 2
  items.forEach((it, i) => {
    if (it.outline) {
      ctx.strokeStyle = it.c
      ctx.lineWidth = 1.5
      rrect(ctx, x, y - sw / 2, sw, sw, 3)
      ctx.stroke()
    } else {
      ctx.fillStyle = it.c
      rrect(ctx, x, y - sw / 2, sw, sw, 3)
      ctx.fill()
    }
    ctx.fillStyle = C.mute
    ctx.textAlign = 'left'
    ctx.fillText(it.label, x + sw + g, y + 0.5)
    x += ws[i] + pad
  })
}

export function chip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string | null | undefined,
  opts?: {
    r?: number
    fill?: string
    stroke?: string
    lw?: number
    font?: string
    color?: string
  },
) {
  const o = opts ?? {}
  rrect(ctx, x, y, w, h, o.r ?? 5)
  if (o.fill) {
    ctx.fillStyle = o.fill
    ctx.fill()
  }
  if (o.stroke) {
    ctx.strokeStyle = o.stroke
    ctx.lineWidth = o.lw ?? 1.2
    ctx.stroke()
  }
  if (text !== undefined && text !== null) {
    ctx.font = o.font ?? MONO_S
    ctx.fillStyle = o.color ?? '#f0f0f0'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5)
  }
}

export function arrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  lw = 1.5,
  head = 7,
) {
  const a = Math.atan2(y1 - y0, x1 - x0)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = lw
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1 - Math.cos(a) * (head * 0.7), y1 - Math.sin(a) * (head * 0.7))
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x1 - Math.cos(a - 0.45) * head, y1 - Math.sin(a - 0.45) * head)
  ctx.lineTo(x1 - Math.cos(a + 0.45) * head, y1 - Math.sin(a + 0.45) * head)
  ctx.closePath()
  ctx.fill()
}

/* 3Blue1Brown-grade 2x2 linear-algebra plane transformation grid */
export type Mat2 = readonly [number, number, number, number] // [a, b, c, d] -> (ax+by, cx+dy)

export function applyMat2(m: Mat2, x: number, y: number): [number, number] {
  return [m[0] * x + m[1] * y, m[2] * x + m[3] * y]
}

export function lerpMat2(a: Mat2, b: Mat2, t: number): Mat2 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]
}

export function drawTransformedGrid(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  mat: Mat2,
  bounds: { x: number; y: number; w: number; h: number },
  C: ThemeColors,
  gridAccent: RGB = COOL,
) {
  ctx.save()
  rrect(ctx, bounds.x, bounds.y, bounds.w, bounds.h, 8)
  ctx.clip()

  const toPx = (wx: number, wy: number): [number, number] => [cx + wx * scale, cy - wy * scale]

  // Faint static reference background grid
  ctx.strokeStyle = C.dark ? 'rgba(255,255,255,0.055)' : 'rgba(20,25,35,0.06)'
  ctx.lineWidth = 0.8
  for (let i = -4; i <= 4; i++) {
    const [x0, y0] = toPx(i, -4)
    const [x1, y1] = toPx(i, 4)
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()

    const [hx0, hy0] = toPx(-4, i)
    const [hx1, hy1] = toPx(4, i)
    ctx.beginPath()
    ctx.moveTo(hx0, hy0)
    ctx.lineTo(hx1, hy1)
    ctx.stroke()
  }

  // Transformed 3b1b luminous coordinate lines
  for (let i = -3; i <= 3; i++) {
    const isAxis = i === 0
    ctx.strokeStyle = isAxis
      ? rgb(gridAccent, C.dark ? 0.55 : 0.48)
      : rgb(gridAccent, C.dark ? 0.2 : 0.16)
    ctx.lineWidth = isAxis ? 1.35 : 0.9

    const [vx0, vy0] = applyMat2(mat, i, -3.5)
    const [vx1, vy1] = applyMat2(mat, i, 3.5)
    const [pvx0, pvy0] = toPx(vx0, vy0)
    const [pvx1, pvy1] = toPx(vx1, vy1)
    ctx.beginPath()
    ctx.moveTo(pvx0, pvy0)
    ctx.lineTo(pvx1, pvy1)
    ctx.stroke()

    const [hx0, hy0] = applyMat2(mat, -3.5, i)
    const [hx1, hy1] = applyMat2(mat, 3.5, i)
    const [phx0, phy0] = toPx(hx0, hy0)
    const [phx1, phy1] = toPx(hx1, hy1)
    ctx.beginPath()
    ctx.moveTo(phx0, phy0)
    ctx.lineTo(phx1, phy1)
    ctx.stroke()
  }
  ctx.restore()
}

/* 3b1b glowing vector arrow with soft outer halo */
export function drawGlowVector(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  col: RGB,
  lw = 2.4,
  head = 8.5,
  alpha = 0.96,
) {
  const dx = x1 - x0
  const dy = y1 - y0
  if (Math.hypot(dx, dy) < 2) return
  ctx.save()
  ctx.lineCap = 'round'
  // Soft outer glow pass
  ctx.strokeStyle = rgb(col, alpha * 0.24)
  ctx.lineWidth = lw + 5
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
  // Crisp core arrow
  arrow(ctx, x0, y0, x1, y1, rgb(col, alpha), lw, head)
  ctx.restore()
}

/* Draw geometric 90-degree orthogonality square mark between two unit directions */
export function drawRightAngle(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  ux: number,
  uy: number,
  vx: number,
  vy: number,
  size: number,
  color: string,
) {
  const p1x = ox + ux * size
  const p1y = oy + uy * size
  const p2x = ox + (ux + vx) * size
  const p2y = oy + (uy + vy) * size
  const p3x = ox + vx * size
  const p3y = oy + vy * size
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(p1x, p1y)
  ctx.lineTo(p2x, p2y)
  ctx.lineTo(p3x, p3y)
  ctx.stroke()
  ctx.restore()
}

/* 3b1b glowing curve + luminous leading comet tip */
export function drawGlowPolyline(
  ctx: CanvasRenderingContext2D,
  pts: readonly [number, number][],
  col: RGB,
  lw = 2.2,
  alpha = 0.95,
  tipRadius = 4.0,
) {
  if (pts.length < 2) return
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const trace = () => {
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  }

  // Outer luminous aura
  trace()
  ctx.strokeStyle = rgb(col, alpha * 0.22)
  ctx.lineWidth = lw + 5.5
  ctx.stroke()

  // Crisp primary curve
  trace()
  ctx.strokeStyle = rgb(col, alpha)
  ctx.lineWidth = lw
  ctx.stroke()

  // Leading comet tip
  const [tx, ty] = pts[pts.length - 1]
  ctx.beginPath()
  ctx.arc(tx, ty, tipRadius + 3.5, 0, Math.PI * 2)
  ctx.fillStyle = rgb(col, alpha * 0.24)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(tx, ty, tipRadius, 0, Math.PI * 2)
  ctx.fillStyle = rgb(col, 1)
  ctx.fill()
  ctx.restore()
}

/* 3b1b transformed unit circle -> singular-value ellipse */
export function drawUnitCircleMorph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  mat: Mat2,
  col: RGB,
  fillAlpha = 0.12,
  strokeAlpha = 0.92,
  steps = 72,
) {
  ctx.save()
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * Math.PI * 2
    const [wx, wy] = applyMat2(mat, Math.cos(th), Math.sin(th))
    const px = cx + wx * scale
    const py = cy - wy * scale
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = rgb(col, fillAlpha)
  ctx.fill()
  ctx.strokeStyle = rgb(col, strokeAlpha * 0.28)
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.strokeStyle = rgb(col, strokeAlpha)
  ctx.lineWidth = 2.1
  ctx.stroke()
  ctx.restore()
}

/* Crisp detllm.js-grade floating tooltip card auto-clamped inside canvas bounds */
export function drawTooltip(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  anchorX: number,
  anchorY: number,
  lines: { text: string; bold?: boolean; color?: string }[],
  C: ThemeColors,
  accent?: RGB,
) {
  if (!lines.length) return
  const padX = 10
  const padY = 8
  const lineH = 15
  const available = W - 16 - padX * 2
  const wrapped = lines.flatMap(ln => {
    ctx.font = ln.bold ? MONO_B : MONO_S
    const parts = []
    let text = ln.text
    while (ctx.measureText(text).width > available) {
      let end = Math.max(1, Math.floor(available / ctx.measureText('0').width))
      while (end > 1 && ctx.measureText(text.slice(0, end)).width > available) end--
      const space = text.lastIndexOf(' ', end)
      if (space > 0) end = space
      parts.push({...ln, text: text.slice(0, end)})
      text = text.slice(end).trimStart()
    }
    return [...parts, {...ln, text}]
  })
  const maxW = Math.max(...wrapped.map(ln => {
    ctx.font = ln.bold ? MONO_B : MONO_S
    return ctx.measureText(ln.text).width
  }))
  const boxW = Math.min(W - 16, Math.ceil(maxW + padX * 2))
  const boxH = padY * 2 + wrapped.length * lineH

  let bx = anchorX + 14
  if (bx + boxW > W - 8) bx = anchorX - boxW - 14
  bx = clamp(bx, 8, W - boxW - 8)

  let by = anchorY - boxH - 10
  if (by < 8) by = anchorY + 14
  by = clamp(by, 8, H - boxH - 8)

  ctx.save()
  ctx.shadowColor = C.dark ? 'rgba(0,0,0,0.55)' : 'rgba(20,20,20,0.16)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 4
  rrect(ctx, bx, by, boxW, boxH, 6)
  ctx.fillStyle = C.dark ? 'rgba(22, 22, 24, 0.96)' : 'rgba(255, 255, 255, 0.97)'
  ctx.fill()
  ctx.restore()

  rrect(ctx, bx, by, boxW, boxH, 6)
  ctx.strokeStyle = accent ? rgb(accent, 0.72) : C.line
  ctx.lineWidth = 1.2
  ctx.stroke()

  wrapped.forEach((ln, i) => {
    label(
      ctx,
      ln.text,
      bx + padX,
      by + padY + i * lineH + lineH / 2,
      ln.color ?? (ln.bold ? C.fg : C.mute),
      ln.bold ? MONO_B : MONO_S,
      'left',
    )
  })
}

export type CanvasController = {
  redraw: () => void
  setPlaying: (playing: boolean) => void
  seekProgress: (p: number) => void
  replay: () => void
  destroy: () => void
}

export function runCanvas(
  canvas: HTMLCanvasElement,
  heightFor: (W: number, ctx: CanvasRenderingContext2D) => number,
  render: (
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    elapsedMs: number,
    C: ThemeColors,
    ptr: PointerState,
  ) => void,
  options?: {
    cycleMs?: number
    autoPlay?: boolean
    loop?: boolean
    holdMs?: number
    onProgress?: (p: number) => void
    onEnd?: () => void
  },
): CanvasController {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return { redraw: () => {}, setPlaying: () => {}, seekProgress: () => {}, replay: () => {}, destroy: () => {} }
  }
  const cycleMs = options?.cycleMs ?? 9000
  const autoPlay = options?.autoPlay ?? true
  const loop = options?.loop ?? true
  const holdMs = options?.holdMs ?? 2500
  let W = 0
  let H = 0
  let visible = false
  let printing = false
  let playing = autoPlay && !prefersReducedMotion()
  let elapsed = playing ? 0 : cycleMs
  let lastNow = performance.now()
  let raf = 0
  let holdTimer: number | null = null
  let dead = false
  const ptr: PointerState = { x: -1, y: -1, inside: false }

  function clearHold() {
    if (holdTimer !== null) {
      window.clearTimeout(holdTimer)
      holdTimer = null
    }
  }

  function scheduleRepeat() {
    if (dead || !playing || !visible || printing || !loop || holdTimer !== null || holdMs <= 0) return
    holdTimer = window.setTimeout(() => {
      holdTimer = null
      if (dead || !playing || !visible || printing) return
      elapsed = 0
      lastNow = performance.now()
      redraw()
    }, holdMs)
  }

  function redraw() {
    if (visible && !dead && !raf) raf = requestAnimationFrame(frame)
  }

  function resize() {
    if (!ctx) return
    const dpr = printing ? 2 : Math.min(window.devicePixelRatio || 1, 2)
    W = printing
      ? Math.max(704, parseFloat(canvas.style.minWidth) || 0)
      : Math.max(240, canvas.clientWidth || canvas.getBoundingClientRect().width || 640)
    H = heightFor(W, ctx)
    canvas.style.height = `${H}px`
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // Printing cannot wait for intersection or an animation frame below the fold.
    if (printing) {
      render(ctx, W, H, cycleMs, {
        dark: false, bg: '#ffffff', fg: '#14171c', mute: '#53616c',
        line: '#c7cdd0', soft: '#f4f5f4', link: '#285f80',
      }, { x: -1, y: -1, inside: false })
      return
    }
    redraw()
  }

  function beforePrint() {
    printing = true
    clearHold()
    resize()
  }
  function afterPrint() {
    printing = false
    resize()
    if (visible && playing && elapsed >= cycleMs && loop) scheduleRepeat()
  }
  window.addEventListener('beforeprint', beforePrint)
  window.addEventListener('afterprint', afterPrint)

  function onPointerMove(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    ptr.x = e.clientX - rect.left
    ptr.y = e.clientY - rect.top
    ptr.inside = true
    redraw()
  }

  function onPointerLeave(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    ptr.inside = false
    ptr.x = -1
    ptr.y = -1
    redraw()
  }

  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerdown', onPointerMove)
  canvas.addEventListener('pointerleave', onPointerLeave)

  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  const themeObserver = new MutationObserver(redraw)
  themeObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['class']})

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting)
      if (visible) {
        lastNow = performance.now()
        if (playing && elapsed >= cycleMs && loop) scheduleRepeat()
        redraw()
      } else {
        clearHold()
      }
    },
    { threshold: 0.05 },
  )
  io.observe(canvas)

  resize()

  let lastReportedBucket = -1

  function frame(now: number) {
    raf = 0
    if (dead || !ctx || !visible || printing) return
    const dt = Math.min(100, Math.max(0, now - lastNow))
    lastNow = now
    if (visible && playing) {
      if (elapsed < cycleMs) {
        elapsed = Math.min(cycleMs, elapsed + dt)
        if (elapsed >= cycleMs) {
          if (loop) {
            if (holdMs <= 0) elapsed = 0
            else scheduleRepeat()
          } else {
            playing = false
            options?.onEnd?.()
          }
        }
      } else if (loop) {
        if (holdMs <= 0) elapsed = 0
        else scheduleRepeat()
      }
    }
    const C = colors(canvas)
    ctx.clearRect(0, 0, W, H)
    render(ctx, W, H, elapsed, C, ptr)
    if (options?.onProgress) {
      const p = clamp(elapsed / cycleMs, 0, 1)
      const bucket = Math.floor(p * 200)
      if (bucket !== lastReportedBucket) {
        lastReportedBucket = bucket
        options.onProgress(p)
      }
    }
    if (playing && elapsed < cycleMs) redraw()
  }

  return {
    redraw,
    setPlaying(p: boolean) {
      clearHold()
      if (p && elapsed >= cycleMs) elapsed = 0
      playing = p
      lastNow = performance.now()
      redraw()
    },
    seekProgress(p: number) {
      clearHold()
      elapsed = clamp(p, 0, 1) * cycleMs
      lastNow = performance.now()
      redraw()
    },
    replay() {
      clearHold()
      elapsed = 0
      playing = true
      lastNow = performance.now()
      redraw()
    },
    destroy() {
      dead = true
      clearHold()
      cancelAnimationFrame(raf)
      window.removeEventListener('beforeprint', beforePrint)
      window.removeEventListener('afterprint', afterPrint)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerdown', onPointerMove)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      ro.disconnect()
      themeObserver.disconnect()
      io.disconnect()
    },
  }
}
