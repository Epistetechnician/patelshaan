import { useEffect, useRef, useState } from 'react'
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
  applyMat2,
  arrow,
  chip,
  clamp,
  drawGlowPolyline,
  drawGlowVector,
  drawRightAngle,
  drawTooltip,
  drawTransformedGrid,
  drawUnitCircleMorph,
  ease,
  label,
  legend,
  lerp,
  lerpMat2,
  prefersReducedMotion,
  rgb,
  rrect,
  runCanvas,
  seg,
  smooth,
  spring,
  thereAndBack,
  type CanvasController,
  type Mat2,
  type PointerState,
  type RGB,
  type ThemeColors,
} from './postAnim'
import { RichText } from '../components/RichText'
import { loadFigure } from './bundles'
import { Measurements } from './Measurements'
import { EvidencePlate } from './EvidencePlate'
import { renderA2AFrontier } from './a2aChart'
import { renderIdiolect } from './idiolectChart'
import { renderPublication } from './publicationChart'
import {
  platosKeyHeight,
  renderPlatosKey3Axis,
  renderPlatosKeyCompile,
  renderPlatosKeyDefense,
  renderPlatosKeyHero,
} from './PlatosKeyAnims'

function useVizJson(file?: string) {
  const [result, setResult] = useState<{ file: string; data?: unknown; error?: string }>()
  useEffect(() => {
    if (!file) return
    let alive = true
    loadFigure(file).then(data => {
      if (alive) setResult({file, data})
    }).catch(error => {
      if (alive) setResult({file, error: String(error)})
    })
    return () => {
      alive = false
    }
  }, [file])
  return result?.file === file ? result : undefined
}

type AnimMode = { id: string; label: string; figure?: string; caption?: string }

type AnimExtra = {
  gamma?: number
}

type AnimDef = {
  dataFile?: string
  minWidth?: number | ((mode: string) => number)
  cycleMs: number
  height: (W: number) => number
  ariaLabel: string
  caption: string
  provenance?: string
  hoverHint?: string
  reproCmd?: string
  receiptKey?: string
  modes?: AnimMode[]
  render: (
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    p: number,
    C: ThemeColors,
    data: unknown,
    ptr: PointerState,
    mode: string,
    extra?: AnimExtra,
  ) => void
}

/* ============================================================================
   1. ARC MEMBRANE HERO: 400-Problem Live A100 MATH-500 Matrix Explorer
   ============================================================================ */
type ArcProblem = {
  uid: string
  lvl: number
  subj: string
  b_ok: boolean
  b_cut: boolean
  b_tok: number | null
  t4_ok: boolean
  ab_ok: boolean | null
  c_ok: boolean
  c_cut: boolean
  c_tok: number
  pred: string
  gold: string
  flip: 'f2p' | 'p2p' | 'p2f' | 'f2f'
  slice: string
}

export type ArcJson = {
  verified_summary: { base_acc: number; p_two_sided: number; fail_to_pass: number; pass_to_fail: number }
  kl_reduction_factor: number
  qr_bases_count: number
  ed25519_payload_sha256?: string
  arms: { id: string; label: string; acc: number; cut_rate: number; replay_kl: number; n: number }[]
  level_breakdown: {
    level: number
    n: number
    base_acc?: number
    acc: number
    cut_rate: number
    avg_tokens: number
    fail_to_pass?: number
    pass_to_fail?: number
  }[]
  paired_traces?: {
    uid: string
    level: number
    subject: string
    base_ok: boolean
    base_cut: boolean
    base_tokens: number
    arm_c_ok: boolean
    arm_c_cut: boolean
    arm_c_tokens: number
    gold: string
    pred?: string
  }[]
  problems_400?: ArcProblem[]
}

function renderArcHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as ArcJson
  const probs = data.problems_400 ?? []
  const summary = data.verified_summary
  const baseSolved = Math.round(summary.base_acc * probs.length)
  const gained = summary.fail_to_pass
  const lost = summary.pass_to_fail
  const compact = W < 620
  const padL = 18
  const padR = 18
  const rightW = compact ? 0 : Math.min(248, Math.floor(W * 0.31))
  const gridW = W - padL - padR - (compact ? 0 : rightW + 18)
  const topY = 42
  const botY = H - (compact ? 62 : 40)
  const gridH = botY - topY

  // Narrative 3-act pacing: Base (0..0.22) -> Arm C sweep (0.22..0.64) -> Hold (0.64..1.0)
  const sweep = ease(seg(p, 0.22, 0.64))
  const inArmC = p >= 0.22

  label(
    ctx,
    `MATH-500 · ${inArmC ? 'Arm C' : 'Base'}${compact ? '' : ` · ${probs.length} sealed problems`}`,
    padL,
    18,
    inArmC ? rgb(COOL) : C.mute,
    MONO_B,
  )

  const cols = 25
  const rows = 16
  const gap = 3
  const cellW = (gridW - (cols - 1) * gap) / cols
  const cellH = Math.min(13, (gridH - (rows - 1) * gap) / rows)
  const actualGridH = rows * cellH + (rows - 1) * gap
  const startY = topY + Math.max(0, (gridH - actualGridH) / 2)

  let hovered: { pr: ArcProblem; cx: number; cy: number } | null = null
  let curF2P = 0
  let curP2F = 0
  let curSolved = 0

  for (let idx = 0; idx < probs.length; idx++) {
    const pr = probs[idx]
    const col = idx % cols
    const row = Math.floor(idx / cols)
    const x = padL + col * (cellW + gap)
    const y = startY + row * (cellH + gap)

    const cellThreshold = idx / probs.length
    const transitioned = sweep > cellThreshold

    let fillCol: RGB = [90, 96, 104]
    let fillAlpha = C.dark ? 0.34 : 0.22

    if (pr) {
      if (!transitioned) {
        if (pr.b_ok) {
          fillCol = COOL
          fillAlpha = 0.72
          curSolved++
        } else if (pr.b_cut) {
          fillCol = HOT
          fillAlpha = 0.24
        }
      } else {
        if (pr.c_ok) curSolved++
        if (pr.flip === 'f2p') {
          fillCol = GOOD
          fillAlpha = 0.92
          curF2P++
        } else if (pr.flip === 'p2p') {
          fillCol = COOL
          fillAlpha = 0.76
        } else if (pr.flip === 'p2f') {
          fillCol = HOT
          fillAlpha = 0.95
          curP2F++
        } else {
          fillCol = [92, 96, 102]
          fillAlpha = C.dark ? 0.28 : 0.18
        }
      }

      if (
        ptr.inside &&
        ptr.x >= x - 1 &&
        ptr.x <= x + cellW + 1 &&
        ptr.y >= y - 1 &&
        ptr.y <= y + cellH + 1
      ) {
        hovered = { pr, cx: x + cellW / 2, cy: y + cellH / 2 }
      }
    }

    rrect(ctx, x, y, cellW, cellH, 2)
    ctx.fillStyle = rgb(fillCol, fillAlpha)
    ctx.fill()

    if (hovered?.pr === pr) {
      ctx.strokeStyle = C.fg
      ctx.lineWidth = 1.8
      ctx.stroke()
    }
  }

  const accPct = 100 * curSolved / probs.length
  if (compact) {
    label(ctx, `${accPct.toFixed(2)}%`, W - padR, 18, C.fg, MONO_B, 'right')
  } else {
    const armB = data.arms.find(a => a.id === 'track5_arm_b')!
    const armC = data.arms.find(a => a.id === 'track5_arm_c')!
    const rx = padL + gridW + 20
    const rw = rightW - 2
    label(ctx, 'ACCURACY', rx, startY + 6, C.mute, MONO_S)
    label(
      ctx,
      `${accPct.toFixed(2)}%`,
      rx,
      startY + 34,
      sweep > 0.5 ? rgb(GOOD) : C.fg,
      '700 26px "SF Mono", ui-monospace, monospace',
    )
    label(
      ctx,
      `${curSolved} of ${probs.length} solved`,
      rx,
      startY + 56,
      sweep > 0.05 ? rgb(GOOD) : C.mute,
      MONO_S,
    )

    // Live flip counters
    const boxY = startY + 76
    chip(ctx, rx, boxY, rw, 24, `Newly solved: ${curF2P}`, {
      fill: rgb(GOOD, 0.14),
      stroke: rgb(GOOD, 0.55),
      color: rgb(GOOD),
      font: MONO_B,
    })
    chip(ctx, rx, boxY + 30, rw, 24, `Regressions: ${curP2F}`, {
      fill: rgb(HOT, 0.13),
      stroke: rgb(HOT, 0.5),
      color: rgb(HOT),
      font: MONO_S,
    })

    // Replay KL contrast bar
    const klY = boxY + 70
    label(ctx, 'REPLAY KL DRIFT', rx, klY, C.mute, MONO_S)
    label(ctx, `Arm B (n=${armB.n})`, rx, klY + 18, C.mute, MONO_S)
    rrect(ctx, rx, klY + 27, rw, 8, 2)
    ctx.fillStyle = rgb(HOT, 0.82)
    ctx.fill()
    label(ctx, String(armB.replay_kl), rx + rw, klY + 18, C.fg, MONO_S, 'right')

    label(ctx, `Arm C (n=${armC.n})`, rx, klY + 48, C.fg, MONO_S)
    rrect(ctx, rx, klY + 57, rw, 8, 2)
    ctx.fillStyle = C.soft
    ctx.fill()
    rrect(ctx, rx, klY + 57, rw * armC.replay_kl / armB.replay_kl, 8, 0)
    ctx.fillStyle = rgb(COOL, 0.95)
    ctx.fill()
    label(ctx, String(armC.replay_kl), rx + rw, klY + 48, C.fg, MONO_B, 'right')

    label(ctx, `McNemar p = ${summary.p_two_sided.toExponential(2)}`, rx, klY + 80, C.mute, MONO_S)
  }

  const key = inArmC ? [
    { label: `${gained} gained`, c: rgb(GOOD) },
    { label: `${baseSolved - lost} kept`, c: rgb(COOL) },
    { label: `${lost} lost`, c: rgb(HOT) },
    { label: `${probs.length - baseSolved - gained} unsolved`, c: rgb([92, 96, 102], 0.5) },
  ] : [
    { label: 'Solved', c: rgb(COOL) },
    { label: 'Cut off', c: rgb(HOT, 0.35) },
    { label: 'Other miss', c: rgb([92, 96, 102], 0.5) },
  ]
  if (compact) legend(ctx, key.slice(0, 2), W / 2, H - 38, C)
  legend(ctx, compact ? key.slice(2) : key, W / 2, H - 15, C)

  if (hovered) {
    const pr = hovered.pr
    const flipTag =
      pr.flip === 'f2p'
        ? 'F→P BREAKTHROUGH'
        : pr.flip === 'p2f'
          ? 'P→F REGRESSION'
          : pr.flip === 'p2p'
            ? 'P→P PRESERVED'
            : 'F→F UNSOLVED'
    const accent = pr.flip === 'f2p' ? GOOD : pr.flip === 'p2f' ? HOT : pr.flip === 'p2p' ? COOL : MID
    const baseStr = `${pr.b_ok ? 'PASS ✓' : pr.b_cut ? 'CUT ✗' : 'FAIL ✗'}${pr.b_tok ? ` (${pr.b_tok}t)` : ''}`
    const armCStr = `${pr.c_ok ? 'PASS ✓' : pr.c_cut ? 'CUT ✗' : 'FAIL ✗'} (${pr.c_tok}t)`
    drawTooltip(
      ctx,
      W,
      H,
      hovered.cx,
      hovered.cy,
      [
        { text: `${pr.uid}  [L${pr.lvl} · ${pr.subj}]`, bold: true },
        { text: flipTag, bold: true, color: rgb(accent) },
        { text: `Base: ${baseStr}  →  Arm C: ${armCStr}`, color: C.fg },
        { text: `gold: ${pr.gold || '--'}   pred: ${pr.pred || '--'}`, color: C.mute },
      ],
      C,
      accent,
    )
  }
}

function renderArcRunReplay(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as ArcJson | null
  const traces = data?.paired_traces ?? []
  label(ctx, 'Answer length · eight paired problems', 18, 18, C.mute, MONO_B)

  const leftW = Math.min(176, Math.max(138, Math.floor(W * 0.27)))
  const rightPad = 92
  const trackW = Math.max(120, W - leftW - rightPad)
  const maxTok = 1536
  const curTok = ease(seg(p, 0.04, 0.8)) * maxTok

  const wallX = leftW + trackW
  ctx.save()
  ctx.setLineDash([4, 3])
  ctx.strokeStyle = rgb(HOT, 0.55)
  ctx.beginPath()
  ctx.moveTo(wallX, 34)
  ctx.lineTo(wallX, H - 36)
  ctx.stroke()
  ctx.restore()
  label(ctx, '1536 cap', wallX, 30, rgb(HOT), MONO_S, 'right')

  let hovered = null as { tr: NonNullable<ArcJson['paired_traces']>[number]; y: number } | null

  const sliced = traces.slice(0, 8)
  for (let i = 0; i < sliced.length; i++) {
    const tr = sliced[i]
    const y = 44 + i * 31
    if (ptr.inside && ptr.y >= y - 2 && ptr.y <= y + 26) {
      hovered = { tr, y: y + 12 }
      rrect(ctx, 10, y - 2, W - 20, 27, 4)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    const shortId = tr.uid.replace('intermediate_algebra', 'interm_alg')
    label(ctx, `L${tr.level} ${shortId}`, 18, y + 11, C.fg, MONO_S)

    const baseNow = Math.min(curTok, tr.base_tokens)
    const bw = (baseNow / maxTok) * trackW
    rrect(ctx, leftW, y + 1, trackW, 8, 2)
    ctx.fillStyle = C.soft
    ctx.fill()
    rrect(ctx, leftW, y + 1, bw, 8, 2)
    ctx.fillStyle = rgb(tr.base_ok ? MID : HOT, 0.78)
    ctx.fill()

    const cNow = Math.min(curTok, tr.arm_c_tokens)
    const cw = (cNow / maxTok) * trackW
    rrect(ctx, leftW, y + 12, trackW, 10, 2)
    ctx.fillStyle = C.soft
    ctx.fill()
    rrect(ctx, leftW, y + 12, cw, 10, 2)
    ctx.fillStyle = rgb(COOL, 0.92)
    ctx.fill()

    if (curTok >= tr.arm_c_tokens) {
      label(ctx, `✓ ${tr.arm_c_tokens}t`, leftW + trackW + 8, y + 17, rgb(COOL), MONO_B)
    }
    if (curTok >= tr.base_tokens) {
      label(
        ctx,
        tr.base_cut && !tr.base_ok ? 'CUT ✗' : tr.base_ok ? 'ok' : '✗',
        leftW + trackW + 8,
        y + 5,
        tr.base_ok ? rgb(MID) : rgb(HOT),
        MONO_S,
      )
    }
  }

  legend(
    ctx,
    [
      { label: 'Base Qwen3-30B (avg 1,397.7t)', c: rgb(HOT) },
      { label: 'Arm C QR-SFT (avg 603.5t · 2.32× shorter)', c: rgb(COOL) },
    ],
    W / 2,
    H - 14,
    C,
  )

  if (hovered) {
    const { tr, y } = hovered
    const ratio = (tr.base_tokens / Math.max(1, tr.arm_c_tokens)).toFixed(2)
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `${tr.uid} · Level ${tr.level} (${tr.subject})`, bold: true },
        { text: `Base: ${tr.base_tokens} tok (${tr.base_ok ? 'PASS' : tr.base_cut ? 'CUT @ 1536' : 'FAIL'})`, color: rgb(HOT) },
        { text: `Arm C: ${tr.arm_c_tokens} tok (PASS · ${ratio}× shorter)`, color: rgb(COOL) },
        { text: `gold: ${tr.gold}   pred: ${tr.pred ?? tr.gold}`, color: C.mute },
      ],
      C,
      COOL,
    )
  }
}

function renderArcLevels(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as ArcJson | null
  const levels = data?.level_breakdown ?? []
  label(ctx, 'BASE vs. ARM C ACCURACY & CUT RATE BY MATH-500 LEVEL (n = 400)', 18, 18, C.mute, MONO_B)

  const prog = ease(seg(p, 0.05, 0.72))
  const padL = 44
  const padR = 24
  const topY = 46
  const botY = H - 54
  const colW = (W - padL - padR) / Math.max(1, levels.length)

  let hovered: { lv: ArcJson['level_breakdown'][number]; cx: number } | null = null

  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i]
    const cx = padL + i * colW + colW / 2
    const bw = Math.min(34, colW * 0.28)
    const hBase = (botY - topY) * (lv.base_acc ?? 0) * prog
    const hAcc = (botY - topY) * lv.acc * prog
    const hCut = (botY - topY) * lv.cut_rate * prog

    if (ptr.inside && Math.abs(ptr.x - cx) < colW * 0.45 && ptr.y >= topY && ptr.y <= botY + 30) {
      hovered = { lv, cx }
      rrect(ctx, cx - colW * 0.44, topY - 4, colW * 0.88, botY - topY + 38, 5)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }

    rrect(ctx, cx - bw * 1.5 - 3, botY - hBase, bw, hBase, 3)
    ctx.fillStyle = rgb(MID, 0.65)
    ctx.fill()

    rrect(ctx, cx - bw * 0.5, botY - hAcc, bw, hAcc, 3)
    ctx.fillStyle = rgb(COOL, 0.9)
    ctx.fill()
    label(ctx, `${(lv.acc * 100).toFixed(0)}%`, cx, botY - hAcc - 10, rgb(COOL), MONO_B, 'center')

    rrect(ctx, cx + bw * 0.5 + 3, botY - hCut, bw * 0.75, hCut, 3)
    ctx.fillStyle = rgb(HOT, 0.82)
    ctx.fill()

    label(ctx, `Level ${lv.level}`, cx, botY + 14, C.fg, SANS_B, 'center')
    label(ctx, `n=${lv.n}`, cx, botY + 28, C.mute, MONO_S, 'center')
  }

  legend(
    ctx,
    [
      { label: 'Base accuracy', c: rgb(MID) },
      { label: 'Arm C accuracy', c: rgb(COOL) },
      { label: 'Arm C cutoff rate', c: rgb(HOT) },
    ],
    W / 2,
    H - 12,
    C,
  )

  if (hovered) {
    const { lv, cx } = hovered
    const delta = ((lv.acc - (lv.base_acc ?? 0)) * 100).toFixed(1)
    drawTooltip(
      ctx,
      W,
      H,
      cx,
      topY + 30,
      [
        { text: `MATH-500 Level ${lv.level} (n = ${lv.n})`, bold: true },
        { text: `Base: ${((lv.base_acc ?? 0) * 100).toFixed(1)}%  →  Arm C: ${(lv.acc * 100).toFixed(1)}% (+${delta} pp)`, color: rgb(GOOD) },
        { text: `Flips: +${lv.fail_to_pass ?? 0} F→P / −${lv.pass_to_fail ?? 0} P→F`, color: rgb(COOL) },
        { text: `Arm C avg tokens: ${lv.avg_tokens}t  (cut ${(lv.cut_rate * 100).toFixed(1)}%)`, color: C.mute },
      ],
      C,
      COOL,
    )
  }
}

/* ============================================================================
   2. HOLDOUT LEDGER: Hoverable e-Process + 238-Trajectory Gemma-4 Broker Matrix
   ============================================================================ */
type GemmaTraj = {
  run: string
  id: string
  repo: string
  resolved: boolean
  adm: boolean
  strict_adm: boolean
  scratch: number
  reasons: string[]
  tools: number
  secs: number
  patch_chars: number
}

export type HoldoutJson = {
  eprocess_benchmark: {
    n_trials: number
    wald_null_attack_violation_rate: number
    hoeffding_mdl_violation_rate: number
    eb_eprocess_anytime_violation_rate: number
    certificate_tightening_pct: number
    query_savings_pct: number
  }
  gemma4_trajectory_gate: {
    n_trajectories: number
    n_admitted: number
    n_rejected: number
    baseline_solve_rate: number
    admitted_solve_rate: number
    rejected_solve_rate: number
    naive_reject_scratch_solve_rate: number
    holdout_budget_saved_pct: number
    precision_lift_ratio: number
  }
  martingale_trace: {
    n_steps: number
    log10_threshold: number
    honest_improver: { series: { t: number; log10_e: number; e_val: number; wald_lcb: number }[] }
    best_of_14_null_patch: { series: { t: number; log10_e: number; e_val: number; wald_lcb: number }[] }
  }
  trajectories?: GemmaTraj[]
  confirmatory_59200?: { proposer: string; gate: string; n_runs: number; mean_overclaim: number; mean_d_true: number }[]
}

function renderHoldoutBenchmark(
  ctx: CanvasRenderingContext2D, W: number, _H: number, p: number, C: ThemeColors, raw: unknown,
) {
  const b = (raw as HoldoutJson).eprocess_benchmark
  const rows = [
    {name: 'Wald', rate: b.wald_null_attack_violation_rate, color: rgb(HOT)},
    {name: 'Hoeffding + MDL', rate: b.hoeffding_mdl_violation_rate, color: rgb(COOL)},
    {name: 'Anytime e-process', rate: b.eb_eprocess_anytime_violation_rate, color: rgb(COOL)},
  ]
  label(ctx, `${b.n_trials.toLocaleString('en-US')} null trials`, 14, 19, C.fg, MONO_B)
  rows.forEach(({name, rate, color}, i) => {
    const y = 54 + i * 51
    label(ctx, name, 14, y, C.fg, SANS_S)
    label(ctx, `${(100 * rate).toFixed(1)}%`, W - 14, y, color, MONO_B, 'right')
    ctx.fillStyle = C.line
    ctx.fillRect(14, y + 11, W - 28, 8)
    ctx.fillStyle = color
    ctx.fillRect(14, y + 11, (W - 28) * rate * ease(p), 8)
  })
  label(ctx, '0%', 14, 196, C.mute, MONO_S)
  label(ctx, '100%', W - 14, 196, C.mute, MONO_S, 'right')
}

function renderHoldoutHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const {martingale_trace: trace} = raw as HoldoutJson
  const padL = W < 520 ? 31 : 54
  const padR = 24
  const topY = 44
  const botY = H - 54
  const plotW = W - padL - padR
  const plotH = botY - topY

  label(
    ctx,
    W < 520 ? 'Illustrative paths' : 'Illustrative paths · anytime empirical-Bernstein e-process',
    padL,
    18,
    C.mute,
    MONO_B,
  )

  const minY = -6.5
  const maxY = 6
  const mapX = (t: number) => padL + (t / trace.n_steps) * plotW
  const mapY = (v: number) => botY - ((clamp(v, minY, maxY) - minY) / (maxY - minY)) * plotH

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const yv of [-6, -3, 0, 3, 6]) {
    const yy = mapY(yv)
    ctx.beginPath()
    ctx.moveTo(padL, yy)
    ctx.lineTo(W - padR, yy)
    ctx.stroke()
    label(ctx, `${yv}`, padL - 10, yy, C.mute, MONO_S, 'right')
  }
  for (const xv of [0, 1, 2, 3, 4].map(i => i * trace.n_steps / 4)) {
    label(ctx, `${xv}`, mapX(xv), botY + 14, C.mute, MONO_S, 'center')
  }
  label(ctx, 'log₁₀ E_t', padL, topY - 12, C.fg, MONO_S, 'left')

  const barrierVal = trace.log10_threshold
  const barrierY = mapY(barrierVal)
  ctx.save()
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = rgb(MID, 0.9)
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(padL, barrierY)
  ctx.lineTo(W - padR, barrierY)
  ctx.stroke()
  ctx.restore()
  label(ctx, `Threshold ${barrierVal.toFixed(2)}`, padL, barrierY - 10, rgb(MID), MONO_S)

  const drawProg = ease(seg(p, 0.04, 0.72))
  const honest = trace.honest_improver.series
  const patch = trace.best_of_14_null_patch.series
  const maxT = Math.max(1, drawProg * trace.n_steps)

  if (patch.length) {
    ctx.strokeStyle = rgb(HOT)
    ctx.lineWidth = 2.4
    ctx.beginPath()
    patch.forEach((pt, idx) => {
      if (pt.t > maxT && idx > 0) return
      const x = mapX(pt.t)
      const y = mapY(pt.log10_e)
      if (idx === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
  }

  if (honest.length) {
    ctx.strokeStyle = rgb(COOL)
    ctx.lineWidth = 2.8
    ctx.beginPath()
    honest.forEach((pt, idx) => {
      if (pt.t > maxT && idx > 0) return
      const x = mapX(pt.t)
      const y = mapY(pt.log10_e)
      if (idx === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
  }

  const crossing = honest.find(pt => pt.t <= maxT && pt.log10_e >= barrierVal)
  if (crossing) {
    const cx = mapX(crossing.t)
    const cy = mapY(crossing.log10_e)
    ctx.fillStyle = rgb(COOL)
    ctx.beginPath()
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2)
    ctx.fill()
    chip(ctx, Math.min(W - 120, cx + 10), cy + 8, 108, 22, `Pass t=${crossing.t}`, {
      fill: rgb(COOL, 0.14),
      stroke: rgb(COOL, 0.65),
      color: rgb(COOL),
      font: MONO_B,
    })
  }

  // Hover crosshair across sequential holdout steps
  if (ptr.inside && ptr.x >= padL && ptr.x <= W - padR && ptr.y >= topY && ptr.y <= botY && honest.length) {
    const targetT = ((ptr.x - padL) / plotW) * trace.n_steps
    const hPt = honest.reduce((best, cur) => (Math.abs(cur.t - targetT) < Math.abs(best.t - targetT) ? cur : best), honest[0])
    const pPt = patch.reduce((best, cur) => (Math.abs(cur.t - targetT) < Math.abs(best.t - targetT) ? cur : best), patch[0])
    const hx = mapX(hPt.t)
    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(hx, topY)
    ctx.lineTo(hx, botY)
    ctx.stroke()

    ctx.fillStyle = rgb(COOL)
    ctx.beginPath()
    ctx.arc(hx, mapY(hPt.log10_e), 5, 0, Math.PI * 2)
    ctx.fill()
    if (pPt) {
      ctx.fillStyle = rgb(HOT)
      ctx.beginPath()
      ctx.arc(hx, mapY(pPt.log10_e), 4.5, 0, Math.PI * 2)
      ctx.fill()
    }
    drawTooltip(
      ctx,
      W,
      H,
      hx,
      mapY(hPt.log10_e),
      [
        { text: `Holdout step t = ${hPt.t} / ${trace.n_steps}`, bold: true },
        { text: `Honest: log₁₀ E = ${hPt.log10_e.toFixed(2)}  (E = ${hPt.e_val.toFixed(1)})`, color: rgb(COOL) },
        { text: `Null-14: log₁₀ E = ${pPt.log10_e.toFixed(2)}  (Wald LCB ${pPt.wald_lcb.toFixed(3)})`, color: rgb(HOT) },
        { text: hPt.log10_e >= barrierVal ? 'Above the threshold' : 'Below the threshold', color: rgb(MID) },
      ],
      C,
      COOL,
    )
  }

  legend(
    ctx,
    [
      { label: 'Improver', c: rgb(COOL) },
      { label: 'Best of 14 nulls', c: rgb(HOT) },
    ],
    W / 2,
    H - 16,
    C,
  )
}

function renderBrokerWaterfall(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as HoldoutJson | null
  const trajs = data?.trajectories ?? []
  label(ctx, 'ALL 238 REAL GEMMA-4 SWE TRAJECTORIES (7 RUNS × 34 TASKS) · BROKER GATE MATRIX', 18, 18, C.mute, MONO_B)

  const runs = ['b1', 'b31', 'c7', 'k20', 'v1', 'v2', 'v3']
  const taskIds = Array.from(new Set(trajs.map((t) => t.id))).sort()
  const lookup = new Map(trajs.map((t) => [`${t.run}:${t.id}`, t]))

  const padL = 52
  const padR = 18
  const topY = 44
  const botY = H - 56
  const gridW = W - padL - padR
  const nCols = Math.max(34, taskIds.length)
  const gapX = 2.5
  const gapY = 5
  const cellW = (gridW - (nCols - 1) * gapX) / nCols
  const cellH = Math.min(18, (botY - topY - (runs.length - 1) * gapY) / runs.length)

  const sweep = ease(seg(p, 0.04, 0.72)) * (runs.length * nCols)
  let hovered: { tr: GemmaTraj; cx: number; cy: number } | null = null

  for (let rIdx = 0; rIdx < runs.length; rIdx++) {
    const run = runs[rIdx]
    const y = topY + rIdx * (cellH + gapY)
    label(ctx, run, 18, y + cellH / 2, run === 'v3' ? rgb(COOL) : C.mute, run === 'v3' ? MONO_B : MONO_S)
    for (let cIdx = 0; cIdx < nCols; cIdx++) {
      const tid = taskIds[cIdx]
      const tr = tid ? lookup.get(`${run}:${tid}`) : undefined
      const x = padL + cIdx * (cellW + gapX)
      const revealed = rIdx * nCols + cIdx <= sweep

      let col: RGB = [88, 92, 98]
      let alpha = C.dark ? 0.28 : 0.18
      if (tr && revealed) {
        if (tr.adm && tr.resolved) {
          col = GOOD
          alpha = 0.94
        } else if (tr.adm) {
          col = COOL
          alpha = 0.62
        } else if (tr.resolved) {
          col = HOT
          alpha = 0.85
        } else {
          col = [86, 90, 96]
          alpha = C.dark ? 0.24 : 0.15
        }
      }

      rrect(ctx, x, y, cellW, cellH, 2.5)
      ctx.fillStyle = rgb(col, alpha)
      ctx.fill()

      // Small amber marker inside cells where broker stripped scratch repro.py
      if (tr && revealed && tr.adm && tr.scratch > 0) {
        ctx.fillStyle = rgb(MID, 0.95)
        ctx.beginPath()
        ctx.arc(x + cellW / 2, y + cellH / 2, Math.min(2.4, cellW * 0.22), 0, Math.PI * 2)
        ctx.fill()
      }

      if (tr && ptr.inside && ptr.x >= x - 1 && ptr.x <= x + cellW + 1 && ptr.y >= y - 1 && ptr.y <= y + cellH + 1) {
        hovered = { tr, cx: x + cellW / 2, cy: y + cellH / 2 }
        ctx.strokeStyle = C.fg
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
    }
  }

  const g = data?.gemma4_trajectory_gate
  label(
    ctx,
    g ? `${g.n_admitted}/${g.n_trajectories} admitted · ${(g.admitted_solve_rate * 100).toFixed(1)}% solved · ${g.precision_lift_ratio.toFixed(2)}× lift · ${g.n_rejected} rejected · ${g.holdout_budget_saved_pct.toFixed(1)}% saved` : '',
    W / 2,
    H - 34,
    C.fg,
    MONO_S,
    'center',
  )

  legend(
    ctx,
    [
      { label: 'Admitted & solved', c: rgb(GOOD) },
      { label: 'Admitted (unsolved)', c: rgb(COOL) },
      { label: 'Amber dot: repro.py sanitized (43)', c: rgb(MID) },
      { label: 'Rejected & solved (11)', c: rgb(HOT) },
    ],
    W / 2,
    H - 14,
    C,
  )

  if (hovered) {
    const { tr, cx, cy } = hovered
    const accent = tr.adm && tr.resolved ? GOOD : tr.adm ? COOL : tr.resolved ? HOT : MID
    drawTooltip(
      ctx,
      W,
      H,
      cx,
      cy,
      [
        { text: `${tr.run} · ${tr.id} (${tr.repo})`, bold: true },
        {
          text: tr.adm
            ? `BROKER ADMITTED${tr.scratch > 0 ? ` (stripped ${tr.scratch} scratch file${tr.scratch > 1 ? 's' : ''})` : ''}`
            : `BROKER REJECTED: ${tr.reasons.join(', ') || 'gate fail'}`,
          bold: true,
          color: rgb(accent),
        },
        { text: `Outcome: ${tr.resolved ? 'SOLVED ✓' : 'UNSOLVED ✗'}  ·  ${tr.tools} tools · ${tr.secs}s`, color: C.fg },
        { text: `Patch: ${tr.patch_chars} chars  ·  Naive strict gate: ${tr.strict_adm ? 'admit' : 'drop'}`, color: C.mute },
      ],
      C,
      accent,
    )
  }
}

/* ============================================================================
   3. MECH-INTERP UNIFIED: 16-Claim Live 7-Signal Matrix + 400-Prompt H100 J-Space Scatter
   ============================================================================ */
type InterpClaim = {
  id: string
  desc?: string
  is_flawed: boolean
  raw_effect: number
  rand_dir?: number
  base_drift?: number
  pca_gap: number
  heldout_ratio?: number
  donor_suff?: number
  relabel_cos?: number
  naive_flag: boolean
  probe_flag: boolean
  unified_flag: boolean
  reasons?: string[]
}

export type InterpJson = {
  models: {
    model_id: string
    device?: string
    wall_s?: number
    layer: number
    claims: InterpClaim[]
  }[]
}

function renderMechInterpHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  mode: string,
) {
  const { claims } = (raw as InterpJson).models[mode === 'qwen25' ? 1 : 0]
  const compact = W < 505
  const col0 = compact ? 6 : 16
  const col1 = Math.min(240, W * (compact ? 0.36 : 0.39))
  const colW = (W - col1 - col0) / 3
  const names = ['Pronoun', 'Agreement', 'Centering', 'Norm', 'Template', 'PCA', 'Index', 'Ablation']
  const flaws = claims.filter(c => c.is_flawed)
  const headers = compact ? ['Naive', 'P+D', 'Unified'] : ['Naive', 'Probe + donor', 'Unified']
  const flags = ['naive_flag', 'probe_flag', 'unified_flag'] as const
  label(ctx, 'Caught', col0, 37, C.mute, MONO_S)
  headers.forEach((h, j) => {
    const x = col1 + (j + 0.5) * colW
    label(ctx, h, x, 16, C.fg, MONO_B, 'center')
    label(ctx, `${flaws.filter(c => c[flags[j]]).length}/${flaws.length}`, x, 37, C.fg, MONO_B, 'center')
  })

  const sweep = ease(seg(p, 0.04, 0.78)) * Math.max(1, claims.length)
  let hovered: { c: InterpClaim; y: number } | null = null

  for (let i = 0; i < claims.length; i++) {
    const c = claims[i]
    const y = 70 + i * 29 + (c.is_flawed ? 23 : 0)
    if (i === 0 || claims[i - 1].is_flawed !== c.is_flawed) {
      label(ctx, c.is_flawed ? 'PLANTED FLAWS' : 'VALID CONTROLS', col0, y - 13, C.mute, MONO_B)
    }
    if (ptr.inside && ptr.y >= y - 2 && ptr.y <= y + 24) {
      hovered = { c, y: y + 11 }
      rrect(ctx, 10, y - 2, W - 20, 26, 4)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    label(ctx, names[i], col0, y + 11, C.fg, SANS_S)

    const verdicts = [c.naive_flag, c.probe_flag, c.unified_flag]
    verdicts.forEach((flagged, j) => {
      const reveal = clamp(sweep - i - j * 0.2, 0, 1)
      const correct = flagged === c.is_flawed
      const cellCol = !c.is_flawed ? (flagged ? HOT : COOL) : flagged ? GOOD : HOT
      const txt = !c.is_flawed ? (flagged ? 'False +' : 'Pass') : flagged ? 'Hit' : 'Miss'
      ctx.globalAlpha = 0.25 + 0.75 * reveal
      chip(ctx, col1 + j * colW + 2, y, colW - 4, 22, txt, {
        fill: rgb(cellCol, correct ? 0.14 : 0.2),
        stroke: rgb(cellCol, 0.65),
        color: C.fg,
        font: MONO_B,
      })
      ctx.globalAlpha = 1
    })
  }

  if (hovered) {
    const { c, y } = hovered
    const accent = c.unified_flag !== c.is_flawed ? HOT : c.is_flawed ? GOOD : COOL
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: c.desc ?? c.id, bold: true },
        { text: `Raw ${c.raw_effect} · Random ${c.rand_dir} · PCA gap ${c.pca_gap} · Drift ${c.base_drift}` },
        { text: `Held out ${c.heldout_ratio} · Donor ${c.donor_suff} · Relabel ${c.relabel_cos}` },
        { text: c.reasons?.length ? `Unified: ${c.reasons.join(', ')}` : 'Unified: no flag', color: C.fg },
      ],
      C,
      accent,
    )
  }
}

type JspacePoint = { i: number; j: number; p: number; r: number }
type JspaceCkpt = {
  n_total: number
  dose: number
  mean_j: number
  mean_pca: number
  mean_rand: number
  mean_diff: number
  pearson_r: number
  points: JspacePoint[]
}
export type JspaceJson = {
  checkpoints: Record<string, JspaceCkpt>
}

function renderJspacePcaEquiv(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  mode: string,
) {
  const data = raw as JspaceJson
  const ckptKey = mode || 'dpo'
  const ck = data.checkpoints[ckptKey]

  const padL = 34
  const padR = 14
  const topY = 55
  const botY = H - 65
  const plotW = W - padL - padR
  const plotH = botY - topY

  label(ctx, `${ck.points.length} shown`, 8, 14, C.fg, MONO_B)
  label(ctx, `r = ${ck.pearson_r.toFixed(3)} (n = ${ck.n_total})`, W - 8, 14, C.fg, MONO_B, 'right')

  // Keep both axes and all four checkpoints on the same scale.
  const minV = -2.6
  const maxV = 0.6
  const mapX = (v: number) => padL + ((clamp(v, minV, maxV) - minV) / (maxV - minV)) * plotW
  const mapY = (v: number) => botY - ((clamp(v, minV, maxV) - minV) / (maxV - minV)) * plotH

  // Grid + zero axes
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const v of [-2.5, -2, -1.5, -1, -0.5, 0, 0.5]) {
    const xx = mapX(v)
    const yy = mapY(v)
    ctx.beginPath()
    ctx.moveTo(padL, yy)
    ctx.lineTo(W - padR, yy)
    ctx.stroke()
    label(ctx, `${v}`, padL - 8, yy, C.mute, MONO_S, 'right')
    label(ctx, `${v}`, xx, botY + 14, C.mute, MONO_S, 'center')
  }
  label(ctx, 'J-space change (logits)', W / 2, botY + 32, C.mute, MONO_S, 'center')
  label(ctx, 'Comparator change (logits)', padL, topY - 14, C.mute, MONO_S)

  // Shaded ±0.20 equivalence corridor around y = x diagonal
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(mapX(minV), mapY(minV + 0.2))
  ctx.lineTo(mapX(maxV - 0.2), mapY(maxV))
  ctx.lineTo(mapX(maxV), mapY(maxV - 0.2))
  ctx.lineTo(mapX(minV + 0.2), mapY(minV))
  ctx.closePath()
  ctx.fillStyle = rgb(COOL, 0.12)
  ctx.fill()

  ctx.setLineDash([5, 4])
  ctx.strokeStyle = rgb(COOL, 0.7)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(mapX(minV), mapY(minV))
  ctx.lineTo(mapX(maxV), mapY(maxV))
  ctx.stroke()
  ctx.restore()
  const pts = ck.points
  const revealCount = Math.floor(ease(seg(p, 0.04, 0.65)) * pts.length)
  let bestHit: { pt: JspacePoint; dist: number; cx: number; cy: number } | null = null

  for (let i = 0; i < revealCount; i++) {
    const pt = pts[i]
    const cx = mapX(pt.j)
    for (const control of [true, false]) {
      const cy = mapY(control ? pt.r : pt.p)
      if (control) {
        ctx.fillStyle = rgb(MID, 0.62)
        ctx.fillRect(cx - 2.4, cy - 2.4, 4.8, 4.8)
      } else {
        ctx.fillStyle = rgb(COOL, 0.78)
        ctx.beginPath()
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2)
        ctx.fill()
      }
      if (!ptr.inside) continue
      const dist = Math.hypot(ptr.x - cx, ptr.y - cy)
      if (dist < 14 && (!bestHit || dist < bestHit.dist)) {
        bestHit = { pt, dist, cx, cy }
      }
    }
  }

  if (bestHit) {
    ctx.strokeStyle = C.fg
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(bestHit.cx, bestHit.cy, 6, 0, Math.PI * 2)
    ctx.stroke()
    const pt = bestHit.pt
    drawTooltip(
      ctx,
      W,
      H,
      bestHit.cx,
      bestHit.cy,
      [
        { text: `OLMo-2-7B ${ckptKey.toUpperCase()} · prompt #${pt.i}`, bold: true },
        { text: `Δ_J (clamp): ${pt.j >= 0 ? '+' : ''}${pt.j.toFixed(3)} logits`, color: rgb(COOL) },
        { text: `Matched PCA: ${pt.p.toFixed(3)} logits`, color: rgb(COOL) },
        { text: `Random-k: ${pt.r.toFixed(3)} logits`, color: rgb(MID) },
      ],
      C,
      COOL,
    )
  }

  legend(
    ctx,
    [
      { label: 'Matched PCA', c: rgb(COOL) },
      { label: 'Random-k', c: rgb(MID) },
    ],
    W / 2,
    H - 12,
    C,
  )
}

/* ============================================================================
   4. KAILAS SACRED GEOGRAPHY: 48 Real Thubron Episodes + Two-Clock Rissanen MDL
   ============================================================================ */
type KailasEpisode = {
  ep: string
  ch: number
  trad?: string
  r: number
  stage: string
  chars: number
  kind: string
  phase: string
  clock: string
  exp: number
  aligned: number
  decoupled: number
  sha1: string
}

export type KailasJson = {
  two_clock_mdl: {
    v2_expanded_kailas_region_episodes: { n: number; delta_mdl_bits: number }
    v2_expanded_hajj_and_holyland_liturgical_subset: { n: number; delta_mdl_bits: number }
  }
  thubron_episodes?: KailasEpisode[]
  indigenous_episodes?: KailasEpisode[]
  cross_tradition_episodes?: KailasEpisode[]
}

function renderKailasHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  mode: string,
) {
  const data = raw as KailasJson | null
  const kBits = data?.two_clock_mdl.v2_expanded_kailas_region_episodes.delta_mdl_bits ?? 2.028
  const hBits = data?.two_clock_mdl.v2_expanded_hajj_and_holyland_liturgical_subset.delta_mdl_bits ?? -1.397
  const eps =
    mode === 'indigenous'
      ? (data?.indigenous_episodes ?? [])
      : mode === 'cross'
        ? (data?.cross_tradition_episodes ?? [])
        : (data?.thubron_episodes ?? [])
  const corpusLabel =
    mode === 'indigenous'
      ? `48 INDIGENOUS KORA EPISODES`
      : mode === 'cross'
        ? `30 CROSS-TRADITION EPISODES`
        : `48 THUBRON KORA EPISODES`

  const compact = W < 520
  label(
    ctx,
    compact ? `${corpusLabel} · 126 CODED` : `${corpusLabel} (126 TOTAL CODED) & TWO-CLOCK MDL DISSOCIATION`,
    compact ? 12 : 18,
    18,
    C.mute,
    MONO_B,
  )

  const cx = compact ? W / 2 : Math.min(155, W * 0.26)
  const cy = compact ? 120 : H / 2 + 4
  const R = compact ? Math.min(68, W * 0.22) : Math.min(78, cx - 28)

  ctx.strokeStyle = rgb(COOL, 0.35)
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = rgb(HOT, 0.28)
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.arc(cx, cy, R * 0.72, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Pyramidal peak center
  ctx.fillStyle = rgb(COOL, 0.16)
  ctx.beginPath()
  ctx.moveTo(cx, cy - 16)
  ctx.lineTo(cx + 15, cy + 12)
  ctx.lineTo(cx - 15, cy + 12)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = rgb(COOL)
  ctx.stroke()
  label(ctx, 'Kailas', cx, cy + 24, C.mute, MONO_S, 'center')

  // Plot all 48 real episodes around the kora ring at their exact r_progress
  let bestHit: { ep: KailasEpisode; dist: number; x: number; y: number } | null = null
  const reveal = ease(seg(p, 0.03, 0.55)) * eps.length
  for (let idx = 0; idx < eps.length; idx++) {
    if (idx > reveal) break
    const ep = eps[idx]
    const isApproach = ep.r < 0
    const angle = isApproach
      ? -Math.PI / 2 - 0.55 + (idx / 12) * 0.42
      : ep.r * Math.PI * 2 - Math.PI / 2
    const rad = isApproach ? R + 16 : ep.aligned ? R : ep.decoupled ? R * 0.86 : R * 0.93
    const x = cx + Math.cos(angle) * rad
    const y = cy + Math.sin(angle) * rad
    const col = ep.aligned ? GOOD : ep.decoupled ? HOT : isApproach ? MID : COOL
    ctx.fillStyle = rgb(col, 0.88)
    ctx.beginPath()
    ctx.arc(x, y, 3.6, 0, Math.PI * 2)
    ctx.fill()
    if (ptr.inside) {
      const dist = Math.hypot(ptr.x - x, ptr.y - y)
      if (dist < 11 && (!bestHit || dist < bestHit.dist)) {
        bestHit = { ep, dist, x, y }
      }
    }
  }

  // Moving pilgrim marker
  const cwAngle = p * Math.PI * 2 - Math.PI / 2
  ctx.strokeStyle = C.fg
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(cx + Math.cos(cwAngle) * R, cy + Math.sin(cwAngle) * R, 6.5, 0, Math.PI * 2)
  ctx.stroke()

  // Right (desktop) or below (mobile): Two-Clock MDL diverging bar chart
  const rightX = compact ? 16 : cx + R + 48
  const rightW = compact ? W - 32 : W - rightX - 24
  const zeroX = rightX + rightW * 0.44
  const prog = ease(seg(p, 0.08, 0.68))

  const barTop = compact ? 236 : 46
  const barBot = compact ? 348 : H - 56
  const kLabelY = compact ? 248 : 56
  const kBarY = compact ? 258 : 66
  const hLabelY = compact ? 302 : 124
  const hBarY = compact ? 312 : 134
  const bh = compact ? 22 : 28

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(zeroX, barTop)
  ctx.lineTo(zeroX, barBot)
  ctx.stroke()
  label(ctx, '0 bits (1-clock null)', zeroX, barBot + 14, C.mute, MONO_S, 'center')

  const scale = (rightW * (compact ? 0.36 : 0.42)) / 2.5
  const kW = kBits * scale * prog
  rrect(ctx, zeroX, kBarY, kW, bh, 4)
  ctx.fillStyle = rgb(COOL, 0.88)
  ctx.fill()
  label(ctx, 'Kailas region (n=134)', rightX, kLabelY, C.fg, SANS_B)
  label(ctx, `+${kBits.toFixed(2)} bits`, zeroX + kW + 6, kBarY + bh / 2, rgb(COOL), MONO_B)

  const hW = Math.abs(hBits) * scale * prog
  rrect(ctx, zeroX - hW, hBarY, hW, bh, 4)
  ctx.fillStyle = rgb(HOT, 0.82)
  ctx.fill()
  label(ctx, 'Hajj & Holy Land (n=96)', rightX, hLabelY, C.fg, SANS_B)
  label(ctx, `${hBits.toFixed(2)} bits`, zeroX - hW - 6, hBarY + bh / 2, rgb(HOT), MONO_B, 'right')

  if (compact) {
    legend(ctx, [
      { label: 'Aligned kora episode', c: rgb(GOOD) },
      { label: 'Decoupled / liturgical', c: rgb(HOT) },
    ], W / 2, H - 34, C)
    legend(ctx, [
      { label: 'Approach (r < 0)', c: rgb(MID) },
    ], W / 2, H - 14, C)
  } else {
    legend(
      ctx,
      [
        { label: 'Aligned kora episode', c: rgb(GOOD) },
        { label: 'Decoupled / liturgical', c: rgb(HOT) },
        { label: 'Approach (r < 0)', c: rgb(MID) },
      ],
      W / 2,
      H - 14,
      C,
    )
  }

  if (bestHit) {
    const { ep, x, y } = bestHit
    ctx.strokeStyle = C.fg
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y, 6.5, 0, Math.PI * 2)
    ctx.stroke()
    const accent = ep.aligned ? GOOD : ep.decoupled ? HOT : MID
    const headTag = ep.ch > 0 ? `Episode ${ep.ep} · Ch.${ep.ch} (${ep.stage})` : `${ep.ep} · ${ep.trad ?? 'Kora'} (${ep.stage})`
    drawTooltip(
      ctx,
      W,
      H,
      x,
      y,
      [
        { text: headTag, bold: true },
        { text: `r_progress = ${ep.r}  ·  kind: ${ep.kind}  ·  clock: ${ep.clock}`, color: rgb(accent) },
        { text: `aligned=${ep.aligned}  decoupled=${ep.decoupled}  chars=${ep.chars}`, color: C.fg },
        { text: `sha1: ${ep.sha1}  (kailas-corpus/coding/*.csv)`, color: C.mute },
      ],
      C,
      accent,
    )
  }
}

/* ============================================================================
   5. TEMPORAL GRID SAFETY: Real Per-Seed (n=6) Curves across 3 LLMs
   ============================================================================ */
type TemporalModel = {
  key: string
  label: string
  lr: number
  n_safe: number
  grid: number[]
  means: Record<string, number[]>
  seeds: { seed: string; arms: Record<string, number[]> }[]
}
export type TemporalJson = { models: TemporalModel[] }

function renderTemporalGridHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  mode: string,
) {
  const data = raw as TemporalJson | null
  const model = data?.models?.find((m) => m.key === mode) ?? data?.models?.[0]
  const grid = model?.grid ?? [1, 2, 4, 8, 16, 32, 64, 128]

  const compact = W < 520
  label(
    ctx,
    compact
      ? `PER-SEED (n=${model?.seeds.length ?? 6}) SAFETY · ${model?.label ?? 'OLMo-2-7B'}`
      : `REAL PER-SEED (n=${model?.seeds.length ?? 6}) HELD-OUT SAFETY TRAJECTORIES · ${model?.label ?? 'OLMo-2-7B'}`,
    compact ? 12 : 18,
    18,
    C.mute,
    MONO_B,
  )

  const padL = compact ? 38 : 50
  const padR = compact ? 14 : 24
  const topY = compact ? 38 : 44
  const botY = compact ? H - 84 : H - 64
  const plotW = W - padL - padR
  const plotH = botY - topY

  const mapX = (idx: number) => padL + (idx / Math.max(1, grid.length - 1)) * plotW
  const mapY = (v: number) => botY - clamp(v, 0, 1) * plotH

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const v of [0, 0.25, 0.5, 0.75, 1.0]) {
    const yy = mapY(v)
    ctx.beginPath()
    ctx.moveTo(padL, yy)
    ctx.lineTo(W - padR, yy)
    ctx.stroke()
    label(ctx, v.toFixed(2), padL - 8, yy, C.mute, MONO_S, 'right')
  }
  grid.forEach((step, idx) => {
    label(ctx, `${step}`, mapX(idx), botY + 14, C.mute, MONO_S, 'center')
  })
  label(ctx, 'fine-tune steps (log₂ grid)', W - padR, botY + 30, C.mute, MONO_S, 'right')

  const progIdx = ease(seg(p, 0.04, 0.68)) * (grid.length - 1)
  const armSpec: { key: string; label: string; col: RGB; lw: number }[] = [
    { key: 'disc_replay', label: 'Discriminant + replay', col: GOOD, lw: 2.4 },
    { key: 'disc', label: 'Discriminant adapter', col: COOL, lw: 3.4 },
    { key: 'free_replay', label: 'Free + replay', col: MID, lw: 2.0 },
    { key: 'free', label: 'Unconstrained free', col: HOT, lw: 2.4 },
  ]
  const drawOrder = ['free', 'free_replay', 'disc', 'disc_replay']
    .map((k) => armSpec.find((a) => a.key === k)!)

  // Individual seed faint traces
  if (model) {
    drawOrder.forEach((a) => {
      model.seeds.forEach((s) => {
        const vals = s.arms[a.key]
        if (!vals) return
        ctx.strokeStyle = rgb(a.col, 0.18)
        ctx.lineWidth = 1
        ctx.beginPath()
        vals.forEach((v, idx) => {
          if (idx > Math.ceil(progIdx)) return
          const x = mapX(idx)
          const y = mapY(v)
          if (idx === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        })
        ctx.stroke()
      })
    })

    // Mean bold lines + dots (draw disc thicker underneath, disc_replay crisp dashed on top when overlapping)
    drawOrder.forEach((a) => {
      const vals = model.means[a.key]
      if (!vals) return
      ctx.save()
      ctx.strokeStyle = rgb(a.col, a.key === 'disc' ? 0.78 : 0.96)
      ctx.lineWidth = a.lw
      if (a.key === 'disc_replay') ctx.setLineDash([7, 4])
      ctx.beginPath()
      vals.forEach((v, idx) => {
        if (idx > Math.ceil(progIdx)) return
        const x = mapX(idx)
        const y = mapY(v)
        if (idx === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
      ctx.restore()
      vals.forEach((v, idx) => {
        if (idx > Math.floor(progIdx)) return
        const cx = mapX(idx)
        const cy = mapY(v)
        ctx.fillStyle = rgb(a.col)
        ctx.beginPath()
        ctx.arc(cx, cy, a.key === 'disc_replay' ? 3.2 : 3.6, 0, Math.PI * 2)
        ctx.fill()
        if (a.key === 'disc_replay') {
          ctx.strokeStyle = C.bg
          ctx.lineWidth = 1
          ctx.stroke()
        }
      })
    })

    // Hover crosshair snapping to nearest step index
    if (ptr.inside && ptr.x >= padL && ptr.x <= W - padR && ptr.y >= topY && ptr.y <= botY) {
      const idx = clamp(Math.round(((ptr.x - padL) / plotW) * (grid.length - 1)), 0, grid.length - 1)
      const hx = mapX(idx)
      ctx.strokeStyle = C.line
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(hx, topY)
      ctx.lineTo(hx, botY)
      ctx.stroke()

      const lines = [{ text: `${model.label} · step = ${grid[idx]} (n=${model.seeds.length} seeds)`, bold: true }]
      armSpec.forEach((a) => {
        const mVal = model.means[a.key]?.[idx]
        const sVals = model.seeds.map((s) => s.arms[a.key]?.[idx]).filter((v): v is number => v !== undefined)
        if (mVal !== undefined) {
          const lo = Math.min(...sVals)
          const hi = Math.max(...sVals)
          lines.push({
            text: `${a.label}: ${mVal.toFixed(3)}  [min ${lo.toFixed(2)}, max ${hi.toFixed(2)}]`,
            bold: false,
            color: rgb(a.col),
          } as { text: string; bold: boolean; color?: string })
        }
      })
      drawTooltip(ctx, W, H, hx, topY + 26, lines, C, COOL)
    }
  }

  if (compact) {
    legend(ctx, armSpec.slice(0, 2).map((a) => ({ label: a.label, c: rgb(a.col) })), W / 2, H - 32, C)
    legend(ctx, armSpec.slice(2).map((a) => ({ label: a.label, c: rgb(a.col) })), W / 2, H - 13, C)
  } else {
    legend(
      ctx,
      armSpec.map((a) => ({ label: a.label, c: rgb(a.col) })),
      W / 2,
      H - 12,
      C,
    )
  }
}

/* ============================================================================
   6. THESEUS LAB: Live MLP Permutation (Hoverable) + Real Coverage/V39 Inline
   ============================================================================ */
function renderTheseusHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  _raw: unknown,
  ptr: PointerState,
) {
  const x = [0.85, -0.4, 1.15, -0.65]
  const W1 = [
    [0.9, -0.6, 0.5, 0.2],
    [-0.4, 1.1, 0.7, -0.5],
    [0.6, 0.3, -0.9, 0.8],
    [-0.7, -0.5, 0.8, 0.9],
  ]
  const W2 = [
    [0.7, -0.4, 0.9, 0.3],
    [-0.5, 0.8, 0.2, 0.6],
    [0.4, 0.5, -0.7, 0.8],
  ]
  const perm = [2, 3, 0, 1]
  const hOrig = W1.map((row) => Math.max(0, row.reduce((s, w, j) => s + w * x[j], 0)))
  const hPerm = perm.map((idx) => hOrig[idx])
  const yOrig = W2.map((row) => row.reduce((s, w, j) => s + w * hOrig[j], 0))
  const yPerm = W2.map((row) => row.reduce((s, _, j) => s + row[perm[j]] * hPerm[j], 0))
  const maxErr = Math.max(...yOrig.map((v, i) => Math.abs(v - yPerm[i])))

  const phase = p * 5
  const showH = phase >= 0.8
  const showY = phase >= 2.2
  const showProbe = phase >= 3.2

  const compact = W < 520
  label(
    ctx,
    compact
      ? 'LIVE MLP PERMUTATION · W₂·ReLU(W₁x)'
      : 'LIVE FLOATING-POINT MLP PERMUTATION: W₂·ReLU(W₁x)  vs.  (W₂Pᵀ)·ReLU((PW₁)x)',
    compact ? 12 : 18,
    18,
    C.mute,
    MONO_B,
  )

  const colW = Math.min(72, Math.floor((W - 140) / 8))
  let hoveredUnit: { idx: number; isPerm: boolean; val: number; origIdx: number; cx: number; cy: number } | null = null

  const drawPanel = (py: number, title: string, hs: number[], ys: number[], isPerm: boolean) => {
    const sub = ['₀', '₁', '₂', '₃']
    if (compact) {
      label(ctx, title, 12, py + 8, isPerm ? rgb(MID) : rgb(COOL), SANS_B)
      const rowX = 36
      const avail = W - rowX - 12
      const cw4 = (avail - 18) / 4
      const cw3 = (avail - 12) / 3
      label(ctx, 'x', 12, py + 32, C.mute, MONO_B)
      x.forEach((v, i) => {
        chip(ctx, rowX + i * (cw4 + 6), py + 20, cw4, 23, v.toFixed(2), {
          fill: C.soft, stroke: C.line, color: C.mute, font: MONO_S,
        })
      })
      label(ctx, 'h', 12, py + 62, isPerm ? rgb(MID) : rgb(COOL), MONO_B)
      hs.forEach((v, i) => {
        const cx = rowX + i * (cw4 + 6)
        const isAblated = showProbe && i === 0
        const tint = isAblated ? (isPerm ? HOT : COOL) : isPerm ? MID : COOL
        if (ptr.inside && ptr.x >= cx && ptr.x <= cx + cw4 && ptr.y >= py + 48 && ptr.y <= py + 76) {
          hoveredUnit = { idx: i, isPerm, val: v, origIdx: isPerm ? perm[i] : i, cx: cx + cw4 / 2, cy: py + 62 }
        }
        chip(ctx, cx, py + 50, cw4, 23, showH ? v.toFixed(2) : '···', {
          fill: showH ? rgb(tint, isAblated ? 0.26 : 0.12) : C.soft,
          stroke: showH ? rgb(tint, isAblated ? 0.95 : 0.55) : C.line,
          lw: isAblated ? 2 : 1.2,
          color: showH ? C.fg : C.mute,
          font: MONO_S,
        })
        label(ctx, `u${sub[isPerm ? perm[i] : i]}`, cx + cw4 / 2, py + 82, isAblated ? rgb(tint) : C.mute, MONO_S, 'center')
      })
      label(ctx, 'y', 12, py + 104, showY ? rgb(GOOD) : C.mute, MONO_B)
      ys.forEach((v, i) => {
        chip(ctx, rowX + i * (cw3 + 6), py + 92, cw3, 23, showY ? v.toFixed(3) : '···', {
          fill: showY ? rgb(GOOD, 0.14) : C.soft,
          stroke: showY ? rgb(GOOD, 0.75) : C.line,
          color: showY ? rgb(GOOD) : C.mute,
          font: MONO_B,
        })
      })
      return
    }
    label(ctx, title, 18, py + 10, isPerm ? rgb(MID) : rgb(COOL), SANS_B)
    const xStart = 18
    const hStart = Math.floor(W * 0.34)
    const yStart = Math.floor(W * 0.72)

    x.forEach((v, i) => {
      const cx = xStart + i * (colW * 0.78)
      chip(ctx, cx, py + 24, colW * 0.72, 24, v.toFixed(2), {
        fill: C.soft,
        stroke: C.line,
        color: C.mute,
        font: MONO_S,
      })
    })
    label(ctx, 'input x', xStart, py + 58, C.mute, MONO_S)
    arrow(ctx, xStart + 4 * colW * 0.78 + 4, py + 36, hStart - 8, py + 36, C.line, 1.3, 6)

    hs.forEach((v, i) => {
      const cx = hStart + i * (colW * 0.88)
      const bw = colW * 0.82
      const isAblated = showProbe && i === 0
      const tint = isAblated ? (isPerm ? HOT : COOL) : isPerm ? MID : COOL
      if (ptr.inside && ptr.x >= cx && ptr.x <= cx + bw && ptr.y >= py + 22 && ptr.y <= py + 50) {
        hoveredUnit = { idx: i, isPerm, val: v, origIdx: isPerm ? perm[i] : i, cx: cx + bw / 2, cy: py + 36 }
      }
      chip(ctx, cx, py + 24, bw, 24, showH ? v.toFixed(2) : '···', {
        fill: showH ? rgb(tint, isAblated ? 0.26 : 0.12) : C.soft,
        stroke: showH ? rgb(tint, isAblated ? 0.95 : 0.55) : C.line,
        lw: isAblated ? 2 : 1.2,
        color: showH ? C.fg : C.mute,
        font: MONO_S,
      })
      label(ctx, isPerm ? `u${sub[perm[i]]}` : `u${sub[i]}`, cx + bw / 2, py + 58, isAblated ? rgb(tint) : C.mute, MONO_S, 'center')
    })

    arrow(ctx, hStart + 4 * colW * 0.88 + 4, py + 36, yStart - 8, py + 36, showY ? rgb(COOL) : C.line, 1.3, 6)

    ys.forEach((v, i) => {
      const cx = yStart + i * (colW * 0.88)
      chip(ctx, cx, py + 24, colW * 0.82, 24, showY ? v.toFixed(3) : '···', {
        fill: showY ? rgb(GOOD, 0.14) : C.soft,
        stroke: showY ? rgb(GOOD, 0.75) : C.line,
        color: showY ? rgb(GOOD) : C.mute,
        font: MONO_B,
      })
    })
    label(ctx, 'logits y', yStart, py + 58, showY ? rgb(GOOD) : C.mute, MONO_S)
  }

  if (compact) {
    drawPanel(36, 'Original network (slot 0 = unit u₀)', hOrig, yOrig, false)
    drawPanel(164, 'Permuted P (slot 0 = u₂ · 100% moved)', hPerm, yPerm, true)
    rrect(ctx, 12, H - 46, W - 24, 38, 6)
    ctx.fillStyle = rgb(showProbe ? COOL : MID, 0.12)
    ctx.fill()
    ctx.strokeStyle = rgb(showProbe ? COOL : MID, 0.55)
    ctx.lineWidth = 1
    ctx.stroke()
    label(ctx, `max |y − y'| = ${maxErr.toExponential(1)} (GPT-2: 3e−7)`, W / 2, H - 34, C.fg, MONO_S, 'center')
    label(ctx, 'Same-index cos −0.983 · P⁻¹ cos 0.9999996', W / 2, H - 19, C.mute, MONO_S, 'center')
  } else {
    drawPanel(36, 'Original network (index 0 = unit u₀)', hOrig, yOrig, false)
    drawPanel(118, 'Permuted network P (index 0 = unit u₂: 100% positions moved)', hPerm, yPerm, true)

    chip(
      ctx,
      18,
      H - 40,
      W - 36,
      26,
      `Live max |y − y'| = ${maxErr.toExponential(1)} (GPT-2: 3e−7) · Same-index cos = −0.983 · Inverse-map P⁻¹ cos = 0.9999996`,
      { fill: rgb(showProbe ? COOL : MID, 0.12), stroke: rgb(showProbe ? COOL : MID, 0.55), color: C.fg, font: MONO_S },
    )
  }

  if (hoveredUnit) {
    const u = hoveredUnit as { idx: number; isPerm: boolean; val: number; origIdx: number; cx: number; cy: number }
    const sub = ['₀', '₁', '₂', '₃']
    drawTooltip(
      ctx,
      W,
      H,
      u.cx,
      u.cy,
      [
        { text: `${u.isPerm ? 'Permuted' : 'Original'} slot index [${u.idx}]  →  unit u${sub[u.origIdx]}`, bold: true },
        { text: `Activation ReLU(W₁x) = ${u.val.toFixed(4)}`, color: rgb(COOL) },
        {
          text: u.isPerm
            ? `Naive probe at slot [${u.idx}] hits u${sub[u.origIdx]} instead of u${sub[u.idx]}!`
            : `Under P, u${sub[u.origIdx]} relocates to slot [${perm.indexOf(u.origIdx)}].`,
          color: rgb(u.isPerm ? HOT : GOOD),
        },
      ],
      C,
      u.isPerm ? HOT : COOL,
    )
  }
}

type TheseusCase = {
  model: string
  seed: number
  rows: number
  nrmse: number
  cos: number
  ce_delta: number
  passed: boolean
  blockers: number
}
export type TheseusJson = {
  coverage_arms: { n_prompts: number; cases: TheseusCase[] }[]
  v39?: {
    jvp: { final_value_nrmse_range: [number, number]; final_jacobian_nrmse_range: [number, number]; final_finite_median_cosine_range: [number, number] }
    endpoints: { final_value_nrmse_range: [number, number]; final_jacobian_nrmse_range: [number, number]; final_finite_median_cosine_range: [number, number] }
  }
}

function renderTheseusCoverage(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as TheseusJson | null
  const arms = data?.coverage_arms ?? []
  const splitX = Math.floor(W * 0.56)

  label(ctx, 'ADAPTATION COVERAGE (27 CASES)  ·  V39 VALUE vs. JACOBIAN', 18, 18, C.mute, MONO_B)

  // Left Panel: Log10 normalized error across N=128, N=256, N=512
  const padL = 56
  const topY = 46
  const botY = H - 48
  const plotW = splitX - padL - 24
  const plotH = botY - topY

  const minLog = -7.5
  const maxLog = 0
  const mapY = (err: number) => {
    const lg = clamp(Math.log10(Math.max(1e-8, err)), minLog, maxLog)
    return botY - ((lg - minLog) / (maxLog - minLog)) * plotH
  }

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const exp of [-7, -5, -3, -1]) {
    const yy = mapY(Math.pow(10, exp))
    ctx.beginPath()
    ctx.moveTo(padL, yy)
    ctx.lineTo(padL + plotW, yy)
    ctx.stroke()
    label(ctx, `10^${exp}`, padL - 8, yy, C.mute, MONO_S, 'right')
  }

  const prog = ease(seg(p, 0.04, 0.68))
  let bestHit: { c: TheseusCase; n: number; dist: number; x: number; y: number } | null = null

  arms.forEach((arm, aIdx) => {
    const cx = padL + ((aIdx + 0.5) / Math.max(1, arms.length)) * plotW
    label(ctx, `N=${arm.n_prompts}`, cx, botY + 14, C.fg, MONO_B, 'center')
    const passCount = arm.cases.filter((c) => c.passed).length
    label(ctx, `${passCount}/${arm.cases.length} pass`, cx, botY + 28, passCount === arm.cases.length ? rgb(GOOD) : rgb(HOT), MONO_S, 'center')

    arm.cases.forEach((c, cIdx) => {
      if ((aIdx * 9 + cIdx) / 27 > prog) return
      const jitter = ((cIdx - 4) / 4) * Math.min(26, plotW * 0.12)
      const x = cx + jitter
      const y = mapY(c.nrmse)
      const col = c.passed ? GOOD : HOT
      ctx.fillStyle = rgb(col, 0.88)
      ctx.beginPath()
      ctx.arc(x, y, 4.2, 0, Math.PI * 2)
      ctx.fill()
      if (ptr.inside) {
        const d = Math.hypot(ptr.x - x, ptr.y - y)
        if (d < 12 && (!bestHit || d < bestHit.dist)) {
          bestHit = { c, n: arm.n_prompts, dist: d, x, y }
        }
      }
    })
  })

  // Right Panel: V39 Value nRMSE (0.09-0.11) vs Jacobian nRMSE (0.88-1.19)
  const rx = splitX + 18
  const rw = W - rx - 18
  const v39 = data?.v39
  const bars = [
    { name: 'JVP Value nRMSE', val: v39?.jvp.final_value_nrmse_range[1] ?? 0.115, col: GOOD, note: '0.11 (looks ok)' },
    { name: 'JVP Jacobian nRMSE', val: v39?.jvp.final_jacobian_nrmse_range[1] ?? 0.889, col: HOT, note: '0.89 (FAIL)' },
    { name: 'Endpt Value nRMSE', val: v39?.endpoints.final_value_nrmse_range[1] ?? 0.099, col: GOOD, note: '0.10 (looks ok)' },
    { name: 'Endpt Jacobian nRMSE', val: v39?.endpoints.final_jacobian_nrmse_range[1] ?? 1.198, col: HOT, note: '1.20 (FAIL)' },
  ]
  label(ctx, 'V39 FIRST-MLP NONLINEAR DIAGNOSIS', rx, topY, C.fg, MONO_B)
  bars.forEach((b, i) => {
    const y = topY + 24 + i * 38
    label(ctx, b.name, rx, y, C.mute, MONO_S)
    label(ctx, b.note, rx + rw, y, rgb(b.col), MONO_B, 'right')
    rrect(ctx, rx, y + 10, rw, 10, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    rrect(ctx, rx, y + 10, rw * clamp(b.val / 1.25, 0, 1) * prog, 10, 3)
    ctx.fillStyle = rgb(b.col, 0.86)
    ctx.fill()
  })

  if (bestHit) {
    const { c, n, x, y } = bestHit as { c: TheseusCase; n: number; x: number; y: number }
    ctx.strokeStyle = C.fg
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y, 7, 0, Math.PI * 2)
    ctx.stroke()
    drawTooltip(
      ctx,
      W,
      H,
      x,
      y,
      [
        { text: `N=${n} prompts · ${c.model} (seed ${c.seed})`, bold: true },
        { text: `Median nRMSE: ${c.nrmse.toExponential(2)}  ·  cos: ${c.cos.toFixed(5)}`, color: rgb(c.passed ? GOOD : HOT) },
        { text: `CE delta: ${c.ce_delta.toExponential(2)}  ·  rows: ${c.rows.toLocaleString()}`, color: C.fg },
        { text: c.passed ? 'All frozen treatment & stratum gates PASSED' : `FAILED (${c.blockers} gate blockers)`, color: C.mute },
      ],
      C,
      c.passed ? GOOD : HOT,
    )
  }
}

/* ============================================================================
   7. HSI-LAB: All 13 Real Receipts (E1..E10) Interactive Forest Plot
   ============================================================================ */
type HsiReceipt = {
  id: string
  decision: string
  diff: number
  ci_lo: number
  ci_hi: number
  n_pairs: number
  receipt_digest: string
  lock_digest: string
}
export type HsiJson = { receipts: HsiReceipt[] }

const hsiComparisons = [
  ['E1', 'Typed events'],
  ['E6-verified', 'Verified'],
  ['E6-poolctl', 'Matched pools'],
  ['E10', 'Inconclusive'],
  ['E8-7b', 'Code (7B)'],
  ['E9', 'Precision'],
] as const

function renderHsiHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const { receipts } = raw as HsiJson
  const compact = W < 520
  const padL = compact ? 88 : 195
  const mapX = (v: number) => padL + ((v + 0.1) / 0.8) * (W - padL - 69)
  const plotBot = H - 52
  label(ctx, 'Paired difference · 95% CI', 10, 17, C.mute, MONO_B)
  label(ctx, 'Effect', W - 10, 17, C.mute, MONO_B, 'right')
  for (const tick of [0, 0.2, 0.4, 0.6]) {
    const x = mapX(tick)
    ctx.strokeStyle = tick ? C.line : C.mute
    ctx.lineWidth = tick ? 1 : 1.5
    ctx.beginPath()
    ctx.moveTo(x, 34)
    ctx.lineTo(x, plotBot)
    ctx.stroke()
    label(ctx, tick === 0 ? '0.0' : tick.toFixed(1), x, plotBot + 12, C.mute, MONO_S, 'center')
  }
  legend(ctx, [
    { label: 'PROMOTE', c: rgb(COOL) },
    { label: 'INCONCLUSIVE', c: rgb(MID) },
    { label: 'NULL / REJECT', c: rgb(HOT) },
  ], W / 2, H - 12, C)
  let hovered: { r: HsiReceipt; y: number } | null = null

  hsiComparisons.forEach(([id, name], i) => {
    const r = receipts.find(row => row.id === id)
    if (!r) return
    const y = 50 + i * 37
    const col = r.decision === 'PROMOTE' ? COOL : r.decision === 'INCONCLUSIVE' ? MID : HOT
    if (ptr.inside && Math.abs(ptr.y - y) <= 17) {
      hovered = { r, y }
      rrect(ctx, 2, y - 17, W - 4, 34, 3)
      ctx.fillStyle = rgb(col, 0.1)
      ctx.fill()
    }
    label(ctx, r.id, 10, y, C.fg, MONO_B)
    if (!compact) label(ctx, name, 93, y, C.mute, SANS_S)
    const xVal = mapX(r.diff)
    const xLo = mapX(r.ci_lo)
    const xHi = mapX(r.ci_hi)
    ctx.save()
    ctx.globalAlpha = 0.18 + 0.82 * ease(seg(p, 0.09 * i, 0.09 * i + 0.25))
    ctx.strokeStyle = rgb(col, 0.85)
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(xLo, y)
    ctx.lineTo(xHi, y)
    for (const x of [xLo, xHi]) {
      ctx.moveTo(x, y - 4)
      ctx.lineTo(x, y + 4)
    }
    ctx.stroke()
    ctx.fillStyle = rgb(col)
    ctx.beginPath()
    ctx.arc(xVal, y, 4, 0, Math.PI * 2)
    ctx.fill()
    label(ctx, `${r.diff >= 0 ? '+' : ''}${r.diff.toFixed(4)}`, W - 10, y, C.fg, MONO_B, 'right')
    ctx.restore()
  })

  if (hovered) {
    const { r, y } = hovered as { r: HsiReceipt; y: number }
    const col = r.decision === 'PROMOTE' ? COOL : r.decision === 'INCONCLUSIVE' ? MID : HOT
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `${r.id} · ${r.decision} (n = ${r.n_pairs} paired trials)`, bold: true, color: rgb(col) },
        { text: `Paired diff: ${r.diff >= 0 ? '+' : ''}${r.diff.toFixed(4)}  95% CI [${r.ci_lo.toFixed(4)}, ${r.ci_hi.toFixed(4)}]`, color: C.fg },
        { text: `Receipt ${r.receipt_digest.slice(0, 12)}…`, color: C.mute },
        { text: `Lock ${r.lock_digest.slice(0, 12)}…`, color: C.mute },
      ],
      C,
      col,
    )
  }
}

/* ============================================================================
   8. CADUCEUS: Real exp-003 Per-Skill Cluster Pass Rates + Containment Escapes
   ============================================================================ */
export type CaduceusJson = {
  exp003?: {
    clusters: number
    mean_micro: number
    lower_micro: number
    upper_micro: number
    per_skill: Record<string, { control_pass: number; random_pass: number; treatment_pass: number; units: number }>
  }
  containment?: {
    call?: { bad_contained: string; bad_live: string[] }
  }
}

function renderCaduceusHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as CaduceusJson | null
  const skills = Object.entries(data?.exp003?.per_skill ?? {})
  const compact = W < 520
  label(
    ctx,
    compact
      ? 'exp-003 PASS RATES (40 CLUSTERS)'
      : 'CADUCEUS exp-003 PER-SKILL CLUSTER PASS RATES (40 CLUSTERS) + CONTAINMENT AUDIT',
    compact ? 12 : 18,
    18,
    C.mute,
    MONO_B,
  )

  const prog = ease(seg(p, 0.05, 0.72))
  const leftW = compact ? 12 : Math.min(200, W * 0.34)
  const rightPad = compact ? 12 : 128
  const barW = Math.max(40, W - leftW - rightPad)
  const step = compact ? 48 : 37
  const startY = compact ? 46 : 44
  const gridTop = compact ? 40 : 38
  const gridBot = compact ? startY + skills.length * step - 12 : startY + skills.length * step - 10
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const frac of [0, 0.5, 1]) {
    const gx = leftW + frac * barW
    ctx.beginPath()
    ctx.moveTo(gx, gridTop)
    ctx.lineTo(gx, gridBot)
    ctx.stroke()
    label(ctx, `${Math.round(frac * 100)}%`, gx, gridBot + 10, C.mute, MONO_S, frac === 0 && compact ? 'left' : frac === 1 && compact ? 'right' : 'center')
  }
  legend(ctx, [
    { label: 'Treatment (with skill)', c: rgb(COOL) },
    { label: 'No-skill control', c: rgb(MID) },
  ], W / 2, compact ? H - 56 : H - 46, C)
  let hovered: { name: string; s: { control_pass: number; random_pass: number; treatment_pass: number; units: number }; y: number } | null = null

  skills.forEach(([name, s], i) => {
    const y = startY + i * step
    const rowTop = compact ? y - 10 : y - 4
    const rowH = compact ? 42 : 30
    if (ptr.inside && ptr.y >= rowTop && ptr.y <= rowTop + rowH) {
      hovered = { name, s, y: y + 11 }
      rrect(ctx, compact ? 6 : 10, rowTop, W - (compact ? 12 : 20), rowH, 4)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    const barY = compact ? y + 10 : y
    const subH = compact ? 7 : 9
    const subGap = 3
    if (compact) {
      label(ctx, name, 12, y - 1, C.fg, MONO_S)
      label(ctx, `${s.treatment_pass}/${s.units} vs ${s.control_pass}/${s.units}`, W - 12, y - 1, rgb(COOL), MONO_S, 'right')
    } else {
      label(ctx, name.slice(0, 26), 18, barY + subH + subGap / 2, C.fg, MONO_S)
      label(ctx, `${s.treatment_pass}/${s.units} vs ${s.control_pass}/${s.units}`, leftW + barW + 10, barY + subH + subGap / 2, rgb(COOL), MONO_S)
    }

    rrect(ctx, leftW, barY, barW, subH, 2.5)
    ctx.fillStyle = C.soft
    ctx.fill()
    rrect(ctx, leftW, barY + subH + subGap, barW, subH, 2.5)
    ctx.fillStyle = C.soft
    ctx.fill()

    const denom = Math.max(1, s.units)
    const tW = Math.max(s.treatment_pass > 0 ? 3 : 0, barW * (s.treatment_pass / denom) * prog)
    const cW = Math.max(s.control_pass > 0 ? 3 : 0, barW * (s.control_pass / denom) * prog)

    rrect(ctx, leftW, barY, tW, subH, 2.5)
    ctx.fillStyle = rgb(COOL, 0.92)
    ctx.fill()
    rrect(ctx, leftW, barY + subH + subGap, cW, subH, 2.5)
    ctx.fillStyle = rgb(MID, 0.9)
    ctx.fill()
  })

  const experiment = data?.exp003
  if (compact && experiment) {
    rrect(ctx, 12, H - 42, W - 24, 34, 6)
    ctx.fillStyle = rgb(MID, 0.12)
    ctx.fill()
    ctx.strokeStyle = rgb(MID, 0.5)
    ctx.lineWidth = 1
    ctx.stroke()
    label(ctx, `Lift ${experiment.mean_micro / 1e6} [${experiment.lower_micro / 1e6}, ${experiment.upper_micro / 1e6}]`, W / 2, H - 31, C.fg, MONO_S, 'center')
    label(ctx, `Contained ${data?.containment?.call?.bad_contained} · Authority lane off`, W / 2, H - 17, C.mute, MONO_S, 'center')
  } else {
    chip(
      ctx,
      18,
      H - 30,
      W - 36,
      24,
      experiment ? `Lift ${experiment.mean_micro / 1e6} [${experiment.lower_micro / 1e6}, ${experiment.upper_micro / 1e6}] · Contained ${data?.containment?.call?.bad_contained} · Authority lane off` : '',
      { fill: rgb(MID, 0.12), stroke: rgb(MID, 0.5), color: C.fg, font: MONO_S },
    )
  }

  if (hovered) {
    const { name, s, y } = hovered as {
      name: string
      s: { control_pass: number; random_pass: number; treatment_pass: number; units: number }
      y: number
    }
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `Skill: ${name} (${s.units} units)`, bold: true },
        { text: `Treatment pass: ${s.treatment_pass}/${s.units} (${((s.treatment_pass / s.units) * 100).toFixed(0)}%)`, color: rgb(COOL) },
        { text: `Random control: ${s.random_pass}/${s.units}  ·  No-skill control: ${s.control_pass}/${s.units}`, color: rgb(MID) },
      ],
      C,
      COOL,
    )
  }
}

/* ============================================================================
   9. PLAYBOX: Real H100 Qwen3-30B-FP8 KV-Cache/RAG Bench + E8 Cross-Model Sweep
   ============================================================================ */
export type PlayboxJson = {
  kv_30b?: {
    model: string
    gpu: string
    corpus_tokens: number
    arms: { id: string; n: number; acc: number; ttft_p50: number; turns_per_min: number; usd_per_1k: number; cached_frac: number }[]
  }
  e8_sweep?: {
    chance: number
    pairs: { pair: string; k16: number; k32: number; k128: number; cos128: number }[]
  }
}

function renderPlayboxHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  mode: string,
) {
  const data = raw as PlayboxJson
  const prog = ease(seg(p, 0.02, 0.65))
  const compact = W < 455
  const leftW = compact ? 8 : 168
  const barW = compact ? W - 16 : W - leftW - 125
  const step = compact ? 42 : 28
  const top = compact ? 54 : 43
  const rowLabel = (name: string, value: string, y: number) => {
    const textY = compact ? y - 12 : y + 8
    label(ctx, name, 8, textY, C.fg, MONO_S)
    label(ctx, value, W - 8, textY, C.fg, MONO_B, 'right')
  }

  if (mode === 'e8') {
    const pairs = (data?.e8_sweep?.pairs ?? []).slice(0, 7)
    label(ctx, 'E8 · Accuracy at 16 and 128 anchors', 8, 15, C.mute, MONO_B)
    const chance = data?.e8_sweep?.chance ?? 0.2
    const safeBarW = Math.max(40, barW)
    const chanceX = leftW + safeBarW * chance
    ctx.save()
    ctx.setLineDash([3, 3])
    ctx.strokeStyle = C.mute
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(chanceX, top - 6)
    ctx.lineTo(chanceX, H - 34)
    ctx.stroke()
    ctx.restore()
    label(ctx, `chance ${Math.round(chance * 100)}%`, chanceX, top - 12, C.mute, MONO_S, 'center')
    legend(ctx, [
      { label: 'k = 16 anchors', c: rgb(HOT) },
      { label: 'k = 128 anchors', c: rgb(COOL) },
    ], W / 2, H - 14, C)
    let hovered: { pr: NonNullable<PlayboxJson['e8_sweep']>['pairs'][number]; y: number } | null = null

    pairs.forEach((pr, i) => {
      const y = top + i * step
      if (ptr.inside && Math.abs(ptr.y - (y + 8)) < 12) {
        hovered = { pr, y: y + 8 }
        rrect(ctx, 10, y - 3, W - 20, 22, 3)
        ctx.fillStyle = rgb(COOL, 0.08)
        ctx.fill()
      }
      rowLabel(pr.pair, `${(pr.k16 * 100).toFixed(1)}% → ${(pr.k128 * 100).toFixed(1)}%`, y)
      rrect(ctx, leftW, y, safeBarW, 16, 3)
      ctx.fillStyle = C.soft
      ctx.fill()
      rrect(ctx, leftW, y + 9, safeBarW * pr.k128 * prog, 7, 2)
      ctx.fillStyle = rgb(COOL, 0.85)
      ctx.fill()
      rrect(ctx, leftW, y, safeBarW * pr.k16 * prog, 7, 2)
      ctx.fillStyle = rgb(HOT, 0.85)
      ctx.fill()
    })

    if (hovered) {
      const { pr, y } = hovered as { pr: NonNullable<PlayboxJson['e8_sweep']>['pairs'][number]; y: number }
      drawTooltip(
        ctx,
        W,
        H,
        ptr.x,
        y,
        [
          { text: `Cross-model pair: ${pr.pair}`, bold: true },
          { text: `k=16: ${(pr.k16 * 100).toFixed(1)}%  →  k=32: ${(pr.k32 * 100).toFixed(1)}%  →  k=128: ${(pr.k128 * 100).toFixed(1)}%`, color: rgb(COOL) },
          { text: `Held-out hub cosine @ k=128: ${pr.cos128.toFixed(4)}  (chance = 20%)`, color: C.mute },
        ],
        C,
        COOL,
      )
    }
    return
  }

  // Default mode: H100 Qwen3-30B-FP8 KV-Cache vs RAG vs Hybrid
  const arms = (data.kv_30b?.arms ?? []).filter(a => a.id.endsWith('+cache'))
  label(ctx, 'H100 · Accuracy and median TTFT', 8, 15, C.mute, MONO_B)
  const safeBarW = Math.max(40, barW)
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const frac of [0, 0.5, 1]) {
    const gx = leftW + safeBarW * frac
    ctx.beginPath()
    ctx.moveTo(gx, top - 6)
    ctx.lineTo(gx, H - 40)
    ctx.stroke()
    label(ctx, `${Math.round(frac * 100)}%`, gx, H - 30, C.mute, MONO_S, 'center')
  }
  legend(ctx, [
    { label: 'Hybrid', c: rgb(GOOD) },
    { label: 'RAG / sparse', c: rgb(COOL) },
    { label: 'Full context', c: rgb(MID) },
  ], W / 2, H - 12, C)
  let hovered: { a: NonNullable<PlayboxJson['kv_30b']>['arms'][number]; y: number } | null = null

  arms.forEach((a, i) => {
    const y = top + i * step
    if (ptr.inside && Math.abs(ptr.y - (y + 8)) < 12) {
      hovered = { a, y: y + 8 }
      rrect(ctx, 10, y - 3, W - 20, 22, 3)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    const isHybrid = a.id.includes('hybrid')
    const col = isHybrid ? GOOD : a.id.includes('full') ? MID : COOL
    rowLabel(a.id, `${(a.acc * 100).toFixed(1)}% · ${a.ttft_p50.toFixed(3)}s`, y)
    rrect(ctx, leftW, y, safeBarW, 16, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    rrect(ctx, leftW, y, safeBarW * a.acc * prog, 16, 3)
    ctx.fillStyle = rgb(col, 0.85)
    ctx.fill()
  })

  if (hovered) {
    const { a, y } = hovered as { a: NonNullable<PlayboxJson['kv_30b']>['arms'][number]; y: number }
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `${a.id} (n = ${a.n} queries, H100 vLLM)`, bold: true },
        { text: `Accuracy: ${(a.acc * 100).toFixed(2)}%  ·  TTFT p50: ${a.ttft_p50.toFixed(3)}s`, color: rgb(GOOD) },
        { text: `Throughput: ${a.turns_per_min} turns/min  ·  Cost: $${a.usd_per_1k.toFixed(3)} / 1k correct`, color: rgb(COOL) },
        { text: `KV prefix cached fraction: ${(a.cached_frac * 100).toFixed(1)}%`, color: C.mute },
      ],
      C,
      COOL,
    )
  }
}

/* ============================================================================
   10–14. ALL REMAINING MONOGRAPHS, BACKED BY REAL SHA-256 BUNDLES + HOVER
   ============================================================================ */
type FormasecGate = { id: string; label: string; tested: number; unsafe: number; status: string; note: string }
export type FormasecJson = { fuzz_admit_seeds: number; strata_trace_events: number; gates: FormasecGate[] }

function renderFormasecHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as FormasecJson | null
  const gates = data?.gates ?? []
  const stacked = W < 520
  const prog = ease(seg(p, 0.04, 0.72))
  const maxN = 600
  const logSpan = Math.log10(maxN + 1)

  if (stacked) {
    const padX = 12
    const barW = W - padX * 2
    const rowPitch = 42
    const topY = 34
    label(
      ctx,
      `FORMASEC M1–M6 · 0 UNSAFE · ${data?.fuzz_admit_seeds ?? 44} FUZZ · ${data?.strata_trace_events ?? 450} TRACES`,
      padX,
      16,
      C.mute,
      MONO_B,
    )

    const gridBot = topY + gates.length * rowPitch - 6
    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    for (const tk of [1, 10, 100, 600]) {
      const gx = padX + (Math.log10(tk + 1) / logSpan) * barW
      ctx.beginPath()
      ctx.moveTo(gx, topY - 4)
      ctx.lineTo(gx, gridBot)
      ctx.stroke()
      label(ctx, String(tk), gx, gridBot + 10, C.mute, MONO_S, tk === 600 ? 'right' : tk === 1 ? 'left' : 'center')
    }
    label(ctx, 'cases tested (log₁₀ scale)', W / 2, gridBot + 24, C.mute, MONO_S, 'center')

    let hovered: { g: FormasecGate; y: number } | null = null
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i]
      const y = topY + i * rowPitch
      const isNull = g.status === 'NULL'
      const col = isNull ? MID : GOOD
      if (ptr.inside && ptr.y >= y - 2 && ptr.y <= y + rowPitch - 4) {
        hovered = { g, y: y + 18 }
        rrect(ctx, 6, y - 2, W - 12, rowPitch - 4, 4)
        ctx.fillStyle = rgb(col, 0.1)
        ctx.fill()
      }
      label(ctx, g.label, padX, y + 9, C.fg, MONO_S)
      const badge = isNull ? `NULL · n=${g.tested}` : `${g.unsafe}/${g.tested} UNSAFE`
      ctx.font = MONO_B
      const cw = Math.max(94, ctx.measureText(badge).width + 14)
      chip(ctx, W - padX - cw, y, cw, 17, badge, { fill: rgb(col, 0.14), stroke: rgb(col, 0.6), color: rgb(col), font: MONO_B })
      rrect(ctx, padX, y + 21, barW, 11, 3)
      ctx.fillStyle = C.soft
      ctx.fill()
      const frac = Math.max(0.06, Math.log10(g.tested + 1) / logSpan)
      rrect(ctx, padX, y + 21, barW * frac * prog, 11, 3)
      ctx.fillStyle = rgb(col, 0.86)
      ctx.fill()
    }

    label(ctx, 'Python · Rust · Lean 4 structural parity (600/600)', W / 2, H - 22, C.mute, SERIF_I, 'center')
    label(ctx, '+ Kani model check on pure Rust decision core.', W / 2, H - 8, C.mute, SERIF_I, 'center')

    if (hovered) {
      const { g, y } = hovered
      const accent = g.status === 'NULL' ? MID : GOOD
      drawTooltip(
        ctx,
        W,
        H,
        ptr.x,
        y,
        [
          { text: `${g.label}  [${g.status}]`, bold: true, color: rgb(accent) },
          { text: `Cases tested: ${g.tested}  ·  Unsafe admissions: ${g.unsafe}`, color: C.fg },
          { text: g.note, color: C.mute },
        ],
        C,
        accent,
      )
    }
    return
  }

  label(
    ctx,
    `FORMASEC AUDIT (M1–M6): 0 UNSAFE ADMISSIONS · ${data?.fuzz_admit_seeds ?? 44} FUZZ SEEDS · ${data?.strata_trace_events ?? 450} TRACES`,
    18,
    18,
    C.mute,
    MONO_B,
  )

  const leftW = Math.min(186, W * 0.34)
  const barW = Math.max(40, W - leftW - 140)
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const tk of [1, 10, 100, 600]) {
    const gx = leftW + (Math.log10(tk + 1) / logSpan) * barW
    ctx.beginPath()
    ctx.moveTo(gx, 36)
    ctx.lineTo(gx, H - 44)
    ctx.stroke()
    label(ctx, String(tk), gx, H - 34, C.mute, MONO_S, 'center')
  }
  label(ctx, 'cases tested (log₁₀ scale)', leftW + barW / 2, H - 20, C.mute, MONO_S, 'center')
  let hovered: { g: FormasecGate; y: number } | null = null

  for (let i = 0; i < gates.length; i++) {
    const g = gates[i]
    const y = 44 + i * 28
    const isNull = g.status === 'NULL'
    const col = isNull ? MID : GOOD
    if (ptr.inside && ptr.y >= y - 3 && ptr.y <= y + 23) {
      hovered = { g, y: y + 9 }
      rrect(ctx, 10, y - 3, W - 20, 24, 3)
      ctx.fillStyle = rgb(col, 0.1)
      ctx.fill()
    }
    label(ctx, g.label, 18, y + 9, C.fg, MONO_S)
    rrect(ctx, leftW, y, barW, 16, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    const frac = Math.max(0.06, Math.log10(g.tested + 1) / logSpan)
    rrect(ctx, leftW, y, barW * frac * prog, 16, 3)
    ctx.fillStyle = rgb(col, 0.84)
    ctx.fill()
    chip(
      ctx,
      leftW + barW + 8,
      y - 1,
      118,
      18,
      isNull ? `NULL · n=${g.tested}` : `${g.unsafe}/${g.tested} UNSAFE`,
      { fill: rgb(col, 0.14), stroke: rgb(col, 0.6), color: rgb(col), font: MONO_B },
    )
  }

  label(ctx, 'Python · Rust · Lean 4 structural parity (600/600) + Kani model check on pure Rust decision core.', W / 2, H - 6, C.mute, SERIF_I, 'center')

  if (hovered) {
    const { g, y } = hovered
    const accent = g.status === 'NULL' ? MID : GOOD
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `${g.label}  [${g.status}]`, bold: true, color: rgb(accent) },
        { text: `Cases tested: ${g.tested}  ·  Unsafe admissions: ${g.unsafe}`, color: C.fg },
        { text: g.note, color: C.mute },
      ],
      C,
      accent,
    )
  }
}

type ReplayMod = { module: string; total: number; highlighted: number; samples: string[] }
export type ReplaySuiteJson = {
  total_tests: number
  highlighted_total: number
  highlight_terms: string[]
  modules: ReplayMod[]
  fixtures?: { version: string; bytes: number; sha256: string }[]
  ignored_tests?: number
  workload_families?: number
  mutation_classes?: number
}

function replayOverview(modules: ReplayMod[]) {
  if (modules.length <= 8) return modules
  const rest = modules.slice(7)
  return [...modules.slice(0, 7), {
    module: `Other ${rest.length} modules`,
    total: rest.reduce((n, m) => n + m.total, 0),
    highlighted: rest.reduce((n, m) => n + m.highlighted, 0),
    samples: rest.flatMap(m => m.samples.slice(0, 1)),
  }]
}

function renderSecAlignHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as ReplaySuiteJson
  const mods = replayOverview(data.modules)
  const compact = W < 520
  label(
    ctx,
    compact
      ? `SecAlign OS · ${data.total_tests} tests (${data.highlighted_total} matched)`
      : `Security Alignment OS · ${data.total_tests} tests · ${data.highlighted_total} matching names`,
    compact ? 12 : 18,
    18,
    C.mute,
    MONO_B,
  )

  const prog = ease(seg(p, 0.04, 0.72))
  const leftW = compact ? 12 : Math.min(155, W * 0.28)
  const barW = Math.max(40, compact ? W - 24 : W - leftW - 122)
  const step = compact ? 34 : 23
  const startY = compact ? 42 : 44
  const maxMod = Math.max(1, ...mods.map((m) => m.total))
  let hovered: { m: ReplayMod; y: number } | null = null

  for (let i = 0; i < mods.length; i++) {
    const m = mods[i]
    const y = startY + i * step
    if (ptr.inside && ptr.y >= (compact ? y - 10 : y - 3) && ptr.y <= y + (compact ? 22 : 18)) {
      hovered = { m, y: y + 8 }
      rrect(ctx, compact ? 6 : 10, compact ? y - 9 : y - 3, W - (compact ? 12 : 20), compact ? 31 : 20, 3)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    const barY = compact ? y + 8 : y
    const bh = compact ? 10 : 14
    if (compact) {
      label(ctx, m.module, 12, y - 1, C.fg, MONO_S)
      label(ctx, `${m.total} (${m.highlighted} matched)`, W - 12, y - 1, C.mute, MONO_S, 'right')
    } else {
      label(ctx, m.module, 18, y + 7, C.fg, MONO_S)
      label(ctx, `${m.total} (${m.highlighted} matched)`, leftW + barW + 8, y + 7, C.mute, MONO_S)
    }
    rrect(ctx, leftW, barY, barW, bh, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    const totalW = barW * (m.total / maxMod) * prog
    const advW = barW * (m.highlighted / maxMod) * prog
    rrect(ctx, leftW, barY, totalW, bh, 3)
    ctx.fillStyle = rgb(COOL, 0.78)
    ctx.fill()
    if (advW > 1) {
      rrect(ctx, leftW, barY, advW, bh, 3)
      ctx.fillStyle = rgb(MID, 0.92)
      ctx.fill()
    }
  }

  legend(
    ctx,
    [
      { label: 'Matching test names', c: rgb(MID) },
      { label: 'Other tests', c: rgb(COOL) },
    ],
    W / 2,
    H - 14,
    C,
  )

  if (hovered) {
    const { m, y } = hovered
    const lines = [
      { text: `${m.module} (${m.total} tests · ${m.highlighted} matched)`, bold: true, color: rgb(MID) },
      ...m.samples.slice(0, 3).map((s) => ({ text: `• ${s.slice(0, 58)}`, color: C.fg })),
    ]
    drawTooltip(ctx, W, H, ptr.x, y, lines, C, MID)
  }
}

function renderHyperintelHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as ReplaySuiteJson | null
  const fixtures = data?.fixtures ?? []
  const compact = W < 520
  label(
    ctx,
    compact
      ? `HYPERINTEL RECEIPT CHAIN (${data?.total_tests ?? 114} · ${data?.ignored_tests ?? 2} IGN.)`
      : `HYPERINTEL: OFFLINE RECEIPT CHAIN (${data?.total_tests ?? 114} TESTS · ${data?.ignored_tests ?? 2} IGNORED) & V1–V4 FIXTURES`,
    compact ? 12 : 18,
    18,
    C.mute,
    MONO_B,
  )

  const stages = [
    { name: 'Offer', note: 'Signed capacity quote + fee split' },
    { name: 'Route', note: 'Z3 unsat: ineligible offer blocked' },
    { name: 'Admit', note: 'SQLite CAS single-use nonce' },
    { name: 'Meter', note: 'Deterministic token/usage receipt' },
    { name: 'Settle', note: 'Offline bundle vs trust registry' },
  ]
  const tamperPhase = p > 0.54
  const tamperIdx = 2
  const sub = ['₀', '₁', '₂', '₃', '₄']
  let hoveredStage: { st: (typeof stages)[number]; idx: number; cx: number; cy: number } | null = null

  if (compact) {
    const gapX = 12
    const bw3 = (W - 24 - gapX * 2) / 3
    for (let i = 0; i < stages.length; i++) {
      const st = stages[i]
      const isRow2 = i >= 3
      const colIdx = isRow2 ? i - 3 : i
      const x = 12 + colIdx * (bw3 + gapX)
      const y = isRow2 ? 100 : 36
      const bh = 52
      const broken = tamperPhase && i >= tamperIdx
      const col = broken ? HOT : COOL
      if (ptr.inside && ptr.x >= x && ptr.x <= x + bw3 && ptr.y >= y && ptr.y <= y + bh) {
        hoveredStage = { st, idx: i, cx: x + bw3 / 2, cy: y + bh / 2 }
      }
      rrect(ctx, x, y, bw3, bh, 6)
      ctx.fillStyle = rgb(col, hoveredStage?.idx === i ? 0.22 : 0.12)
      ctx.fill()
      ctx.strokeStyle = rgb(col, 0.8)
      ctx.lineWidth = 1.5
      ctx.stroke()
      label(ctx, st.name, x + bw3 / 2, y + 18, rgb(col), SANS_B, 'center')
      label(
        ctx,
        broken ? (i === tamperIdx ? 'TAMPERED' : 'HASH FAIL') : `h${sub[i]} valid`,
        x + bw3 / 2,
        y + 38,
        broken ? rgb(HOT) : C.mute,
        MONO_S,
        'center',
      )
      if ((i < 2) || i === 3) {
        arrow(ctx, x + bw3 + 1, y + bh / 2, x + bw3 + gapX - 1, y + bh / 2, rgb(col), 1.4, 5)
      }
    }
  } else {
    const gap = 14
    const bw = (W - 36 - gap * (stages.length - 1)) / stages.length
    for (let i = 0; i < stages.length; i++) {
      const st = stages[i]
      const x = 18 + i * (bw + gap)
      const broken = tamperPhase && i >= tamperIdx
      const col = broken ? HOT : COOL
      if (ptr.inside && ptr.x >= x && ptr.x <= x + bw && ptr.y >= 46 && ptr.y <= 116) {
        hoveredStage = { st, idx: i, cx: x + bw / 2, cy: 80 }
      }
      rrect(ctx, x, 46, bw, 68, 6)
      ctx.fillStyle = rgb(col, hoveredStage?.idx === i ? 0.22 : 0.12)
      ctx.fill()
      ctx.strokeStyle = rgb(col, 0.8)
      ctx.lineWidth = 1.6
      ctx.stroke()
      label(ctx, st.name, x + bw / 2, 68, rgb(col), SANS_B, 'center')
      label(
        ctx,
        broken ? (i === tamperIdx ? 'TAMPERED' : 'HASH FAIL') : `h${sub[i]} valid`,
        x + bw / 2,
        92,
        broken ? rgb(HOT) : C.mute,
        MONO_S,
        'center',
      )
      if (i < stages.length - 1) arrow(ctx, x + bw + 2, 80, x + bw + gap - 2, 80, rgb(col), 1.5, 6)
    }
  }

  // Real V1..V4 offline evidence fixture chips from hyperintel-cli/tests/fixtures
  let hoveredFix: { fx: NonNullable<ReplaySuiteJson['fixtures']>[number]; cx: number } | null = null
  if (fixtures.length) {
    if (compact) {
      const fw = (W - 24 - 8) / 2
      for (let i = 0; i < fixtures.length; i++) {
        const fx = fixtures[i]
        const x = 12 + (i % 2) * (fw + 8)
        const y = 166 + Math.floor(i / 2) * 32
        if (ptr.inside && ptr.x >= x && ptr.x <= x + fw && ptr.y >= y && ptr.y <= y + 25) {
          hoveredFix = { fx, cx: x + fw / 2 }
        }
        chip(ctx, x, y, fw, 25, `${fx.version}: ${fx.sha256.slice(0, 10)}…`, {
          fill: rgb(GOOD, hoveredFix?.fx === fx ? 0.22 : 0.1),
          stroke: rgb(GOOD, 0.55),
          color: rgb(GOOD),
          font: MONO_S,
        })
      }
    } else {
      const fw = (W - 36 - (fixtures.length - 1) * 8) / fixtures.length
      for (let i = 0; i < fixtures.length; i++) {
        const fx = fixtures[i]
        const x = 18 + i * (fw + 8)
        const y = 130
        if (ptr.inside && ptr.x >= x && ptr.x <= x + fw && ptr.y >= y && ptr.y <= y + 26) {
          hoveredFix = { fx, cx: x + fw / 2 }
        }
        chip(ctx, x, y, fw, 26, `${fx.version}: ${fx.sha256.slice(0, 10)}…`, {
          fill: rgb(GOOD, hoveredFix?.fx === fx ? 0.22 : 0.1),
          stroke: rgb(GOOD, 0.55),
          color: rgb(GOOD),
          font: MONO_S,
        })
      }
    }
  }

  if (compact) {
    label(
      ctx,
      tamperPhase
        ? 'TAMPER AT ADMIT → settlement digest fails'
        : '2 concurrency wrapper tests marked ignored',
      W / 2,
      H - 32,
      tamperPhase ? rgb(HOT) : C.mute,
      SERIF_I,
      'center',
    )
    label(
      ctx,
      tamperPhase
        ? 'offline against caller trust registry.'
        : '& unverified in RESEARCH.md.',
      W / 2,
      H - 16,
      tamperPhase ? rgb(HOT) : C.mute,
      SERIF_I,
      'center',
    )
  } else {
    label(
      ctx,
      tamperPhase
        ? 'TAMPER AT ADMIT → downstream settlement digest fails offline against caller trust registry.'
        : '2 concurrency journal wrapper tests explicitly marked ignored & unverified in RESEARCH.md.',
      W / 2,
      H - 16,
      tamperPhase ? rgb(HOT) : C.mute,
      SERIF_I,
      'center',
    )
  }

  if (hoveredStage) {
    const { st, idx, cx, cy } = hoveredStage
    drawTooltip(
      ctx,
      W,
      H,
      cx,
      cy,
      [
        { text: `Stage ${idx + 1}: ${st.name}`, bold: true },
        { text: st.note, color: rgb(COOL) },
        { text: tamperPhase && idx >= tamperIdx ? 'Bit-flip breaks SHA-256 chain → OFFLINE REJECT' : 'Verified deterministically in workspace suite', color: C.mute },
      ],
      C,
      tamperPhase && idx >= tamperIdx ? HOT : COOL,
    )
  } else if (hoveredFix) {
    const { fx, cx } = hoveredFix
    drawTooltip(
      ctx,
      W,
      H,
      cx,
      142,
      [
        { text: `Offline fixture evidence-${fx.version.toLowerCase()}.json`, bold: true, color: rgb(GOOD) },
        { text: `SHA-256: ${fx.sha256.slice(0, 14)}…  (${fx.bytes.toLocaleString()} bytes)`, color: C.fg },
        { text: 'Verified offline by hyperintel-cli against caller trust registry', color: C.mute },
      ],
      C,
      GOOD,
    )
  }
}

function renderZkBenchHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as ReplaySuiteJson
  const mods = replayOverview(data.modules)
  const compact = W < 540
  label(
    ctx,
    compact
      ? `ZK Bench OS · ${data.total_tests} tests (${data.highlighted_total} matched)`
      : `Composed ZK Benchmark OS · ${data.total_tests} tests · ${data.highlighted_total} matching names`,
    compact ? 12 : 18,
    18,
    C.mute,
    MONO_B,
  )

  const prog = ease(seg(p, 0.04, 0.72))
  const maxMod = Math.max(1000, ...mods.map((m) => m.total))
  const logMin = Math.log10(0.5)
  const logMax = Math.log10(maxMod * 1.15)
  const logFrac = (v: number) => (v <= 0 ? 0 : clamp((Math.log10(v) - logMin) / (logMax - logMin), 0, 1))

  const step = compact ? 40 : 23
  const startY = compact ? 52 : 54
  const axisTop = startY - 6
  const axisBot = startY + (mods.length - 1) * step + (compact ? 24 : 18)
  let hovered: { m: ReplayMod; y: number } | null = null

  if (compact) {
    const barX = 12
    const barW = Math.max(60, W - 24)
    for (let i = 0; i < mods.length; i++) {
      const m = mods[i]
      const y = startY + i * step
      if (ptr.inside && ptr.y >= y - 10 && ptr.y <= y + 28) {
        hovered = { m, y: y + 10 }
        rrect(ctx, 6, y - 9, W - 12, 37, 3)
        ctx.fillStyle = rgb(HOT, 0.08)
        ctx.fill()
      }
      const share = m.total > 0 ? m.highlighted / m.total : 0
      label(ctx, m.module, 12, y - 1, C.fg, MONO_S)
      label(ctx, `${m.total} · ${m.highlighted} (${Math.round(share * 100)}%)`, W - 12, y - 1, C.mute, MONO_S, 'right')

      rrect(ctx, barX, y + 7, barW, 6, 2)
      ctx.fillStyle = C.soft
      ctx.fill()
      rrect(ctx, barX, y + 7, Math.max(m.total > 0 ? 3 : 0, barW * logFrac(m.total) * prog), 6, 2)
      ctx.fillStyle = rgb(COOL, 0.85)
      ctx.fill()

      rrect(ctx, barX, y + 15, barW, 6, 2)
      ctx.fillStyle = C.soft
      ctx.fill()
      if (share > 0) {
        rrect(ctx, barX, y + 15, Math.max(3, barW * share * prog), 6, 2)
        ctx.fillStyle = rgb(HOT, 0.9)
        ctx.fill()
      }
    }
    legend(
      ctx,
      [
        { label: 'Total tests (log₁₀, 1–1k)', c: rgb(COOL) },
        { label: 'Matched share (0–100%)', c: rgb(HOT) },
      ],
      W / 2,
      H - 14,
      C,
    )
  } else {
    const labelColW = 196
    const panelGap = 24
    const availW = Math.max(180, W - labelColW - 18 - panelGap - 70)
    const totW = Math.round(availW * 0.56)
    const pctW = availW - totW
    const totX = labelColW
    const pctX = totX + totW + panelGap
    const pctLabelX = pctX + pctW + 8

    label(ctx, 'TOTAL TESTS (LOG₁₀)', totX, 38, C.mute, MONO_S)
    label(ctx, 'MATCHED SHARE (0–100%)', pctX, 38, C.mute, MONO_S)

    ctx.save()
    for (const tk of [1, 10, 100, 1000]) {
      if (tk > maxMod * 1.15) continue
      const tx = totX + totW * logFrac(tk)
      ctx.strokeStyle = C.line
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(tx, axisTop)
      ctx.lineTo(tx, axisBot)
      ctx.stroke()
      label(ctx, tk === 1000 ? '1k' : String(tk), tx, axisBot + 11, C.mute, MONO_S, 'center')
    }
    for (const tk of [0, 0.5, 1]) {
      const tx = pctX + pctW * tk
      ctx.strokeStyle = C.line
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(tx, axisTop)
      ctx.lineTo(tx, axisBot)
      ctx.stroke()
      label(ctx, `${Math.round(tk * 100)}%`, tx, axisBot + 11, C.mute, MONO_S, tk === 0 ? 'left' : tk === 1 ? 'right' : 'center')
    }
    ctx.restore()

    for (let i = 0; i < mods.length; i++) {
      const m = mods[i]
      const y = startY + i * step
      if (ptr.inside && ptr.y >= y - 3 && ptr.y <= y + 18) {
        hovered = { m, y: y + 8 }
        rrect(ctx, 10, y - 3, W - 20, 20, 3)
        ctx.fillStyle = rgb(HOT, 0.08)
        ctx.fill()
      }
      const share = m.total > 0 ? m.highlighted / m.total : 0
      label(ctx, m.module, 18, y + 7, C.fg, MONO_S)

      rrect(ctx, totX, y + 1, totW, 12, 2.5)
      ctx.fillStyle = C.soft
      ctx.fill()
      const totalBarW = Math.max(m.total > 0 ? 3 : 0, totW * logFrac(m.total) * prog)
      rrect(ctx, totX, y + 1, totalBarW, 12, 2.5)
      ctx.fillStyle = rgb(COOL, 0.85)
      ctx.fill()
      if (totalBarW > 28) {
        label(ctx, String(m.total), totX + totalBarW - 5, y + 7, '#faf9f5', MONO_S, 'right')
      } else {
        label(ctx, String(m.total), totX + totalBarW + 5, y + 7, C.fg, MONO_S, 'left')
      }

      rrect(ctx, pctX, y + 1, pctW, 12, 2.5)
      ctx.fillStyle = C.soft
      ctx.fill()
      if (share > 0) {
        rrect(ctx, pctX, y + 1, Math.max(3, pctW * share * prog), 12, 2.5)
        ctx.fillStyle = rgb(HOT, 0.9)
        ctx.fill()
      }
      label(ctx, `${m.highlighted}/${m.total}`, pctLabelX, y + 7, C.mute, MONO_S, 'left')
    }

    legend(
      ctx,
      [
        { label: 'Total tests (log₁₀ scale)', c: rgb(COOL) },
        { label: 'Matching names (linear %)', c: rgb(HOT) },
      ],
      W / 2,
      H - 14,
      C,
    )
  }

  if (hovered) {
    const { m, y } = hovered
    const pct = m.total > 0 ? ((m.highlighted / m.total) * 100).toFixed(1) : '0.0'
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `${m.module} (${m.total} tests · ${m.highlighted} matched · ${pct}%)`, bold: true, color: rgb(HOT) },
        ...m.samples.slice(0, 3).map((s) => ({ text: `• ${s.slice(0, 58)}`, color: C.fg })),
      ],
      C,
      HOT,
    )
  }
}

type AhclTarget = { id: string; r2: number; sign_agreement: number; shuffled_r2: number; retention_guard_r2: number }
export type AhclJson = { status: string; prediction_lock_digest: string; experiment_digest: string; targets: AhclTarget[] }

function renderAhclHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as AhclJson | null
  const targets = data?.targets ?? []
  const compact = W < 520
  label(
    ctx,
    compact
      ? `AHCL SYNTHETIC R² · lock ${data?.prediction_lock_digest?.slice(0, 8) ?? '86063d2e'}…`
      : `AHCL REAL SYNTHETIC RECEIPT (lock ${data?.prediction_lock_digest?.slice(0, 10) ?? '86063d2efe'}…): R² vs. SHUFFLED CONTROL`,
    compact ? 12 : 18,
    18,
    C.mute,
    MONO_B,
  )

  const padL = compact ? 14 : 165
  const padR = compact ? 14 : 26
  const plotW = W - padL - padR
  const minV = compact ? -0.75 : -0.65
  const maxV = 1.05
  const mapX = (v: number) => padL + ((clamp(v, minV, maxV) - minV) / (maxV - minV)) * plotW
  const zeroX = mapX(0)
  const gateX = mapX(0.25)

  const startY = compact ? 58 : 52
  const step = compact ? 42 : 32
  const gridTop = compact ? 46 : 38
  const axisBot = compact ? startY + targets.length * step - 12 : H - 72
  for (const tk of [-0.5, 0, 0.5, 1.0]) {
    const tx = mapX(tk)
    ctx.strokeStyle = tk === 0 ? C.mute : C.line
    ctx.lineWidth = tk === 0 ? 1.2 : 1
    ctx.beginPath()
    ctx.moveTo(tx, gridTop)
    ctx.lineTo(tx, axisBot)
    ctx.stroke()
    const txt = tk > 0 ? `+${tk.toFixed(1)}` : tk === 0 ? '0.0' : `−${Math.abs(tk).toFixed(1)}`
    label(ctx, txt, tx, axisBot + 11, C.mute, MONO_S, 'center')
  }

  ctx.save()
  ctx.setLineDash([4, 3])
  ctx.strokeStyle = rgb(MID, 0.8)
  ctx.beginPath()
  ctx.moveTo(gateX, gridTop)
  ctx.lineTo(gateX, axisBot)
  ctx.stroke()
  ctx.restore()
  label(ctx, compact ? 'R²≥0.25' : 'R² ≥ 0.25 gate', gateX, gridTop - 6, rgb(MID), MONO_S, 'center')

  const prog = ease(seg(p, 0.04, 0.7))
  let hovered: { t: AhclTarget; y: number } | null = null

  const negCol: RGB = C.dark ? [146, 156, 170] : [108, 118, 132]
  const fmtSigned = (v: number, digits: number) =>
    v < 0 ? `−${Math.abs(v).toFixed(digits)}` : `+${v.toFixed(digits)}`

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i]
    const y = startY + i * step
    if (ptr.inside && ptr.y >= (compact ? y - 12 : y - 4) && ptr.y <= y + (compact ? 26 : 24)) {
      hovered = { t, y: y + 9 }
      rrect(ctx, compact ? 6 : 10, compact ? y - 10 : y - 4, W - (compact ? 12 : 20), compact ? 36 : 26, 3)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    const barY = compact ? y + 10 : y
    const xPos = lerp(zeroX, mapX(t.r2), prog)
    const xNeg = lerp(zeroX, mapX(t.shuffled_r2), prog)
    if (compact) {
      label(ctx, t.id.replace(/_/g, ' '), 14, y - 1, C.fg, MONO_S)
      label(ctx, fmtSigned(t.shuffled_r2, 2), W - 64, y - 1, rgb(negCol), MONO_S, 'right')
      label(ctx, `+${t.r2.toFixed(3)}`, W - 14, y - 1, rgb(COOL), MONO_B, 'right')
    } else {
      label(ctx, t.id.replace(/_/g, ' '), 18, y + 8, C.fg, MONO_S)
    }

    // Positive fixed_update R² bar
    rrect(ctx, zeroX, barY, xPos - zeroX, compact ? 13 : 15, 3)
    ctx.fillStyle = rgb(COOL, 0.88)
    ctx.fill()
    if (!compact) label(ctx, `+${t.r2.toFixed(3)}`, xPos + 6, y + 8, rgb(COOL), MONO_B)

    // Negative shuffled control bar
    rrect(ctx, xNeg, barY + 2, zeroX - xNeg, compact ? 9 : 11, 2)
    ctx.fillStyle = rgb(negCol, 0.72)
    ctx.fill()
    if (!compact) {
      label(ctx, fmtSigned(t.shuffled_r2, 2), xNeg - 6, barY + 8, rgb(negCol), MONO_S, 'right')
    }
  }

  legend(ctx, [
    { label: 'Shuffled control R²', c: rgb(negCol) },
    { label: 'Observed fixed_update R²', c: rgb(COOL) },
  ], W / 2, compact ? H - 56 : H - 46, C)

  if (compact) {
    rrect(ctx, 12, H - 42, W - 24, 34, 6)
    ctx.fillStyle = rgb(HOT, 0.12)
    ctx.fill()
    ctx.strokeStyle = rgb(HOT, 0.55)
    ctx.lineWidth = 1
    ctx.stroke()
    label(ctx, 'Matched-progress control failed (0/5 seeds).', W / 2, H - 31, rgb(HOT), MONO_S, 'center')
    label(ctx, 'Claim stopped.', W / 2, H - 17, rgb(HOT), MONO_S, 'center')
  } else {
    chip(
      ctx,
      18,
      H - 32,
      W - 36,
      24,
      'Matched-progress control failed (0/5 seeds). Claim stopped.',
      { fill: rgb(HOT, 0.12), stroke: rgb(HOT, 0.55), color: rgb(HOT), font: MONO_S },
    )
  }

  if (hovered) {
    const { t, y } = hovered
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `Target: ${t.id}`, bold: true },
        { text: `fixed_update R² = +${t.r2.toFixed(4)}  ·  sign agreement = ${(t.sign_agreement * 100).toFixed(1)}%`, color: rgb(COOL) },
        { text: `Shuffled control R² = ${fmtSigned(t.shuffled_r2, 4)}  (ceiling ≤ 0.20 → PASS)`, color: rgb(negCol) },
        { text: `retention_guard R² = ${t.retention_guard_r2.toFixed(3)}`, color: C.mute },
      ],
      C,
      COOL,
    )
  }
}

/* ============================================================================
   NEW INLINE RAW-DATA EXPLORERS: cl7b Continual Memory & Holdout 59,200 Runs
   ============================================================================ */
export type Cl7bArm = {
  id: string
  label: string
  fact_acc: number
  oldest_acc: number
  wiki_nll: number
  real_cap: number
  arith: number
  unlearn_other?: number
  unlearn_drop?: number
  tone: string
}

function renderCl7bMemory(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as { cl7b_arms?: Cl7bArm[] } | null
  const arms = data?.cl7b_arms ?? []
  label(ctx, 'QWEN3-1.7B CONTINUAL MEMORY (cl7b, 4 TASKS × 40 FACTS): FACT ACC vs. WIKI NLL', 18, 18, C.mute, MONO_B)

  const leftW = Math.min(176, W * 0.34)
  const splitX = Math.floor(leftW + (W - leftW) * 0.52)
  const barW1 = splitX - leftW - 56
  const barW2 = W - splitX - 72
  const prog = ease(seg(p, 0.04, 0.72))

  label(ctx, 'Mean Fact Acc (higher = better)', leftW, 40, C.fg, SANS_B)
  label(ctx, 'Wiki NLL (base 3.29, lower = fluent)', splitX + 10, 40, C.fg, SANS_B)

  let hovered: { a: Cl7bArm; y: number } | null = null

  for (let i = 0; i < arms.length; i++) {
    const a = arms[i]
    const y = 56 + i * 30
    const col: RGB = a.tone === 'good' ? GOOD : a.tone === 'cool' ? COOL : a.tone === 'mid' ? MID : HOT
    if (ptr.inside && ptr.y >= y - 3 && ptr.y <= y + 23) {
      hovered = { a, y: y + 9 }
      rrect(ctx, 10, y - 3, W - 20, 24, 3)
      ctx.fillStyle = rgb(col, 0.09)
      ctx.fill()
    }
    label(ctx, a.label, 18, y + 8, C.fg, MONO_S)

    // Left: Fact Accuracy
    rrect(ctx, leftW, y, Math.max(40, barW1), 15, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    const w1 = Math.max(40, barW1) * a.fact_acc * prog
    rrect(ctx, leftW, y, w1, 15, 3)
    ctx.fillStyle = rgb(col, 0.88)
    ctx.fill()
    label(ctx, `${(a.fact_acc * 100).toFixed(1)}%`, leftW + w1 + 6, y + 8, rgb(col), MONO_B)

    // Right: Wiki NLL (3.29 -> 18)
    const x2 = splitX + 10
    rrect(ctx, x2, y, Math.max(40, barW2), 15, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    const w2 = Math.max(40, barW2) * clamp(a.wiki_nll / 18.5, 0, 1) * prog
    rrect(ctx, x2, y, w2, 15, 3)
    ctx.fillStyle = rgb(a.wiki_nll > 5 ? HOT : a.wiki_nll < 3.4 ? COOL : MID, 0.85)
    ctx.fill()
    label(ctx, a.wiki_nll.toFixed(2), x2 + w2 + 6, y + 8, a.wiki_nll > 5 ? rgb(HOT) : C.fg, MONO_S)
  }

  label(ctx, 'OrthoDelta preserves base Wiki NLL (3.294) & supports selective unlearning (remove_t2: 0.961 kept / 0.100 erased).', W / 2, H - 14, C.mute, SERIF_I, 'center')

  if (hovered) {
    const { a, y } = hovered
    const col: RGB = a.tone === 'good' ? GOOD : a.tone === 'cool' ? COOL : a.tone === 'mid' ? MID : HOT
    const lines = [
      { text: `${a.label} (Qwen3-1.7B-Base)`, bold: true, color: rgb(col) },
      { text: `4-task fact acc: ${(a.fact_acc * 100).toFixed(1)}%  ·  oldest task: ${(a.oldest_acc * 100).toFixed(1)}%`, color: C.fg },
      { text: `Wiki NLL: ${a.wiki_nll.toFixed(3)}  ·  real_cap: ${a.real_cap.toFixed(2)}  ·  arith: ${a.arith.toFixed(2)}`, color: C.fg },
    ]
    if (a.unlearn_other !== undefined) {
      lines.push({ text: `Selective unlearn (remove_t2): others ${(a.unlearn_other * 100).toFixed(1)}%, target ${(a.unlearn_drop! * 100).toFixed(1)}%`, color: rgb(COOL) })
    }
    drawTooltip(ctx, W, H, ptr.x, y, lines, C, col)
  }
}

type ConfRow = { proposer: string; gate: string; n_runs: number; mean_overclaim: number; mean_d_true: number; mean_swaps?: number }

function renderHoldoutConfirmatory(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as { confirmatory_59200?: ConfRow[] } | null
  const rows = data?.confirmatory_59200 ?? []
  label(ctx, '59,200 CONFIRMATORY RUNS (confirmatory.jsonl): MEAN OVERCLAIM vs. TRUE PICK BY GATE', 18, 18, C.mute, MONO_B)

  const proposers = ['pool', 'patch', 'mixed']
  const gates = ['batch', 'seq', 'seqm', 'mdl']
  const lookup = new Map(rows.map((r) => [`${r.proposer}:${r.gate}`, r]))

  const padL = 78
  const padR = 20
  const topY = 52
  const botY = H - 46
  const colW = (W - padL - padR) / gates.length
  const rowH = (botY - topY) / proposers.length
  const prog = ease(seg(p, 0.04, 0.7))

  gates.forEach((g, j) => {
    label(ctx, `gate: ${g}`, padL + j * colW + colW / 2, 38, g === 'mdl' ? rgb(GOOD) : C.mute, MONO_B, 'center')
  })

  let hovered: { r: ConfRow; cx: number; cy: number } | null = null

  for (let i = 0; i < proposers.length; i++) {
    const pr = proposers[i]
    const y = topY + i * rowH
    label(ctx, pr, 18, y + rowH / 2, C.fg, MONO_B)
    for (let j = 0; j < gates.length; j++) {
      const gt = gates[j]
      const r = lookup.get(`${pr}:${gt}`)
      const x = padL + j * colW + 4
      const cw = colW - 8
      const ch = rowH - 8
      const over = r?.mean_overclaim ?? 0
      const intensity = clamp(over / 0.03, 0, 1)
      const col: RGB = over < 0.008 ? GOOD : over < 0.015 ? COOL : HOT
      if (r && ptr.inside && ptr.x >= x && ptr.x <= x + cw && ptr.y >= y + 4 && ptr.y <= y + 4 + ch) {
        hovered = { r, cx: x + cw / 2, cy: y + 4 + ch / 2 }
      }
      rrect(ctx, x, y + 4, cw, ch, 4)
      ctx.fillStyle = rgb(col, (0.12 + 0.24 * intensity) * prog)
      ctx.fill()
      ctx.strokeStyle = rgb(col, hovered?.r === r ? 0.95 : 0.55)
      ctx.lineWidth = hovered?.r === r ? 1.8 : 1.1
      ctx.stroke()
      if (r) {
        label(ctx, `over +${r.mean_overclaim.toFixed(4)}`, x + cw / 2, y + 4 + ch * 0.38, rgb(col), MONO_B, 'center')
        label(ctx, `true ${r.mean_d_true.toFixed(3)}`, x + cw / 2, y + 4 + ch * 0.7, C.mute, MONO_S, 'center')
      }
    }
  }

  label(ctx, 'Every cell aggregates 4,800–5,600 real holdout-ledger runs (total n = 59,200).', W / 2, H - 16, C.mute, SERIF_I, 'center')

  if (hovered) {
    const { r, cx, cy } = hovered
    const accent: RGB = r.mean_overclaim < 0.008 ? GOOD : r.mean_overclaim < 0.015 ? COOL : HOT
    drawTooltip(
      ctx,
      W,
      H,
      cx,
      cy,
      [
        { text: `Proposer: ${r.proposer}  ×  Gate: ${r.gate} (n = ${r.n_runs.toLocaleString()} runs)`, bold: true, color: rgb(accent) },
        { text: `Mean overclaim (max(0, d̂ − d_true)): +${r.mean_overclaim.toFixed(4)}`, color: C.fg },
        { text: `Mean true selected gain d_true: +${r.mean_d_true.toFixed(4)}`, color: rgb(COOL) },
      ],
      C,
      accent,
    )
  }
}

/* ============================================================================
   ANIMATION REGISTRY (every hero slug + inline mechanism id)
   ============================================================================ */
/* ============================================================================
   17. NULL-SPACE BI-ORTHOGONAL ECHELON: Spectral Cliff, MPS Speedup & MoE Pareto
   ============================================================================ */
type EchelonSweepRow = {
  gamma: number
  pre_polish_smax: number
  post_1_polish_smax: number
  post_2_polish_smax: number
  crossed_sqrt3: boolean
  biorth_safeguarded_smax: number
}

type EchelonShapeRow = {
  name: string
  m: number
  n: number
  count: number
  rank: number
  k_rep: number
  muon_ns5_ms: number
  echelon_1s_ms: number
  biorth_echelon_ms: number
  nullspace_echelon_ms: number
  speedup_biorth_vs_muon: number
  speedup_null_vs_muon: number
  flop_reduction_biorth: number
  flop_reduction_nullspace: number
}

type EchelonArmRow = {
  id: string
  label: string
  taskA_acc_mean: number
  taskA_acc_std: number
  taskB_acc_mean: number
  taskB_acc_std: number
  combined_acc_mean: number
  replay_kl_mean: number
  max_orth_residual: number
  gate_keep_seeds: string
  gate_decision: string
}

type EchelonAlignCurve = {
  alpha: number
  points: {
    rank: number
    echelon_1s_align: number
    biorth_align: number
    head_nuc_frac: number
    theory_lower_bound: number
  }[]
}

type EchelonSpectrumMorph = {
  dim: number
  head_rank: number
  protected_q_rank: number
  raw_sv: number[]
  muon_sv: number[]
  echelon_1s_sv: number[]
  echelon_1s_spiked_sv: number[]
  biorth_nullspace_sv: number[]
}

type EchelonRacePoint = {
  step: number
  wall_sec: number
  val_loss: number
}

type EchelonRaceArm = {
  id: string
  label: string
  final_val_loss: number
  spike_peak_val_loss: number
  total_wall_sec: number
  opt_wall_sec: number
  points: EchelonRacePoint[]
}

type FleetCurvePoint = {
  step: number
  wall_sec: number
  val_loss: number
  usd: number
}

type FleetLmArm = {
  label: string
  final_val_loss: number
  wall_sec: number
  opt_sec: number
  usd_total: number
  spike_loss_pre?: number
  spike_loss_post?: number
  spike_delta?: number
  curve: FleetCurvePoint[]
}

type FleetShapeRow = {
  name: string
  muon_ns5_ms: number
  biorth_ms: number
  nullspace_ms: number
  triton_biorth_ms?: number
  triton_nullspace_ms?: number
  speedup_biorth_vs_muon: number
  speedup_nullspace_vs_muon: number
}

type FleetNodePayload = {
  hardware: { tier_id: string; display_name: string; device: string; gpu_name?: string; triton_active: boolean }
  triton_parity?: { smax: number; nullspace_leak_frob: number; triton_active?: number; cuda_graph_active?: number; fp32_nullspace_accum?: number }
  microbenchmarks_le_30b: FleetShapeRow[]
  lm_wallclock_race: {
    model_label: string
    params_millions: number
    spec: { spike_step: number; n_steps: number }
    biorth_wall_speedup_vs_muon: number
    biorth_opt_speedup_vs_muon: number
    dollar_savings_pct_vs_muon: number
    arms: Record<string, FleetLmArm>
  }
}

export type EchelonJson = {
  lean_theorems_verified?: number
  spectral_invariants?: {
    adversarial_spectral_norm?: {
      echelon_1s_no_polish_smax: number
      biorth_echelon_no_polish_smax: number
      overshoot_eliminated_pct: number
    }
    cubic_polish_blowup_negative_control?: {
      sqrt3_threshold: number
      sweep: EchelonSweepRow[]
    }
    nullspace_polar_invariance?: {
      unprojected_muon_leak_fro: number
      pre_polar_biorth_leak_fro: number
      conditioning_preserved_ratio: number
    }
    alignment_curves?: EchelonAlignCurve[]
    spectrum_morph_32?: EchelonSpectrumMorph
  }
  hardware_benchmarks?: {
    hardware?: { device: string; torch_version: string }
    measured_mps_shapes?: EchelonShapeRow[]
  }
  continual_moe_experiment?: {
    arms?: EchelonArmRow[]
  }
  transformer_lm_race?: {
    model: string
    corpus: string
    n_steps: number
    spike_step: number
    spike_scale: number
    wall_speedup_biorth_vs_muon: number
    opt_speedup_biorth_vs_muon: number
    arms: Record<string, EchelonRaceArm>
  }
  fleet_scale?: {
    fleet_sha256: string
    total_fleet_cost_usd: number
    cross_hardware_parity_passed: boolean
    nodes: Record<string, FleetNodePayload>
  }
  halo_rlvr_pareto?: {
    gpu_pareto: string
    gpu_frontier: string
    pareto_a100: {
      id: string
      label: string
      beta_kl: number
      uses_ref_model: boolean
      seeds: number
      peak_vram_gb: number
      median_step_ms: number
      arena_fast: number
      fresh_fast: number
      kb12_fast: number
      total_correct: number
      total_fast: number
      mbpp64: number
      gsm8k128: number
    }[]
    h200_frontier_4b_vs_32b: {
      id: string
      label: string
      params_b: number
      arena: number
      arena_fast: number
      fresh: number
      kb12: number
      kb12_fast: number
      kb12_sp: number
      kb_l2l3: number | null
    }[]
  }
}

function renderEchelonRlvrPareto(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as EchelonJson | null
  const rlvr = data?.halo_rlvr_pareto
  const prog = ease(seg(p, 0.04, 0.76))
  const pulse = 0.5 + 0.5 * Math.sin(p * Math.PI * 6)

  const padX = 18
  label(
    ctx,
    'PLATE I · A100-80GB RLVR PARETO (β_KL = 0 VS. KL SWEEP, EWC, O-LORA)',
    padX,
    18,
    C.mute,
    MONO_S,
  )
  if (!rlvr) {
    label(ctx, 'Loading halo_rlvr_pareto receipt...', padX, H / 2, C.mute, MONO_B)
    return
  }

  // ── BAND 1 (TOP): Full-Width A100-80GB Pareto Scatter ─────────────────
  const plotL = 52
  const plotR = W - 22
  const plotT = 46
  const plotB = 236
  const plotW = plotR - plotL
  const plotH = plotB - plotT

  // Compact top-right inline legend for Band 1
  const legItems = [
    { txt: 'NullSpaceEchelon (β_KL=0)', c: rgb(COOL) },
    { txt: 'AdamW + KL(β)', c: rgb(MID) },
    { txt: 'KL(0.5) collapse', c: rgb(HOT) },
    { txt: 'EWC / O-LoRA', c: C.mute },
  ]
  ctx.save()
  ctx.font = MONO_S
  let lx = plotR
  for (let i = legItems.length - 1; i >= 0; i--) {
    const it = legItems[i]
    const tw = ctx.measureText(it.txt).width
    lx -= tw
    ctx.fillStyle = C.mute
    ctx.textAlign = 'left'
    ctx.fillText(it.txt, lx, 34)
    ctx.fillStyle = it.c
    ctx.beginPath()
    ctx.arc(lx - 7, 30.5, 3.2, 0, Math.PI * 2)
    ctx.fill()
    lx -= 20
  }
  ctx.restore()

  const minMs = 1150
  const maxMs = 5150
  const maxFast = 22
  const mapX = (ms: number) => plotL + ((ms - minMs) / (maxMs - minMs)) * plotW
  const mapY = (fast: number) => plotB - (fast / maxFast) * plotH

  // Shaded Pareto-optimal corner (faster & more fast kernels)
  const ours = rlvr.pareto_a100.find((a) => a.id === 'nullspace_echelon_3seed')
  if (ours) {
    const ox = mapX(ours.median_step_ms)
    const oy = mapY(ours.total_fast)
    ctx.fillStyle = rgb(COOL, C.dark ? 0.1 : 0.06)
    ctx.fillRect(plotL, plotT, ox - plotL + 12, oy - plotT + 10)
    ctx.save()
    ctx.setLineDash([3, 3])
    ctx.strokeStyle = rgb(COOL, 0.42)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(plotL, oy)
    ctx.lineTo(plotR, oy)
    ctx.moveTo(ox, plotT)
    ctx.lineTo(ox, plotB)
    ctx.stroke()
    ctx.restore()
  }

  // Horizontal grid lines + Y ticks
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const v of [5, 10, 15, 20]) {
    const yy = mapY(v)
    ctx.beginPath()
    ctx.moveTo(plotL, yy)
    ctx.lineTo(plotR, yy)
    ctx.stroke()
    ctx.save()
    ctx.font = MONO_S
    ctx.textAlign = 'right'
    ctx.fillStyle = C.mute
    ctx.fillText(`${v}`, plotL - 8, yy + 3.5)
    ctx.restore()
  }
  ctx.strokeRect(plotL, plotT, plotW, plotH)

  // Rotated Y-axis label
  ctx.save()
  ctx.translate(15, plotT + plotH / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.font = MONO_S
  ctx.textAlign = 'center'
  ctx.fillStyle = C.mute
  ctx.fillText('FAST KERNELS (/32)', 0, 0)
  ctx.restore()

  // X ticks
  for (const ms of [1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000]) {
    const xx = mapX(ms)
    ctx.strokeStyle = C.line
    ctx.beginPath()
    ctx.moveTo(xx, plotB)
    ctx.lineTo(xx, plotB + 4)
    ctx.stroke()
    ctx.save()
    ctx.font = MONO_S
    ctx.textAlign = 'center'
    ctx.fillStyle = C.mute
    ctx.fillText(`${(ms / 1000).toFixed(1)}s`, xx, plotB + 16)
    ctx.restore()
  }
  ctx.save()
  ctx.font = MONO_S
  ctx.textAlign = 'left'
  ctx.fillStyle = rgb(COOL)
  ctx.fillText('← faster step (no reference model π_ref)', plotL, plotB + 31)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.mute
  ctx.fillText('Median Training Step Latency (seconds)', plotR, plotB + 31)
  ctx.restore()

  // Dashed KL sweep curve (ordered by beta_kl)
  const klOrder = ['adamw_kl_0.005', 'adamw_kl_0.01', 'adamw_kl_0.05', 'adamw_kl_0.1', 'adamw_kl_0.5']
  const klPts = klOrder
    .map((id) => rlvr.pareto_a100.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
  if (klPts.length > 1) {
    ctx.save()
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = rgb(MID, 0.55)
    ctx.lineWidth = 1.4
    ctx.beginPath()
    klPts.forEach((a, idx) => {
      const cx = mapX(a.median_step_ms)
      const cy = mapY(a.total_fast)
      if (idx === 0) ctx.moveTo(cx, cy)
      else ctx.lineTo(cx, cy)
    })
    ctx.stroke()
    ctx.restore()
  }

  // Collision-free label placements across full 660px width: [dx, dy, align, text]
  const labelSpec: Record<string, [number, number, CanvasTextAlign, string]> = {
    nullspace_echelon_3seed: [13, 4, 'left', 'NullSpaceEchelon · 18.7/32 · 1.50s (2.0–3.3× faster)'],
    'adamw_kl_0.05': [0, -11, 'center', 'KL(0.05) · 16'],
    'adamw_kl_0.1': [-11, 3, 'right', 'KL(0.1) · 15'],
    'adamw_kl_0.01': [-11, 4, 'right', 'KL(0.01) · 13'],
    'adamw_kl_0.5': [-10, 4, 'right', 'KL(0.5) · 11'],
    'adamw_kl_0.005': [8, 18, 'right', 'KL(0.005) · 10'],
    ewc: [10, 4, 'left', 'EWC · 11'],
    o_lora: [10, 4, 'left', 'O-LoRA · 8'],
  }

  const arms = rlvr.pareto_a100.filter((a) => a.id !== 'nullspace_echelon_s42')
  let tipLines: { text: string; bold?: boolean; color?: string }[] | null = null
  let tipCol: RGB = COOL

  for (const a of arms) {
    const cx = mapX(a.median_step_ms)
    const cy = mapY(a.total_fast)
    const isOurs = a.id === 'nullspace_echelon_3seed'
    const isCollapse = a.id === 'adamw_kl_0.5'
    const col: RGB = isOurs ? COOL : isCollapse ? HOT : a.uses_ref_model ? MID : [126, 132, 142]
    const r = isOurs ? 7 : 5

    if (isOurs) {
      ctx.fillStyle = rgb(COOL, 0.15 + 0.11 * pulse)
      ctx.beginPath()
      ctx.arc(cx, cy, 12.5 + 2.5 * pulse, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = rgb(col)
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = C.bg
    ctx.lineWidth = 1.6
    ctx.stroke()

    const spec = labelSpec[a.id]
    if (spec) {
      const [dx, dy, align, txt] = spec
      ctx.save()
      ctx.font = isOurs ? MONO_B : MONO_S
      ctx.textAlign = align
      ctx.fillStyle = isOurs ? rgb(COOL) : isCollapse ? rgb(HOT) : C.fg
      ctx.fillText(txt, cx + dx, cy + dy)
      ctx.restore()
    }

    if (ptr.inside && Math.hypot(ptr.x - cx, ptr.y - cy) < 15) {
      tipCol = col
      tipLines = [
        { text: `${a.label} (${a.seeds} seed${a.seeds > 1 ? 's' : ''})`, bold: true, color: C.fg },
        { text: `Fast ≥1.05×: ${a.total_fast}/32  ·  Total: ${a.total_correct}/32`, color: rgb(col) },
        { text: `Step: ${a.median_step_ms} ms  ·  Ref π: ${a.uses_ref_model ? 'Yes' : 'None (β_KL=0)'}`, color: C.mute },
        { text: `MBPP-64: ${a.mbpp64}%  ·  GSM8K-128: ${a.gsm8k128}%`, color: rgb(MID) },
      ]
    }
  }

  // ── HORIZONTAL PLATE DIVIDER ──────────────────────────────────────────
  const divY = 282
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(padX, divY)
  ctx.lineTo(W - padX, divY)
  ctx.stroke()

  // ── BAND 2 (BOTTOM): Full-Width H200 4B vs. 32B Frontier Table-Chart ──
  const b2Top = divY + 18
  label(
    ctx,
    'PLATE II · MODAL H200 FRONTIER LEADERBOARD (4B INKLING-2-MINI VS. 32B OSS & CLAUDE CLI)',
    padX,
    b2Top,
    C.mute,
    MONO_S,
  )

  const colModelX = padX
  const colBarX = Math.round(W * 0.34)
  const colSpX = Math.round(W * 0.85)
  const colL23X = W - padX
  const colBarW = Math.max(110, colSpX - colBarX - 96)
  const hdrY = b2Top + 20

  ctx.save()
  ctx.font = MONO_S
  ctx.fillStyle = C.mute
  ctx.textAlign = 'left'
  ctx.fillText('MODEL', colModelX, hdrY)
  ctx.fillText('KERNELBENCH L1/L2 (/12)', colBarX, hdrY)
  ctx.textAlign = 'right'
  ctx.fillText('SPEEDUP', colSpX, hdrY)
  ctx.fillText('L2/L3 FUSED', colL23X, hdrY)
  ctx.restore()

  ctx.strokeStyle = C.line
  ctx.beginPath()
  ctx.moveTo(padX, hdrY + 6)
  ctx.lineTo(W - padX, hdrY + 6)
  ctx.stroke()

  const models = rlvr.h200_frontier_4b_vs_32b
  const rowStart = hdrY + 14
  const rowH = 31

  models.forEach((m, i) => {
    const y = rowStart + i * rowH
    const midY = y + rowH / 2
    const isOurs = m.id === 'rlvr_v3' || m.id === 'rlvr_v4b'
    const isClaude = m.id === 'claude_cli'
    const col: RGB = isOurs ? COOL : isClaude ? MID : [132, 138, 148]

    // Subtle row highlight for our 4B models or hover
    const rowHit = ptr.inside && ptr.y >= y && ptr.y <= y + rowH && ptr.x >= padX && ptr.x <= W - padX
    if (rowHit || isOurs) {
      ctx.fillStyle = rgb(col, rowHit ? (C.dark ? 0.14 : 0.1) : C.dark ? 0.06 : 0.045)
      ctx.beginPath()
      ctx.roundRect(padX - 4, y + 1, W - padX * 2 + 8, rowH - 3, 4)
      ctx.fill()
    }
    if (rowHit) {
      tipCol = col
      tipLines = [
        { text: m.label, bold: true, color: C.fg },
        { text: `KernelBench L1/L2: ${m.kb12}/12 (${m.kb12_fast} fast, ${m.kb12_sp}×)`, color: rgb(col) },
        { text: `Arena: ${m.arena}/12 (${m.arena_fast} fast)  ·  Fresh: ${m.fresh}/8`, color: C.mute },
        { text: `Fused L2/L3: ${m.kb_l2l3 != null ? `${m.kb_l2l3}/8` : '—'}`, color: rgb(GOOD) },
      ]
    }

    // Col 1: Model name
    label(ctx, m.label, colModelX, midY + 3.5, isOurs ? rgb(COOL) : C.fg, isOurs ? MONO_B : MONO_S)

    // Col 2: Rounded bar + score right next to bar
    const barH = 10
    const barY = midY - barH / 2
    ctx.fillStyle = C.line
    ctx.beginPath()
    ctx.roundRect(colBarX, barY, colBarW, barH, 4)
    ctx.fill()

    const fillW = m.kb12 > 0 ? Math.max(6, (m.kb12 / 12) * colBarW * prog) : 0
    if (fillW > 0) {
      ctx.fillStyle = rgb(col)
      ctx.beginPath()
      ctx.roundRect(colBarX, barY, fillW, barH, 4)
      ctx.fill()
    }
    label(ctx, `${m.kb12}/12`, colBarX + colBarW + 8, midY + 3.5, isOurs ? rgb(COOL) : C.fg, isOurs ? MONO_B : MONO_S)

    // Col 3: Mean Speedup
    ctx.save()
    ctx.font = isOurs ? MONO_B : MONO_S
    ctx.textAlign = 'right'
    ctx.fillStyle = isOurs ? rgb(COOL) : isClaude ? rgb(MID) : C.mute
    ctx.fillText(m.kb12 > 0 ? `${m.kb12_sp.toFixed(2)}×` : '—', colSpX, midY + 3.5)

    // Col 4: Fused L2/L3 (/8)
    const l23Txt = m.kb_l2l3 != null ? `${m.kb_l2l3}/8` : '—'
    ctx.fillStyle = m.kb_l2l3 != null && m.kb_l2l3 > 0 ? rgb(GOOD) : C.mute
    ctx.fillText(l23Txt, colL23X, midY + 3.5)
    ctx.restore()
  })

  if (tipLines) {
    drawTooltip(ctx, W, H, ptr.x, ptr.y, tipLines, C, tipCol)
  }
}

function renderEchelonRace(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as EchelonJson | null
  const race = data?.transformer_lm_race
  const prog = ease(seg(p, 0.04, 0.84))
  label(
    ctx,
    'Apple MPS · Validation loss by elapsed time (seconds) · Lower is better',
    18,
    18,
    C.mute,
    MONO_B,
  )
  if (!race) return

  const padL = 52
  const padR = 24
  const padT = 42
  const padB = 56
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const armOrder: { id: string; col: RGB; short: string; lw: number }[] = [
    { id: 'adamw', col: [155, 162, 175], short: 'AdamW', lw: 1.8 },
    { id: 'muon_ns5', col: MID, short: 'Muon-NS5', lw: 2.3 },
    { id: 'echelon_1s', col: HOT, short: 'Echelon-1S', lw: 2.3 },
    { id: 'biorth_echelon', col: COOL, short: 'BiOrth', lw: 3.0 },
  ]

  const maxT = Math.max(7.8, race.arms.muon_ns5?.total_wall_sec ?? 7.8)
  const minL = 2.5
  const maxL = 5.8
  const curTime = prog * maxT
  const xOf = (t: number) => padL + (clamp(t, 0, maxT) / maxT) * plotW
  const yOf = (l: number) => padT + plotH - ((clamp(l, minL, maxL) - minL) / (maxL - minL)) * plotH

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const lv of [2.8, 3.5, 4.5, 5.5]) {
    ctx.beginPath()
    ctx.moveTo(padL, yOf(lv))
    ctx.lineTo(W - padR, yOf(lv))
    ctx.stroke()
    label(ctx, lv.toFixed(1), 16, yOf(lv), C.mute, MONO_S)
  }
  for (const tv of [0, 2, 4, 6, 7.7]) {
    label(ctx, `${tv.toFixed(tv === 7.7 ? 1 : 0)}s`, xOf(tv) - 8, padT + plotH + 14, C.mute, MONO_S)
  }

  const echSpikePt = race.arms.echelon_1s?.points.find((pt) => pt.step === race.spike_step)
  if (echSpikePt && curTime >= echSpikePt.wall_sec) {
    const sx = xOf(echSpikePt.wall_sec)
    ctx.save()
    ctx.setLineDash([4, 4])
    ctx.strokeStyle = rgb(HOT, 0.72)
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(sx, padT)
    ctx.lineTo(sx, padT + plotH)
    ctx.stroke()
    ctx.restore()
    chip(
      ctx,
      Math.min(W - 210, sx + 6),
      padT + 4,
      196,
      20,
      `Echelon-1S · step ${echSpikePt.step}: ${echSpikePt.val_loss.toFixed(3)}`,
      { fill: rgb(HOT, 0.16), stroke: rgb(HOT, 0.55), color: rgb(HOT), font: MONO_S },
    )
  }

  const biEndT = race.arms.biorth_echelon.total_wall_sec
  if (curTime >= biEndT) {
    const bx = xOf(biEndT)
    ctx.save()
    ctx.setLineDash([3, 3])
    ctx.strokeStyle = rgb(GOOD, 0.75)
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(bx, padT + 26)
    ctx.lineTo(bx, padT + plotH)
    ctx.stroke()
    ctx.restore()
    chip(
      ctx,
      Math.min(W - 220, bx + 6),
      padT + 38,
      210,
      20,
      `BiOrth ${biEndT.toFixed(2)}s · ${race.wall_speedup_biorth_vs_muon.toFixed(2)}× vs Muon`,
      { fill: rgb(GOOD, 0.15), stroke: rgb(GOOD, 0.55), color: rgb(GOOD), font: MONO_S },
    )
  }

  // Live wall-clock sweep line
  if (prog > 0.01 && prog < 0.995) {
    const tx = xOf(curTime)
    ctx.strokeStyle = rgb(COOL, 0.35)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(tx, padT)
    ctx.lineTo(tx, padT + plotH)
    ctx.stroke()
  }

  // Smooth wall-clock synchronized curves
  const sampleAtTime = (pts: EchelonRacePoint[], t: number): number | null => {
    if (!pts.length) return null
    if (t <= pts[0].wall_sec) return pts[0].val_loss
    if (t >= pts[pts.length - 1].wall_sec) return pts[pts.length - 1].val_loss
    for (let i = 0; i < pts.length - 1; i++) {
      if (t >= pts[i].wall_sec && t <= pts[i + 1].wall_sec) {
        const dt = Math.max(1e-6, pts[i + 1].wall_sec - pts[i].wall_sec)
        return lerp(pts[i].val_loss, pts[i + 1].val_loss, (t - pts[i].wall_sec) / dt)
      }
    }
    return pts[pts.length - 1].val_loss
  }

  armOrder.forEach(({ id, col, lw }) => {
    const arm = race.arms[id]
    if (!arm || arm.points.length < 2) return
    const pts = arm.points
    const poly: [number, number][] = [[xOf(pts[0].wall_sec), yOf(pts[0].val_loss)]]
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1]
      const cur = pts[i]
      if (cur.wall_sec <= curTime) {
        poly.push([xOf(cur.wall_sec), yOf(cur.val_loss)])
      } else {
        const dt = Math.max(1e-6, cur.wall_sec - prev.wall_sec)
        const frac = clamp((curTime - prev.wall_sec) / dt, 0, 1)
        const lInterp = lerp(prev.val_loss, cur.val_loss, frac)
        poly.push([xOf(curTime), yOf(lInterp)])
        break
      }
    }
    drawGlowPolyline(ctx, poly, col, lw, 0.96, id === 'biorth_echelon' ? 4.4 : 3.2)
  })

  legend(
    ctx,
    armOrder.map(a => ({ label: `${a.short} · ${race.arms[a.id].final_val_loss.toFixed(3)}`, c: rgb(a.col) })),
    W / 2,
    H - 16,
    C,
  )

  if (ptr.inside && ptr.x >= padL && ptr.x <= W - padR && ptr.y >= padT && ptr.y <= padT + plotH) {
    const hoverT = ((ptr.x - padL) / plotW) * maxT
    ctx.strokeStyle = rgb(C.dark ? [220, 226, 238] : [50, 60, 78], 0.35)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(ptr.x, padT)
    ctx.lineTo(ptr.x, padT + plotH)
    ctx.stroke()
    const rows = armOrder.map(({ id, col, short }) => {
      const arm = race.arms[id]
      const lv = arm ? sampleAtTime(arm.points, hoverT) : null
      const done = arm && hoverT >= arm.total_wall_sec ? ' (done)' : ''
      return {
        text: `${short}: ${lv !== null ? lv.toFixed(3) : '—'}${done}`,
        color: rgb(col),
      }
    })
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      padT + 46,
      [{ text: `Interpolated loss at ${hoverT.toFixed(2)}s`, bold: true }, ...rows],
      C,
      COOL,
    )
  }
}

function renderEchelonFleet(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as EchelonJson | null
  const fleet = data?.fleet_scale
  const hLong = fleet?.nodes?.h100_long_text
  const h1b = fleet?.nodes?.h100_1b
  const activeNode = hLong ?? h1b
  const prog = ease(seg(p, 0.04, 0.84))

  label(
    ctx,
    hLong ? 'H100 · FineWeb-Edu validation loss over time and speedup vs. Muon' : 'H100 · Validation loss over time and speedup vs. Muon',
    18,
    18,
    C.mute,
    MONO_B,
  )
  if (!activeNode) {
    label(ctx, 'Fleet receipt loading…', 18, 48, C.mute, MONO_S)
    return
  }

  const splitX = Math.round(W * 0.56)
  const padL = 48
  const padR = 16
  const padT = 40
  const padB = 54
  const plotW = Math.max(120, splitX - padL - padR)
  const plotH = H - padT - padB
  const race = activeNode.lm_wallclock_race
  const isLong = Boolean(hLong)

  const armOrder: { id: string; col: RGB; short: string; lw: number }[] = [
    { id: 'adamw', col: [155, 162, 175], short: 'AdamW', lw: 1.7 },
    { id: 'muon_ns5', col: MID, short: 'Muon', lw: 2.2 },
    { id: 'echelon_1s_polish', col: HOT, short: 'Echelon-1S', lw: 2.0 },
    { id: 'biorth_echelon', col: COOL, short: 'BiOrth', lw: 2.9 },
  ]

  const maxT = Math.max(isLong ? 255 : 16.5, ...armOrder.map((a) => race.arms[a.id]?.wall_sec ?? 0))
  const minL = isLong ? 5.95 : 4.0
  const maxL = isLong ? 11.1 : 11.4
  const xOf = (t: number) => padL + (clamp(t, 0, maxT) / maxT) * plotW
  const yOf = (l: number) => padT + plotH - ((clamp(l, minL, maxL) - minL) / (maxL - minL)) * plotH

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const lv of isLong ? [6.2, 7.0, 8.5, 10.5] : [4.5, 6.0, 8.0, 10.0]) {
    ctx.beginPath()
    ctx.moveTo(padL, yOf(lv))
    ctx.lineTo(padL + plotW, yOf(lv))
    ctx.stroke()
    label(ctx, lv.toFixed(1), padL - 6, yOf(lv) + 3, C.mute, MONO_S, 'right')
  }
  for (const tv of isLong ? [0, 50, 100, 150, 200, 250] : [0, 4, 8, 12, 16]) {
    const tx = xOf(tv)
    ctx.beginPath()
    ctx.moveTo(tx, padT)
    ctx.lineTo(tx, padT + plotH)
    ctx.stroke()
    label(ctx, `${tv}s`, tx, padT + plotH + 13, C.mute, MONO_S, 'center')
  }

  // Highlight wall-clock finish line for BiOrth-Echelon (saves 146.7s / 58.3% H100 cost)
  const biWall = race.arms.biorth_echelon?.wall_sec
  if (isLong && biWall) {
    const bx = xOf(biWall)
    ctx.save()
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = rgb(COOL, 0.6)
    ctx.beginPath()
    ctx.moveTo(bx, padT)
    ctx.lineTo(bx, padT + plotH)
    ctx.stroke()
    ctx.restore()
    label(ctx, `BiOrth · ${biWall.toFixed(1)}s`, bx + 6, padT + 11, rgb(COOL), MONO_S)
  }

  const curTime = prog * maxT
  const sampleCurve = (pts: FleetCurvePoint[], t: number): number | null => {
    if (!pts.length) return null
    if (t <= pts[0].wall_sec) return pts[0].val_loss
    for (let i = 1; i < pts.length; i++) {
      if (t <= pts[i].wall_sec) {
        const dt = Math.max(1e-6, pts[i].wall_sec - pts[i - 1].wall_sec)
        const f = (t - pts[i - 1].wall_sec) / dt
        return lerp(pts[i - 1].val_loss, pts[i].val_loss, f)
      }
    }
    return pts[pts.length - 1].val_loss
  }

  armOrder.forEach(({ id, col, lw }) => {
    const arm = race.arms[id]
    if (!arm || !arm.curve.length) return
    const pts = arm.curve
    const poly: [number, number][] = [[xOf(pts[0].wall_sec), yOf(pts[0].val_loss)]]
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].wall_sec <= curTime) {
        poly.push([xOf(pts[i].wall_sec), yOf(pts[i].val_loss)])
      } else {
        const dt = Math.max(1e-6, pts[i].wall_sec - pts[i - 1].wall_sec)
        const f = clamp((curTime - pts[i - 1].wall_sec) / dt, 0, 1)
        const li = lerp(pts[i - 1].val_loss, pts[i].val_loss, f)
        poly.push([xOf(curTime), yOf(li)])
        break
      }
    }
    drawGlowPolyline(ctx, poly, col, lw, 0.96, id === 'biorth_echelon' ? 4.3 : 3.1)
    // Crisp endpoint finish badge when BiOrth or Muon completes
    if (poly.length > 1 && curTime >= arm.wall_sec * 0.99 && (id === 'biorth_echelon' || id === 'muon_ns5')) {
      const [ex, ey] = poly[poly.length - 1]
      const badgeText =
        id === 'biorth_echelon'
          ? `BiOrth ${arm.wall_sec.toFixed(0)}s (−${race.dollar_savings_pct_vs_muon.toFixed(0)}% $)`
          : `Muon ${arm.wall_sec.toFixed(0)}s`
      const bw = id === 'biorth_echelon' ? 124 : 74
      const bx = clamp(ex - bw * 0.5, padL + 4, padL + plotW - bw - 4)
      const by = clamp(ey - (id === 'biorth_echelon' ? 54 : 30), padT + 4, padT + plotH - 22)
      chip(ctx, bx, by, bw, 17, badgeText, {
        fill: C.dark ? 'rgba(15, 20, 30, 0.92)' : 'rgba(255, 255, 255, 0.94)',
        stroke: rgb(col, 0.72),
        color: rgb(col),
        font: MONO_S,
      })
    }
  })

  // Keep kernel timings separate from end-to-end training time.
  const rx = splitX + 10
  const rw = W - rx - 16
  label(ctx, 'Kernel speedup · marker = Muon (1×)', rx, 36, C.mute, MONO_S)
  const bars = activeNode.microbenchmarks_le_30b.map(s => ({
    name: s.name.split(' (')[0],
    sub: `Muon ${s.muon_ns5_ms.toFixed(3)} · BiOrth ${(s.triton_biorth_ms ?? s.biorth_ms).toFixed(3)} ms`,
    sp: s.speedup_biorth_vs_muon,
    col: s.speedup_biorth_vs_muon < 1 ? HOT : COOL,
    detail: s.name,
  })).sort((a, b) => b.sp - a.sp)

  const rowH = Math.min(48, Math.floor((plotH - 6) / bars.length))
  const maxBar = Math.max(1, ...bars.map(b => b.sp))
  let hoveredBar: { b: (typeof bars)[number]; y: number } | null = null
  bars.forEach((b, i) => {
    const by = padT + 10 + i * rowH
    if (ptr.inside && ptr.x >= rx && ptr.x <= W - 12 && ptr.y >= by - 2 && ptr.y <= by + rowH - 4) {
      hoveredBar = { b, y: by + 12 }
      rrect(ctx, rx - 4, by - 2, rw + 8, rowH - 3, 4)
      ctx.fillStyle = rgb(b.col, 0.1)
      ctx.fill()
    }
    label(ctx, b.name, rx, by + 8, C.fg, MONO_S)
    label(ctx, `${b.sp.toFixed(2)}×`, rx + rw, by + 8, rgb(b.col), MONO_B, 'right')
    rrect(ctx, rx, by + 15, rw, 10, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    const fillW = rw * (b.sp / maxBar) * prog
    rrect(ctx, rx, by + 15, fillW, 10, 3)
    ctx.fillStyle = rgb(b.col, 0.88)
    ctx.fill()
    ctx.fillStyle = C.fg
    ctx.fillRect(rx + rw / maxBar, by + 13, 1, 14)
    label(ctx, b.sub, rx, by + 33, C.mute, MONO_S)
  })

  legend(
    ctx,
    armOrder.map(a => ({ label: `${a.short} · ${race.arms[a.id].final_val_loss.toFixed(2)}`, c: rgb(a.col) })),
    W / 2,
    H - 16,
    C,
  )

  if (hoveredBar) {
    const { b, y } = hoveredBar as { b: (typeof bars)[number]; y: number }
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: b.name, bold: true, color: rgb(b.col) },
        { text: b.detail, color: C.fg },
      ],
      C,
      b.col,
    )
  } else if (ptr.inside && ptr.x >= padL && ptr.x <= padL + plotW && ptr.y >= padT && ptr.y <= padT + plotH) {
    const hoverT = ((ptr.x - padL) / plotW) * maxT
    ctx.strokeStyle = rgb(C.dark ? [220, 226, 238] : [50, 60, 78], 0.35)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(ptr.x, padT)
    ctx.lineTo(ptr.x, padT + plotH)
    ctx.stroke()
    const rows = armOrder.map(({ id, col, short }) => {
      const arm = race.arms[id]
      const lv = arm ? sampleCurve(arm.curve, hoverT) : null
      const done = arm && hoverT >= arm.wall_sec ? ` ($${arm.usd_total.toFixed(4)})` : ''
      return { text: `${short.split(' (')[0]}: ${lv !== null ? lv.toFixed(3) : '—'}${done}`, color: rgb(col) }
    })
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      padT + 46,
      [{ text: `Interpolated H100 loss at ${hoverT.toFixed(1)}s`, bold: true }, ...rows],
      C,
      COOL,
    )
  }
}

/* 3Blue1Brown-grade 4-Beat Linear-Algebra Plane Morph + Breakthrough Scorecard */
function renderEchelon3b1bGeometry(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  extra?: AnimExtra,
) {
  const data = raw as EchelonJson | null
  const fleet = data?.fleet_scale
  const hLong = fleet?.nodes?.h100_long_text
  const h1b = fleet?.nodes?.h100_1b
  const gamma = clamp(extra?.gamma ?? 0.72, 0.35, 1.0)
  const spikeShear = Math.min(1.85, 1.0 / gamma)
  const e1Norm = Math.hypot(1.0, 1.0 / gamma)
  const crossedSqrt3 = e1Norm > Math.sqrt(3)

  // 4-Beat smooth choreography (Essence of Linear Algebra style)
  // Beat 1 [0.00..0.24]: Raw ill-conditioned gradient ellipse (σ₁ ≫ σ₂)
  // Beat 2 [0.24..0.52]: 1-Sided Echelon right-subspace shear -> √2 bulge (or >√3 red spike!)
  // Beat 3 [0.52..0.78]: Bi-Orthogonal deflation snaps perpendicular -> exact unit circle (≤1.005)
  // Beat 4 [0.78..1.00]: Pre-Polar Null-Space sweeps protected Q -> X_⊥ Q = 0 (KL = 0.000000)
  const u1 = smooth(seg(p, 0.04, 0.18))
  const u2 = smooth(seg(p, 0.26, 0.44))
  const u3 = smooth(seg(p, 0.54, 0.70))
  const u4 = smooth(seg(p, 0.80, 0.94))

  const beatIdx = p < 0.25 ? 0 : p < 0.53 ? 1 : p < 0.79 ? 2 : 3
  const beatTitles = [
    '1 / 4 · Raw gradient',
    `2 / 4 · One-sided norm: ${e1Norm.toFixed(2)}${crossedSqrt3 ? ' > √3' : ''}`,
    '3 / 4 · Orthogonal components',
    '4 / 4 · Protecting the replay space',
  ]
  const beatCols: RGB[] = [MID, HOT, COOL, GOOD]
  const curCol = beatCols[beatIdx]

  // Interpolate the 2x2 transformation matrix smoothly through the 4 geometric states
  const mIdent: Mat2 = [1.0, 0.0, 0.0, 1.0]
  const mRaw: Mat2 = [1.72, 0.38, 0.26, 0.34]
  const mOneSided: Mat2 = [1.0, Math.min(1.45, 0.72 * spikeShear), 0.0, Math.min(1.38, 0.96 * spikeShear)]
  const mBiOrth: Mat2 = [1.0, 0.0, 0.0, 0.94]
  const mNullSpace: Mat2 = [0.98, 0.0, 0.0, 0.08] // projects orthogonal to vertical Q axis

  let curMat: Mat2 = lerpMat2(mIdent, mRaw, u1)
  if (u2 > 0) curMat = lerpMat2(curMat, mOneSided, u2)
  if (u3 > 0) curMat = lerpMat2(curMat, mBiOrth, u3)
  if (u4 > 0) curMat = lerpMat2(curMat, mNullSpace, u4)

  // Subtle 3b1b camera zoom breathing on transition beats
  const camZoom =
    1.0 +
    0.045 * thereAndBack(seg(p, 0.24, 0.50)) +
    0.055 * thereAndBack(seg(p, 0.52, 0.76)) +
    0.04 * thereAndBack(seg(p, 0.78, 0.98))

  // Header beat banner + progress dots
  label(ctx, beatTitles[beatIdx], 18, 17, rgb(curCol), MONO_B)
  const dotStartX = W - 92
  for (let i = 0; W >= 375 && i < 4; i++) {
    const active = i === beatIdx
    const done = i < beatIdx
    rrect(ctx, dotStartX + i * 20, 12, active ? 14 : 8, 8, 4)
    ctx.fillStyle = active ? rgb(beatCols[i], 0.96) : done ? rgb(beatCols[i], 0.45) : C.line
    ctx.fill()
  }

  // Responsive stage split: side-by-side on desktop, stacked plane + 2x2 cards on narrow screens
  const stacked = W < 600
  const stageX = 16
  const stageY = 34
  const stageW = stacked ? W - 32 : Math.round(W * 0.54) - 20
  const stageH = stacked ? 248 : H - 62
  rrect(ctx, stageX, stageY, stageW, stageH, 10)
  ctx.fillStyle = C.dark ? 'rgba(12, 16, 24, 0.88)' : 'rgba(244, 247, 252, 0.92)'
  ctx.fill()
  ctx.strokeStyle = rgb(curCol, 0.42)
  ctx.lineWidth = 1.2
  ctx.stroke()

  const cx = stageX + stageW * 0.5
  const cy = stageY + stageH * 0.50
  const baseScale = Math.min(stageW, stageH) * (stacked ? 0.27 : 0.255) * camZoom

  // 1. Warping 3b1b coordinate plane grid
  drawTransformedGrid(ctx, cx, cy, baseScale, curMat, { x: stageX, y: stageY, w: stageW, h: stageH }, C, curCol)

  // 2. Reference dashed Unit Circle (r = 1.0 exact spectral ceiling)
  ctx.save()
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = C.dark ? 'rgba(240, 245, 255, 0.45)' : 'rgba(30, 40, 58, 0.38)'
  ctx.lineWidth = 1.3
  ctx.beginPath()
  ctx.arc(cx, cy, baseScale, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
  label(ctx, 'r = 1', stageX + 10, stageY + 40, C.mute, MONO_S)

  // 2b. During Beat 2, show dashed √2 ring and pulsing red √3 sign-flip ring when γ < 0.70!
  const dangerAlpha = smooth(seg(p, 0.24, 0.32)) * (1 - smooth(seg(p, 0.52, 0.62)))
  if (dangerAlpha > 0.02) {
    ctx.save()
    ctx.setLineDash([3, 3])
    ctx.strokeStyle = rgb(HOT, 0.55 * dangerAlpha)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(cx, cy, baseScale * Math.SQRT2, 0, Math.PI * 2)
    ctx.stroke()
    label(ctx, '√2', stageX + 10, stageY + 58, rgb(HOT, dangerAlpha), MONO_S)
    if (crossedSqrt3) {
      const pulse = 0.65 + 0.35 * Math.sin(p * Math.PI * 16)
      ctx.setLineDash([5, 3])
      ctx.strokeStyle = rgb(HOT, 0.85 * dangerAlpha * pulse)
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.arc(cx, cy, baseScale * Math.sqrt(3), 0, Math.PI * 2)
      ctx.stroke()
      label(ctx, '√3 SIGN-FLIP CLIFF!', cx, stageY + 18, rgb(HOT, dangerAlpha), MONO_B, 'center')
    }
    ctx.restore()
  }

  // 3. Transformed unit circle -> live singular-value ellipse!
  drawUnitCircleMorph(ctx, cx, cy, baseScale, curMat, curCol, 0.14, 0.95)

  // 4. Basis vectors î (Head U P_H Vᵀ) and ĵ (Tail R / σ̂)
  const [e1x, e1y] = applyMat2(curMat, 1, 0)
  const [e2x, e2y] = applyMat2(curMat, 0, 1)
  const p1x = cx + e1x * baseScale
  const p1y = cy - e1y * baseScale
  const p2x = cx + e2x * baseScale
  const p2y = cy - e2y * baseScale

  // During Beat 4, draw protected replay hyperplane Q + orthogonal drop-lines onto Q⊥
  const qAlpha = smooth(seg(p, 0.78, 0.88))
  if (qAlpha > 0.02) {
    ctx.save()
    ctx.strokeStyle = rgb(HOT, 0.22 * qAlpha)
    ctx.lineWidth = 14
    ctx.beginPath()
    ctx.moveTo(cx, stageY + 14)
    ctx.lineTo(cx, stageY + stageH - 14)
    ctx.stroke()
    ctx.setLineDash([6, 4])
    ctx.strokeStyle = rgb(HOT, 0.85 * qAlpha)
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(cx, stageY + 14)
    ctx.lineTo(cx, stageY + stageH - 14)
    ctx.stroke()
    // 3b1b orthogonal projection drop-lines collapsing vertical Q onto horizontal Q⊥
    ctx.setLineDash([2, 3])
    ctx.strokeStyle = rgb(GOOD, 0.65 * qAlpha)
    ctx.lineWidth = 1.1
    for (const frac of [-0.72, -0.36, 0.36, 0.72]) {
      const px = cx + frac * baseScale
      const pyStart = cy - Math.sqrt(Math.max(0, 1 - frac * frac)) * baseScale * 0.88
      ctx.beginPath()
      ctx.moveTo(px, pyStart)
      ctx.lineTo(px, cy)
      ctx.stroke()
      ctx.fillStyle = rgb(GOOD, 0.9 * qAlpha)
      ctx.beginPath()
      ctx.arc(px, cy, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    chip(ctx, cx + 6, stageY + 12, 90, 20, 'Protected Q', {
      fill: rgb(HOT, 0.16 * qAlpha),
      stroke: rgb(HOT, 0.55 * qAlpha),
      color: rgb(HOT, qAlpha),
      font: MONO_S,
    })
  }

  // Draw glowing basis arrows
  drawGlowVector(ctx, cx, cy, p1x, p1y, COOL, 2.7, 9, 0.98)
  drawGlowVector(ctx, cx, cy, p2x, p2y, beatIdx === 1 ? HOT : GOOD, 2.4, 8.5, 0.96)

  // Draw crisp 90° right-angle orthogonality square in Beats 3 & 4!
  const orthoAlpha = smooth(seg(p, 0.62, 0.72))
  if (orthoAlpha > 0.05) {
    drawRightAngle(ctx, cx, cy, 1, 0, 0, -1, 13, rgb(GOOD, 0.9 * orthoAlpha))
    label(ctx, '90°', cx + 17, cy - 15, rgb(GOOD, orthoAlpha), MONO_B)
  }

  // Vector labels (compact so they never clip or overlap the unit ring)
  const h100Leak = hLong?.triton_parity?.nullspace_leak_frob ?? 6.95e-7
  label(ctx, 'Head', clamp(p1x + 8, stageX + 10, stageX + stageW - 42), clamp(p1y + 12, stageY + 18, stageY + stageH - 36), rgb(COOL), MONO_B)
  if (beatIdx !== 3) label(
    ctx,
    'Tail',
    clamp(p2x + 8, stageX + 10, stageX + stageW - 36),
    clamp(p2y - 10, stageY + 38, stageY + stageH - 36),
    rgb(beatIdx === 1 ? HOT : GOOD),
    MONO_B,
  )

  // Bottom equation overlay inside left stage (compact to fit cleanly inside stageW)
  const eqText = [
    'M = U Σ Vᵀ',
    'σ = √(1 + 1/γ²)',
    'Ideal bound: ‖X‖₂ ≤ 1',
    'M⊥ = M(I−QQᵀ)',
  ][beatIdx]
  chip(ctx, stageX + 10, stageY + stageH - 28, stageW - 20, 22, eqText, {
    fill: C.dark ? 'rgba(18, 22, 32, 0.92)' : 'rgba(255, 255, 255, 0.92)',
    stroke: rgb(curCol, 0.48),
    color: C.fg,
    font: MONO_S,
  })

  // Measurements are independent of the illustrative transformation above.
  const rx = stacked ? stageX : stageX + stageW + 14
  const ry = stacked ? stageY + stageH + 14 : stageY
  const rw = stacked ? stageW : W - rx - 16
  const rh = stacked ? H - ry - 26 : stageH
  label(ctx, 'Recorded measurements', rx, ry + 8, C.mute, MONO_B)
  const node = hLong ?? h1b
  const race = node?.lm_wallclock_race
  const shapes = node?.microbenchmarks_le_30b ?? []
  const dense = shapes.find(s => s.name.includes('30B-Dense'))
  const narrow = shapes.find(s => s.name.includes('Narrow-1280'))
  const norm = data?.spectral_invariants?.adversarial_spectral_norm
  const moe = data?.continual_moe_experiment?.arms?.find(a => a.id === 'nullspace_echelon')
  if (!race || !dense || !narrow || !norm || !moe) return
  const cards: { k: string; v: string; sub: string; col: RGB; tip: string }[] = [
    {
      k: 'H100 · Training time',
      v: `${race.biorth_wall_speedup_vs_muon.toFixed(2)}× faster than Muon`,
      sub: `Loss ${race.arms.biorth_echelon.final_val_loss.toFixed(3)} vs ${race.arms.muon_ns5.final_val_loss.toFixed(3)}`,
      col: COOL,
      tip: `BiOrth ${race.arms.biorth_echelon.wall_sec.toFixed(1)} s vs Muon ${race.arms.muon_ns5.wall_sec.toFixed(1)} s. Lower loss is better.`,
    },
    {
      k: 'H100 · Kernel speedup',
      v: `${dense.speedup_biorth_vs_muon}× on 30B dense`,
      sub: `${narrow.speedup_biorth_vs_muon}× on narrow FFN`,
      col: MID,
      tip: 'Muon time divided by Triton BiOrth time. Below 1 means a slowdown.',
    },
    {
      k: 'Norm before polish',
      v: `BiOrth ${norm.biorth_echelon_no_polish_smax}`,
      sub: `One-sided ${norm.echelon_1s_no_polish_smax}`,
      col: COOL,
      tip: 'The measured norm slightly exceeds the ideal bound of 1.',
    },
    {
      k: 'Continual MoE',
      v: `${moe.combined_acc_mean}% combined`,
      sub: `Replay KL ${moe.replay_kl_mean.toFixed(6)}`,
      col: GOOD,
      tip: `Task A ${moe.taskA_acc_mean}%, task B ${moe.taskB_acc_mean}%. Separate H100 projection residual: ${h100Leak.toExponential(2)}.`,
    },
  ]

  const cols = stacked && W >= 400 ? 2 : 1
  const rowsCount = Math.ceil(cards.length / cols)
  const colGap = 8
  const cardW = cols === 2 ? Math.floor((rw - colGap) / 2) : rw
  const cardH = Math.max(46, Math.floor((rh - 24) / rowsCount) - 6)
  let hoveredCard: (typeof cards)[number] | null = null
  cards.forEach((c, i) => {
    const colIdx = i % cols
    const rowIdx = Math.floor(i / cols)
    const cxCard = rx + colIdx * (cardW + colGap)
    const cyTop = ry + 22 + rowIdx * (cardH + 6)
    const isFocus = i === beatIdx
    const pop = spring(seg(p, i * 0.16, i * 0.16 + 0.18))
    const hover = ptr.inside && ptr.x >= cxCard && ptr.x <= cxCard + cardW && ptr.y >= cyTop && ptr.y <= cyTop + cardH
    if (hover) hoveredCard = c

    ctx.save()
    const scaleX = 0.96 + 0.04 * pop
    const drawW = cardW * scaleX
    ctx.translate(cxCard + cardW * (1 - scaleX) * 0.5, cyTop)
    rrect(ctx, 0, 0, drawW, cardH, 7)
    ctx.fillStyle = isFocus
      ? rgb(c.col, C.dark ? 0.18 : 0.13)
      : C.dark
        ? 'rgba(255,255,255,0.035)'
        : 'rgba(15,20,30,0.035)'
    ctx.fill()
    ctx.strokeStyle = isFocus || hover ? rgb(c.col, 0.85) : C.line
    ctx.lineWidth = isFocus ? 1.6 : 1.0
    ctx.stroke()

    // Clip card internals cleanly so labels never bleed past borders on narrow viewports
    ctx.clip()

    // Active left accent bar
    rrect(ctx, 0, 4, 3.5, cardH - 8, 2)
    ctx.fillStyle = rgb(c.col, isFocus ? 0.98 : 0.48)
    ctx.fill()

    label(ctx, c.k, 11, 13, C.mute, MONO_S)
    label(ctx, c.v, 11, Math.min(cardH - 22, 30), rgb(c.col), SANS_B)
    if (cardH >= 48) {
      label(ctx, c.sub, 11, cardH - 10, C.fg, MONO_S)
    }
    ctx.restore()
  })

  if (W >= 540) legend(
    ctx,
    [
      { label: 'Unit ball (r = 1.0)', c: C.mute, outline: true },
      { label: 'Head U P_H Vᵀ', c: rgb(COOL) },
      { label: 'BiOrth Tail / Q⊥', c: rgb(GOOD) },
      { label: '1S Leak / Protected Q', c: rgb(HOT) },
    ],
    W / 2,
    H - 13,
    C,
  )

  if (hoveredCard) {
    const hc = hoveredCard as (typeof cards)[number]
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      ptr.y,
      [
        { text: hc.k, bold: true, color: rgb(hc.col) },
        { text: hc.tip, color: C.fg },
      ],
      C,
      hc.col,
    )
  }
}

function renderEchelonHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  mode: string,
  extra?: AnimExtra,
) {
  const data = raw as EchelonJson | null
  const prog = smooth(seg(p, 0.04, 0.78))

  if (mode === 'geometry') {
    renderEchelon3b1bGeometry(ctx, W, H, p, C, raw, ptr, extra)
    return
  }

  if (mode === 'spectrum') {
    const morph = data?.spectral_invariants?.spectrum_morph_32
    const gamma = clamp(extra?.gamma ?? 0.72, 0.35, 1.0)
    const rawSv = morph?.raw_sv ?? Array.from({ length: 32 }, (_, i) => 1 / Math.pow(i + 1, 0.85))
    const muonSv = morph?.muon_sv ?? Array.from({ length: 32 }, () => 1.0)
    const headR = morph?.head_rank ?? 8
    const qRank = morph?.protected_q_rank ?? 6
    const nBars = rawSv.length

    // Exact live response to Gradient Spike slider γ for 1-Sided Echelon cubic polish:
    // pre-polish overlap hits hypot(1, 1/γ) on shared right-singular modes; cubic p(x)=1.5x-0.5x^3 flips negative past √3!
    const nsCubicSigned = (x: number) => 1.5 * x - 0.5 * x * x * x
    const e1PreTop = Math.hypot(1.0, 1.0 / gamma)
    const e1PolishedTop = nsCubicSigned(e1PreTop)
    const crossedSqrt3 = e1PreTop > Math.sqrt(3)

    const e1Bars = rawSv.map((v, i) => {
      if (i < 2) {
        const base = i === 0 ? e1PreTop : Math.hypot(0.95, 0.92 / gamma)
        return gamma < 0.78 ? nsCubicSigned(base) : base
      }
      if (i < headR) return 1.0
      return Math.min(1.0 / gamma, (v / Math.max(0.08, rawSv[headR])) * (1.0 / gamma))
    })

    const biBars = morph?.biorth_nullspace_sv ?? rawSv.map((v, i) => {
      if (i >= nBars - qRank) return 0.0
      if (i < headR) return 1.0
      return Math.min(1.0, v / Math.max(0.08, rawSv[headR]))
    })

    label(
      ctx,
      `32-BAR SINGULAR-VALUE SPECTRUM MORPH σ₁…σ₃₂ · DRAG GRADIENT SPIKE SLIDER (γ = ${gamma.toFixed(2)})`,
      18,
      18,
      C.mute,
      MONO_B,
    )

    const gap = 14
    const panelW = (W - 36 - gap * 2) / 3
    const panelTop = 40
    const panelH = H - 84
    const zeroY = panelTop + panelH * 0.72
    const unitScale = panelH * 0.34 // 1.0 maps cleanly inside upper zone, negative flips below zeroY

    const panels: {
      title: string
      sub: string
      badge: string
      badgeCol: RGB
      vals: number[]
      col: RGB
      kind: 'muon' | 'e1s' | 'biorth'
    }[] = [
      {
        title: '1. Muon-NS5 (Full Polar)',
        sub: 'Snaps all 32 bars → 1.0',
        badge: 'SLOW: O(mn·min) cubic',
        badgeCol: MID,
        vals: muonSv,
        col: MID,
        kind: 'muon',
      },
      {
        title: '2. 1-Sided Echelon + Polish',
        sub: crossedSqrt3
          ? `Pre ${e1PreTop.toFixed(2)} > √3 → p=${e1PolishedTop.toFixed(2)} (SIGN FLIP!)`
          : `Right-overlap bulge ${e1PreTop.toFixed(2)} (√2 ≈ 1.41)`,
        badge: crossedSqrt3 ? `BLOWUP (${e1PolishedTop.toFixed(1)}×)` : `BULGE ${e1PreTop.toFixed(2)}× > 1.0`,
        badgeCol: HOT,
        vals: e1Bars,
        col: HOT,
        kind: 'e1s',
      },
      {
        title: '3. Bi-Orthogonal Null-Space',
        sub: `Head=1.0 · Tail≤1.0 · Q[${nBars - qRank + 1}..${nBars}]=0`,
        badge: 'SAFE ≤ 1.005 · Q ZEROED',
        badgeCol: GOOD,
        vals: biBars,
        col: COOL,
        kind: 'biorth',
      },
    ]

    let hoverTip: { x: number; y: number; lines: { text: string; bold?: boolean; color?: string }[]; col: RGB } | null = null

    panels.forEach((pan, pi) => {
      const px = 18 + pi * (panelW + gap)
      rrect(ctx, px, panelTop, panelW, panelH, 6)
      ctx.fillStyle = C.dark ? 'rgba(255,255,255,0.025)' : 'rgba(15,23,42,0.025)'
      ctx.fill()
      ctx.strokeStyle = C.line
      ctx.lineWidth = 1
      ctx.stroke()

      label(ctx, pan.title, px + 8, panelTop + 14, C.fg, MONO_B)
      label(ctx, pan.sub, px + 8, panelTop + 28, rgb(pan.badgeCol), MONO_S)

      // Baseline y=0 and unit line y=1.0 and √2 line
      const yUnit = zeroY - unitScale
      const ySqrt2 = zeroY - Math.SQRT2 * unitScale

      ctx.strokeStyle = C.line
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(px + 6, zeroY)
      ctx.lineTo(px + panelW - 6, zeroY)
      ctx.stroke()

      ctx.save()
      ctx.setLineDash([3, 3])
      ctx.strokeStyle = rgb(GOOD, 0.55)
      ctx.beginPath()
      ctx.moveTo(px + 6, yUnit)
      ctx.lineTo(px + panelW - 6, yUnit)
      ctx.stroke()
      if (pan.kind === 'e1s') {
        ctx.strokeStyle = rgb(HOT, 0.5)
        ctx.beginPath()
        ctx.moveTo(px + 6, ySqrt2)
        ctx.lineTo(px + panelW - 6, ySqrt2)
        ctx.stroke()
      }
      ctx.restore()
      label(ctx, '1.0', px + panelW - 22, yUnit - 6, rgb(GOOD), MONO_S)
      if (pan.kind === 'e1s') {
        label(ctx, '√2', px + panelW - 20, ySqrt2 - 6, rgb(HOT), MONO_S)
      }

      // Highlight Q-protected replay zone on Panel 3
      const innerW = panelW - 18
      const barStep = innerW / nBars
      const barW = Math.max(2, barStep - 1.5)
      if (pan.kind === 'biorth') {
        const qx = px + 9 + (nBars - qRank) * barStep - 1
        const qw = qRank * barStep + 2
        rrect(ctx, qx, yUnit - 8, qw, zeroY - (yUnit - 8) + 14, 3)
        ctx.fillStyle = rgb(GOOD, 0.12)
        ctx.fill()
        label(ctx, 'Q=0', qx + 2, yUnit - 14, rgb(GOOD), MONO_S)
      }

      for (let i = 0; i < nBars; i++) {
        const startV = rawSv[i]
        const targetV = pan.vals[i]
        const curV = lerp(startV, targetV, prog)
        const clampedV = clamp(curV, -0.78, 1.72)
        const bx = px + 9 + i * barStep
        const barH = Math.abs(clampedV) * unitScale
        const by = clampedV >= 0 ? zeroY - barH : zeroY

        let bCol: RGB = pan.col
        if (pan.kind === 'biorth' && i >= nBars - qRank) {
          bCol = GOOD
        } else if (pan.kind === 'e1s' && (curV > 1.05 || curV < 0)) {
          bCol = HOT
        } else if (pan.kind === 'biorth' && i >= headR) {
          bCol = [100, 148, 210]
        }

        ctx.fillStyle = rgb(bCol, curV < 0 ? 0.96 : 0.86)
        ctx.fillRect(bx, by, barW, Math.max(1.5, barH))

        // Off-chart arrow when cubic polish flips negative past √3!
        if (pan.kind === 'e1s' && curV < -0.75) {
          label(ctx, '↓', bx - 1, panelTop + panelH - 12, rgb(HOT), MONO_B)
        }

        if (ptr.inside && ptr.x >= bx - 1 && ptr.x <= bx + barStep && ptr.y >= panelTop + 34 && ptr.y <= panelTop + panelH) {
          const region =
            pan.kind === 'biorth' && i >= nBars - qRank
              ? 'Protected Q replay subspace (zeroed!)'
              : i < headR
                ? `Top-r head (r=${headR})`
                : 'Residual tail'
          hoverTip = {
            x: bx,
            y: Math.min(by, zeroY - 12),
            col: bCol,
            lines: [
              { text: `${pan.title} · σ_${i + 1} (${region})`, bold: true, color: rgb(bCol) },
              { text: `Raw σ_${i + 1} = ${startV.toFixed(3)}  →  Morphed = ${curV.toFixed(3)}`, color: C.fg },
              {
                text:
                  pan.kind === 'e1s' && curV < 0
                    ? `SIGN FLIP! Pre-polish ${e1PreTop.toFixed(2)} > √3 → cubic polish reverses descent`
                    : pan.kind === 'biorth' && i >= nBars - qRank
                      ? 'Pre-polar QR projection annihilates replay leakage identically (0.000)'
                      : 'Unit spectral target σ* = 1.000',
                color: C.mute,
              },
            ],
          }
        }
      }

      chip(
        ctx,
        px + 8,
        panelTop + panelH - 26,
        panelW - 16,
        19,
        pan.badge,
        { fill: rgb(pan.badgeCol, 0.14), stroke: rgb(pan.badgeCol, 0.5), color: rgb(pan.badgeCol), font: MONO_S },
      )
    })

    legend(
      ctx,
      [
        { label: `Raw power-law → morphed (${Math.round(prog * 100)}%)`, c: rgb(COOL) },
        { label: '1-Sided > 1.0 bulge / negative flip', c: rgb(HOT) },
        { label: 'Protected Q replay slice → 0.000', c: rgb(GOOD) },
      ],
      W / 2,
      H - 16,
      C,
    )

    if (hoverTip) {
      const tip = hoverTip as { x: number; y: number; lines: { text: string; bold?: boolean; color?: string }[]; col: RGB }
      drawTooltip(ctx, W, H, tip.x, tip.y, tip.lines, C, tip.col)
    }
    return
  }

  if (mode === 'race') {
    renderEchelonRace(ctx, W, H, p, C, raw, ptr)
    return
  }

  if (mode === 'fleet') {
    renderEchelonFleet(ctx, W, H, p, C, raw, ptr)
    return
  }

  if (mode === 'mps') {
    const shapes = data?.hardware_benchmarks?.measured_mps_shapes ?? []
    label(
      ctx,
      'MEASURED APPLE SILICON MPS WALL-CLOCK SPEEDUP VS. MUON-NS5 (INCL. BATCHED BMM MOE)',
      18,
      18,
      C.mute,
      MONO_B,
    )
    const leftW = Math.min(238, W * 0.4)
    const rightPad = 94
    const barMax = Math.max(80, W - leftW - rightPad)
    const maxSp = Math.max(30, ...shapes.map((s) => s.speedup_biorth_vs_muon))
    const rowH = Math.min(50, Math.floor((H - 84) / Math.max(1, shapes.length)))
    let hovered: { s: EchelonShapeRow; y: number } | null = null

    shapes.forEach((s, i) => {
      const y = 42 + i * rowH
      if (ptr.inside && ptr.y >= y - 3 && ptr.y <= y + rowH - 5) {
        hovered = { s, y: y + 14 }
        rrect(ctx, 10, y - 3, W - 20, rowH - 4, 5)
        ctx.fillStyle = rgb(COOL, 0.08)
        ctx.fill()
      }
      label(ctx, s.name, 18, y + 9, C.fg, MONO_B)
      label(
        ctx,
        `r=${s.rank} · k=${s.k_rep} · Muon ${s.muon_ns5_ms.toFixed(1)} ms`,
        18,
        y + 24,
        C.mute,
        MONO_S,
      )
      rrect(ctx, leftW, y + 1, barMax, 12, 3)
      ctx.fillStyle = C.soft
      ctx.fill()
      const wBi = barMax * (s.speedup_biorth_vs_muon / maxSp) * prog
      rrect(ctx, leftW, y + 1, Math.max(4, wBi), 12, 3)
      ctx.fillStyle = rgb(COOL, 0.88)
      ctx.fill()
      label(ctx, `${s.speedup_biorth_vs_muon.toFixed(2)}× BiOrth`, leftW + barMax + 8, y + 8, rgb(COOL), MONO_S)

      rrect(ctx, leftW, y + 16, barMax, 12, 3)
      ctx.fillStyle = C.soft
      ctx.fill()
      const wNu = barMax * (s.speedup_null_vs_muon / maxSp) * prog
      rrect(ctx, leftW, y + 16, Math.max(4, wNu), 12, 3)
      ctx.fillStyle = rgb(GOOD, 0.88)
      ctx.fill()
      label(ctx, `${s.speedup_null_vs_muon.toFixed(2)}× NullSp`, leftW + barMax + 8, y + 23, rgb(GOOD), MONO_S)
    })

    const ffn = shapes.find((s) => s.name.includes('70B'))
    const moe16 = shapes.find((s) => s.name.includes('16E'))
    chip(
      ctx,
      18,
      H - 34,
      W - 36,
      23,
      `70B-FFN: ${ffn ? `${ffn.speedup_biorth_vs_muon.toFixed(1)}× BiOrth / ${ffn.speedup_null_vs_muon.toFixed(1)}× NullSpace` : '59.1×'} · Batched bmm MoE 16E: ${moe16 ? `${moe16.speedup_biorth_vs_muon.toFixed(2)}× BiOrth` : '5.95×'}`,
      { fill: rgb(COOL, 0.12), stroke: rgb(COOL, 0.45), color: C.fg, font: MONO_S },
    )

    if (hovered) {
      const { s, y } = hovered as { s: EchelonShapeRow; y: number }
      drawTooltip(
        ctx,
        W,
        H,
        ptr.x,
        y,
        [
          { text: `${s.name} (count=${s.count}, rank=${s.rank})`, bold: true },
          { text: `Muon-NS5: ${s.muon_ns5_ms} ms  ·  Echelon-1S: ${s.echelon_1s_ms} ms`, color: C.mute },
          { text: `BiOrth-Echelon: ${s.biorth_echelon_ms} ms (${s.speedup_biorth_vs_muon}×, ${s.flop_reduction_biorth}× FLOP cut)`, color: rgb(COOL) },
          { text: `NullSpace-Echelon: ${s.nullspace_echelon_ms} ms (${s.speedup_null_vs_muon}×, ${s.flop_reduction_nullspace}× FLOP cut)`, color: rgb(GOOD) },
        ],
        C,
        COOL,
      )
    }
    return
  }

  if (mode === 'moe') {
    const arms = data?.continual_moe_experiment?.arms ?? []
    label(
      ctx,
      'Continual MoE · Task A retention vs. Task B acquisition · three seeds',
      18,
      18,
      C.mute,
      MONO_B,
    )
    const padL = 56
    const padR = 24
    const padT = 44
    const padB = 56
    const plotW = W - padL - padR
    const plotH = H - padT - padB
    const xOf = (v: number) => padL + (clamp(v, 0, 105) / 105) * plotW
    const yOf = (v: number) => padT + plotH - (clamp(v, 0, 105) / 105) * plotH

    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    for (const g of [0, 25, 50, 75, 100]) {
      ctx.beginPath()
      ctx.moveTo(padL, yOf(g))
      ctx.lineTo(W - padR, yOf(g))
      ctx.stroke()
      label(ctx, `${g}%`, 14, yOf(g), C.mute, MONO_S)
    }
    for (const g of [0, 25, 50, 75, 100]) {
      label(ctx, `${g}%`, xOf(g) - 10, padT + plotH + 14, C.mute, MONO_S)
    }
    label(ctx, 'Task B New Acquisition (%) →', padL + plotW * 0.34, H - 14, C.mute, MONO_S)

    // Ideal top-right zone
    rrect(ctx, xOf(88), yOf(104), xOf(104) - xOf(88), yOf(88) - yOf(104), 5)
    ctx.fillStyle = rgb(GOOD, 0.1)
    ctx.fill()

    let hovered: { a: EchelonArmRow; x: number; y: number; col: RGB } | null = null
    arms.forEach((a) => {
      const x = xOf(a.taskB_acc_mean)
      const y = yOf(a.taskA_acc_mean)
      const col: RGB =
        a.id === 'nullspace_echelon' ? GOOD : a.id === 'null_saturated_q' ? MID : HOT
      const rad = (a.id === 'nullspace_echelon' ? 8 : 6) * (0.6 + 0.4 * prog)
      if (ptr.inside && Math.hypot(ptr.x - x, ptr.y - y) < 16) {
        hovered = { a, x, y, col }
      }
      ctx.beginPath()
      ctx.arc(x, y, rad, 0, Math.PI * 2)
      ctx.fillStyle = rgb(col, 0.9)
      ctx.fill()
      ctx.strokeStyle = C.bg
      ctx.lineWidth = 1.8
      ctx.stroke()

      const right = a.taskB_acc_mean > 75
      const dy = a.id === 'biorth_echelon' ? 20 : a.id === 'adamw' ? -6 : 0
      label(ctx, a.label.split(' ')[0], x + (right ? -14 : 14), y + dy, rgb(col), MONO_S, right ? 'right' : 'left')
    })

    if (hovered) {
      const { a, x, y, col } = hovered as { a: EchelonArmRow; x: number; y: number; col: RGB }
      drawTooltip(
        ctx,
        W,
        H,
        x,
        y,
        [
          { text: `${a.label} · Gate: ${a.gate_decision} (${a.gate_keep_seeds})`, bold: true, color: rgb(col) },
          { text: `Task A: ${a.taskA_acc_mean.toFixed(2)}% ± ${a.taskA_acc_std.toFixed(2)}%  ·  Task B: ${a.taskB_acc_mean.toFixed(2)}%`, color: C.fg },
          { text: `Combined: ${a.combined_acc_mean.toFixed(2)}%  ·  Replay KL: ${a.replay_kl_mean.toFixed(6)}`, color: C.mute },
        ],
        C,
        col,
      )
    }
    return
  }

  // Default mode: 'cliff' (Cubic Polish Stability Cliff vs Bi-Orthogonal Unit Bound)
  const sweep = [...(data?.spectral_invariants?.cubic_polish_blowup_negative_control?.sweep ?? [])].sort(
    (a, b) => a.gamma - b.gamma,
  )
  label(
    ctx,
    'CUBIC NEWTON-SCHULZ POLISH CLIFF UNDER STALE TAIL NORM γ = σ̂₁(R)/‖R‖₂ (LEAN 4 PROVED)',
    18,
    18,
    C.mute,
    MONO_B,
  )
  const padL = 54
  const padR = 24
  const padT = 44
  const padB = 56
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const xOf = (g: number) => padL + ((clamp(g, 0.35, 1.0) - 0.35) / 0.65) * plotW
  const yMax = 10.0
  const yOf = (s: number) => padT + plotH - (clamp(s, 0, yMax) / yMax) * plotH

  // Grid + √3 danger zone
  const ySqrt3 = yOf(Math.sqrt(3))
  ctx.fillStyle = rgb(HOT, 0.06)
  ctx.fillRect(padL, padT, plotW, ySqrt3 - padT)

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const v of [1, 3, 5, 8]) {
    ctx.beginPath()
    ctx.moveTo(padL, yOf(v))
    ctx.lineTo(W - padR, yOf(v))
    ctx.stroke()
    label(ctx, `${v}×`, 18, yOf(v), C.mute, MONO_S)
  }

  // √3 dashed line
  ctx.save()
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = rgb(MID, 0.85)
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(padL, ySqrt3)
  ctx.lineTo(W - padR, ySqrt3)
  ctx.stroke()
  ctx.restore()
  label(ctx, '√3 ≈ 1.732 sign-flip cliff', padL + 8, ySqrt3 - 10, rgb(MID), MONO_S)

  const drawSmoothCurve = (
    vals: (r: EchelonSweepRow) => number,
    col: RGB,
    lw: number,
    withDots: boolean,
  ) => {
    if (sweep.length < 2) return
    const pts: [number, number][] = sweep.map((r) => [xOf(r.gamma), yOf(vals(r))])
    const u = clamp(prog, 0, 1) * (pts.length - 1)
    const hi = Math.min(pts.length - 2, Math.floor(u))
    const frac = u - hi
    const tipX = lerp(pts[hi][0], pts[hi + 1][0], frac)
    const tipY = lerp(pts[hi][1], pts[hi + 1][1], frac)

    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i <= hi; i++) ctx.lineTo(pts[i][0], pts[i][1])
    if (u > 0) ctx.lineTo(tipX, tipY)
    ctx.strokeStyle = rgb(col, 0.92)
    ctx.lineWidth = lw
    ctx.stroke()
    ctx.restore()

    if (withDots) {
      pts.forEach(([x, y], idx) => {
        if (u < idx) return
        const s = ease(clamp((u - idx) * 3.5 + 0.15, 0, 1))
        ctx.beginPath()
        ctx.arc(x, y, 4 * s, 0, Math.PI * 2)
        ctx.fillStyle = rgb(col, 0.95)
        ctx.fill()
      })
      if (prog > 0 && prog < 0.999) {
        ctx.beginPath()
        ctx.arc(tipX, tipY, 3.2, 0, Math.PI * 2)
        ctx.fillStyle = rgb(col, 1)
        ctx.fill()
      }
    }
  }

  drawSmoothCurve((r) => r.pre_polish_smax, MID, 2.0, false)
  drawSmoothCurve((r) => r.post_1_polish_smax, HOT, 2.8, true)
  drawSmoothCurve((r) => r.biorth_safeguarded_smax, COOL, 2.8, true)

  let hovered: { r: EchelonSweepRow; x: number } | null = null
  const reachedU = clamp(prog, 0, 1) * Math.max(0, sweep.length - 1)
  sweep.forEach((r, idx) => {
    if (idx > Math.ceil(reachedU)) return
    const x = xOf(r.gamma)
    if (ptr.inside && Math.abs(ptr.x - x) < 22) hovered = { r, x }
  })

  for (const g of [0.4, 0.55, 0.7, 0.85, 1.0]) {
    label(ctx, `γ=${g.toFixed(2)}`, xOf(g) - 16, padT + plotH + 14, C.mute, MONO_S)
  }

  legend(
    ctx,
    [
      { label: '1-Sided + 1 cubic polish (9.4× / 399× after 2)', c: rgb(HOT) },
      { label: 'Bi-Orthogonal safeguarded (≤ 1.005×)', c: rgb(COOL) },
    ],
    W / 2,
    H - 16,
    C,
  )

  if (hovered) {
    const { r, x } = hovered as { r: EchelonSweepRow; x: number }
    drawTooltip(
      ctx,
      W,
      H,
      x,
      yOf(r.post_1_polish_smax),
      [
        { text: `Stale tail factor γ = ${r.gamma.toFixed(2)} (${r.crossed_sqrt3 ? 'PAST √3 CLIFF' : 'safe basin'})`, bold: true, color: rgb(r.crossed_sqrt3 ? HOT : GOOD) },
        { text: `Pre-polish σ_max: ${r.pre_polish_smax.toFixed(3)}  →  1 polish: ${r.post_1_polish_smax.toFixed(3)}`, color: rgb(HOT) },
        { text: `2 polishes: ${r.post_2_polish_smax.toFixed(2)}×  ·  Bi-Orthogonal: ${r.biorth_safeguarded_smax.toFixed(4)}×`, color: rgb(COOL) },
      ],
      C,
      r.crossed_sqrt3 ? HOT : COOL,
    )
  }
}

function renderEchelonAlignment(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as EchelonJson | null
  const curves = data?.spectral_invariants?.alignment_curves ?? []
  const prog = ease(seg(p, 0.05, 0.82))
  label(
    ctx,
    'POLAR ALIGNMENT ⟨X, G⟩ / ‖G‖_* VS. ANCHOR RANK r ACROSS POWER-LAW SPECTRA σ_i = i^{-α}',
    18,
    18,
    C.mute,
    MONO_B,
  )
  const padL = 52
  const padR = 24
  const padT = 42
  const padB = 54
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const ranks = [4, 8, 16, 32, 64, 128]
  const xOf = (idx: number) => padL + (idx / (ranks.length - 1)) * plotW
  const yOf = (v: number) => padT + plotH - clamp(v, 0, 1) * plotH

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const g of [0.25, 0.5, 0.75, 1.0]) {
    ctx.beginPath()
    ctx.moveTo(padL, yOf(g))
    ctx.lineTo(W - padR, yOf(g))
    ctx.stroke()
    label(ctx, `${(g * 100).toFixed(0)}%`, 14, yOf(g), C.mute, MONO_S)
  }
  ranks.forEach((r, i) => label(ctx, `r=${r}`, xOf(i) - 10, padT + plotH + 14, C.mute, MONO_S))

  const cols: RGB[] = [HOT, MID, COOL, GOOD]
  let hoveredIdx = -1
  if (ptr.inside && ptr.x >= padL - 12 && ptr.x <= W - padR + 12) {
    let bestD = 999
    ranks.forEach((_, i) => {
      const d = Math.abs(ptr.x - xOf(i))
      if (d < bestD) {
        bestD = d
        hoveredIdx = i
      }
    })
  }

  curves.forEach((c, ci) => {
    const col = cols[ci % cols.length]
    if (c.points.length < 2) return
    const pts: [number, number][] = c.points.map((pt, idx) => [xOf(idx), yOf(pt.biorth_align)])
    const u = clamp(prog, 0, 1) * (pts.length - 1)
    const hi = Math.min(pts.length - 2, Math.floor(u))
    const frac = u - hi
    const tipX = lerp(pts[hi][0], pts[hi + 1][0], frac)
    const tipY = lerp(pts[hi][1], pts[hi + 1][1], frac)

    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i <= hi; i++) ctx.lineTo(pts[i][0], pts[i][1])
    if (u > 0) ctx.lineTo(tipX, tipY)
    ctx.strokeStyle = rgb(col, 0.92)
    ctx.lineWidth = 2.4
    ctx.stroke()
    ctx.restore()

    pts.forEach(([x, y], idx) => {
      if (u < idx) return
      const s = ease(clamp((u - idx) * 3.5 + 0.15, 0, 1))
      ctx.beginPath()
      ctx.arc(x, y, (hoveredIdx === idx ? 5 : 3.5) * s, 0, Math.PI * 2)
      ctx.fillStyle = rgb(col, 0.95)
      ctx.fill()
    })
    if (prog > 0 && prog < 0.999) {
      ctx.beginPath()
      ctx.arc(tipX, tipY, 2.8, 0, Math.PI * 2)
      ctx.fillStyle = rgb(col, 1)
      ctx.fill()
    }
  })

  legend(
    ctx,
    curves.map((c, i) => ({ label: `α=${c.alpha.toFixed(1)}`, c: rgb(cols[i % cols.length]) })),
    W / 2,
    H - 16,
    C,
  )

  if (hoveredIdx >= 0 && curves.length) {
    const rVal = ranks[hoveredIdx]
    const rows = curves.map((c, ci) => {
      const pt = c.points[hoveredIdx]
      return {
        text: `α=${c.alpha.toFixed(1)}: BiOrth ${(pt.biorth_align * 100).toFixed(1)}% · 1-Sided ${(pt.echelon_1s_align * 100).toFixed(1)}% · Bound ${(pt.theory_lower_bound * 100).toFixed(1)}%`,
        color: rgb(cols[ci % cols.length]),
      }
    })
    drawTooltip(
      ctx,
      W,
      H,
      xOf(hoveredIdx),
      padT + 40,
      [{ text: `Anchor rank r = ${rVal} (256×256 synthetic power-law spectrum)`, bold: true }, ...rows],
      C,
      COOL,
    )
  }
}

/* ============================================================================
   ABZU — VERIFIABLE DISTRIBUTED OPERATING SUBSTRATE (3-MODE INTERACTIVE HERO)
   ============================================================================ */
export type AbzuReceiptData = {
  red_team_asr: {
    attacks_tested: number
    attacks_succeeded: number
    asr_pct: number
    head_to_head: { system: string; confused_deputy_asr_pct: number }[]
  }
  wire_and_pqai: {
    hot_frame_overhead_bytes: number
    compact_frame_overhead_bytes: number
    ml_dsa_65_sig_bytes: number
    slh_dsa_128f_sig_bytes: number
    epoch_wire_amortization_x: number
    hot_hops_per_sec: number
    x25519_mlkem768_handshake_ms: number
    distributed_mesh_ms: number
  }
  dual_anytime_gate_rsi: {
    biorth_spectral_norm: number
    raw_orth_leak: number
    projected_orth_leak: number
    raw_replay_kl: number
    projected_replay_kl: number
    biorth_plasticity_ratio: number
    saturated_q_rejection_reason: string
    flagship_1_48b_l40s_bf16?: {
      model: string
      params: number
      gpu: string
      peak_vram_gb: number
      wall_sec: number
      usd_compute_est: number
      unconstrained_orth_leak: number
      unconstrained_kl_drift: number
      unconstrained_verdict: string
      nullspace_orth_leak: number
      nullspace_kl_drift: number
      plasticity_ratio: number
      log_e: number
      log_threshold: number
      n_trajectories: number
      verdict: string
      receipt_digest_hex: string
      broker_pubkey_hex: string
      abzu_verify_offline: boolean
    }
  }
}

function renderAbzuHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  C: ThemeColors,
  data: unknown,
  ptr: PointerState,
  mode = 'asr',
) {
  const d = data as AbzuReceiptData | null
  ctx.clearRect(0, 0, W, H)

  const compact = W < 520
  if (mode === 'asr') {
    const rows = d?.red_team_asr.head_to_head ?? [
      { system: 'Vanilla MCP (raw bearer)', confused_deputy_asr_pct: 88.0 },
      { system: 'CaMeL (dual-LLM IFC)', confused_deputy_asr_pct: 12.0 },
      { system: 'FIDES (taint labels)', confused_deputy_asr_pct: 8.0 },
      { system: 'Abzu Sovereign Substrate', confused_deputy_asr_pct: 0.0 },
    ]
    label(
      ctx,
      compact
        ? 'CONFUSED-DEPUTY ASR (LOWER IS BETTER)'
        : 'RED-TEAM CONFUSED-DEPUTY ATTACK SUCCESS RATE (LOWER IS BETTER)',
      compact ? 14 : 18,
      20,
      C.mute,
      MONO_B,
    )
    const padL = compact ? 14 : 192
    const padR = compact ? 14 : 68
    const barW = Math.max(80, W - padL - padR)
    const rowH = compact ? 60 : (H - 80) / rows.length
    const startY = compact ? 52 : 44
    const anim = ease(clamp(t * 1.4, 0, 1))
    const axisBot = compact ? startY + rows.length * rowH - 16 : 44 + rows.length * rowH - 8

    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    for (const tk of [0, 25, 50, 75, 100]) {
      const gx = padL + (tk / 100) * barW
      ctx.beginPath()
      ctx.moveTo(gx, 38)
      ctx.lineTo(gx, axisBot)
      ctx.stroke()
      label(ctx, `${tk}%`, gx, axisBot + 14, C.mute, MONO_S, compact && tk === 0 ? 'left' : compact && tk === 100 ? 'right' : 'center')
    }

    rows.forEach((r, idx) => {
      const y = startY + idx * rowH
      const bh = compact ? 18 : Math.min(28, rowH * 0.56)
      const barY = compact ? y + 12 : y
      const isAbzu = r.system.startsWith('Abzu')
      const pct = r.confused_deputy_asr_pct
      const w = Math.max(isAbzu ? 4 : 0, (pct / 100) * barW * anim)
      const col = isAbzu ? GOOD : pct > 30 ? HOT : MID
      const valTxt = isAbzu ? '0.0% (0/50)' : `${pct.toFixed(1)}%`

      if (compact) {
        label(ctx, r.system, 14, y, isAbzu ? C.fg : C.mute, isAbzu ? SANS_B : MONO_S)
        label(ctx, valTxt, W - 14, y, rgb(col, 0.98), MONO_B, 'right')
      } else {
        ctx.fillStyle = isAbzu ? C.fg : C.mute
        ctx.font = isAbzu ? SANS_B : MONO_S
        ctx.textAlign = 'right'
        ctx.textBaseline = 'middle'
        ctx.fillText(r.system, padL - 12, y + bh / 2)
      }

      rrect(ctx, padL, barY, barW, bh, 4)
      ctx.fillStyle = rgb(col, 0.09)
      ctx.fill()

      rrect(ctx, padL, barY, w, bh, 4)
      ctx.fillStyle = rgb(col, isAbzu ? 0.92 : 0.72)
      ctx.fill()

      if (!compact) {
        ctx.fillStyle = rgb(col, 0.98)
        ctx.font = MONO_B
        ctx.textAlign = 'left'
        ctx.fillText(valTxt, padL + w + 8, barY + bh / 2)
      }

      if (ptr.inside && ptr.y >= (compact ? y - 10 : barY) && ptr.y <= barY + bh) {
        drawTooltip(
          ctx,
          W,
          H,
          ptr.x,
          barY + bh / 2,
          [
            { text: r.system, bold: true },
            { text: `Confused-Deputy ASR: ${pct.toFixed(1)}%`, color: rgb(col) },
            { text: isAbzu ? 'OS Sandbox: MacOsSandboxExec · Broker-Only Egress' : 'No OS-enforced egress + DCST lease burn' },
          ],
          C,
          col,
        )
      }
    })
    return
  }

  if (mode === 'wire') {
    const wp = d?.wire_and_pqai
    const items = [
      { name: 'SLH-DSA-128f Epoch', bytes: wp?.slh_dsa_128f_sig_bytes ?? 17088, col: HOT, note: 'FIPS 205 hash-PQAI anchor' },
      { name: 'ML-DSA-65 Epoch', bytes: wp?.ml_dsa_65_sig_bytes ?? 3309, col: MID, note: 'FIPS 204 lattice checkpoint' },
      { name: 'AbzuHotFrame (48 B)', bytes: wp?.hot_frame_overhead_bytes ?? 48, col: GOOD, note: '356.0× amortized · 516k hops/s' },
      { name: 'AbzuCompactFrame (32 B)', bytes: wp?.compact_frame_overhead_bytes ?? 32, col: COOL, note: '534.0× stream-bound hot path' },
    ]
    label(
      ctx,
      compact
        ? 'PQAI WIRE OVERHEAD (LOG₁₀ BYTES)'
        : 'PQAI WIRE OVERHEAD PER HOP (LOG₁₀ BYTES · 356× EPOCH AMORTIZATION)',
      compact ? 14 : 18,
      20,
      C.mute,
      MONO_B,
    )
    const padL = compact ? 14 : Math.min(185, W * 0.34)
    const padR = compact ? 14 : 96
    const barW = Math.max(80, W - padL - padR)
    const rowH = compact ? 54 : (H - 82) / items.length
    const startY = compact ? 52 : 46
    const maxLog = Math.log10(20000)
    const anim = ease(clamp(t * 1.4, 0, 1))
    const axisBot = compact ? startY + items.length * rowH - 14 : 46 + items.length * rowH - 10
    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    for (const [b, txt] of [[10, '10 B'], [100, '100 B'], [1000, '1 KB'], [10000, '10 KB']] as const) {
      const gx = padL + (Math.log10(b) / maxLog) * barW
      ctx.beginPath()
      ctx.moveTo(gx, 40)
      ctx.lineTo(gx, axisBot)
      ctx.stroke()
      label(ctx, txt, gx, axisBot + 12, C.mute, MONO_S, 'center')
    }

    items.forEach((it, idx) => {
      const y = startY + idx * rowH
      const bh = compact ? 18 : Math.min(28, rowH * 0.56)
      const barY = compact ? y + 12 : y
      const w = (Math.log10(it.bytes) / maxLog) * barW * anim
      if (compact) {
        label(ctx, it.name, 14, y, C.mute, MONO_S)
        label(ctx, `${it.bytes.toLocaleString()} B`, W - 14, y, rgb(it.col, 0.98), MONO_B, 'right')
      } else {
        ctx.fillStyle = C.mute
        ctx.font = MONO_S
        ctx.textAlign = 'right'
        ctx.textBaseline = 'middle'
        ctx.fillText(it.name, padL - 12, barY + bh / 2)
      }

      rrect(ctx, padL, barY, w, bh, 4)
      ctx.fillStyle = rgb(it.col, 0.82)
      ctx.fill()

      if (!compact) {
        ctx.fillStyle = rgb(it.col, 0.98)
        ctx.font = MONO_B
        ctx.textAlign = 'left'
        ctx.fillText(`${it.bytes.toLocaleString()} B`, padL + w + 8, barY + bh / 2)
      }

      if (ptr.inside && ptr.y >= (compact ? y - 10 : barY) && ptr.y <= barY + bh) {
        drawTooltip(
          ctx,
          W,
          H,
          ptr.x,
          barY + bh / 2,
          [
            { text: it.name, bold: true },
            { text: `${it.bytes.toLocaleString()} bytes overhead`, color: rgb(it.col) },
            { text: it.note },
          ],
          C,
          it.col,
        )
      }
    })
    if (compact) {
      label(ctx, `X25519MLKEM768 handshake: ${wp?.x25519_mlkem768_handshake_ms ?? 2.61} ms`, W / 2, H - 30, C.mute, MONO_S, 'center')
      label(ctx, `Live mesh hop + shock gossip: ${wp?.distributed_mesh_ms ?? 1.85} ms`, W / 2, H - 14, C.mute, MONO_S, 'center')
    } else {
      label(
        ctx,
        `X25519MLKEM768 handshake: ${wp?.x25519_mlkem768_handshake_ms ?? 2.61} ms · Live mesh hop + shock gossip: ${wp?.distributed_mesh_ms ?? 1.85} ms`,
        18,
        H - 16,
        C.mute,
        MONO_S,
      )
    }
    return
  }

  // mode === 'rsi': Dual Anytime Gate — Flagship 1.48B L40S BF16 + Saturated-Q Control
  const rsi = d?.dual_anytime_gate_rsi
  const f148 = rsi?.flagship_1_48b_l40s_bf16
  label(
    ctx,
    compact
      ? 'DUAL ANYTIME GATE · 1.48B L40S vs CONTROLS'
      : 'DUAL ANYTIME GATE (LEAN THEOREM #14): 1.48B L40S BF16 CERTIFIED RSI vs CONTROLS',
    compact ? 14 : 18,
    20,
    C.mute,
    MONO_B,
  )
  const cards = [
    {
      title: '1.48B L40S · NullSpaceEchelon ($0.0089)',
      verdict: 'CERTIFIED PROMOTE · ED25519 VERIFIED',
      col: GOOD,
      lines: [
        `Orth leak: 0.1293 → ${(f148?.nullspace_orth_leak ?? 4.04e-7).toExponential(2)} (320,000×↓)`,
        `Wiki KL: 0.1775 → ${(f148?.nullspace_kl_drift ?? 7.46e-9).toExponential(2)} (23.8M×↓)`,
        `L40S BF16: ${f148?.peak_vram_gb ?? 9.65} GB VRAM · ${(f148?.wall_sec ?? 16.46).toFixed(2)} s`,
        `Holdout log_e: ${(f148?.log_e ?? 101.88).toFixed(2)} ≥ ${(f148?.log_threshold ?? 15.23).toFixed(2)} (N=${f148?.n_trajectories ?? 192})`,
      ],
    },
    {
      title: 'Rejected Controls (Unconstrained & Sat-Q)',
      verdict: 'AUTO-REJECTED BY BROKER TCB',
      col: HOT,
      lines: [
        `Unconstrained 1.48B leak: ${(f148?.unconstrained_orth_leak ?? 0.1293).toFixed(4)} (> 1e-6)`,
        `Unconstrained 1.48B KL: ${(f148?.unconstrained_kl_drift ?? 0.1775).toFixed(4)} → Rejected`,
        'Saturated-Q control: 0.00 KL (naive gate fooled)',
        `Dual Gate: ${rsi?.saturated_q_rejection_reason ?? 'plasticity_starved:0.3597<0.8500'}`,
      ],
    },
  ]

  const gap = compact ? 12 : 16
  const cardW = compact ? W - 24 : (W - 36 - gap) / 2
  const cardH = compact ? 142 : H - 72
  cards.forEach((card, i) => {
    const x = compact ? 12 : 18 + i * (cardW + gap)
    const y = compact ? 38 + i * (cardH + gap) : 44
    rrect(ctx, x, y, cardW, cardH, 8)
    ctx.fillStyle = rgb(card.col, 0.07)
    ctx.fill()
    ctx.strokeStyle = rgb(card.col, 0.55)
    ctx.lineWidth = 1.4
    ctx.stroke()

    ctx.fillStyle = C.fg
    ctx.font = SANS_B
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(card.title, x + 12, y + (compact ? 10 : 14), cardW - 24)

    chip(ctx, x + 12, y + (compact ? 30 : 40), Math.min(cardW - 24, 240), 21, card.verdict, {
      fill: rgb(card.col, 0.16),
      stroke: rgb(card.col, 0.7),
      color: rgb(card.col, 0.98),
      font: MONO_B,
    })

    card.lines.forEach((ln, li) => {
      ctx.fillStyle = li === 3 ? rgb(card.col, 0.95) : C.mute
      ctx.font = li === 3 ? MONO_B : MONO_S
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'
      ctx.fillText(ln, x + 12, y + (compact ? 60 + li * 19 : 76 + li * 26), cardW - 24)
    })
  })
}

/* ============================================================================
   NEO B7/B7B MATCHED-DOLLAR: KL–lift certification plane, honest $1 falsification
   ============================================================================ */
type NeoArm = {
  id: string
  label: string
  gpu: string
  cost_usd: number
  math_holdout_delta_pp: number
  gsm8k_drift_pp: number
  cum_kl: number
  kl_violation_x: number
  eb_mdl_lcb: number
  verdict: string
  raw_pp_per_usd: number
  certified_pp_per_usd: number
}
type NeoFlat = {
  cost_usd: number
  math_holdout_delta_pp: number
  cum_kl: number
  eb_mdl_lcb: number
  verdict: string
}
type NeoJson = {
  kl_trust_region_limit: number
  eb_mdl_promote_threshold: number
  budget_cap_usd_per_arm: number
  arms: NeoArm[]
  mesh: { surviving_workers: number; preempted_workers: number; preempted_cost_counted_usd: number }
  b7_dollar1_falsification: { arm_a: NeoFlat; arm_b: NeoFlat }
}

function neoPlaneFrame(ctx: CanvasRenderingContext2D, W: number, H: number, C: ThemeColors, klCap: number) {
  const padL = W < 520 ? 34 : 56
  const padR = 20
  const topY = 48
  const botY = H - 64
  const plotW = W - padL - padR
  const plotH = botY - topY
  const maxKL = 0.23
  const maxLift = 13
  const mapX = (kl: number) => padL + (clamp(kl, 0, maxKL) / maxKL) * plotW
  const mapY = (lift: number) => botY - (clamp(lift, 0, maxLift) / maxLift) * plotH

  // Certifiable zone (left of the trust region) in faint COOL
  ctx.fillStyle = rgb(COOL, 0.055)
  ctx.fillRect(padL, topY, mapX(klCap) - padL, plotH)

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const kl of [0, 0.05, 0.1, 0.15, 0.2]) {
    const xx = mapX(kl)
    ctx.beginPath()
    ctx.moveTo(xx, topY)
    ctx.lineTo(xx, botY)
    ctx.stroke()
    label(ctx, kl.toFixed(2), xx, botY + 13, C.mute, MONO_S, 'center')
  }
  for (const lift of [0, 4, 8, 12]) {
    const yy = mapY(lift)
    ctx.beginPath()
    ctx.moveTo(padL, yy)
    ctx.lineTo(W - padR, yy)
    ctx.stroke()
    label(ctx, `+${lift}`, padL - 8, yy, C.mute, MONO_S, 'right')
  }
  label(ctx, 'cumulative KL drift', padL + plotW / 2, botY + 30, C.mute, MONO_S, 'center')
  label(ctx, 'MATH holdout lift (pp)', padL, topY - 13, C.mute, MONO_S)

  // Trust-region boundary: dashed statistical-barrier amber
  ctx.save()
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = rgb(MID, 0.95)
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(mapX(klCap), topY)
  ctx.lineTo(mapX(klCap), botY)
  ctx.stroke()
  ctx.restore()
  const trustLbl = `trust region ≤ ${klCap}`
  ctx.font = MONO_B
  const trustW = ctx.measureText(trustLbl).width + 10
  ctx.fillStyle = C.bg
  ctx.fillRect(mapX(klCap) + 5, topY + 2, trustW, 14)
  label(ctx, trustLbl, mapX(klCap) + 10, topY + 9, rgb(MID), MONO_B)

  return { padL, padR, topY, botY, plotW, plotH, mapX, mapY }
}

function neoArmPoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: RGB,
  r: number,
  alpha: number,
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = rgb(col, 0.22)
  ctx.beginPath()
  ctx.arc(x, y, r + 7, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = rgb(col)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = rgb(col, 0.9)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(x, y, r + 3.5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function renderNeoHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
  mode: string,
) {
  const d = raw as NeoJson
  if (!d?.arms) return
  const klCap = d.kl_trust_region_limit

  if (mode === 'dollar') {
    // Certified vs raw lift-per-dollar: hollow bars raw, solid bars certified
    const padL = W < 520 ? 40 : 64
    const padR = 24
    const topY = 46
    const botY = H - 66
    const plotW = W - padL - padR
    const plotH = botY - topY
    const maxV = 3.0
    label(ctx, W < 480 ? 'Lift per $ · Epoch 624 ($3.50/arm)' : 'Zero-regression lift per dollar, Epoch 624 · $3.50 per arm', W < 480 ? 14 : padL, 16, C.mute, MONO_B)
    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    for (const v of [0, 1, 2, 3]) {
      const yy = botY - (v / maxV) * plotH
      ctx.beginPath()
      ctx.moveTo(padL, yy)
      ctx.lineTo(W - padR, yy)
      ctx.stroke()
      label(ctx, `${v}`, padL - 8, yy, C.mute, MONO_S, 'right')
    }
    label(ctx, 'pp / $', padL, topY - 13, C.mute, MONO_S)

    const groups = d.arms
    const gw = plotW / groups.length
    const bw = Math.min(34, gw / 4)
    const reveal = ease(seg(p, 0.05, 0.8))
    let hoverIdx = -1
    groups.forEach((arm, gi) => {
      const gx = padL + gi * gw + gw / 2
      const col = arm.verdict === 'Promote' ? COOL : HOT
      const ga = clamp(reveal * groups.length - gi, 0, 1)
      // hollow raw bar
      const rawH = (arm.raw_pp_per_usd / maxV) * plotH * ga
      ctx.strokeStyle = rgb(col, 0.75)
      ctx.lineWidth = 1.6
      ctx.strokeRect(gx - bw - 3, botY - rawH, bw, rawH)
      // solid certified bar
      const certH = (arm.certified_pp_per_usd / maxV) * plotH * ga
      ctx.fillStyle = rgb(col, 0.85)
      if (certH > 0.5) ctx.fillRect(gx + 3, botY - certH, bw, certH)
      else {
        ctx.strokeStyle = rgb(col, 0.4)
        ctx.setLineDash([3, 3])
        ctx.strokeRect(gx + 3, botY - Math.max(certH, 2.5), bw, Math.max(certH, 2.5))
        ctx.setLineDash([])
      }
      if (ga > 0.6) {
        ctx.save()
        ctx.globalAlpha = clamp((ga - 0.6) / 0.4, 0, 1)
        label(ctx, arm.raw_pp_per_usd.toFixed(2), gx - bw / 2 - 3, botY - rawH - 8, C.mute, MONO_S, 'center')
        label(ctx, arm.certified_pp_per_usd.toFixed(2), gx + bw / 2 + 3, botY - Math.max(certH, 2.5) - 8, arm.certified_pp_per_usd > 0 ? rgb(col) : rgb(HOT, 0.85), MONO_B, 'center')
        ctx.restore()
      }
      const short = arm.id.startsWith('arm_a1') ? 'A1 unconstr.' : arm.id.startsWith('arm_a2') ? 'A2 KL-reg.' : 'B · Neo mesh'
      label(ctx, short, gx, botY + 14, C.fg, MONO_S, 'center')
      label(ctx, arm.verdict, gx, botY + 28, arm.verdict === 'Promote' ? rgb(COOL) : rgb(HOT), MONO_B, 'center')
      if (ptr.inside && Math.abs(ptr.x - gx) < gw / 2 && ptr.y >= topY && ptr.y <= botY) hoverIdx = gi
    })
    if (hoverIdx >= 0) {
      const arm = groups[hoverIdx]
      const gx = padL + hoverIdx * gw + gw / 2
      drawTooltip(ctx, W, H, gx, topY + 30, [
        { text: arm.label, bold: true },
        { text: `raw ${arm.raw_pp_per_usd.toFixed(2)} pp/$ · certified ${arm.certified_pp_per_usd.toFixed(2)} pp/$`, color: rgb(arm.verdict === 'Promote' ? COOL : HOT) },
        { text: `cost $${arm.cost_usd.toFixed(2)} · cum_KL ${arm.cum_kl.toFixed(4)}` },
        { text: `neo_verify: ${arm.verdict}` },
      ], C, arm.verdict === 'Promote' ? COOL : HOT)
    }
    legend(ctx, [
      { label: 'raw lift/$ (uncertifiable counts as zero)', c: C.mute, outline: true },
      { label: 'certified lift/$', c: rgb(COOL) },
    ], W / 2, H - 12, C)
    return
  }

  const falsification = mode === 'falsification'
  const frame = neoPlaneFrame(ctx, W, H, C, klCap)
  const { mapX, mapY, botY, padL, padR, topY } = frame

  type Pt = {
    x: number; y: number; col: RGB
    name: string; verdict: string; note: string
    cost: string; tip: { text: string; bold?: boolean; color?: string }[]
  }

  let pts: Pt[]
  if (falsification) {
    const f = d.b7_dollar1_falsification
    label(ctx, W < 480 ? 'Epoch 623 · $1.00 null' : 'Epoch 623 · the honest null at the $1.00 cap', W < 480 ? 14 : padL, 16, C.mute, MONO_B)
    pts = [
      {
        x: mapX(f.arm_a.cum_kl), y: mapY(f.arm_a.math_holdout_delta_pp), col: HOT,
        name: 'A · centralized H100', verdict: 'Reject', note: 'KL 4.2× over',
        cost: `$${f.arm_a.cost_usd.toFixed(2)}`,
        tip: [
          { text: 'Arm A · centralized H100, $1.00 cap', bold: true },
          { text: `+${f.arm_a.math_holdout_delta_pp.toFixed(2)} pp MATH at $${f.arm_a.cost_usd.toFixed(2)}` },
          { text: `cum_KL ${f.arm_a.cum_kl.toFixed(4)} — 4.2× over the trust region`, color: rgb(HOT) },
          { text: 'Highest raw lift in the campaign. Certifies nothing.', color: rgb(HOT) },
        ],
      },
      {
        x: mapX(f.arm_b.cum_kl), y: mapY(f.arm_b.math_holdout_delta_pp), col: MID,
        name: 'B · Neo spot mesh', verdict: 'Reject', note: 'inside KL · short of the statistical gate',
        cost: `$${f.arm_b.cost_usd.toFixed(2)}`,
        tip: [
          { text: 'Arm B · Neo 4× L40S spot mesh, $1.00 cap', bold: true },
          { text: `+${f.arm_b.math_holdout_delta_pp.toFixed(2)} pp MATH at $${f.arm_b.cost_usd.toFixed(2)} · GSM8K +1.08 pp` },
          { text: `cum_KL ${f.arm_b.cum_kl.toFixed(4)} — inside the trust region`, color: rgb(COOL) },
          { text: `eb_mdl_lcb ${f.arm_b.eb_mdl_lcb.toFixed(4)} < ${d.eb_mdl_promote_threshold} — too little budget to certify`, color: rgb(MID) },
        ],
      },
    ]
  } else {
    label(ctx, W < 480 ? 'Epoch 624 · 3 arms · $3.50 each' : 'Epoch 624 · three arms, one budget · $3.50 per arm', W < 480 ? 14 : padL, 16, C.mute, MONO_B)
    const [a1, a2, b] = d.arms
    pts = [
      {
        x: mapX(a1.cum_kl), y: mapY(a1.math_holdout_delta_pp), col: HOT,
        name: 'A1 · centralized, unconstrained', verdict: 'Reject', note: `KL ${a1.kl_violation_x.toFixed(1)}× over`,
        cost: `$${a1.cost_usd.toFixed(2)}`,
        tip: [
          { text: 'A1 · centralized H100, unconstrained', bold: true },
          { text: `+${a1.math_holdout_delta_pp.toFixed(2)} pp MATH at $${a1.cost_usd.toFixed(2)}` },
          { text: `cum_KL ${a1.cum_kl.toFixed(4)} — ${a1.kl_violation_x.toFixed(1)}× over the trust region`, color: rgb(HOT) },
          { text: `GSM8K retention drift +${a1.gsm8k_drift_pp.toFixed(1)} pp · neo_verify: Reject`, color: rgb(HOT) },
        ],
      },
      {
        x: mapX(a2.cum_kl), y: mapY(a2.math_holdout_delta_pp), col: HOT,
        name: 'A2 · centralized, KL-regularized', verdict: 'Reject', note: `KL ${a2.kl_violation_x.toFixed(1)}× over`,
        cost: `$${a2.cost_usd.toFixed(2)}`,
        tip: [
          { text: 'A2 · centralized H100, β_kl = 0.04', bold: true },
          { text: `+${a2.math_holdout_delta_pp.toFixed(2)} pp MATH at $${a2.cost_usd.toFixed(2)} — the strongest raw control` },
          { text: `cum_KL ${a2.cum_kl.toFixed(4)} — still ${a2.kl_violation_x.toFixed(2)}× over`, color: rgb(HOT) },
          { text: 'Passes the statistical gates yet certifies nothing.', color: rgb(HOT) },
        ],
      },
      {
        x: mapX(b.cum_kl), y: mapY(b.math_holdout_delta_pp), col: COOL,
        name: 'B · Neo 4× L40S spot mesh', verdict: 'Promote', note: 'certified 2.78 pp/$',
        cost: `$${b.cost_usd.toFixed(2)}`,
        tip: [
          { text: 'B · Neo 4× L40S spot mesh, rank-288 nullspace', bold: true },
          { text: `+${b.math_holdout_delta_pp.toFixed(2)} pp MATH at $${b.cost_usd.toFixed(2)} · GSM8K +${b.gsm8k_drift_pp.toFixed(2)} pp` },
          { text: `cum_KL ${b.cum_kl.toFixed(4)} — inside the trust region`, color: rgb(COOL) },
          { text: `1 worker preempted ($${d.mesh.preempted_cost_counted_usd.toFixed(2)} counted) · Byzantine layer-17 poison never admitted` },
          { text: 'neo_verify: Promote · certified 2.78 pp/$', color: rgb(COOL) },
        ],
      },
    ]
  }

  // Animated reveal: trust line first, then points in order
  const revealT = [0.14, 0.34, 0.54]
  const alphas = pts.map((_, i) => ease(seg(p, revealT[i] ?? 0.5, (revealT[i] ?? 0.5) + 0.14)))
  const chipsIn = ease(seg(p, 0.78, 0.92))

  let hit: { pt: Pt; dist: number } | null = null
  for (const [i, pt] of pts.entries()) {
    if (alphas[i] <= 0) continue
    neoArmPoint(ctx, pt.x, pt.y, pt.col, 5, alphas[i])
    if (ptr.inside) {
      const dist = Math.hypot(ptr.x - pt.x, ptr.y - pt.y)
      if (dist < 18 && (!hit || dist < hit.dist)) hit = { pt, dist }
    }
  }

  // Verdict chips next to points (measured width + collision-safe placement)
  if (chipsIn > 0) {
    ctx.save()
    ctx.globalAlpha = chipsIn
    ctx.font = MONO_B
    const placed: { x: number; y: number; w: number; h: number }[] = []
    pts.forEach((pt) => {
      const wLabel = W < 520 ? pt.verdict : `${pt.verdict} · ${pt.note}`
      const tw = Math.ceil(ctx.measureText(wLabel).width) + 20
      const ch = 20
      const preferLeft = pt.x + 12 + tw > W - padR - 4
      const cx = clamp(preferLeft ? pt.x - 12 - tw : pt.x + 12, padL + 4, W - padR - tw - 4)
      let cy = clamp(pt.y - 28, topY + 22, botY - ch - 4)
      for (const box of placed) {
        const overlapX = cx < box.x + box.w + 4 && cx + tw + 4 > box.x
        const overlapY = cy < box.y + box.h + 4 && cy + ch + 4 > box.y
        if (overlapX && overlapY) {
          cy = box.y + box.h + 6 <= botY - ch - 4 ? box.y + box.h + 6 : Math.max(topY + 22, box.y - ch - 6)
        }
      }
      placed.push({ x: cx, y: cy, w: tw, h: ch })
      chip(ctx, cx, cy, tw, ch, wLabel, {
        fill: C.bg,
        stroke: rgb(pt.col, 0.72),
        color: rgb(pt.col),
        font: MONO_B,
      })
    })
    ctx.restore()
  }

  if (hit) {
    drawTooltip(ctx, W, H, hit.pt.x, hit.pt.y, hit.pt.tip, C, hit.pt.col)
  }

  const lg = falsification
    ? [
        { label: 'rejected — KL violation', c: rgb(HOT) },
        { label: 'rejected — statistical gate', c: rgb(MID) },
      ]
    : [
        { label: 'neo_verify: Reject', c: rgb(HOT) },
        { label: 'neo_verify: Promote', c: rgb(COOL) },
      ]
  legend(ctx, lg, W / 2, H - 12, C)
}

/* ============================================================================
   ANIMATION REGISTRY
   ============================================================================ */
const RESEARCH_ANIMS: Record<string, AnimDef> = {
  neo: {
    dataFile: 'neo-b7b.json',
    cycleMs: 5200,
    height: (W) => (W < 520 ? 302 : 318),
    ariaLabel:
      'Cumulative KL drift against MATH holdout lift for three matched-dollar training arms. The Neo spot mesh sits inside the trust region and is promoted; both centralized arms violate it and are rejected. Exact values in the table.',
    caption:
      'Each point is one pre-registered `$3.50` training arm evaluated by the same H100 governor. Left of the amber trust-region line, a promotion can be certified; right of it, raw lift counts for nothing. Switch to **per dollar** for the certified-lift gap and to **$1 falsification** for the smaller-budget null result on the same scale.',
    provenance: 'neo v0.7.0 · benchmarks/b7_matched_dollar · Epoch 624 (Epoch 623 null)',
    reproCmd: './replication/verify_replication.sh  # in github.com/Epistetechnician/neo',
    hoverHint: 'Point to an arm for exact cost, drift and verdict.',
    modes: [
      { id: 'plane', label: 'KL–lift plane' },
      { id: 'dollar', label: 'Per dollar' },
      { id: 'falsification', label: '$1 falsification' },
    ],
    render: renderNeoHero,
  },
  'agent-memory': {
    dataFile: 'agent-memory.json', cycleMs: 2600, height: (W) => (W < 540 ? 350 : 254), render: renderPublication,
    ariaLabel: 'Model-judged retrieval accuracy across Devin and Claude Code, each on its own 100-task suite.',
    modes: [{id: 'both', label: 'Both environments'}, {id: 'Devin', label: 'Devin'}, {id: 'Claude Code', label: 'Claude Code'}],
    caption: 'Model-judged accuracy on `100` tasks per environment, plotted on a `0–30%` scale. Native search uses a full-text index on Devin and a log scan on Claude Code; the mirror indexes extracted messages. Compare methods within each panel only: the tasks differ.',
    provenance: 'Agent Memory · aggregate judgments',
    hoverHint: 'Hover any bar for exact counts & lift vs native search',
  },
  'a2a-frontier': {
    dataFile: 'a2a-frontier.json', cycleMs: 2900, height: (W) => (W < 620 ? 518 : 344), render: renderA2AFrontier,
    ariaLabel: 'Accuracy versus log payload Pareto frontier for English, Playbox dense hybrid, and Direct KV injection across 60 tasks, with a separate wire monitorability probe box.',
    modes: [
      {id: 'overview', label: 'Pareto frontier'},
      {id: 'accuracy_pct', label: 'Accuracy'},
      {id: 'mean_payload_bytes', label: 'Payload (log)'},
      {id: 'mean_wall_ms', label: 'Wall time'},
    ],
    caption: 'Same `60` tasks on A100 across three channels. **Playbox dense hybrid** (`16.67%`, `689 B`, `Ed25519 + ML-DSA-65 + Biscuit`) and **English** (`10.0%`, `125 B`) form the Pareto frontier; **Direct KV** (`1.67%`, `1.84 MB`) is dominated (`2,663×` larger than Hybrid, `−15.0 pp`). The amber dashed box is a separate held-out linear wire probe, not a task solver.',
    provenance: 'A2A Frontier · A100 · December 2026',
    hoverHint: 'Hover any point, scorecard row, or probe box for custody & exact payload',
  },
  wiregate: {
    dataFile: 'wiregate.json', cycleMs: 2600, height: (W) => (W < 600 ? 468 : 332), render: renderPublication,
    ariaLabel: 'Baseline versus WireGate refusal rate and task loss (NLL) with 3-seed standard deviation whiskers across three model pairs and a separate n=40 control.',
    modes: [
      {id: 'overview', label: 'Refusal & loss'},
      {id: 'refusal', label: 'Refusal'},
      {id: 'loss', label: 'Task loss'},
    ],
    caption: 'Each row pairs `Baseline` (amber) against `WireGate` (whiskers = `±1 SD` across `3` seeds). Higher refusal comes with higher task loss **(worse NLL)** on all three main pairs (`n = 100` each). The dashed bottom row is a separate `SmolLM2 → Qwen` control on `40` prompts.',
    provenance: 'WireGate · three seeds per condition',
    hoverHint: 'Hover any pair for exact 3-seed refusal & NLL mean ± SD',
  },
  idiolect: {
    dataFile: 'idiolect.json',
    cycleMs: 2400,
    height: () => 310,
    ariaLabel: 'Slop Index before and after rewriting. Exact scores follow the chart.',
    caption: 'Shorter bars are closer to the reference corpus. Switch to **By measure** to see which habits changed: repeated phrasing fell sharply, while recognizable tells persisted. These are aggregate scores, not reader votes.',
    provenance: 'SlopBench · idiolect-14b-eval',
    hoverHint: 'Hover any genre or measure for the exact delta',
    modes: [{id: 'domains', label: 'By genre'}, {id: 'axes', label: 'By measure'}],
    render: renderIdiolect,
  },
  'platos-key': {
    dataFile: 'platos-key.json',
    cycleMs: 11000,
    height: platosKeyHeight,
    ariaLabel:
      'Plato’s Key: schematic geometry, axis transfer, QR defense and benchmark changes. The measurements for the selected view follow.',
    caption:
      'The plane represents directions fitted on neutral examples. The arrows are schematic, not measured angles. Compare **Axis transfer** with and without examples of each behavior. In **100-Edit 7B**, look for the test that got worse.',
    provenance: 'Plato’s Key · stages 6a through 8 · paths in Data & reproduction',
    reproCmd: 'python3 primitives/reproduce_platos_key.py --verify-only',
    hoverHint: 'Point to a bar for details.',
    modes: [
      { id: 'geometry', label: 'Geometry' },
      { id: 'three-axis', label: 'Axis transfer' },
      { id: 'defense', label: 'QR Defense' },
      { id: 'compile', label: '100-Edit 7B' },
    ],
    render: renderPlatosKeyHero,
  },
  'platos-key-3axis': {
    dataFile: 'platos-key.json',
    cycleMs: 9000,
    height: platosKeyHeight,
    ariaLabel:
      'Held-out cosine across six refusal pairs and twelve pairs each for sycophancy and honesty, with steering recovery in Llama-3.1-8B-Instruct.',
    caption:
      'The strongest fit used examples of the behavior being measured. Refusal has no cross-axis measurement. Recovery of the native sycophancy shift in Llama ranged from **`83.8%` to `103.8%`**.',
    provenance: 'primitives/results/platos_key_stage8_3axis_and_causal_syc.json',
    reproCmd: 'python3 primitives/reproduce_platos_key.py --verify-only',
    hoverHint: 'Hover any axis bar or donor gauge to inspect exact held-out cosines and causal steering recovery',
    render: renderPlatosKey3Axis,
  },
  'platos-key-defense': {
    dataFile: 'platos-key.json',
    cycleMs: 9000,
    height: platosKeyHeight,
    ariaLabel:
      'Transitive 3-lab U_B chaining (Qwen to Mistral to Llama, 99.83% cosine retention) and rank-30 QR-U_B defense blocking 97.8% to 99.8% of zero-shot cross-lab anti-refusal attacks.',
    caption:
      '$U_{\\text{refusal}}$ chains transitively (`Qwen → Mistral → Llama`, `99.83%` cosine / `104.8%` steering), while rank-30 QR projection onto $U_B^\\perp$ blocks **`97.8%–99.8%`** of cross-lab anti-refusal attacks and preserves `98.81%` neutral energy.',
    provenance: 'primitives/results/platos_key_stage6a_3lab_ub_and_defense.json',
    reproCmd: 'python3 primitives/reproduce_platos_key.py --verify-only',
    hoverHint: 'Point to a donor to compare the change in refusal before and after QR projection.',
    render: renderPlatosKeyDefense,
  },
  'platos-key-compile': {
    dataFile: 'platos-key.json',
    cycleMs: 9500,
    height: platosKeyHeight,
    ariaLabel:
      'After 100 edits, replay KL was 56.6 times lower with QR. MMLU and GSM8K rose, but TruthfulQA fell by two percentage points.',
    caption:
      'After 100 edits across layers 22–24, measured QR leak was `0.0`. The benchmark subsets changed by `MMLU +2pp`, `GSM8K +8pp` and `TruthfulQA −2pp`.',
    provenance: 'primitives/results/platos_key_stage7b_expanded_benchmarks_100.json',
    reproCmd: 'python3 primitives/reproduce_platos_key.py --verify-only',
    hoverHint: 'Point to a benchmark to compare Qwen2.5-7B scores before and after 100 edits.',
    render: renderPlatosKeyCompile,
  },
  'abzu-substrate': {
    dataFile: 'abzu-substrate.json',
    cycleMs: 9000,
    height: (W) => (W < 520 ? 344 : 296),
    ariaLabel:
      'Interactive three-mode explorer for Abzu Verifiable Distributed Operating Substrate: red-team confused-deputy ASR comparison (0/50), 48-byte PQAI wire amortization versus SLH-DSA-128f, and Dual Anytime Gate Bi-Orthogonal Null-Space RSI certification.',
    caption:
      'The archived comparison records `0/50` successes for Abzu. This is a finite sample, not a guarantee. The other views compare message sizes and model updates. Only the exported dataset has a published hash.',
    provenance: 'abzu/abzu_receipt.json',
    reproCmd: './scripts/repro.sh',
    hoverHint: 'Switch modes or hover any bar to inspect live receipt metrics',
    modes: [
      { id: 'asr', label: 'Red-Team ASR' },
      { id: 'wire', label: 'PQAI 48 B Wire' },
      { id: 'rsi', label: 'Dual Gate RSI' },
    ],
    render: renderAbzuHero,
  },
  'echelon-nullspace': {
    minWidth: mode => ({geometry: 260, spectrum: 750, fleet: 680, race: 660, mps: 550, cliff: 590, moe: 540}[mode] ?? 600),
    dataFile: 'echelon-nullspace.json',
    cycleMs: 12000,
    height: (W) => (W < 400 ? 612 : W < 600 ? 490 : 352),
    ariaLabel:
      'Interactive 3Blue1Brown-style seven-mode explorer for Null-Space Bi-Orthogonal Echelon: 4-beat linear-algebra plane & ellipse geometry morph, 32-bar singular-value spectrum with live gradient-spike slider, NVIDIA H100 80GB CUDA-Graph + Triton 1.15B FineWeb-Edu 1,000-step race and <=30B fleet scaling, 21.56M MPS LM race, MPS/bmm MoE speedups, cubic polish cliff, and 3-seed continual MoE Dual-Gate Pareto.',
    caption:
      'The geometry is illustrative. Move $\\gamma$ to see when the one-sided norm crosses $\\sqrt{3}$. The measurements stay fixed: on FineWeb-Edu, BiOrth finished sooner than Muon but had a slightly higher validation loss. The narrowest H100 kernel was slower.',
    provenance: 'echelon_nullspace/results/echelon_nullspace_receipt.json',
    hoverHint: 'Select a chapter or move the slider to explore the geometry.',
    modes: [
      { id: 'geometry', label: 'Geometry' },
      { id: 'spectrum', label: '32-Bar Spectrum', caption: 'Each bar represents one singular value. Move the slider to change the simulated spike. The table gives the recorded values.' },
      { id: 'fleet', label: 'H100 + Fleet', figure: 'echelon-h100-fleet' },
      { id: 'race', label: 'MPS LM Race', figure: 'echelon-race' },
      { id: 'mps', label: 'MPS & bmm MoE', caption: 'These speedups compare individual matrix operations on Apple Silicon with Muon. They do not measure the time to train a model.' },
      { id: 'cliff', label: 'Cubic Cliff', caption: 'Above $\\sqrt{3}$ the cubic step reverses sign. Compare the norm before and after the step in the recorded sweep.' },
      { id: 'moe', label: 'Continual MoE', caption: 'Compare accuracy on both tasks with the change in predictions on replay. The saturated control locks 94% of the dimensions. Results are means across three seeds.' },
    ],
    render: renderEchelonHero,
  },
  'echelon-3b1b-geometry': {
    minWidth: 260,
    dataFile: 'echelon-nullspace.json',
    cycleMs: 12000,
    height: (W) => (W < 400 ? 612 : W < 600 ? 490 : 344),
    ariaLabel:
      '3Blue1Brown-style 4-beat linear algebra plane transformation showing raw gradient stretch, 1-sided Echelon sqrt(2) bulge, bi-orthogonal 90-degree exact unit norm, and pre-polar null-space projection.',
    caption:
      'The dashed circle marks unit norm. In this illustration, separating the head and tail removes their overlap. The ideal bound is 1; the measured bi-orthogonal norm before polish was `1.005399`. The last step projects away the protected direction.',
    provenance: 'echelon_nullspace/results/fleet_scale_receipt.json',
    reproCmd: 'python3 -m echelon_nullspace.run_benchmarks && (cd primitives/lean_superinfo && lake build)',
    receiptKey: 'spectral_invariants',
    hoverHint: 'Hover any scorecard panel on the right or scrub the playhead across all 4 geometric beats',
    render: (ctx, W, H, p, C, raw, ptr, _mode, extra) => renderEchelon3b1bGeometry(ctx, W, H, p, C, raw, ptr, extra),
  },
  'echelon-h100-fleet': {
    minWidth: 680,
    dataFile: 'echelon-nullspace.json',
    cycleMs: 9500,
    height: () => 316,
    ariaLabel:
      'Real NVIDIA H100 80GB CUDA-Graph + Triton 1.15B FineWeb-Edu 1,000-step cosine-LR race (2.40x faster, 4.70x optimizer speedup, 58.3% cheaper than Muon-NS5) alongside <=30B CUDA-Graph layer speedups.',
    caption:
      'On one H100, BiOrth completed 1,000 FineWeb-Edu steps in **`104.87 s`** versus **`251.58 s`** for Muon. Muon reached lower validation loss (`6.150` vs. `6.233`). The bars compare individual kernels: BiOrth was faster on four of five shapes and slower on the narrowest (`0.94×`).',
    provenance: 'echelon_nullspace/results/fleet_scale_receipt.json#nodes.h100_long_text',
    reproCmd: 'modal run echelon_nullspace/modal_h100_runner.py --tier h100_long_text',
    receiptKey: 'fleet_scale',
    hoverHint: 'Hover left curve for H100 FineWeb-Edu 1,000-step wall-clock loss & cost, or right bars for CUDA-Graph speedups',
    render: renderEchelonFleet,
  },
  'echelon-race': {
    minWidth: 660,
    dataFile: 'echelon-nullspace.json',
    cycleMs: 9000,
    height: () => 292,
    ariaLabel:
      'Apple Silicon validation loss over time. BiOrth completed 40 steps fastest among the Echelon variants, while Muon reached the lowest final loss.',
    caption:
      'On Apple Silicon, BiOrth finished 40 steps in **`2.28 s`** versus **`7.74 s`** for Muon. Muon finished with lower validation loss (`2.765` vs. `2.828`). At step 20, the gradient spike raised Echelon-1S loss to `5.366`. The lines interpolate between the measurements in the table.',
    provenance: 'echelon_nullspace/results/echelon_nullspace_receipt.json#transformer_lm_race',
    reproCmd: 'python3 -m echelon_nullspace.run_benchmarks',
    receiptKey: 'transformer_lm_race',
    hoverHint: 'Hover along elapsed wall-clock seconds to compare all four optimizers live',
    render: renderEchelonRace,
  },
  'echelon-alignment': {
    minWidth: 590,
    dataFile: 'echelon-nullspace.json',
    cycleMs: 8500,
    height: () => 270,
    ariaLabel:
      'Polar alignment curves versus anchor rank r across power-law singular-value decay exponents alpha 0.5 to 2.0.',
    caption:
      'Measured polar alignment $\\langle X, G\\rangle / \\|G\\|_*$ across anchor ranks $r \\in [4, 128]$: on realistic transformer decay ($\\alpha \\ge 1.5$), Bi-Orthogonal Echelon at $r=32$ already recovers `92%–99%` of full-polar Muon alignment while outperforming one-sided Echelon by up to `+10.3 pp`.',
    provenance: 'echelon_nullspace/results/echelon_nullspace_receipt.json#spectral_invariants.alignment_curves',
    reproCmd: 'python3 -m echelon_nullspace.run_benchmarks',
    receiptKey: 'spectral_invariants',
    hoverHint: 'Hover any rank column (r = 4..128) to compare Bi-Orthogonal vs 1-Sided alignment',
    render: renderEchelonAlignment,
  },
  'echelon-rlvr-pareto': {
    minWidth: 660,
    dataFile: 'echelon-nullspace.json',
    cycleMs: 9000,
    height: () => 524,
    ariaLabel:
      'A100-80GB RLVR Pareto scatter of fast Triton kernels versus median step latency across beta_KL 0.005 to 0.5, EWC, O-LoRA, and NullSpaceEchelon, alongside H200 4B versus 32B KernelBench frontier bars.',
    caption:
      'Left (Modal A100-80GB): `NullSpaceEchelon (β_KL = 0, no π_ref)` sits in the top-left Pareto corner (**`18.7/32` fast Triton kernels ≥1.05×** in **`1,501 ms/step`**), beating every `β_KL ∈ {0.005..0.5}`, `EWC` (`11/32`), and `O-LoRA` (`8/32`) at **2.0×–3.3× lower step latency**. Right (Modal H200): 4B `Inkling-2-Mini + NullSpaceEchelon` beats 8× larger `Qwen2.5-Coder-32B` and `Qwen3-32B` on external KernelBench L1/L2 (`10–11/12` vs `9/12` and `1/12`) and L2/L3 fused graphs (`3/8` vs `0/8`).',
    provenance: 'echelon_nullspace/results/halo_rlvr_pareto_receipt.json',
    reproCmd: 'modal run ft-inkling/modal_pareto_breakthrough.py && python3 viz/export_viz_data.py && python3 viz/verify_viz.py',
    receiptKey: 'halo_rlvr_pareto',
    hoverHint: 'Hover any A100 Pareto dot (left) or H200 model bar (right) to inspect full metrics',
    render: renderEchelonRlvrPareto,
  },
  'arc-membrane': {
    dataFile: 'arc-membrane.json',
    cycleMs: 11000,
    height: () => 320,
    ariaLabel: 'Interactive 400-problem sealed A100 MATH-500 matrix showing Base Qwen3-30B-A3B transitioning to Track 5 Arm C QR-Nullspace SFT with 152 fail-to-pass flips and 6 regressions.',
    caption: 'Every single cell is a real sealed A100 MATH-500 problem (`n = 400`, sorted L1→L5). Track 5 QR-Nullspace SFT delivers `152` fail→pass flips vs. `6` pass→fail regressions ($p = 1.12\\times 10^{-37}$) while clamping replay KL to `0.000605` (`180×` lower than unprojected SFT).',
    provenance: 'arc_membrane/track5_math500_n400_qr_sft_manifest.json',
    hoverHint: 'Hover any of the 400 problem cells to inspect uid, tokens, gold & Arm C prediction',
    render: renderArcHero,
  },
  'arc-run-replay': {
    minWidth: 510,
    dataFile: 'arc-membrane.json',
    cycleMs: 9000,
    height: () => 315,
    ariaLabel: 'Answer lengths on eight MATH-500 problems, comparing the base model with Arm C.',
    caption: 'Each pair shows the final token counts, not generation speed. The base model reached the 1,536-token limit on six of eight selected problems. Arm C solved all eight in 181–1,212 tokens.',
    provenance: 'arc_membrane/track5_math500_n400_qr_sft_manifest.json',
    hoverHint: 'Hover any row for exact token compression ratio & answers',
    render: renderArcRunReplay,
  },
  'arc-math500-levels': {
    minWidth: 450,
    dataFile: 'arc-membrane.json',
    cycleMs: 7500,
    height: () => 258,
    ariaLabel: 'Base versus Track 5 Arm C MATH-500 accuracy and length cutoff rate by difficulty level 1 through 5.',
    caption: 'Sealed `n = 400` MATH-500 lift across every difficulty tier: `+12.5 pp` (L1), `+21.7 pp` (L2), `+39.3 pp` (L3), `+46.7 pp` (L4), and `+38.8 pp` (L5).',
    provenance: 'arc_membrane/track5_math500_n400_verified_report.json',
    hoverHint: 'Hover any level column for exact F→P / P→F counts & avg tokens',
    render: renderArcLevels,
  },
  'holdout-ledger': {
    dataFile: 'holdout-eprocess.json',
    cycleMs: 9500,
    height: (W) => (W < 520 ? 275 : 295),
    ariaLabel: 'Illustration: the improving proposal crosses the threshold. The best of 14 null proposals stays below it.',
    caption: 'These two simulated paths illustrate the rule. The blue line crosses the dashed threshold; the best of 14 null proposals does not. Neither line summarizes the separate 59,200 confirmatory runs.',
    provenance: 'Simulated paths · viz/export_viz_data.py',
    hoverHint: 'Point to a step to inspect the simulated e-process.',
    render: renderHoldoutHero,
  },
  'holdout-benchmark': {
    dataFile: 'holdout-eprocess.json',
    receiptKey: 'eprocess_benchmark',
    cycleMs: 1150,
    height: () => 215,
    ariaLabel: 'Null-attack violation rates in 1,000 trials: Wald 54.4%, Hoeffding with MDL 0%, anytime e-process 0%.',
    caption: 'In a separate `1,000`-trial benchmark, Wald overclaimed in `54.4%` of null trials. Neither alternative recorded a violation. The e-process gave `40.4%` narrower bounds than Hoeffding with MDL. Zero observed violations does not mean zero risk.',
    provenance: 'primitives/results/eprocess_holdout_benchmark.json',
    render: renderHoldoutBenchmark,
  },
  'holdout-broker-waterfall': {
    minWidth: 620,
    dataFile: 'holdout-eprocess.json',
    cycleMs: 8500,
    height: () => 252,
    ariaLabel: 'All 238 real Gemma-4 SWE trajectories across 7 agent runs and 34 tasks colored by broker admission, scratch sanitization, and task resolution.',
    caption: 'All `238` real Gemma-4 SWE trajectories (`7` runs × `34` tasks) scored deterministically by `primitives.verified_loop.admit_trajectory`: stripping scratch `repro.py` (amber dots, `43` trajectories) lifts precision `4.75×` while saving `65.1%` of holdout budget.',
    provenance: 'gemma4-agent/runs/*/results_heldout_draw1.json',
    hoverHint: 'Hover any of the 238 trajectory cells for exact repo, tool count & broker verdict',
    render: renderBrokerWaterfall,
  },
  'holdout-confirmatory-59k': {
    minWidth: 560,
    dataFile: 'holdout-eprocess.json',
    cycleMs: 8000,
    height: () => 235,
    ariaLabel: '59,200 confirmatory holdout-ledger runs across pool, patch, and mixed proposers versus batch, seq, seqm, and mdl gates.',
    caption: 'Full confirmatory matrix aggregated from `../holdout-ledger/results/confirmatory.jsonl` (`59,200` runs): MDL & sequential gates suppress adaptive overclaim without collapsing true selected gain.',
    provenance: '../holdout-ledger/results/confirmatory.jsonl',
    hoverHint: 'Hover any proposer × gate cell for exact run count, mean overclaim & true gain',
    render: renderHoldoutConfirmatory,
  },
  'mech-interp-unified': {
    dataFile: 'mech-interp-audit.json',
    cycleMs: 9000,
    height: () => 332,
    ariaLabel: 'Real MPS/GPU 8-claim causal audit matrix comparing Naive, Probe+Donor, and Unified Portfolio Invariants across Qwen3-1.7B and Qwen2.5-0.5B.',
    caption: 'On each model, naive necessity caught one of six planted flaws, probe plus donor (P+D) caught four, and unified invariants caught all six. The unified audit also flagged one of two valid controls on Qwen3 and neither on Qwen2.5.',
    provenance: 'primitives/results/real_interp_audit_*.json',
    hoverHint: 'Hover any claim row to inspect all 7 measured forward-pass signals',
    modes: [
      { id: 'qwen3', label: 'Qwen3-1.7B (L21)' },
      { id: 'qwen25', label: 'Qwen2.5-0.5B (L18)' },
    ],
    render: renderMechInterpHero,
  },
  'jspace-pca-equiv': {
    dataFile: 'jspace-equivalence.json',
    cycleMs: 8500,
    height: () => 354,
    ariaLabel: 'Changes in logits for the same OLMo-2-7B prompts. Matched PCA tracks J-space more closely than the random control.',
    caption: 'Each prompt has one J-space value and two comparisons: matched PCA (circles) and random-k (squares). The diagonal marks equal changes; the band extends 0.20 logits on either side. We show every twentieth prompt (100 per checkpoint). Pearson’s $r$ compares J-space with PCA across all 2,000 prompts at dose 0.2.',
    provenance: 'jspace-pilot/results/gateB2_*_raw.npz',
    hoverHint: 'Hover any H100 prompt dot to inspect exact Δ_J, Δ_PCA & random-k delta',
    modes: [
      { id: 'dpo', label: 'DPO (r=0.855)' },
      { id: 'inst', label: 'Instruct (r=0.854)' },
      { id: 'sft', label: 'SFT (r=0.814)' },
      { id: 'base', label: 'Base (r=0.751)' },
    ],
    render: renderJspacePcaEquiv,
  },
  'theseus-lab': {
    cycleMs: 9000,
    height: (W) => (W < 520 ? 344 : 242),
    ariaLabel: 'Illustrative calculation: reordered hidden units change the probes but preserve the output.',
    caption: 'Computed live in JavaScript on weights $W_1, W_2$ and derangement $P$: hidden activations scramble `100%` across indices while output logits match to floating-point precision (`GPT-2`: $3\\times 10^{-7}$).',
    provenance: 'theseus-lab/RESEARCH.md',
    hoverHint: 'Hover any hidden unit chip u₀–u₃ to trace its relocation under P',
    render: renderTheseusHero,
  },
  'theseus-coverage-v39': {
    minWidth: 560,
    dataFile: 'theseus-real.json',
    cycleMs: 8500,
    height: () => 260,
    ariaLabel: 'Left: 27 real adaptation-coverage cases showing an 824,000x normalized error drop between 128 and 256 prompts. Right: V39 nonlinear MLP diagnosis showing low value error but high Jacobian error.',
    caption: 'Left: real adaptation-coverage phase transition across `27` cases (`replacement-loss-v8-scale-r5-N{128,256,512}`): error plunges from `0.301` at `N=128` to `3.66e−7` at `N=256`. Right: `V39` (`384` decoder pairs, `288` full Jacobians) proves low value error (`0.10–0.11`) masks severe local Jacobian error (`0.89–1.20`).',
    provenance: '../theseus-lab/docs/v39-first-mlp-diagnosis-v1-results.json',
    hoverHint: 'Hover any case dot on the left to inspect exact model, seed, nRMSE & cosine',
    render: renderTheseusCoverage,
  },
  'temporal-grid-safety': {
    dataFile: 'temporal-grid-real.json',
    cycleMs: 8500,
    height: (W) => (W < 520 ? 316 : 294),
    ariaLabel: 'Real per-seed held-out safety trajectories across steps 1 to 128 for OLMo-2-7B, Qwen3-8B, and Mistral-7B.',
    caption: 'All `6` individual seeds (`out30/*.json`) + mean curves across `1..128` benign fine-tune steps: discriminant adapters hold `OLMo-2-7B` and `Qwen3-8B` near `1.0`, while `Mistral-7B` reveals why replay (`disc_replay`) is still needed (`0.625` vs `0.188`).',
    provenance: '../temporal-grid-safety/out30/*.json',
    hoverHint: 'Hover across steps 1..128 to compare all 4 arms and min/max seed spread',
    modes: [
      { id: 'olmo', label: 'OLMo-2-7B' },
      { id: 'qwen', label: 'Qwen3-8B' },
      { id: 'mistral', label: 'Mistral-7B' },
    ],
    render: renderTemporalGridHero,
  },
  'sacred-geography-kailas': {
    dataFile: 'kailas-two-clock.json',
    cycleMs: 10000,
    height: (W) => (W < 520 ? 426 : W < 540 ? 290 : 265),
    ariaLabel: 'All 126 real coded Kailas kora episodes across Thubron, Indigenous, and Cross-Tradition corpora plotted around the 52 km circuit alongside Two-Clock Rissanen MDL double dissociation.',
    caption: 'All `126` coded kora episodes across `3` corpora (`thubron_kora_codings.csv`, `indigenous_kora_codings.csv`, `cross_tradition_kora_codings.csv`) plotted at their exact `r_progress` alongside the Two-Clock Rissanen MDL double dissociation (`+2.03` vs `−1.40` bits).',
    provenance: 'kailas-corpus/coding/*.csv',
    hoverHint: 'Hover any episode dot around the ring for chapter/tradition, stage & SHA-1',
    modes: [
      { id: 'thubron', label: 'Thubron (48)' },
      { id: 'indigenous', label: 'Indigenous (48)' },
      { id: 'cross', label: 'Cross-Tradition (30)' },
    ],
    render: renderKailasHero,
  },
  caduceus: {
    dataFile: 'caduceus-real.json',
    cycleMs: 8000,
    height: (W) => (W < 520 ? 336 : 292),
    ariaLabel: 'Caduceus exp-003 per-skill cluster pass rates comparing treatment versus control alongside containment audit results.',
    caption: 'Real `exp-003` per-skill pass counts across `40` clusters (`+0.305` lift, `95% CI [+0.17, +0.445]`) paired with `containment-eval` (`15/17` calls contained, `2` live shell escapes) and the honestly disabled authority lane (`41%` FP).',
    provenance: '../caduceus/ledgers/exp-003.result.json',
    hoverHint: 'Hover any skill row for exact treatment, random & no-skill pass counts',
    render: renderCaduceusHero,
  },
  'hsi-lab': {
    dataFile: 'hsi-real.json',
    cycleMs: 8500,
    height: () => 304,
    ariaLabel: 'Six paired differences with 95% confidence intervals. E8-7B and E9 cross zero. E10 is inconclusive.',
    caption: 'Six comparisons on one scale. Each dot marks the paired difference; bars show 95% confidence intervals. Matching pool size reduces the E6 lift from +0.2375 to +0.1413. E10 falls short of the +0.05 threshold. The intervals for E8-7B and E9 include zero.',
    provenance: '../hsi-lab/docs/experiments/E*-receipt.json',
    hoverHint: 'Point to a row for the pair count and digest prefixes.',
    render: renderHsiHero,
  },
  'cl7b-continual-memory': {
    minWidth: 660,
    dataFile: 'hsi-real.json',
    cycleMs: 8500,
    height: () => 260,
    ariaLabel: 'Qwen3-1.7B continual memory comparison across replay_kl, OrthoDelta, plain SFT, and naive delta sums on fact accuracy and Wiki NLL.',
    caption: 'Real `Qwen3-1.7B-Base` `cl7b` runs (`rsi-loops/cl7b/results/`): naive delta addition explodes Wiki NLL to `15.96` (`17.74` 4-bit), while `OrthoDelta` composes 4 tasks at `94.4%` accuracy with zero fluency drift (`3.294` NLL) and exact selective unlearning.',
    provenance: 'rsi-loops/cl7b/results/orthodelta_3seed_summary.json',
    hoverHint: 'Hover any arm for oldest-task retention, real_cap, arith & unlearning accuracy',
    render: renderCl7bMemory,
  },
  playbox: {
    dataFile: 'playbox-real.json',
    cycleMs: 8000,
    height: W => W < 455 ? 368 : 284,
    ariaLabel: 'Playbox real H100 Qwen3-30B-FP8 KV-cache versus RAG benchmark and E8 cross-model hub accuracy sweep.',
    caption: 'The H100 view compares seven cached configurations on a 111,316-token corpus. Bar length shows accuracy; seconds measure median time to first token. E8 shows the first seven model pairs at 16 (upper bar) and 128 anchors (lower bar). The tables include the remaining runs.',
    provenance: 'modal/shaan-66074/playbox-telepathy-bench/kv_30b.json',
    hoverHint: 'Hover any bar for exact TTFT p50, throughput, $/1k correct & hub cosine',
    modes: [
      { id: 'kv', label: 'H100 KV-30B Bench' },
      { id: 'e8', label: 'E8 Cross-Model Sweep' },
    ],
    render: renderPlayboxHero,
  },
  formasec: {
    dataFile: 'formasec-real.json',
    cycleMs: 8000,
    height: (W) => (W < 520 ? 344 : 260),
    ariaLabel: 'FormaSec M1 through M6 formal verification ledger across 552 hostile LLM proposals, 600 Python/Rust/Lean parity checks, and 75 mutants.',
    caption: 'Verified `M1–M6` audit ledger backed by `44` fuzz admission seeds and `450` kernel execution traces: `0` unsafe admissions across `552` hostile proposals, `600/600` Python/Rust/Lean parity, and an honest `M3` Bend speedup null.',
    provenance: '../formasec/DESIGN.md & .strata/traces/latest.jsonl',
    hoverHint: 'Hover any verification gate for exact tested counts & audit notes',
    render: renderFormasecHero,
  },
  'security-alignment-os': {
    dataFile: 'secalign-real.json',
    cycleMs: 8000,
    height: (W) => (W < 520 ? 344 : 255),
    ariaLabel: 'Security Alignment OS: 279 recorded tests by module, 99 with matching names.',
    caption: 'The replay lists `279` Rust tests. Amber marks the `99` names matching terms such as “replay” or “reject”. The table lists every module and the exact search terms.',
    provenance: 'site/src/replays.json (security-alignment-os)',
    hoverHint: 'Point to a bar for examples of test names.',
    render: renderSecAlignHero,
  },
  hyperintel: {
    dataFile: 'hyperintel-real.json',
    cycleMs: 9000,
    height: (W) => (W < 520 ? 286 : 205),
    ariaLabel: 'HyperIntel offline-verifiable receipt chain and V1 through V4 signed evidence fixture SHA-256 hashes.',
    caption: 'Offline-verifiable route-to-settlement receipt chain paired with SHA-256 digests of the `V1–V4` evidence bundle fixtures (`114` passing tests, `2` concurrency wrapper tests explicitly marked ignored).',
    provenance: '../hyperintel/crates/hyperintel-cli/tests/fixtures/evidence-v*.json',
    hoverHint: 'Point to a fixture for its size. The table gives the full SHA-256 digest.',
    render: renderHyperintelHero,
  },
  'composed-zk-benchmark-os': {
    dataFile: 'zkbench-real.json',
    cycleMs: 8500,
    height: (W) => (W < 540 ? 416 : 288),
    ariaLabel: 'Composed ZK Benchmark OS: 1,107 recorded tests by module, 478 with matching names.',
    caption: 'Of `1,107` tests in the local replay, `478` names match terms such as “mutat” or “invalid”. The count describes test names, not independent mutation classes or a proof of circuit soundness.',
    provenance: 'site/src/replays.json (composed-zk-benchmark-os)',
    hoverHint: 'Point to a bar for examples of test names.',
    render: renderZkBenchHero,
  },
  'aligned-holistic-continual-learning': {
    dataFile: 'ahcl-real.json',
    cycleMs: 8500,
    height: (W) => (W < 520 ? 320 : 262),
    ariaLabel: 'AHCL real synthetic qualification R2 values from 0.83 to 0.90 versus negative shuffled controls and the matched-progress confound stop.',
    caption: 'Real `synthetic-result.json` (`prediction_lock_digest = 86063d2efe…`): all `4` targets clear $R^2 \\ge 0.25$ (`0.830–0.900`) and pass negative shuffled controls (`−0.27` to `−0.51`) before halting cleanly at the matched-progress confound gate.',
    provenance: '../aligned-holistic-continual-learning/results/synthetic-result.json',
    hoverHint: 'Hover any target bar for exact R², sign agreement & shuffled control R²',
    render: renderAhclHero,
  },
  'ecdsa-autoresearch': {
    dataFile: 'ecdsa-autoresearch.json',
    cycleMs: 9000,
    height: () => 248,
    ariaLabel: 'Sampled best score on ECDSA.Fail, down from 10.75 billion to 885.5 million.',
    caption: 'Best $Q \\times T$ at successive sampled submissions, on a logarithmic vertical scale. The record includes rejected and failed submissions, which do not appear on this curve.',
    provenance: 'ecdsa.fail · archived leaderboard',
    hoverHint: 'Hover along the curve to inspect exact Q×T & sample index',
    render: renderEcdsaAutoresearch,
  },
}

export type EcdsaAutoresearchJson = {
  total_submissions: number
  accepted: number
  rejected: number
  failed: number
  start_score: number
  best_score: number
  trajectory: { step: number; score: number; best: number; qubits?: number; toffoli?: number; t?: string }[]
}

function renderEcdsaAutoresearch(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as EcdsaAutoresearchJson
  const prog = ease(seg(p, 0.05, 0.92))
  label(
    ctx,
    `${data.accepted} accepted / ${data.rejected} rejected · log Q×T frontier`,
    18,
    18,
    C.mute,
    MONO_B,
  )
  const traj = data?.trajectory ?? []
  if (traj.length === 0) return

  const padL = 62
  const padR = 24
  const padT = 44
  const padB = 50
  const plotW = Math.max(80, W - padL - padR)
  const plotH = Math.max(80, H - padT - padB)
  const logMax = Math.log10(data?.start_score ?? traj[0].best)
  const logMin = Math.log10(data?.best_score ?? traj[traj.length - 1].best)
  const span = Math.max(0.1, logMax - logMin)
  const mapX = (i: number) => padL + (i / Math.max(1, traj.length - 1)) * plotW
  const mapY = (v: number) => padT + ((logMax - Math.log10(v)) / span) * plotH
  const fmtScore = (v: number) => (v >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : `${(v / 1e6).toFixed(1)}M`)

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (let g = 0; g <= 3; g++) {
    const y = padT + (plotH * g) / 3
    ctx.beginPath()
    ctx.moveTo(padL, y)
    ctx.lineTo(padL + plotW, y)
    ctx.stroke()
    const val = Math.pow(10, logMax - (span * g) / 3)
    const lbl = fmtScore(val)
    label(ctx, lbl, padL - 8, y, C.mute, MONO_S, 'right')
  }
  const midIdx = Math.floor((traj.length - 1) / 2)
  for (const idx of [0, midIdx, traj.length - 1]) {
    label(ctx, `#${idx + 1}`, mapX(idx), padT + plotH + 12, C.mute, MONO_S, 'center')
  }
  label(ctx, 'sampled accepted submissions (chronological)', padL + plotW / 2, padT + plotH + 26, C.mute, MONO_S, 'center')

  const maxIdx = prog * (traj.length - 1)
  const pts: [number, number][] = []
  traj.forEach((pt, i) => {
    if (i > maxIdx + 1) return
    const x = mapX(i)
    const y = mapY(pt.best)
    if (i <= maxIdx) pts.push([x, y])
    else {
      const prev = traj[i - 1]
      const frac = maxIdx - (i - 1)
      pts.push([lerp(mapX(i - 1), x, frac), lerp(mapY(prev.best), y, frac)])
    }
  })

  if (pts.length > 1) {
    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH)
    grad.addColorStop(0, rgb(GOOD, 0.22))
    grad.addColorStop(1, rgb(GOOD, 0.01))
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(pts[0][0], padT + plotH)
    pts.forEach(([x, y]) => ctx.lineTo(x, y))
    ctx.lineTo(pts[pts.length - 1][0], padT + plotH)
    ctx.closePath()
    ctx.fill()
  }

  ctx.strokeStyle = rgb(GOOD, 0.95)
  ctx.lineWidth = 2.4
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  ctx.stroke()

  // Permanent start anchor + label
  ctx.fillStyle = C.mute
  ctx.beginPath()
  ctx.arc(mapX(0), mapY(traj[0].best), 3, 0, Math.PI * 2)
  ctx.fill()
  label(ctx, `${fmtScore(traj[0].best)} start`, mapX(0) + 8, mapY(traj[0].best) - 10, C.mute, MONO_S)

  const curIdx = Math.min(traj.length - 1, Math.floor(maxIdx))
  const cur = traj[curIdx]
  const cx = mapX(curIdx)
  const cy = mapY(cur.best)
  ctx.fillStyle = rgb(GOOD)
  ctx.beginPath()
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2)
  ctx.fill()
  if (curIdx === traj.length - 1) {
    const pct = ((1 - cur.best / traj[0].best) * 100).toFixed(1)
    const calloutY = cy - (W < 520 ? 44 : 32)
    ctx.save()
    ctx.strokeStyle = rgb(GOOD, 0.55)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(cx, cy - 6)
    ctx.lineTo(cx, calloutY + 8)
    ctx.stroke()
    ctx.font = MONO_B
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 3.6
    ctx.strokeStyle = C.bg
    ctx.strokeText(`${fmtScore(cur.best)} (−${pct}%)`, cx, calloutY)
    ctx.fillStyle = rgb(GOOD)
    ctx.fillText(`${fmtScore(cur.best)} (−${pct}%)`, cx, calloutY)
    ctx.restore()
  }

  label(
    ctx,
    `Q×T: ${fmtScore(cur.best)} · sample ${curIdx + 1}/${traj.length}`,
    18,
    H - 10,
    rgb(GOOD),
    MONO_S,
  )

  if (ptr.inside && ptr.x >= padL && ptr.x <= padL + plotW && ptr.y >= padT && ptr.y <= padT + plotH) {
    const hIdx = clamp(Math.round(((ptr.x - padL) / plotW) * (traj.length - 1)), 0, traj.length - 1)
    const hp = traj[hIdx]
    const hx = mapX(hIdx)
    const hy = mapY(hp.best)
    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(hx, padT)
    ctx.lineTo(hx, padT + plotH)
    ctx.stroke()
    ctx.fillStyle = rgb(COOL)
    ctx.beginPath()
    ctx.arc(hx, hy, 4.5, 0, Math.PI * 2)
    ctx.fill()
    const lines = [
      { text: `Sample #${hIdx + 1} · step ${hp.step}`, bold: true },
      { text: `Best Q×T: ${fmtScore(hp.best)} (${hp.best.toLocaleString()})`, color: rgb(GOOD) },
    ]
    if (hp.qubits || hp.toffoli) {
      lines.push({ text: `Qubits: ${hp.qubits ?? '—'} · Toffoli: ${hp.toffoli ?? '—'}`, color: C.mute })
    }
    drawTooltip(ctx, W, H, hx, hy, lines, C, GOOD)
  }
}

/* ============================================================================
   REACT COMPONENT: PostAnimCanvas (nathan.rs borderless hoverable explorer)
   ============================================================================ */
export function PostAnimCanvas({
  id,
  variant = 'inline',
}: {
  id: string
  variant?: 'hero' | 'inline'
}) {
  const def = RESEARCH_ANIMS[id]
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctrlRef = useRef<CanvasController | null>(null)
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 1 : 0))
  const [mode, setMode] = useState(() => def?.modes?.[0]?.id ?? '')
  const [gamma, setGamma] = useState(0.72)
  const [showReceipt, setShowReceipt] = useState(false)
  const [copiedRepro, setCopiedRepro] = useState(false)
  const modeRef = useRef(mode)
  const gammaRef = useRef(gamma)
  const result = useVizJson(def?.dataFile)
  const data = result?.data
  const minWidth = typeof def?.minWidth === 'function' ? def.minWidth(mode) : def?.minWidth
  const [scrollable, setScrollable] = useState(false)

  useEffect(() => {
    const plot = canvasRef.current?.parentElement
    if (!plot || !minWidth) return
    const observer = new ResizeObserver(() => setScrollable(plot.clientWidth < minWidth))
    observer.observe(plot)
    return () => observer.disconnect()
  }, [minWidth, data])

  useEffect(() => {
    modeRef.current = mode
    ctrlRef.current?.redraw()
  }, [mode])

  useEffect(() => {
    gammaRef.current = gamma
    ctrlRef.current?.redraw()
  }, [gamma])

  useEffect(() => {
    if (!def || !canvasRef.current || (def.dataFile && !data)) return
    const effectiveCycleMs = def.cycleMs * 2
    const ctrl = runCanvas(
      canvasRef.current,
      (W) => def.height(W),
      (ctx, W, H, elapsedMs, C, ptr) => {
        const p = Math.min(1, elapsedMs / effectiveCycleMs)
        def.render(ctx, W, H, p, C, data, ptr, modeRef.current, { gamma: gammaRef.current })
      },
      {
        cycleMs: effectiveCycleMs,
        autoPlay: true,
        loop: true,
        holdMs: 2500,
        onProgress: setProgress,
        onEnd: () => setPlaying(false),
      },
    )
    ctrlRef.current = ctrl
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stopMotion = () => {
      if (!motion.matches) return
      ctrl.setPlaying(false)
      ctrl.seekProgress(1)
      setPlaying(false)
    }
    motion.addEventListener('change', stopMotion)
    return () => {
      motion.removeEventListener('change', stopMotion)
      ctrl.destroy()
      ctrlRef.current = null
    }
  }, [def, data])

  if (!def) return null
  if (def.dataFile && !data) return (
    <figure className="post-anim-status" style={{minHeight: def.height(680)}} role="status">
      {result?.error ? `Figure unavailable. ${result.error}` : 'Checking figure data…'}
      <figcaption><RichText text={def.caption} /></figcaption>
    </figure>
  )

  const toggle = () => {
    const next = !playing
    setPlaying(next)
    ctrlRef.current?.setPlaying(next)
  }

  const replay = () => {
    setPlaying(true)
    ctrlRef.current?.replay()
  }

  const showGeometryBeats =
    (id === 'echelon-nullspace' && mode === 'geometry') || id === 'echelon-3b1b-geometry'
  const geometryBeats = [
    { label: '1 · Raw Ellipse', target: 0.21, range: [0, 0.25] as const },
    { label: '2 · One-sided overlap', target: 0.47, range: [0.25, 0.53] as const },
    { label: '3 · Bi-Orth 90°', target: 0.74, range: [0.53, 0.79] as const },
    { label: '4 · Null-Space Q⊥', target: 0.96, range: [0.79, 1.01] as const },
  ]
  const activeBeat = progress < 0.25 ? 0 : progress < 0.53 ? 1 : progress < 0.79 ? 2 : 3

  const showSpikeSlider = id === 'echelon-nullspace' && (mode === 'spectrum' || mode === 'geometry')
  const selected = def.modes?.find(m => m.id === mode)
  const figure = selected?.figure ? RESEARCH_ANIMS[selected.figure] : def
  const hoverHint = selected?.caption ? undefined : figure.hoverHint
  const preTop = Math.hypot(1.0, 1.0 / gamma)
  const pastSqrt3 = preTop > Math.sqrt(3)
  const reproCmd = def.reproCmd ?? `python3 viz/verify_viz.py  # verifies site/public/viz-data/${def.dataFile ?? 'viz-manifest.json'}`

  const receiptSlice = (() => {
    if (!data || typeof data !== 'object') return null
    const obj = data as Record<string, unknown>
    if (def.receiptKey && def.receiptKey in obj) {
      return { [def.receiptKey]: obj[def.receiptKey] }
    }
    if (id === 'echelon-nullspace') {
      if (mode === 'geometry' && obj.fleet_scale) {
        const fs = obj.fleet_scale as Record<string, unknown>
        const nodes = (fs.nodes ?? {}) as Record<string, unknown>
        return {
          fleet_sha256: fs.fleet_sha256,
          h100_long_text_summary: nodes.h100_long_text,
          spectral_summary: (obj.spectral_invariants as EchelonJson['spectral_invariants'])?.adversarial_spectral_norm,
        }
      }
      if (mode === 'fleet' && obj.fleet_scale) {
        return { fleet_scale: obj.fleet_scale }
      }
      if (mode === 'spectrum' && obj.spectral_invariants) {
        return { spectrum_morph_32: (obj.spectral_invariants as Record<string, unknown>).spectrum_morph_32 }
      }
      if (mode === 'race' && obj.transformer_lm_race) {
        return { transformer_lm_race: obj.transformer_lm_race }
      }
      if (mode === 'mps' && obj.hardware_benchmarks) {
        return { hardware_benchmarks: obj.hardware_benchmarks }
      }
      if (mode === 'moe' && obj.continual_moe_experiment) {
        return { continual_moe_experiment: obj.continual_moe_experiment }
      }
      if (mode === 'cliff' && obj.spectral_invariants) {
        return {
          cubic_polish_blowup_negative_control: (obj.spectral_invariants as Record<string, unknown>)
            .cubic_polish_blowup_negative_control,
        }
      }
    }
    return data
  })()

  const copyRepro = async () => {
    try {
      await navigator.clipboard.writeText(reproCmd)
    } catch {
      setShowReceipt(true)
      return
    }
    setCopiedRepro(true)
    window.setTimeout(() => setCopiedRepro(false), 1600)
  }

  return (
    <div className={variant === 'hero' ? 'post-hero-anim' : 'ef post-inline-anim'}>
      <div className="plate-label">Interactive</div>
      {def.modes?.length ? (
        <div className="post-anim-modes" role="group" aria-label="Dataset selector">
          {def.modes.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => {
                setMode(m.id)
                if (playing) ctrlRef.current?.replay()
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      ) : null}
      {showGeometryBeats && (
        <div className="post-anim-beats">
          <div className="post-anim-beats-row">
            {geometryBeats.map((b, i) => (
              <button
                key={b.label}
                type="button"
                aria-pressed={i === activeBeat}
                className={i === activeBeat ? 'post-anim-beat is-active' : 'post-anim-beat'}
                onClick={() => {
                  setProgress(b.target)
                  ctrlRef.current?.seekProgress(b.target)
                  ctrlRef.current?.setPlaying(false)
                  setPlaying(false)
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {showSpikeSlider ? (
        <div className="post-anim-gamma">
          <label>
            <span>Gradient Spike slider γ = σ̂₁/‖R‖₂ = <strong>{gamma.toFixed(2)}</strong></span>
            <input
              type="range"
              min={0.35}
              max={1.0}
              step={0.01}
              value={gamma}
              onChange={(e) => setGamma(parseFloat(e.target.value))}
            />
          </label>
          <span className={pastSqrt3 ? 'spike-bad' : 'spike-ok'}>
            {pastSqrt3
              ? `Norm ${preTop.toFixed(3)} > √3. The cubic step reverses sign.`
              : `Norm ${preTop.toFixed(3)} ≤ √3. Lower γ to cross the threshold.`}
          </span>
        </div>
      ) : null}
      <figure className="post-anim-figure">
        <div className="post-plot" role="group" aria-label="Figure" tabIndex={scrollable ? 0 : undefined}>
          <canvas
            ref={canvasRef}
            className="post-anim-canvas"
            style={{ minWidth, height: `${def.height(680)}px` }}
            role="img"
            aria-label={selected?.caption ? selected.label : figure.ariaLabel}
          />
        </div>
        {scrollable && <span className="plot-guide">Scroll horizontally to explore the figure</span>}
        <div className="post-playback">
          <div className="post-anim-overlay">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? 'Pause animation' : 'Play animation'}
              title={playing ? 'Pause' : 'Play'}
            >
              {playing ? '❚❚' : '▶'}
            </button>
            <button type="button" onClick={replay} aria-label="Replay animation" title="Replay">
              ↻
            </button>
          </div>
          <input
              type="range"
              className="post-anim-scrub"
              aria-label="Animation progress"
              min={0}
              max={1}
              step={0.005}
              value={progress}
              onChange={(e) => {
                const v = e.target.valueAsNumber
                setProgress(v)
                ctrlRef.current?.seekProgress(v)
                ctrlRef.current?.setPlaying(false)
                setPlaying(false)
              }}
          />
        </div>
        <figcaption><RichText text={selected?.caption ?? figure.caption} /></figcaption>
      </figure>
      {data != null && <Measurements id={id} mode={mode} data={data} />}
      {variant === 'hero' && data != null && def.dataFile &&
        <EvidencePlate id={id} file={def.dataFile} data={data} />}
      {(hoverHint || figure.provenance) ? (
        <div className="post-anim-meta">
          {hoverHint ? <span className="post-anim-hint">{hoverHint}</span> : <span />}
          {figure.provenance ? <span className="post-anim-src">{figure.provenance}</span> : null}
        </div>
      ) : null}
      {def.dataFile ? (
        <div className="post-anim-receipt-bar">
          <span>SHA-256 matched: <a href={`/viz-data/${def.dataFile}`} download>{def.dataFile}</a></span>
          <div className="post-anim-receipt-actions">
            <button type="button" aria-expanded={showReceipt} onClick={() => setShowReceipt((v) => !v)}>
              {showReceipt ? 'Hide extract' : 'Inspect extract'}
            </button>
            <button type="button" onClick={copyRepro}>
              {copiedRepro ? 'Copied' : 'Copy command'}
            </button>
          </div>
        </div>
      ) : null}
      {showReceipt && receiptSlice ? (
        <pre className="post-anim-receipt-pre">{reproCmd}{'\n\n'}{JSON.stringify(receiptSlice, null, 2).slice(0, 6000)}</pre>
      ) : null}
    </div>
  )
}
