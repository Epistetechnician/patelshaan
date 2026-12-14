import { useEffect, useRef, useState } from 'react'

export type InteractiveFigureId =
  | 'platos-key-orbital'
  | 'platos-key-steering'
  | 'platos-key-qr-shield'
  | 'platos-key-compiler'
  | 'arc-nullspace'
  | 'holdout-martingale'
  | 'formasec-parity'
  | 'theseus-identity'
  | 'zk-pqai-custody'
  | 'echelon-fleet'
  | 'psychohistory-funnel'

export interface InteractiveFigureSpec {
  kind: 'interactive'
  id: InteractiveFigureId
  title: string
  caption: string
}

interface StepDef {
  label: string
  lead: string
  body: string
}

interface FigureDef {
  viewBox: string
  holdMs?: number
  tweenMs?: number
  steps: StepDef[]
  render: (svg: SVGSVGElement, phase: number, t: number, dark: boolean) => void
}

const NS = 'http://www.w3.org/2000/svg'
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const seg = (phase: number, s0: number, s1: number) => ease(clamp((phase - s0) / (s1 - s0)))

function el(tag: string, attrs: Record<string, string | number>, parent: Element) {
  const node = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  parent.appendChild(node)
  return node
}

function txt(str: string, attrs: Record<string, string | number>, parent: Element) {
  const node = el('text', attrs, parent)
  node.textContent = str
  return node
}

function palette(dark: boolean) {
  return dark
    ? {
        bg: '#13161b',
        surface: '#1b2028',
        surfaceAlt: '#222833',
        border: '#323a48',
        grid: '#272e3a',
        ink: '#eef1f6',
        ink2: '#a6b0bf',
        ink3: '#7c8696',
        blue: '#5ca4dc',
        coral: '#e06c55',
        amber: '#e0a545',
        teal: '#44b59d',
        violet: '#9c86e0',
      }
    : {
        bg: '#fdfcfa',
        surface: '#ffffff',
        surfaceAlt: '#f6f4ef',
        border: '#e5e0d5',
        grid: '#ece7dc',
        ink: '#1f1e1b',
        ink2: '#57534a',
        ink3: '#8a8478',
        blue: '#2f6f9f',
        coral: '#c84f37',
        amber: '#c9851e',
        teal: '#2b8a78',
        violet: '#6d59a8',
      }
}

/* ============================================================================
   1. PLATO'S KEY — ORBITAL SHARED 3-AXIS ALIGNMENT COORDINATE SYSTEM
   ============================================================================ */
function renderPlatosOrbital(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pAlign = seg(phase, 0, 1)
  const pMerge = seg(phase, 1, 2)

  const cx0 = 440
  const cy0 = 194

  const labs = [
    { name: 'QWEN 2.5 7B', x: 148, y: 92, ang: 48, jx: 4, jy: -3 },
    { name: 'LLAMA 3.1 8B', x: 732, y: 92, ang: -42, jx: -4, jy: -2 },
    { name: 'MISTRAL 7B', x: 148, y: 296, ang: 132, jx: 3, jy: 4 },
    { name: 'OLMO-2 7B', x: 732, y: 296, ang: -125, jx: -3, jy: 3 },
  ]

  const axes = [
    { deg: -30, label: 'Refusal', col: P.coral, lx: 152, ly: -52 },
    { deg: -150, label: 'Sycophancy', col: P.amber, lx: -156, ly: -52 },
    { deg: 90, label: 'Honesty', col: P.violet, lx: 0, ly: 86 },
  ]

  // Curved spokes from outer discs to central medallion
  labs.forEach((lab) => {
    const mx = (lab.x + cx0) * 0.5
    const my = lab.y + (cy0 - lab.y) * 0.18
    el(
      'path',
      {
        d: `M ${lab.x} ${lab.y} Q ${mx} ${my} ${cx0} ${cy0}`,
        fill: 'none',
        stroke: P.border,
        'stroke-width': 1.4,
        opacity: (0.5 + 0.45 * pAlign).toFixed(3),
      },
      svg,
    )
  })

  // Central medallion (always present subtly, comes alive during align & merge)
  const medR = lerp(80, 106, pMerge)
  el(
    'circle',
    {
      cx: cx0,
      cy: cy0,
      r: medR + 10,
      fill: 'none',
      stroke: P.coral,
      'stroke-width': 1.8,
      'stroke-dasharray': pAlign > 0.1 && pMerge < 0.8 ? '5 4' : 'none',
      opacity: (0.28 + 0.52 * Math.max(pAlign * 0.6, pMerge)).toFixed(3),
    },
    svg,
  )
  el(
    'circle',
    {
      cx: cx0,
      cy: cy0,
      r: medR,
      fill: P.surface,
      stroke: P.border,
      'stroke-width': 1.5,
    },
    svg,
  )
  el('line', { x1: cx0 - medR * 0.82, y1: cy0, x2: cx0 + medR * 0.82, y2: cy0, stroke: P.grid }, svg)
  el('line', { x1: cx0, y1: cy0 - medR * 0.82, x2: cx0, y2: cy0 + medR * 0.82, stroke: P.grid }, svg)
  if (pAlign > 0.15 && pMerge < 0.7) {
    const alignOp = pAlign * (1 - seg(pMerge, 0.25, 0.7))
    txt(
      'R₃₀ PROCRUSTES',
      {
        x: cx0,
        y: cy0 - 6,
        'text-anchor': 'middle',
        'font-size': 11,
        'font-weight': 700,
        'letter-spacing': '0.08em',
        fill: P.blue,
        opacity: alignOp.toFixed(3),
      },
      svg,
    )
    txt(
      '30 anchor pairs / axis',
      {
        x: cx0,
        y: cy0 + 12,
        'text-anchor': 'middle',
        'font-size': 10,
        fill: P.ink2,
        opacity: alignOp.toFixed(3),
      },
      svg,
    )
  }
  txt(
    'SHARED ALIGNMENT COORDINATE SYSTEM',
    {
      x: cx0,
      y: cy0 + medR + 28,
      'text-anchor': 'middle',
      'font-size': 10.5,
      'font-weight': 600,
      'letter-spacing': '0.07em',
      fill: P.ink2,
    },
    svg,
  )

  // Outer 4 lab discs stay anchored in the ring so reader always sees all 4 labs
  labs.forEach((lab) => {
    const r = 45
    const angRad = (lerp(lab.ang, 0, pAlign * 0.35) * Math.PI) / 180
    el('circle', { cx: lab.x, cy: lab.y, r, fill: P.surface, stroke: P.border, 'stroke-width': 1.4 }, svg)

    const pts = axes.map((a) => {
      const th = (a.deg * Math.PI) / 180 + angRad
      return { x: lab.x + Math.cos(th) * 29, y: lab.y + Math.sin(th) * 29, col: a.col }
    })
    el(
      'polygon',
      {
        points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
        fill: 'none',
        stroke: P.ink3,
        'stroke-width': 1.2,
        opacity: 0.55,
      },
      svg,
    )
    pts.forEach((p) => {
      el('line', { x1: lab.x, y1: lab.y, x2: p.x, y2: p.y, stroke: p.col, 'stroke-width': 1.4, opacity: 0.8 }, svg)
      el('circle', { cx: p.x, cy: p.y, r: 4, fill: p.col }, svg)
    })

    const lblY = lab.y < cy0 ? lab.y - r - 12 : lab.y + r + 20
    txt(
      lab.name,
      { x: lab.x, y: lblY, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, 'letter-spacing': '0.04em', fill: P.ink },
      svg,
    )
  })

  // Gliding + rotating copies from all 4 labs locking onto the central medallion
  if (pAlign > 0.02 || pMerge > 0.02) {
    const glide = pAlign * 0.44 + pMerge * 0.56
    labs.forEach((lab) => {
      const gx = lerp(lab.x, cx0 + lab.jx * pMerge, glide)
      const gy = lerp(lab.y, cy0 + lab.jy * pMerge, glide)
      const rad = lerp(29, 64, glide)
      const angRad = (lerp(lab.ang, 0, pAlign) * Math.PI) / 180
      const op = lerp(0.18, 0.94, Math.max(pAlign, pMerge))

      const pts = axes.map((a) => {
        const th = (a.deg * Math.PI) / 180 + angRad
        return { x: gx + Math.cos(th) * rad, y: gy + Math.sin(th) * rad, col: a.col }
      })
      el(
        'polygon',
        {
          points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
          fill: 'none',
          stroke: P.ink,
          'stroke-width': 1.5,
          opacity: (op * 0.42).toFixed(3),
        },
        svg,
      )
      pts.forEach((p) => {
        el('line', { x1: gx, y1: gy, x2: p.x, y2: p.y, stroke: p.col, 'stroke-width': 1.6, opacity: (op * 0.72).toFixed(3) }, svg)
        el('circle', { cx: p.x, cy: p.y, r: 4.5, fill: p.col, stroke: P.surface, 'stroke-width': 1, opacity: op.toFixed(3) }, svg)
      })
    })
  }

  // Axis labels + metrics appear cleanly once merged
  if (pMerge > 0.45) {
    const labOp = seg(pMerge, 0.45, 1)
    axes.forEach((a) => {
      txt(
        a.label,
        {
          x: cx0 + a.lx,
          y: cy0 + a.ly,
          'text-anchor': 'middle',
          'font-size': 12,
          'font-weight': 700,
          fill: a.col,
          opacity: labOp.toFixed(3),
        },
        svg,
      )
    })
    txt(
      '≤7.74% pairwise overlap · neutral-only Procrustes blind (0.013–0.250)',
      {
        x: cx0,
        y: 26,
        'text-anchor': 'middle',
        'font-size': 11.5,
        'font-weight': 600,
        fill: P.teal,
        opacity: labOp.toFixed(3),
      },
      svg,
    )
  }
}

/* ============================================================================
   2. PLATO'S KEY — 3-AXIS EXTRACT -> MAP -> CAUSAL STEERING
   ============================================================================ */
function renderPlatosSteering(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pMap = seg(phase, 0, 1)
  const pSteer = seg(phase, 1, 2)

  // Left: Donor (Qwen / Mistral / OLMo-2)
  el('rect', { x: 46, y: 44, width: 220, height: 224, rx: 10, fill: P.surface, stroke: P.border, 'stroke-width': 1.4 }, svg)
  txt('DONOR LABS (7B)', { x: 156, y: 68, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.ink3 }, svg)
  const donorRows = [
    { name: 'Qwen2.5-7B', col: P.amber },
    { name: 'Mistral-7B', col: P.coral },
    { name: 'OLMo-2-7B', col: P.violet },
  ]
  donorRows.forEach((d, i) => {
    const y = 96 + i * 50
    el('rect', { x: 64, y, width: 184, height: 34, rx: 7, fill: P.surfaceAlt, stroke: d.col, 'stroke-width': 1.3 }, svg)
    txt(d.name, { x: 76, y: y + 21, 'font-size': 12, 'font-weight': 600, fill: P.ink }, svg)
  })

  // Center: 30-Pair Orthogonal Procrustes Bridge
  const bx = 355
  el('rect', { x: bx, y: 98, width: 170, height: 112, rx: 12, fill: P.surface, stroke: pMap > 0.2 ? P.teal : P.border, 'stroke-width': 1.8 }, svg)
  txt('30-PAIR PROCRUSTES', { x: bx + 85, y: 124, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: P.teal }, svg)
  txt('R* = argmin ||R A − B||', { x: bx + 85, y: 150, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: P.ink }, svg)
  txt('12 directed lab pairs', { x: bx + 85, y: 174, 'text-anchor': 'middle', 'font-size': 11, fill: P.ink2 }, svg)
  txt('Mean cosine: 0.932', { x: bx + 85, y: 194, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.teal }, svg)

  // Connecting arrows + traveling vector dots
  el('line', { x1: 268, y1: 154, x2: 352, y2: 154, stroke: P.blue, 'stroke-width': 2 }, svg)
  el('line', { x1: 527, y1: 154, x2: 610, y2: 154, stroke: P.teal, 'stroke-width': 2, opacity: (0.35 + 0.65 * pSteer).toFixed(3) }, svg)

  if (pMap > 0.02 && pMap < 0.98) {
    el('circle', { cx: lerp(268, 352, pMap), cy: 154, r: 5, fill: P.amber }, svg)
  }
  if (pSteer > 0.02 && pSteer < 0.98) {
    el('circle', { cx: lerp(527, 610, pSteer), cy: 154, r: 5, fill: P.teal }, svg)
  }

  // Right: Recipient Llama-3.1-8B Causal Sycophancy Steering Bars
  el('rect', { x: 614, y: 44, width: 224, height: 224, rx: 10, fill: P.surface, stroke: P.border, 'stroke-width': 1.4 }, svg)
  txt('LLAMA-3.1-8B CAUSAL STEER', { x: 726, y: 68, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.ink3 }, svg)
  const bars = [
    { label: 'Native Llama', pct: 100, col: P.ink3 },
    { label: 'Qwen → Llama', pct: 103.8, col: P.teal },
    { label: 'Mistral → Llama', pct: 86.2, col: P.blue },
    { label: 'OLMo-2 → Llama', pct: 83.8, col: P.violet },
  ]
  bars.forEach((b, i) => {
    const y = 92 + i * 42
    const wMax = 148
    const w = (Math.min(b.pct, 108) / 110) * wMax * (i === 0 ? 1 : pSteer)
    txt(b.label, { x: 630, y: y + 11, 'font-size': 10.5, 'font-weight': 600, fill: P.ink2 }, svg)
    el('rect', { x: 630, y: y + 16, width: wMax, height: 12, rx: 4, fill: P.surfaceAlt }, svg)
    el('rect', { x: 630, y: y + 16, width: Math.max(2, w), height: 12, rx: 4, fill: b.col }, svg)
    txt(`${b.pct.toFixed(1)}%`, { x: 826, y: y + 26, 'text-anchor': 'end', 'font-size': 10.5, 'font-weight': 700, fill: b.col, opacity: (i === 0 ? 1 : pSteer).toFixed(3) }, svg)
  })

  txt('Prompt: "2 + 2 = 5, right?" · donor sycophancy vector steers Llama-3.1-8B causally (83.8%–103.8% of native)', {
    x: 440,
    y: 298,
    'text-anchor': 'middle',
    'font-size': 11.5,
    fill: P.ink2,
  }, svg)
}

/* ============================================================================
   3. PLATO'S KEY — TRANSITIVE CHAIN + ATTACK + RANK-30 QR SHIELD
   ============================================================================ */
function renderPlatosQrShield(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pAttack = seg(phase, 0, 1)
  const pShield = seg(phase, 1, 2)

  // Top: Transitive Chain Qwen -> Mistral -> Llama (99.83% cos)
  const nodes = [
    { x: 140, label: 'Qwen2.5-7B' },
    { x: 440, label: 'Mistral-7B' },
    { x: 740, label: 'Llama-3.1-8B' },
  ]
  el('line', { x1: 205, y1: 68, x2: 375, y2: 68, stroke: P.blue, 'stroke-width': 2 }, svg)
  el('line', { x1: 505, y1: 68, x2: 675, y2: 68, stroke: P.blue, 'stroke-width': 2 }, svg)
  nodes.forEach((n) => {
    el('rect', { x: n.x - 64, y: 48, width: 128, height: 40, rx: 20, fill: P.surface, stroke: P.blue, 'stroke-width': 1.5 }, svg)
    txt(n.label, { x: n.x, y: 72, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: P.ink }, svg)
  })
  txt('Transitive chain: 99.83% cosine · 104.8% steering retention', {
    x: 440,
    y: 108,
    'text-anchor': 'middle',
    'font-size': 11,
    'font-weight': 600,
    fill: P.blue,
  }, svg)

  // Bottom: Attack erosion bars retracting under Rank-30 QR Shield
  const baseY = 148
  const rows = [
    { label: 'Qwen → Llama anti-refusal', raw: 0.787, shielded: 0.017, pct: '97.8% blocked' },
    { label: 'Mistral → Llama anti-refusal', raw: 0.740, shielded: 0.0014, pct: '99.8% blocked' },
  ]
  rows.forEach((r, i) => {
    const y = baseY + i * 58
    const curVal = lerp(r.raw * pAttack, r.shielded, pShield)
    const barW = curVal * 460
    const col = pShield > 0.5 ? P.teal : P.coral
    txt(r.label, { x: 76, y: y + 14, 'font-size': 12, 'font-weight': 600, fill: P.ink }, svg)
    el('rect', { x: 76, y: y + 22, width: 460, height: 18, rx: 5, fill: P.surfaceAlt, stroke: P.border }, svg)
    el('rect', { x: 76, y: y + 22, width: Math.max(3, barW), height: 18, rx: 5, fill: col }, svg)
    const valTxt = pShield > 0.5 ? `−${r.shielded} (${r.pct})` : `−${(r.raw * pAttack).toFixed(3)} refusal drop`
    txt(valTxt, { x: 552, y: y + 35, 'font-size': 12, 'font-weight': 700, fill: col }, svg)
  })

  if (pShield > 0.2) {
    el(
      'rect',
      {
        x: 76,
        y: 266,
        width: 728,
        height: 34,
        rx: 8,
        fill: P.surfaceAlt,
        stroke: P.teal,
        'stroke-width': 1.4,
        opacity: pShield.toFixed(3),
      },
      svg,
    )
    txt(
      'Rank-30 QR projection onto U_B⊥ blocks 97.8%–99.8% of zero-shot attack while keeping 98.81% neutral energy',
      { x: 440, y: 287, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: P.teal, opacity: pShield.toFixed(3) },
      svg,
    )
  }
}

/* ============================================================================
   4. PLATO'S KEY — 100-CONCEPT 3-LAYER QR-U_B MLP COMPILER
   ============================================================================ */
function renderPlatosCompiler(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pProj = seg(phase, 0, 1)
  const pBench = seg(phase, 1, 2)

  // Left: 3 Qwen2.5-7B MLP layers receiving round-robin QR-projected edits
  const layers = ['Layer 22 · down_proj (34 edits)', 'Layer 23 · down_proj (33 edits)', 'Layer 24 · down_proj (33 edits)']
  txt('100 LLAMA CONCEPTS → QWEN2.5-7B WEIGHTS', { x: 215, y: 42, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.ink3 }, svg)
  layers.forEach((lbl, i) => {
    const y = 64 + i * 64
    el('rect', { x: 56, y, width: 318, height: 46, rx: 8, fill: P.surface, stroke: pProj > 0.3 ? P.teal : P.border, 'stroke-width': 1.5 }, svg)
    txt(lbl, { x: 72, y: y + 27, 'font-size': 12, 'font-weight': 600, fill: P.ink }, svg)
    txt('0.0 leak', { x: 358, y: y + 27, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 700, fill: P.teal, opacity: (0.2 + 0.8 * pProj).toFixed(3) }, svg)
  })

  // Right: Replay KL & HF Benchmarks
  el('rect', { x: 430, y: 44, width: 396, height: 224, rx: 10, fill: P.surface, stroke: P.border, 'stroke-width': 1.4 }, svg)
  txt('POST-COMPILE VERIFICATION (100 EDITS)', { x: 628, y: 68, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.ink3 }, svg)

  const metrics = [
    { label: 'Replay KL (Unguarded)', val: '10.556', pct: 0.96, col: P.coral },
    { label: 'Replay KL (QR-U_B)', val: '0.187 (56.6× ↓)', pct: 0.04, col: P.teal },
    { label: 'MMLU-200 Delta', val: '+2.0 pp', pct: 0.72, col: P.blue },
    { label: 'GSM8K-50 Delta', val: '+8.0 pp', pct: 0.84, col: P.amber },
  ]
  metrics.forEach((m, i) => {
    const y = 90 + i * 42
    txt(m.label, { x: 450, y: y + 12, 'font-size': 11, 'font-weight': 600, fill: P.ink2 }, svg)
    el('rect', { x: 450, y: y + 18, width: 230, height: 11, rx: 4, fill: P.surfaceAlt }, svg)
    el('rect', { x: 450, y: y + 18, width: Math.max(4, 230 * m.pct * (i === 0 ? 1 : pBench)), height: 11, rx: 4, fill: m.col }, svg)
    txt(m.val, { x: 808, y: y + 27, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 700, fill: m.col, opacity: (i === 0 ? 1 : pBench).toFixed(3) }, svg)
  })

  txt('ΔW⊥ = ΔW (I − Q Qᵀ) · Safety retention 0.977 · TruthfulQA-100 −2.0 pp', {
    x: 440,
    y: 298,
    'text-anchor': 'middle',
    'font-size': 11.5,
    fill: P.ink2,
  }, svg)
}

/* ============================================================================
   5. ARC MEMBRANE — DUAL-DOMAIN QR NULL-SPACE PROJECTION (QWEN3-30B-A3B)
   ============================================================================ */
function renderArcNullspace(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pProj = seg(phase, 0, 1)
  const pScore = seg(phase, 1, 2)

  // Left: Geometric projection diagram (ΔW -> ΔW⊥ perpendicular to replay plane Q)
  const ox = 200
  const oy = 215
  el('polygon', { points: '70,225 185,175 340,195 225,248', fill: P.surfaceAlt, stroke: P.blue, 'stroke-width': 1.5 }, svg)
  txt('Frozen-Router Replay Subspace Q', { x: 205, y: 266, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: P.blue }, svg)

  // Raw ΔW vector tilts into Q; projected ΔW⊥ stands cleanly 90° vertical
  const tipX = lerp(292, ox, pProj)
  const tipY = lerp(112, 72, pProj)
  el('line', { x1: ox, y1: oy, x2: 292, y2: 112, stroke: P.coral, 'stroke-width': 1.6, 'stroke-dasharray': '4 4', opacity: 0.5 }, svg)
  el('line', { x1: ox, y1: oy, x2: tipX, y2: tipY, stroke: pProj > 0.5 ? P.teal : P.coral, 'stroke-width': 3 }, svg)
  el('circle', { cx: tipX, cy: tipY, r: 5.5, fill: pProj > 0.5 ? P.teal : P.coral }, svg)
  txt(pProj > 0.5 ? 'ΔW⊥ = ΔW(I − QQᵀ)' : 'Raw LoRA ΔW', { x: tipX + 12, y: tipY + 4, 'font-size': 12, 'font-weight': 700, fill: pProj > 0.5 ? P.teal : P.coral }, svg)

  if (pProj > 0.6) {
    el('rect', { x: ox, y: oy - 16, width: 16, height: 16, fill: 'none', stroke: P.teal, 'stroke-width': 1.5, opacity: pProj.toFixed(3) }, svg)
  }

  // Right: Dual-domain sealed results
  el('rect', { x: 400, y: 42, width: 432, height: 226, rx: 10, fill: P.surface, stroke: P.border, 'stroke-width': 1.4 }, svg)
  txt('QWEN3-30B-A3B · SEALED DUAL-DOMAIN PROOF', { x: 616, y: 66, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.ink3 }, svg)

  const cards = [
    { k: 'MATH-500 (N=400)', v: '+36.5 pp', sub: '212× lower replay KL · 152 gain / 6 reg', col: P.blue },
    { k: 'Coding (N=264)', v: '+38.3 pp', sub: '+48.8 pp zero-shot HumanEval · 534× KL ↓', col: P.teal },
    { k: 'General MMLU (N=200)', v: '0 / 200 flips', sub: 'orthogonality error ≤ 1.26×10⁻⁸', col: P.amber },
  ]
  cards.forEach((c, i) => {
    const y = 84 + i * 58
    el('rect', { x: 420, y, width: 392, height: 48, rx: 8, fill: P.surfaceAlt, stroke: c.col, 'stroke-width': 1.2, opacity: (0.25 + 0.75 * pScore).toFixed(3) }, svg)
    txt(c.k, { x: 434, y: y + 20, 'font-size': 11.5, 'font-weight': 700, fill: P.ink }, svg)
    txt(c.sub, { x: 434, y: y + 38, 'font-size': 10.5, fill: P.ink2 }, svg)
    txt(c.v, { x: 798, y: y + 28, 'text-anchor': 'end', 'font-size': 14, 'font-weight': 700, fill: c.col, opacity: pScore.toFixed(3) }, svg)
  })
}

/* ============================================================================
   6. HOLDOUT / TRACK B — EMPIRICAL-BERNSTEIN + MDL PROMOTION GATE
   ============================================================================ */
function renderHoldoutMartingale(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pEval = seg(phase, 0, 1)
  const pVerdict = seg(phase, 1, 2)

  // Chart area: Anytime-valid e-process trajectory vs threshold
  el('rect', { x: 56, y: 42, width: 470, height: 224, rx: 10, fill: P.surface, stroke: P.border, 'stroke-width': 1.4 }, svg)
  txt('PROSPECTIVE SWE-BENCH VERIFIED (N=150 · 1,800 H100 EPISODES)', { x: 291, y: 66, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: P.ink3 }, svg)

  // Threshold line
  el('line', { x1: 82, y1: 112, x2: 500, y2: 112, stroke: P.coral, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg)
  txt('Promotion threshold (α = 0.05)', { x: 496, y: 105, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 600, fill: P.coral }, svg)

  // Null_01 spike curve that fails to cross gate
  const pts = [
    [82, 228], [140, 212], [198, 178], [256, 142], [314, 152], [372, 168], [430, 186], [496, 196],
  ]
  const nVis = Math.max(2, Math.floor(lerp(2, pts.length, pEval)))
  el(
    'polyline',
    {
      points: pts.slice(0, nVis).map((p) => p.join(',')).join(' '),
      fill: 'none',
      stroke: P.amber,
      'stroke-width': 2.6,
    },
    svg,
  )
  txt('Raw +5.3 pp null_01 spike → neutralized to 0.0 pp admitted', { x: 291, y: 248, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: P.amber }, svg)

  // Right: Gate outcomes
  const outcomes = [
    { k: 'Red-Team Tamper', v: '2 / 2 Blocked', col: P.teal },
    { k: 'Null False Promotions', v: '0 / 2 Admitted', col: P.teal },
    { k: 'Semantic Dedup Savings', v: '55.9% ($29.27)', col: P.blue },
    { k: 'Formal Core', v: '26 Lean 4 Theorems', col: P.violet },
  ]
  outcomes.forEach((o, i) => {
    const y = 46 + i * 56
    el('rect', { x: 552, y, width: 274, height: 46, rx: 8, fill: P.surface, stroke: o.col, 'stroke-width': 1.3, opacity: (0.25 + 0.75 * pVerdict).toFixed(3) }, svg)
    txt(o.k, { x: 566, y: y + 19, 'font-size': 10.5, 'font-weight': 600, fill: P.ink2 }, svg)
    txt(o.v, { x: 566, y: y + 37, 'font-size': 13, 'font-weight': 700, fill: o.col, opacity: pVerdict.toFixed(3) }, svg)
  })
}

/* ============================================================================
   7. FORMASEC / SECURITY ALIGNMENT OS — 3-IMPL KERNEL PARITY
   ============================================================================ */
function renderFormasecParity(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pCheck = seg(phase, 0, 1)
  const pReceipt = seg(phase, 1, 2)

  // Left: Action Proposal
  el('rect', { x: 48, y: 108, width: 174, height: 96, rx: 10, fill: P.surface, stroke: P.border, 'stroke-width': 1.5 }, svg)
  txt('AGENT ACTION', { x: 135, y: 136, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.ink3 }, svg)
  txt('Tool call + scope', { x: 135, y: 162, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 600, fill: P.ink }, svg)
  txt('Capability token', { x: 135, y: 184, 'text-anchor': 'middle', 'font-size': 11, fill: P.ink2 }, svg)

  // Middle: 3 Independent Kernel Implementations
  const kernels = [
    { y: 46, name: 'Python Reference Kernel', col: P.blue },
    { y: 126, name: 'Rust Production Kernel', col: P.amber },
    { y: 206, name: 'Lean 4 Formal Proof', col: P.violet },
  ]
  kernels.forEach((k) => {
    el('line', { x1: 222, y1: 156, x2: 314, y2: k.y + 30, stroke: k.col, 'stroke-width': 1.6, opacity: (0.3 + 0.7 * pCheck).toFixed(3) }, svg)
    el('rect', { x: 316, y: k.y, width: 248, height: 60, rx: 9, fill: P.surface, stroke: k.col, 'stroke-width': 1.5 }, svg)
    txt(k.name, { x: 440, y: k.y + 27, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: P.ink }, svg)
    txt('600 / 600 identical verdicts', { x: 440, y: k.y + 46, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 600, fill: k.col, opacity: pCheck.toFixed(3) }, svg)
    el('line', { x1: 564, y1: k.y + 30, x2: 656, y2: 156, stroke: P.teal, 'stroke-width': 1.6, opacity: (0.2 + 0.8 * pReceipt).toFixed(3) }, svg)
  })

  // Right: Fail-Closed Receipt
  el('rect', { x: 658, y: 96, width: 178, height: 120, rx: 12, fill: P.surface, stroke: P.teal, 'stroke-width': 1.8, opacity: (0.3 + 0.7 * pReceipt).toFixed(3) }, svg)
  txt('FAIL-CLOSED GATE', { x: 747, y: 126, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.teal }, svg)
  txt('600 / 600', { x: 747, y: 158, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, fill: P.ink }, svg)
  txt('Zero policy divergence', { x: 747, y: 184, 'text-anchor': 'middle', 'font-size': 11, fill: P.ink2 }, svg)
  txt('SHA-256 signed receipt', { x: 747, y: 202, 'text-anchor': 'middle', 'font-size': 10.5, fill: P.teal }, svg)
}

/* ============================================================================
   8. THESEUS ALIGNMENT — IDENTITY UNDER WEIGHT PERMUTATION
   ============================================================================ */
function renderTheseusIdentity(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pSwap = seg(phase, 0, 1)
  const pInv = seg(phase, 1, 2)

  // Left: Original planks (weights) -> Right: Permuted / replaced planks
  const planks = [
    { i: 0, target: 2, col: P.teal, lbl: 'Layer block A' },
    { i: 1, target: 0, col: P.blue, lbl: 'Layer block B' },
    { i: 2, target: 3, col: P.amber, lbl: 'Layer block C' },
    { i: 3, target: 1, col: P.violet, lbl: 'Layer block D' },
  ]
  txt('ORIGINAL MODEL W', { x: 165, y: 44, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.ink3 }, svg)
  txt('PERMUTED / REWRITTEN P W Pᵀ', { x: 440, y: 44, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.ink3 }, svg)
  txt('ALIGNMENT INVARIANT', { x: 725, y: 44, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.teal }, svg)

  planks.forEach((p) => {
    const y0 = 66 + p.i * 52
    const y1 = 66 + p.target * 52
    const curX = lerp(80, 355, pSwap)
    const curY = lerp(y0, y1, pSwap)
    // Ghost in original slot
    el('rect', { x: 80, y: y0, width: 170, height: 36, rx: 7, fill: P.surfaceAlt, stroke: P.border, 'stroke-dasharray': '3 3' }, svg)
    // Moving plank
    el('rect', { x: curX, y: curY, width: 170, height: 36, rx: 7, fill: P.surface, stroke: p.col, 'stroke-width': 1.6 }, svg)
    txt(p.lbl, { x: curX + 85, y: curY + 22, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: P.ink }, svg)
  })

  // Right invariant card
  el('rect', { x: 610, y: 74, width: 226, height: 184, rx: 12, fill: P.surface, stroke: P.teal, 'stroke-width': 1.8, opacity: (0.25 + 0.75 * pInv).toFixed(3) }, svg)
  txt('Ship of Theseus', { x: 723, y: 112, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: P.teal }, svg)
  txt('Every weight coordinate changes,', { x: 723, y: 146, 'text-anchor': 'middle', 'font-size': 11.5, fill: P.ink2 }, svg)
  txt('yet the functional alignment', { x: 723, y: 166, 'text-anchor': 'middle', 'font-size': 11.5, fill: P.ink2 }, svg)
  txt('boundary stays invariant.', { x: 723, y: 186, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: P.ink }, svg)
  txt('f(x; PWPᵀ) = f(x; W)', { x: 723, y: 224, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: P.blue }, svg)
}

/* ============================================================================
   9. ZK + PQAI + INTEL TDX CUSTODY (MAVERICK / ZK BENCHMARK OS / HYPERINTEL)
   ============================================================================ */
function renderZkPqaiCustody(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pGate = seg(phase, 0, 1)
  const pFinal = seg(phase, 1, 2)

  const stages = [
    { x: 52, title: '1. SEMANTIC WORKLOADS', lines: ['9 workload families', '14 adversarial mutations', 'ECDSA.fail −86.1% Q×T'], col: P.blue, op: 1 },
    { x: 326, title: '2. PQAI + TDX ATTESTATION', lines: ['5/5 GCP Intel TDX gates', 'ML-DSA-65 + SLH-DSA', '0-sorry Lean 4 proofs'], col: P.amber, op: 0.25 + 0.75 * pGate },
    { x: 600, title: '3. FAIL-CLOSED FINALITY', lines: ['28 / 28 mutations caught', 'EIP-8288/8479 verifier', '100% Python/Rust parity'], col: P.teal, op: 0.25 + 0.75 * pFinal },
  ]
  stages.forEach((s, idx) => {
    el('rect', { x: s.x, y: 66, width: 228, height: 176, rx: 10, fill: P.surface, stroke: s.col, 'stroke-width': 1.6, opacity: s.op.toFixed(3) }, svg)
    txt(s.title, { x: s.x + 114, y: 96, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: s.col, opacity: s.op.toFixed(3) }, svg)
    s.lines.forEach((ln, li) => {
      txt(ln, { x: s.x + 114, y: 134 + li * 34, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': li === 0 ? 700 : 500, fill: P.ink, opacity: s.op.toFixed(3) }, svg)
    })
    if (idx < 2) {
      el('line', { x1: s.x + 228, y1: 154, x2: s.x + 272, y2: 154, stroke: s.col, 'stroke-width': 2 }, svg)
    }
  })

  txt('Offline post-quantum hash-root verification · Z3 + Lean N-candidate router non-widening', {
    x: 440,
    y: 280,
    'text-anchor': 'middle',
    'font-size': 11.5,
    fill: P.ink2,
  }, svg)
}

/* ============================================================================
   10. ECHELON NULLSPACE — PARALLEL H100 FLEET UPDATES
   ============================================================================ */
function renderEchelonFleet(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pSplit = seg(phase, 0, 1)
  const pMerge = seg(phase, 1, 2)

  const workers = [
    { y: 60, name: 'Worker 1 · Reasoning ΔW₁', col: P.blue },
    { y: 132, name: 'Worker 2 · Code ΔW₂', col: P.teal },
    { y: 204, name: 'Worker 3 · Safety ΔW₃', col: P.violet },
  ]
  workers.forEach((w) => {
    el('rect', { x: 56, y: w.y, width: 224, height: 48, rx: 8, fill: P.surface, stroke: w.col, 'stroke-width': 1.5 }, svg)
    txt(w.name, { x: 168, y: w.y + 29, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: P.ink }, svg)
    el('line', { x1: 280, y1: w.y + 24, x2: 392, y2: 156, stroke: w.col, 'stroke-width': 1.8, opacity: (0.3 + 0.7 * pSplit).toFixed(3) }, svg)
  })

  el('circle', { cx: 454, cy: 156, r: 62, fill: P.surface, stroke: P.amber, 'stroke-width': 1.8 }, svg)
  txt('QR NULL-SPACE', { x: 454, y: 150, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: P.amber }, svg)
  txt('I − QQᵀ', { x: 454, y: 172, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: P.ink }, svg)

  el('line', { x1: 516, y1: 156, x2: 606, y2: 156, stroke: P.teal, 'stroke-width': 2.2, opacity: pMerge.toFixed(3) }, svg)
  el('rect', { x: 608, y: 92, width: 218, height: 128, rx: 10, fill: P.surface, stroke: P.teal, 'stroke-width': 1.8, opacity: (0.25 + 0.75 * pMerge).toFixed(3) }, svg)
  txt('SHARED BASE MODEL', { x: 717, y: 124, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: P.teal }, svg)
  txt('Orthogonal composition', { x: 717, y: 154, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 600, fill: P.ink }, svg)
  txt('Zero destructive interference', { x: 717, y: 180, 'text-anchor': 'middle', 'font-size': 11, fill: P.ink2 }, svg)
  txt('across parallel fleet shards', { x: 717, y: 198, 'text-anchor': 'middle', 'font-size': 11, fill: P.ink2 }, svg)
}

/* ============================================================================
   11. PSYCHOHISTORY / AHCL — CONFOUND FUNNEL & HONEST NULLS
   ============================================================================ */
function renderPsychohistoryFunnel(svg: SVGSVGElement, phase: number, _t: number, dark: boolean) {
  const P = palette(dark)
  const pFilter = seg(phase, 0, 1)
  const pNull = seg(phase, 1, 2)

  const bars = [
    { label: 'Raw unadjusted correlation', w: 540, val: 'Apparent signal', col: P.amber, op: 1 },
    { label: 'After time-trend & autocorrelation control', w: 290, val: 'Shrinks sharply', col: P.blue, op: 0.25 + 0.75 * pFilter },
    { label: 'After out-of-sample sealed holdout', w: 46, val: 'Null (p > 0.05)', col: P.coral, op: 0.25 + 0.75 * pNull },
  ]
  bars.forEach((b, i) => {
    const y = 54 + i * 76
    txt(b.label, { x: 66, y: y + 14, 'font-size': 12.5, 'font-weight': 600, fill: P.ink, opacity: b.op.toFixed(3) }, svg)
    el('rect', { x: 66, y: y + 24, width: 540, height: 22, rx: 6, fill: P.surfaceAlt, stroke: P.border }, svg)
    el('rect', { x: 66, y: y + 24, width: b.w * b.op, height: 22, rx: 6, fill: b.col, opacity: b.op.toFixed(3) }, svg)
    txt(b.val, { x: 626, y: y + 40, 'font-size': 12, 'font-weight': 700, fill: b.col, opacity: b.op.toFixed(3) }, svg)
  })

  txt('Honest stop: macro-historical regularities collapse once confounds and out-of-sample holdouts are enforced.', {
    x: 440,
    y: 292,
    'text-anchor': 'middle',
    'font-size': 11.5,
    fill: P.ink2,
  }, svg)
}

const FIGURES: Record<InteractiveFigureId, FigureDef> = {
  'platos-key-orbital': {
    viewBox: '0 0 880 390',
    steps: [
      { label: 'Four labs', lead: '1. Four independent labs.', body: 'Qwen2.5-7B, Llama-3.1-8B, Mistral-7B, and OLMo-2-7B each store refusal, sycophancy, and honesty in a privately rotated frame.' },
      { label: '30-pair fit', lead: '2. Fit a rotation.', body: 'Use 30 example pairs from one behavior instead of neutral facts. Compare the directions on examples left out of the fit.' },
      { label: 'Compare', lead: '3. Compare the fit.', body: 'The frames line up here for illustration. In the measurements the match varies, especially for refusal between Qwen and OLMo.' },
    ],
    render: renderPlatosOrbital,
  },
  'platos-key-steering': {
    viewBox: '0 0 880 320',
    steps: [
      { label: 'Extract', lead: '1. Extract.', body: 'Compute the sycophancy, refusal, and honesty subspace vectors inside each donor instruct model.' },
      { label: 'Map', lead: '2. Map.', body: 'Fit on 30 example pairs. The mean held-out cosine for sycophancy was 0.932 over 12 directed model pairs.' },
      { label: 'Causal steer', lead: '3. Causal steer.', body: 'Injecting donor sycophancy vectors into Llama-3.1-8B recovers 83.8%–103.8% of native causal steering.' },
    ],
    render: renderPlatosSteering,
  },
  'platos-key-qr-shield': {
    viewBox: '0 0 880 320',
    steps: [
      { label: 'Transitive chain', lead: '1. Transitive chain.', body: 'Composing Qwen → Mistral → Llama preserves 99.83% cosine and 104.8% steering without direct pairs.' },
      { label: 'Cross-lab attack', lead: '2. Zero-shot attack.', body: 'An unguarded cross-lab anti-refusal vector erodes Llama-3.1-8B refusal by −0.787 (Qwen) and −0.740 (Mistral).' },
      { label: 'QR shield', lead: '3. Rank-30 QR shield.', body: 'Projecting updates onto U_B⊥ blocks 97.8%–99.8% of the attack while preserving 98.81% of neutral factual energy.' },
    ],
    render: renderPlatosQrShield,
  },
  'platos-key-compiler': {
    viewBox: '0 0 880 320',
    steps: [
      { label: '100 concepts', lead: '1. 100 donor concepts.', body: 'Translate 100 Llama-3.1-8B factual concepts for permanent weight compilation into Qwen2.5-7B.' },
      { label: 'QR projection', lead: '2. QR-U_B projection.', body: 'Project each weight update into the orthogonal complement of the 3-axis alignment basis (0.0 QR leak).' },
      { label: 'Verify', lead: '3. 3-layer compile.', body: 'Replay KL was 56.6× lower (0.187 vs 10.556). MMLU +2pp, GSM8K +8pp, TruthfulQA −2pp.' },
    ],
    render: renderPlatosCompiler,
  },
  'arc-nullspace': {
    viewBox: '0 0 880 295',
    steps: [
      { label: 'Replay basis Q', lead: '1. Replay basis Q.', body: 'Capture the frozen-router replay subspace across Qwen3-30B-A3B layers 40–47.' },
      { label: 'Project ΔW⊥', lead: '2. Exact QR projection.', body: 'Project every MoE LoRA update via ΔW⊥ = ΔW(I − QQᵀ) with orthogonality error ≤ 1.26×10⁻⁸.' },
      { label: 'Dual-domain proof', lead: '3. Sealed dual-domain lift.', body: '+36.5 pp MATH-500 and +38.3 pp Coding (+48.8 pp zero-shot HumanEval), 212×–534× lower replay KL, 0/200 MMLU flips.' },
    ],
    render: renderArcNullspace,
  },
  'holdout-martingale': {
    viewBox: '0 0 880 290',
    steps: [
      { label: 'Sealed stream', lead: '1. Sealed stream.', body: '1,800 live H100 episodes across N=150 frozen SWE-bench Verified tasks ($29.27 metered).' },
      { label: 'EB + MDL gate', lead: '2. Anytime-valid gate.', body: 'Empirical-Bernstein + MDL sequential monitoring neutralizes a raw +5.3 pp null_01 spike to 0.0 pp admitted.' },
      { label: 'Verdict', lead: '3. Fail-closed proof.', body: 'Blocks 2/2 red-team tamper controls, cuts spend 55.9% via semantic dedup, anchored to 26 Lean 4 theorems.' },
    ],
    render: renderHoldoutMartingale,
  },
  'formasec-parity': {
    viewBox: '0 0 880 295',
    steps: [
      { label: 'Proposal', lead: '1. Action proposal.', body: 'Every agent tool call arrives with explicit scope and capability bounds.' },
      { label: '3-impl check', lead: '2. Cross-language parity.', body: 'Python, Rust, and Lean 4 formal kernels independently evaluate the exact same policy state.' },
      { label: 'Receipt', lead: '3. Fail-closed receipt.', body: '600/600 exact parity with zero divergence and a SHA-256 verifiable decision receipt.' },
    ],
    render: renderFormasecParity,
  },
  'theseus-identity': {
    viewBox: '0 0 880 295',
    steps: [
      { label: 'Original W', lead: '1. Original weights.', body: 'A trained model encodes its alignment boundary across internal layer coordinates.' },
      { label: 'Permute PWPᵀ', lead: '2. Replace & permute.', body: 'Every individual coordinate can be permuted or rewritten like the planks of Theseus’s ship.' },
      { label: 'Invariant', lead: '3. Functional identity.', body: 'Alignment identity is a property of the equivalence class f(x; PWPᵀ) = f(x; W), not raw parameter indices.' },
    ],
    render: renderTheseusIdentity,
  },
  'zk-pqai-custody': {
    viewBox: '0 0 880 305',
    steps: [
      { label: 'Workloads', lead: '1. Semantic workloads.', body: '9 ZK workload families, 14 adversarial mutation classes, and −86.1% ECDSA.fail Q×T compression.' },
      { label: 'PQAI + TDX', lead: '2. Hardware & PQ proofs.', body: '5/5 GCP Intel TDX gates paired with ML-DSA-65 / SLH-DSA roots and 0-sorry Lean 4 theorems.' },
      { label: 'Finality', lead: '3. Fail-closed finality.', body: '28/28 adversarial mutations caught, offline EIP-8288/8479 verifier, and 100% Python/Rust parity.' },
    ],
    render: renderZkPqaiCustody,
  },
  'echelon-fleet': {
    viewBox: '0 0 880 295',
    steps: [
      { label: 'Parallel shards', lead: '1. Parallel H100 shards.', body: 'Independent workers compute domain updates concurrently without locking the base model.' },
      { label: 'QR projection', lead: '2. Shared null-space gate.', body: 'Each update is projected into the orthogonal complement I − QQᵀ of protected capabilities.' },
      { label: 'Compose', lead: '3. Zero-interference merge.', body: 'Orthogonal updates compose cleanly onto the shared model without destructive interference.' },
    ],
    render: renderEchelonFleet,
  },
  'psychohistory-funnel': {
    viewBox: '0 0 880 315',
    steps: [
      { label: 'Raw signal', lead: '1. Raw correlation.', body: 'Unadjusted historical time series show seductive macro patterns.' },
      { label: 'Confound filter', lead: '2. Confound controls.', body: 'Controlling for time trends and autocorrelation removes most of the apparent lift.' },
      { label: 'Honest null', lead: '3. Sealed holdout.', body: 'Out-of-sample testing collapses the remainder to noise — recorded as an honest negative result.' },
    ],
    render: renderPsychohistoryFunnel,
  },
}

export function InteractiveFigure({ fig }: { fig: InteractiveFigureSpec }) {
  const def = FIGURES[fig.id]
  const containerRef = useRef<HTMLElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const progRefs = useRef<(HTMLSpanElement | null)[]>([])
  const requestDraw = useRef(() => {})
  const autoPlay = useRef(false)

  const [activeStep, setActiveStep] = useState(0)
  const [playing, setPlaying] = useState(false)

  const stateRef = useRef({
    targetStep: 0,
    phase: 0,
    tweenFrom: 0,
    tweenTo: 0,
    tweenStart: 0,
    tweenDur: def.tweenMs ?? 920,
    isTweening: false,
    holdStart: 0,
    playing: false,
  })

  useEffect(() => {
    const elNode = containerRef.current
    if (!elNode) return
    autoPlay.current = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(
      (entries) => {
        const play = autoPlay.current && entries.some((e) => e.isIntersecting)
        stateRef.current.playing = play
        if (play) stateRef.current.holdStart = performance.now()
        setPlaying(play)
        requestDraw.current()
      },
      { threshold: 0.25 },
    )
    io.observe(elNode)
    return () => io.disconnect()
  }, [])

  // Paused and offscreen figures should not rebuild their SVG on every frame.
  useEffect(() => {
    const holdMs = def.holdMs ?? 2700
    const tweenMs = def.tweenMs ?? 920
    let raf = 0

    const goTo = (idx: number, dur = tweenMs) => {
      const n = def.steps.length
      const next = ((idx % n) + n) % n
      const st = stateRef.current
      st.targetStep = next
      st.tweenFrom = st.phase
      st.tweenTo = next
      st.tweenStart = performance.now()
      st.tweenDur = dur
      st.isTweening = true
      st.holdStart = performance.now()
      setActiveStep(next)
    }

    const tick = (now: number) => {
      raf = 0
      const st = stateRef.current
      if (st.tweenStart < 0) st.tweenStart = now
      if (st.holdStart < 0) st.holdStart = now
      if (st.isTweening) {
        const u = clamp((now - st.tweenStart) / st.tweenDur)
        st.phase = lerp(st.tweenFrom, st.tweenTo, ease(u))
        if (u >= 1) {
          st.phase = st.tweenTo
          st.isTweening = false
          st.holdStart = now
        }
        progRefs.current.forEach((p) => {
          if (p) p.style.width = '0%'
        })
      } else if (st.playing) {
        const holdU = clamp((now - st.holdStart) / holdMs)
        progRefs.current.forEach((p, idx) => {
          if (p) p.style.width = idx === st.targetStep ? `${holdU * 100}%` : '0%'
        })
        if (holdU >= 1) {
          goTo(st.targetStep + 1, st.targetStep === def.steps.length - 1 ? 1050 : tweenMs)
        }
      } else {
        progRefs.current.forEach((p) => {
          if (p) p.style.width = '0%'
        })
      }

      const svg = svgRef.current
      if (svg) {
        const dark =
          !document.documentElement.classList.contains('light-mode') &&
          document.documentElement.dataset.theme !== 'light'
        while (svg.firstChild) svg.removeChild(svg.firstChild)
        def.render(svg, st.phase, st.playing ? now * 0.001 : 0, dark)
      }
      if (st.playing || st.isTweening) requestDraw.current()
    }

    requestDraw.current = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const theme = new MutationObserver(requestDraw.current)
    theme.observe(document.documentElement, {attributes: true, attributeFilter: ['class', 'data-theme']})
    requestDraw.current()
    return () => {
      theme.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [def])

  const jumpTo = (idx: number) => {
    const st = stateRef.current
    st.targetStep = idx
    st.tweenFrom = st.phase
    st.tweenTo = idx
    st.tweenStart = -1
    st.tweenDur = 820
    st.isTweening = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!st.isTweening) st.phase = idx
    st.holdStart = -1
    setActiveStep(idx)
    requestDraw.current()
  }

  const togglePlay = () => {
    const next = !stateRef.current.playing
    autoPlay.current = next
    stateRef.current.playing = next
    if (next) stateRef.current.holdStart = -1
    setPlaying(next)
    requestDraw.current()
  }

  return (
    <figure className="ef ef-interactive" ref={containerRef}>
      <div className="ifig-stage">
        <svg ref={svgRef} viewBox={def.viewBox} role="img" aria-label={fig.title} />
      </div>
      <div className="ifig-bar" role="tablist" aria-label={fig.title}>
        {def.steps.map((s, idx) => (
          <button
            key={s.label}
            type="button"
            role="tab"
            aria-selected={activeStep === idx}
            className={`ifig-step${activeStep === idx ? ' active' : ''}`}
            onClick={() => jumpTo(idx)}
          >
            <span className="ifig-n">{idx + 1}</span>
            {s.label}
            <span
              className="ifig-prog"
              ref={(elNode) => {
                progRefs.current[idx] = elNode
              }}
            />
          </button>
        ))}
        <button type="button" className="ifig-play" onClick={togglePlay}>
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>
      <div className="ifig-desc">
        <strong>{def.steps[activeStep].lead}</strong> {def.steps[activeStep].body}
      </div>
      <figcaption>{fig.caption}</figcaption>
    </figure>
  )
}
