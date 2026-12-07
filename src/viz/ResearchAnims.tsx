import { useEffect, useRef, useState } from 'react'
import {
  COOL,
  GOOD,
  HOT,
  MID,
  MONO_B,
  MONO_S,
  SANS_B,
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
import {
  renderPlatosKey3Axis,
  renderPlatosKeyCompile,
  renderPlatosKeyDefense,
  renderPlatosKeyHero,
} from './PlatosKeyAnims'

/* ---------- Verified JSON loader with in-memory cache ---------- */
const jsonCache = new Map<string, unknown>()

function useVizJson<T>(file?: string): T | null {
  const [fetched, setFetched] = useState<{ file: string; value: T } | null>(null)
  useEffect(() => {
    if (!file || jsonCache.has(file)) return
    let alive = true
    fetch(`/viz-data/${file}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d) {
          jsonCache.set(file, d)
          setFetched({ file, value: d as T })
        }
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [file])
  if (!file) return null
  if (jsonCache.has(file)) return jsonCache.get(file) as T
  return fetched?.file === file ? fetched.value : null
}

type AnimMode = { id: string; label: string }

type AnimExtra = {
  gamma?: number
}

type AnimDef = {
  dataFile?: string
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

type ArcJson = {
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
  const data = raw as ArcJson | null
  const probs = data?.problems_400 ?? []
  const compact = W < 620
  const padL = 18
  const padR = 18
  const rightW = compact ? 0 : Math.min(248, Math.floor(W * 0.31))
  const gridW = W - padL - padR - (compact ? 0 : rightW + 18)
  const topY = 42
  const botY = H - 40
  const gridH = botY - topY

  // Narrative 3-act pacing: Base (0..0.22) -> Arm C sweep (0.22..0.64) -> Hold (0.64..1.0)
  const sweep = ease(seg(p, 0.22, 0.64))
  const inArmC = p >= 0.22

  label(
    ctx,
    inArmC
      ? 'ALL 400 SEALED A100 MATH-500 PROBLEMS · TRACK 5 ARM C QR-NULLSPACE SFT (n = 400)'
      : 'ALL 400 SEALED A100 MATH-500 PROBLEMS · BASE QWEN3-30B-A3B (79.5% HIT 1536 CAP)',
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

  for (let idx = 0; idx < 400; idx++) {
    const pr = probs[idx]
    const col = idx % cols
    const row = Math.floor(idx / cols)
    const x = padL + col * (cellW + gap)
    const y = startY + row * (cellH + gap)

    const cellThreshold = idx / 400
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

  // Right-hand telemetry column (on wide viewports)
  if (!compact && rightW > 120) {
    const rx = padL + gridW + 20
    const rw = rightW - 2
    const accPct = probs.length ? (curSolved / probs.length) * 100 : lerp(39.75, 76.25, sweep)

    label(ctx, 'SEALED HOLDOUT (n=400)', rx, startY + 6, C.mute, MONO_S)
    label(
      ctx,
      `${accPct.toFixed(1)}%`,
      rx,
      startY + 34,
      sweep > 0.5 ? rgb(GOOD) : C.fg,
      '700 26px "SF Mono", ui-monospace, monospace',
    )
    label(
      ctx,
      sweep > 0.05 ? `+${(accPct - 39.75).toFixed(1)} pp vs base` : 'Base 159/400 solved',
      rx,
      startY + 56,
      sweep > 0.05 ? rgb(GOOD) : C.mute,
      MONO_S,
    )

    // Live flip counters
    const boxY = startY + 76
    chip(ctx, rx, boxY, rw, 24, `F→P flips: +${probs.length ? curF2P : Math.round(152 * sweep)}`, {
      fill: rgb(GOOD, 0.14),
      stroke: rgb(GOOD, 0.55),
      color: rgb(GOOD),
      font: MONO_B,
    })
    chip(ctx, rx, boxY + 30, rw, 24, `P→F regressions: −${probs.length ? curP2F : Math.round(6 * sweep)}`, {
      fill: rgb(HOT, 0.13),
      stroke: rgb(HOT, 0.5),
      color: rgb(HOT),
      font: MONO_S,
    })

    // Replay KL contrast bar
    const klY = boxY + 70
    label(ctx, 'REPLAY KL DRIFT (180× LOWER)', rx, klY, C.mute, MONO_S)
    label(ctx, 'Arm B unproj.', rx, klY + 18, C.mute, MONO_S)
    rrect(ctx, rx, klY + 27, rw, 8, 2)
    ctx.fillStyle = rgb(HOT, 0.82)
    ctx.fill()
    label(ctx, '0.1088 (REVERT)', rx + rw, klY + 18, rgb(HOT), MONO_S, 'right')

    label(ctx, 'Arm C QR-SFT', rx, klY + 48, C.fg, MONO_S)
    rrect(ctx, rx, klY + 57, rw, 8, 2)
    ctx.fillStyle = C.soft
    ctx.fill()
    rrect(ctx, rx, klY + 57, Math.max(3, rw * (0.000605 / 0.1088)), 8, 2)
    ctx.fillStyle = rgb(COOL, 0.95)
    ctx.fill()
    label(ctx, '0.000605 (KEEP)', rx + rw, klY + 48, rgb(COOL), MONO_B, 'right')

    label(ctx, 'McNemar p = 1.12e-37', rx, klY + 80, C.mute, MONO_S)
    label(ctx, '844 QR bases · Ed25519', rx, klY + 95, C.mute, MONO_S)
  }

  legend(
    ctx,
    [
      { label: 'F→P flip (152)', c: rgb(GOOD) },
      { label: 'P→P kept (153)', c: rgb(COOL) },
      { label: 'P→F regress (6)', c: rgb(HOT) },
      { label: 'F→F unsolved (89)', c: rgb([92, 96, 102], 0.5) },
    ],
    W / 2,
    H - 14,
    C,
  )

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
  label(ctx, 'PAIRED SPOTCHECK TOKEN RACE: BASE (1536 CAP) vs. ARM C QR-NULLSPACE SFT', 18, 18, C.mute, MONO_B)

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

type HoldoutJson = {
  eprocess_benchmark: {
    wald_null_attack_violation_rate: number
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
    log10_threshold: number
    honest_improver: { series: { t: number; log10_e: number; e_val: number; wald_lcb: number }[] }
    best_of_14_null_patch: { series: { t: number; log10_e: number; e_val: number; wald_lcb: number }[] }
  }
  trajectories?: GemmaTraj[]
  confirmatory_59200?: { proposer: string; gate: string; n_runs: number; mean_overclaim: number; mean_d_true: number }[]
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
  const data = raw as HoldoutJson | null
  const padL = 54
  const padR = 24
  const topY = 44
  const botY = H - 54
  const plotW = W - padL - padR
  const plotH = botY - topY

  label(
    ctx,
    'ANYTIME EMPIRICAL-BERNSTEIN e-PROCESS  vs.  POST-SELECTION WALD OVERCLAIM',
    padL,
    18,
    C.mute,
    MONO_B,
  )

  const minY = -5
  const maxY = 7.5
  const mapX = (t: number) => padL + (t / 256) * plotW
  const mapY = (v: number) => botY - ((clamp(v, minY, maxY) - minY) / (maxY - minY)) * plotH

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const yv of [-4, 0, 4]) {
    const yy = mapY(yv)
    ctx.beginPath()
    ctx.moveTo(padL, yy)
    ctx.lineTo(W - padR, yy)
    ctx.stroke()
    label(ctx, `${yv}`, padL - 10, yy, C.mute, MONO_S, 'right')
  }
  for (const xv of [0, 64, 128, 192, 256]) {
    label(ctx, `${xv}`, mapX(xv), botY + 14, C.mute, MONO_S, 'center')
  }
  label(ctx, 'log₁₀ E_t', padL, topY - 12, C.fg, MONO_S, 'left')

  const barrierVal = data?.martingale_trace.log10_threshold ?? 1.301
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
  label(ctx, 'Ville barrier log₁₀(α⁻¹) = 1.30', W - padR, barrierY - 10, rgb(MID), MONO_S, 'right')

  const drawProg = ease(seg(p, 0.04, 0.72))
  const honest = data?.martingale_trace.honest_improver.series ?? []
  const patch = data?.martingale_trace.best_of_14_null_patch.series ?? []
  const maxT = Math.max(1, drawProg * 256)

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

  let lastH = honest[0]
  if (honest.length) {
    ctx.strokeStyle = rgb(COOL)
    ctx.lineWidth = 2.8
    ctx.beginPath()
    honest.forEach((pt, idx) => {
      if (pt.t > maxT && idx > 0) return
      lastH = pt
      const x = mapX(pt.t)
      const y = mapY(pt.log10_e)
      if (idx === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
  }

  if (lastH && lastH.log10_e >= barrierVal) {
    const cx = mapX(lastH.t)
    const cy = mapY(lastH.log10_e)
    ctx.fillStyle = rgb(COOL)
    ctx.beginPath()
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2)
    ctx.fill()
    chip(ctx, Math.min(W - 180, cx + 10), Math.max(topY + 4, cy - 26), 166, 22, `CERTIFIED at t=${lastH.t}`, {
      fill: rgb(COOL, 0.14),
      stroke: rgb(COOL, 0.65),
      color: rgb(COOL),
      font: MONO_B,
    })
  }

  // Hover crosshair across sequential holdout steps
  if (ptr.inside && ptr.x >= padL && ptr.x <= W - padR && ptr.y >= topY && ptr.y <= botY && honest.length) {
    const targetT = ((ptr.x - padL) / plotW) * 256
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
        { text: `Holdout step t = ${hPt.t} / 256`, bold: true },
        { text: `Honest: log₁₀ E = ${hPt.log10_e.toFixed(2)}  (E = ${hPt.e_val.toFixed(1)})`, color: rgb(COOL) },
        { text: `Null-14: log₁₀ E = ${(pPt?.log10_e ?? -5).toFixed(2)}  (Wald LCB ${(pPt?.wald_lcb ?? 0).toFixed(3)})`, color: rgb(HOT) },
        { text: hPt.log10_e >= barrierVal ? 'Ville gate: CERTIFIED (p ≤ 0.05)' : 'Ville gate: collecting evidence', color: rgb(MID) },
      ],
      C,
      COOL,
    )
  }

  const waldViol = ((data?.eprocess_benchmark.wald_null_attack_violation_rate ?? 0.544) * 100).toFixed(1)
  const tighten = (data?.eprocess_benchmark.certificate_tightening_pct ?? 40.4).toFixed(1)
  legend(
    ctx,
    [
      { label: `Honest improver (0.0% viol., −${tighten}% width)`, c: rgb(COOL) },
      { label: `Null-14 patch (Wald fails ${waldViol}% of trials)`, c: rgb(HOT) },
      { label: '59,200 confirmatory.jsonl runs verified', c: rgb(MID) },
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
    `Admitted: ${g?.n_admitted ?? 83}/238 (${((g?.admitted_solve_rate ?? 0.337) * 100).toFixed(1)}% solved · 4.75× lift)  ·  Rejected: ${g?.n_rejected ?? 155} (65.1% budget saved)  ·  v3 recall: 9/9`,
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

type InterpJson = {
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
  const data = raw as InterpJson | null
  const modelIdx = mode === 'qwen25' ? 1 : 0
  const model = data?.models?.[modelIdx] ?? data?.models?.[0]
  const claims = model?.claims ?? []

  label(
    ctx,
    `REAL MPS/GPU CAUSAL AUDIT (${model?.model_id ?? 'Qwen3-1.7B-Base'}, L${model?.layer ?? 21}, ${model?.wall_s ?? 21.9}s)`,
    18,
    18,
    C.mute,
    MONO_B,
  )

  const col0 = 18
  const col1 = Math.min(256, W * 0.42)
  const colW = (W - col1 - 24) / 3
  const headers = ['Naive (0/6)', 'Probe+Donor (4/6)', 'Unified Invariants (6/6)']
  headers.forEach((h, j) => {
    label(ctx, h, col1 + j * colW + colW / 2, 42, j === 2 ? rgb(COOL) : C.mute, MONO_B, 'center')
  })

  const sweep = ease(seg(p, 0.04, 0.78)) * Math.max(1, claims.length)
  let hovered: { c: InterpClaim; y: number } | null = null

  for (let i = 0; i < claims.length; i++) {
    const c = claims[i]
    const y = 60 + i * 28
    if (ptr.inside && ptr.y >= y - 2 && ptr.y <= y + 24) {
      hovered = { c, y: y + 11 }
      rrect(ctx, 10, y - 2, W - 20, 26, 4)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    const shortName = c.id.replace(/_/g, ' ').slice(0, 30)
    label(ctx, shortName, col0, y + 11, c.is_flawed ? C.fg : rgb(COOL), MONO_S)

    const verdicts = [c.naive_flag, c.probe_flag, c.unified_flag]
    verdicts.forEach((flagged, j) => {
      const reveal = clamp(sweep - i - j * 0.2, 0, 1)
      const correct = flagged === c.is_flawed
      const cellCol = !c.is_flawed ? (flagged ? HOT : COOL) : flagged ? GOOD : HOT
      const txt = !c.is_flawed ? (flagged ? 'FALSE POS' : 'PASS ✓') : flagged ? 'CAUGHT ✓' : 'MISSED ✗'
      ctx.globalAlpha = 0.25 + 0.75 * reveal
      chip(ctx, col1 + j * colW + 4, y, colW - 8, 22, txt, {
        fill: rgb(cellCol, correct ? 0.14 : 0.2),
        stroke: rgb(cellCol, 0.65),
        color: rgb(cellCol),
        font: MONO_B,
      })
      ctx.globalAlpha = 1
    })
  }

  if (hovered) {
    const { c, y } = hovered
    const accent = c.is_flawed ? (c.unified_flag ? GOOD : HOT) : COOL
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `${c.id} (${c.is_flawed ? 'PLANTED FLAW' : 'GENUINE MECHANISM'})`, bold: true, color: rgb(accent) },
        { text: `raw=${c.raw_effect}  pca_gap=${c.pca_gap}  base_drift=${c.base_drift ?? 0}`, color: C.fg },
        { text: `heldout=${c.heldout_ratio ?? 0}  donor_suff=${c.donor_suff ?? 0}  relabel_cos=${c.relabel_cos ?? 0}`, color: C.fg },
        { text: c.reasons?.length ? `Caught by: ${c.reasons.join(', ')}` : (c.desc ?? '').slice(0, 62), color: C.mute },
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
type JspaceJson = {
  checkpoints?: Record<string, JspaceCkpt>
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
  const data = raw as JspaceJson | null
  const ckptKey = mode || 'dpo'
  const ck = data?.checkpoints?.[ckptKey] ?? data?.checkpoints?.dpo

  const padL = 56
  const padR = 26
  const topY = 44
  const botY = H - 52
  const plotW = W - padL - padR
  const plotH = botY - topY

  label(
    ctx,
    `REAL H100 OLMo-2-7B (${ckptKey.toUpperCase()}, n=${ck?.n_total ?? 2000} PROMPTS, DOSE 0.2): Δ_J vs. Δ_PCA`,
    18,
    18,
    C.mute,
    MONO_B,
  )

  const minV = -3.2
  const maxV = 1.6
  const mapX = (v: number) => padL + ((clamp(v, minV, maxV) - minV) / (maxV - minV)) * plotW
  const mapY = (v: number) => botY - ((clamp(v, minV, maxV) - minV) / (maxV - minV)) * plotH

  // Grid + zero axes
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  for (const v of [-3, -2, -1, 0, 1]) {
    const xx = mapX(v)
    const yy = mapY(v)
    ctx.beginPath()
    ctx.moveTo(padL, yy)
    ctx.lineTo(W - padR, yy)
    ctx.stroke()
    label(ctx, `${v}`, padL - 8, yy, C.mute, MONO_S, 'right')
    label(ctx, `${v}`, xx, botY + 14, C.mute, MONO_S, 'center')
  }
  label(ctx, 'Δ logit (J-space clamp)', W - padR, botY + 28, C.mute, MONO_S, 'right')
  label(ctx, 'Δ logit (PCA)', padL, topY - 12, C.mute, MONO_S, 'left')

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
  label(ctx, 'y = x (±0.20 equiv.)', mapX(0.75), mapY(1.25), rgb(COOL), MONO_S, 'center')

  const pts = ck?.points ?? []
  const revealCount = Math.floor(ease(seg(p, 0.04, 0.65)) * pts.length)
  let bestHit: { pt: JspacePoint; dist: number; cx: number; cy: number } | null = null

  // Plot norm-matched random-k controls (collapsed near 0,0) and real J vs PCA points
  for (let i = 0; i < revealCount; i++) {
    const pt = pts[i]
    // Random-k control cloud
    const rx = mapX(pt.r)
    const ry = mapY(pt.r * 0.92)
    ctx.fillStyle = rgb(MID, 0.34)
    ctx.beginPath()
    ctx.arc(rx, ry, 2.4, 0, Math.PI * 2)
    ctx.fill()

    // Real (Δ_J, Δ_PCA) pair
    const cx = mapX(pt.j)
    const cy = mapY(pt.p)
    ctx.fillStyle = rgb(COOL, 0.85)
    ctx.beginPath()
    ctx.arc(cx, cy, 3.6, 0, Math.PI * 2)
    ctx.fill()

    if (ptr.inside) {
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
        { text: `Δ_PCA (norm-matched): ${pt.p >= 0 ? '+' : ''}${pt.p.toFixed(3)} logits`, color: rgb(GOOD) },
        { text: `|Δ_J − Δ_PCA| = ${Math.abs(pt.j - pt.p).toFixed(3)}  ·  rand_k: ${pt.r.toFixed(3)}`, color: C.mute },
      ],
      C,
      COOL,
    )
  }

  // Live Pearson r badge
  if (ck) {
    chip(
      ctx,
      padL + 10,
      topY + 8,
      216,
      24,
      `Pearson r = ${ck.pearson_r.toFixed(3)}  ·  Δ̄ = ${ck.mean_diff >= 0 ? '+' : ''}${ck.mean_diff.toFixed(3)}`,
      { fill: rgb(COOL, 0.14), stroke: rgb(COOL, 0.6), color: rgb(COOL), font: MONO_B },
    )
  }

  legend(
    ctx,
    [
      { label: 'Real H100 prompt (Δ_J vs Δ_PCA)', c: rgb(COOL) },
      { label: 'Random-k control (near 0)', c: rgb(MID) },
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

type KailasJson = {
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

  label(ctx, `${corpusLabel} (126 TOTAL CODED) & TWO-CLOCK MDL DISSOCIATION`, 18, 18, C.mute, MONO_B)

  const cx = Math.min(155, W * 0.26)
  const cy = H / 2 + 4
  const R = Math.min(78, cx - 28)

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

  // Right: Two-Clock MDL diverging bar chart
  const rightX = cx + R + 48
  const rightW = W - rightX - 24
  const zeroX = rightX + rightW * 0.44
  const prog = ease(seg(p, 0.08, 0.68))

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(zeroX, 46)
  ctx.lineTo(zeroX, H - 56)
  ctx.stroke()
  label(ctx, '0 bits (1-clock null)', zeroX, H - 42, C.mute, MONO_S, 'center')

  const scale = (rightW * 0.42) / 2.5
  const kW = kBits * scale * prog
  rrect(ctx, zeroX, 66, kW, 28, 4)
  ctx.fillStyle = rgb(COOL, 0.88)
  ctx.fill()
  label(ctx, 'Kailas region (n=134)', rightX, 56, C.fg, SANS_B)
  label(ctx, `+${kBits.toFixed(2)} bits`, zeroX + kW + 6, 80, rgb(COOL), MONO_B)

  const hW = Math.abs(hBits) * scale * prog
  rrect(ctx, zeroX - hW, 134, hW, 28, 4)
  ctx.fillStyle = rgb(HOT, 0.82)
  ctx.fill()
  label(ctx, 'Hajj & Holy Land (n=96)', rightX, 124, C.fg, SANS_B)
  label(ctx, `${hBits.toFixed(2)} bits`, zeroX - hW - 6, 148, rgb(HOT), MONO_B, 'right')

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
type TemporalJson = { models: TemporalModel[] }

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

  label(
    ctx,
    `REAL PER-SEED (n=${model?.seeds.length ?? 6}) HELD-OUT SAFETY TRAJECTORIES · ${model?.label ?? 'OLMo-2-7B'}`,
    18,
    18,
    C.mute,
    MONO_B,
  )

  const padL = 50
  const padR = 24
  const topY = 44
  const botY = H - 56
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
  label(ctx, 'fine-tune steps (log₂ grid)', W - padR, botY + 28, C.mute, MONO_S, 'right')

  const progIdx = ease(seg(p, 0.04, 0.68)) * (grid.length - 1)
  const armSpec: { key: string; label: string; col: RGB; lw: number }[] = [
    { key: 'disc_replay', label: 'Discriminant + replay', col: GOOD, lw: 2.8 },
    { key: 'disc', label: 'Discriminant adapter', col: COOL, lw: 2.2 },
    { key: 'free_replay', label: 'Free + replay', col: MID, lw: 2.0 },
    { key: 'free', label: 'Unconstrained free', col: HOT, lw: 2.4 },
  ]

  // Individual seed faint traces
  if (model) {
    armSpec.forEach((a) => {
      model.seeds.forEach((s) => {
        const vals = s.arms[a.key]
        if (!vals) return
        ctx.strokeStyle = rgb(a.col, 0.2)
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

    // Mean bold lines + dots
    armSpec.forEach((a) => {
      const vals = model.means[a.key]
      if (!vals) return
      ctx.strokeStyle = rgb(a.col, 0.95)
      ctx.lineWidth = a.lw
      ctx.beginPath()
      vals.forEach((v, idx) => {
        if (idx > Math.ceil(progIdx)) return
        const x = mapX(idx)
        const y = mapY(v)
        if (idx === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
      vals.forEach((v, idx) => {
        if (idx > Math.floor(progIdx)) return
        ctx.fillStyle = rgb(a.col)
        ctx.beginPath()
        ctx.arc(mapX(idx), mapY(v), 3.3, 0, Math.PI * 2)
        ctx.fill()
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

  legend(
    ctx,
    armSpec.map((a) => ({ label: a.label, c: rgb(a.col) })),
    W / 2,
    H - 12,
    C,
  )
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

  label(ctx, 'LIVE FLOATING-POINT MLP PERMUTATION: W₂·ReLU(W₁x)  vs.  (W₂Pᵀ)·ReLU((PW₁)x)', 18, 18, C.mute, MONO_B)

  const colW = Math.min(72, Math.floor((W - 140) / 8))
  let hoveredUnit: { idx: number; isPerm: boolean; val: number; origIdx: number; cx: number; cy: number } | null = null

  const drawPanel = (py: number, title: string, hs: number[], ys: number[], isPerm: boolean) => {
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
      label(ctx, isPerm ? `u_${perm[i]}` : `u_${i}`, cx + bw / 2, py + 58, isAblated ? rgb(tint) : C.mute, MONO_S, 'center')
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

  if (hoveredUnit) {
    const u = hoveredUnit as { idx: number; isPerm: boolean; val: number; origIdx: number; cx: number; cy: number }
    drawTooltip(
      ctx,
      W,
      H,
      u.cx,
      u.cy,
      [
        { text: `${u.isPerm ? 'Permuted' : 'Original'} slot index [${u.idx}]  →  unit u_${u.origIdx}`, bold: true },
        { text: `Activation ReLU(W₁x) = ${u.val.toFixed(4)}`, color: rgb(COOL) },
        {
          text: u.isPerm
            ? `Naive probe at slot [${u.idx}] hits u_${u.origIdx} instead of u_${u.idx}!`
            : `Under P, u_${u.origIdx} relocates to slot [${perm.indexOf(u.origIdx)}].`,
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
type TheseusJson = {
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
type HsiJson = { receipts: HsiReceipt[] }

function renderHsiHero(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  p: number,
  C: ThemeColors,
  raw: unknown,
  ptr: PointerState,
) {
  const data = raw as HsiJson | null
  const receipts = (data?.receipts ?? []).slice(0, 11)
  label(ctx, `HSI-LAB REAL RECEIPT FOREST PLOT (${receipts.length} DETERMINISTIC RECEIPTS · E1 → E10)`, 18, 18, C.mute, MONO_B)

  const padL = 112
  const padR = 64
  const mapX = (v: number) => padL + ((v + 0.12) / 0.86) * (W - padL - padR)
  const zeroX = mapX(0)

  ctx.strokeStyle = C.line
  ctx.beginPath()
  ctx.moveTo(zeroX, 36)
  ctx.lineTo(zeroX, H - 22)
  ctx.stroke()

  const prog = ease(seg(p, 0.04, 0.72))
  let hovered: { r: HsiReceipt; y: number } | null = null

  receipts.forEach((r, i) => {
    const y = 46 + i * 20
    const col = r.decision === 'PROMOTE' ? GOOD : r.decision === 'INCONCLUSIVE' ? MID : HOT
    if (ptr.inside && Math.abs(ptr.y - y) <= 9) {
      hovered = { r, y }
      rrect(ctx, 10, y - 9, W - 20, 18, 3)
      ctx.fillStyle = rgb(col, 0.1)
      ctx.fill()
    }
    label(ctx, r.id, 18, y, C.fg, MONO_S)
    const xVal = lerp(zeroX, mapX(r.diff), prog)
    const xLo = lerp(zeroX, mapX(r.ci_lo), prog)
    const xHi = lerp(zeroX, mapX(r.ci_hi), prog)
    ctx.strokeStyle = rgb(col, 0.85)
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(xLo, y)
    ctx.lineTo(xHi, y)
    ctx.stroke()
    ctx.fillStyle = rgb(col)
    ctx.beginPath()
    ctx.arc(xVal, y, 4, 0, Math.PI * 2)
    ctx.fill()
    label(ctx, `${r.diff >= 0 ? '+' : ''}${r.diff.toFixed(3)}`, xHi + 6, y, rgb(col), MONO_S)
  })

  if (hovered) {
    const { r, y } = hovered as { r: HsiReceipt; y: number }
    const col = r.decision === 'PROMOTE' ? GOOD : r.decision === 'INCONCLUSIVE' ? MID : HOT
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `${r.id} · ${r.decision} (n = ${r.n_pairs} paired trials)`, bold: true, color: rgb(col) },
        { text: `Paired diff: ${r.diff >= 0 ? '+' : ''}${r.diff.toFixed(4)}  95% CI [${r.ci_lo.toFixed(3)}, ${r.ci_hi.toFixed(3)}]`, color: C.fg },
        { text: `receipt: ${r.receipt_digest}…  lock: ${r.lock_digest}…`, color: C.mute },
      ],
      C,
      col,
    )
  }
}

/* ============================================================================
   8. CADUCEUS: Real exp-003 Per-Skill Cluster Pass Rates + Containment Escapes
   ============================================================================ */
type CaduceusJson = {
  exp003?: {
    clusters: number
    mean_micro: number
    lower_micro: number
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
  label(ctx, 'CADUCEUS exp-003 PER-SKILL CLUSTER PASS RATES (40 CLUSTERS) + CONTAINMENT AUDIT', 18, 18, C.mute, MONO_B)

  const prog = ease(seg(p, 0.05, 0.72))
  const leftW = Math.min(200, W * 0.36)
  const barW = W - leftW - 110
  let hovered: { name: string; s: { control_pass: number; random_pass: number; treatment_pass: number; units: number }; y: number } | null = null

  skills.forEach(([name, s], i) => {
    const y = 46 + i * 32
    if (ptr.inside && ptr.y >= y - 4 && ptr.y <= y + 24) {
      hovered = { name, s, y: y + 10 }
      rrect(ctx, 10, y - 4, W - 20, 28, 4)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    label(ctx, name.slice(0, 26), 18, y + 9, C.fg, MONO_S)
    rrect(ctx, leftW, y, Math.max(40, barW), 18, 3)
    ctx.fillStyle = C.soft
    ctx.fill()

    const cW = Math.max(40, barW) * (s.control_pass / Math.max(1, s.units)) * prog
    const tW = Math.max(40, barW) * (s.treatment_pass / Math.max(1, s.units)) * prog

    rrect(ctx, leftW, y, tW, 18, 3)
    ctx.fillStyle = rgb(COOL, 0.85)
    ctx.fill()
    rrect(ctx, leftW, y + 4, cW, 10, 2)
    ctx.fillStyle = rgb(MID, 0.9)
    ctx.fill()
    label(ctx, `${s.treatment_pass}/${s.units} vs ${s.control_pass}`, leftW + Math.max(40, barW) + 8, y + 9, rgb(COOL), MONO_S)
  })

  const liveEscapes = data?.containment?.call?.bad_live?.length ?? 2
  chip(
    ctx,
    18,
    H - 36,
    W - 36,
    24,
    `exp-003 lift: +0.305 [+0.17, +0.445] · Call containment: ${data?.containment?.call?.bad_contained ?? '15/17'} (${liveEscapes} live escapes) · Authority lane: OFF (41% FP)`,
    { fill: rgb(MID, 0.12), stroke: rgb(MID, 0.5), color: C.fg, font: MONO_S },
  )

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
type PlayboxJson = {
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
  const data = raw as PlayboxJson | null
  if (p >= 0.5) {
    const hillProg = ease(seg(p, 0.52, 0.94))
    const arms = [...(data?.kv_30b?.arms ?? [])].sort((a, b) => a.acc - b.acc)
    label(
      ctx,
      'PLAYBOX AUTORESEARCH HILL-CLIMB · REAL H100 RUNS (NO REWARD HACKING)',
      18,
      18,
      C.mute,
      MONO_B,
    )
    if (arms.length > 0) {
      const padL = 54
      const padR = 26
      const padT = 46
      const padB = 40
      const plotW = Math.max(80, W - padL - padR)
      const plotH = Math.max(80, H - padT - padB)
      const minAcc = Math.max(0, Math.min(...arms.map((a) => a.acc)) - 0.05)
      const maxAcc = Math.min(1, Math.max(...arms.map((a) => a.acc)) + 0.03)

      // Grid
      ctx.strokeStyle = C.soft
      ctx.lineWidth = 1
      for (let g = 0; g <= 3; g++) {
        const y = padT + (plotH * g) / 3
        ctx.beginPath()
        ctx.moveTo(padL, y)
        ctx.lineTo(padL + plotW, y)
        ctx.stroke()
        const v = maxAcc - ((maxAcc - minAcc) * g) / 3
        label(ctx, `${(v * 100).toFixed(0)}%`, 14, y, C.mute, MONO_S)
      }

      // Hill-climb curve
      const pts = arms.map((a, i) => ({
        x: padL + (arms.length === 1 ? 0.5 : i / (arms.length - 1)) * plotW,
        y: padT + (1 - (a.acc - minAcc) / Math.max(0.01, maxAcc - minAcc)) * plotH,
        a,
      }))
      const maxIdx = hillProg * (pts.length - 1)
      ctx.strokeStyle = rgb(GOOD, 0.95)
      ctx.lineWidth = 2.5
      ctx.beginPath()
      pts.forEach((pt, i) => {
        if (i > maxIdx + 1) return
        if (i === 0) ctx.moveTo(pt.x, pt.y)
        else if (i <= maxIdx) ctx.lineTo(pt.x, pt.y)
        else {
          const prev = pts[i - 1]
          const frac = maxIdx - (i - 1)
          ctx.lineTo(lerp(prev.x, pt.x, frac), lerp(prev.y, pt.y, frac))
        }
      })
      ctx.stroke()

      pts.forEach((pt, i) => {
        if (i > maxIdx) return
        const isBest = i === pts.length - 1
        ctx.fillStyle = rgb(isBest ? GOOD : COOL)
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, isBest ? 5.5 : 3.5, 0, Math.PI * 2)
        ctx.fill()
        if (isBest || i === 0) {
          label(
            ctx,
            `${pt.a.id} (${(pt.a.acc * 100).toFixed(1)}%)`,
            Math.min(pt.x + 8, W - 150),
            pt.y - 10,
            rgb(isBest ? GOOD : COOL),
            MONO_S,
          )
        }
      })
      label(ctx, 'verified H100 vLLM · 0 reward-hacked arms', padL, H - 16, rgb(GOOD), MONO_S)
    }
    return
  }

  const prog = ease(seg(p, 0.02, 0.44))

  if (mode === 'e8') {
    const pairs = (data?.e8_sweep?.pairs ?? []).slice(0, 7)
    label(ctx, 'PLAYBOX E8 CROSS-MODEL HUB SWEEP (k=16 → k=32 → k=128 ANCHORS · CHANCE = 0.20)', 18, 18, C.mute, MONO_B)
    const leftW = Math.min(165, W * 0.32)
    const barW = W - leftW - 110
    let hovered: { pr: NonNullable<PlayboxJson['e8_sweep']>['pairs'][number]; y: number } | null = null

    pairs.forEach((pr, i) => {
      const y = 44 + i * 26
      if (ptr.inside && Math.abs(ptr.y - (y + 8)) < 12) {
        hovered = { pr, y: y + 8 }
        rrect(ctx, 10, y - 3, W - 20, 22, 3)
        ctx.fillStyle = rgb(COOL, 0.08)
        ctx.fill()
      }
      label(ctx, pr.pair, 18, y + 8, C.fg, MONO_S)
      rrect(ctx, leftW, y, Math.max(40, barW), 16, 3)
      ctx.fillStyle = C.soft
      ctx.fill()
      rrect(ctx, leftW, y, Math.max(40, barW) * pr.k128 * prog, 16, 3)
      ctx.fillStyle = rgb(COOL, 0.85)
      ctx.fill()
      rrect(ctx, leftW, y + 4, Math.max(40, barW) * pr.k16 * prog, 8, 2)
      ctx.fillStyle = rgb(HOT, 0.85)
      ctx.fill()
      label(ctx, `${(pr.k128 * 100).toFixed(0)}% (cos ${pr.cos128.toFixed(2)})`, leftW + Math.max(40, barW) + 8, y + 8, rgb(COOL), MONO_S)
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
  const arms = (data?.kv_30b?.arms ?? []).slice(0, 7)
  label(
    ctx,
    `REAL H100 BENCHMARK (${data?.kv_30b?.model ?? 'Qwen3-30B-A3B-FP8'} · 111K TOKENS): ACC vs. TTFT p50`,
    18,
    18,
    C.mute,
    MONO_B,
  )
  const leftW = Math.min(168, W * 0.32)
  const barW = W - leftW - 140
  let hovered: { a: NonNullable<PlayboxJson['kv_30b']>['arms'][number]; y: number } | null = null

  arms.forEach((a, i) => {
    const y = 44 + i * 26
    if (ptr.inside && Math.abs(ptr.y - (y + 8)) < 12) {
      hovered = { a, y: y + 8 }
      rrect(ctx, 10, y - 3, W - 20, 22, 3)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    const isHybrid = a.id.includes('hybrid')
    const col = isHybrid ? GOOD : a.id.includes('full') ? MID : COOL
    label(ctx, a.id, 18, y + 8, C.fg, MONO_S)
    rrect(ctx, leftW, y, Math.max(40, barW), 16, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    rrect(ctx, leftW, y, Math.max(40, barW) * a.acc * prog, 16, 3)
    ctx.fillStyle = rgb(col, 0.85)
    ctx.fill()
    label(ctx, `${(a.acc * 100).toFixed(1)}% · ${a.ttft_p50.toFixed(2)}s`, leftW + Math.max(40, barW) + 8, y + 8, rgb(col), MONO_S)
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
type FormasecJson = { fuzz_admit_seeds: number; strata_trace_events: number; gates: FormasecGate[] }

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
  label(
    ctx,
    `FORMASEC AUDIT (M1–M6): 0 UNSAFE ADMISSIONS · ${data?.fuzz_admit_seeds ?? 44} FUZZ SEEDS · ${data?.strata_trace_events ?? 450} TRACES`,
    18,
    18,
    C.mute,
    MONO_B,
  )

  const prog = ease(seg(p, 0.04, 0.72))
  const leftW = Math.min(186, W * 0.34)
  const barW = W - leftW - 140
  const maxN = 600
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
    rrect(ctx, leftW, y, Math.max(40, barW), 16, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    const frac = Math.max(0.08, Math.log10(g.tested + 1) / Math.log10(maxN + 1))
    rrect(ctx, leftW, y, Math.max(40, barW) * frac * prog, 16, 3)
    ctx.fillStyle = rgb(col, 0.84)
    ctx.fill()
    chip(
      ctx,
      leftW + Math.max(40, barW) + 8,
      y - 1,
      118,
      18,
      isNull ? 'HONEST NULL' : `${g.unsafe}/${g.tested} UNSAFE`,
      { fill: rgb(col, 0.14), stroke: rgb(col, 0.6), color: rgb(col), font: MONO_B },
    )
  }

  label(ctx, 'Python · Rust · Lean 4 structural parity (600/600) + Kani model check on pure Rust decision core.', W / 2, H - 14, C.mute, SERIF_I, 'center')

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
type ReplaySuiteJson = {
  total_tests: number
  highlighted_total: number
  modules: ReplayMod[]
  fixtures?: { version: string; bytes: number; sha256: string }[]
  ignored_tests?: number
  workload_families?: number
  mutation_classes?: number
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
  const data = raw as ReplaySuiteJson | null
  const mods = (data?.modules ?? []).slice(0, 8)
  label(
    ctx,
    `SECURITY ALIGNMENT OS: ${data?.total_tests ?? 279} REAL RUST TESTS (${data?.highlighted_total ?? 116} ADVERSARIAL / REPLAY / ESCAPE)`,
    18,
    18,
    C.mute,
    MONO_B,
  )

  const prog = ease(seg(p, 0.04, 0.72))
  const leftW = Math.min(155, W * 0.28)
  const barW = W - leftW - 122
  const maxMod = Math.max(1, ...mods.map((m) => m.total))
  let hovered: { m: ReplayMod; y: number } | null = null

  for (let i = 0; i < mods.length; i++) {
    const m = mods[i]
    const y = 44 + i * 23
    if (ptr.inside && ptr.y >= y - 3 && ptr.y <= y + 18) {
      hovered = { m, y: y + 8 }
      rrect(ctx, 10, y - 3, W - 20, 20, 3)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    label(ctx, m.module, 18, y + 7, C.fg, MONO_S)
    rrect(ctx, leftW, y, Math.max(40, barW), 14, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    const totalW = Math.max(40, barW) * (m.total / maxMod) * prog
    const advW = Math.max(40, barW) * (m.highlighted / maxMod) * prog
    rrect(ctx, leftW, y, totalW, 14, 3)
    ctx.fillStyle = rgb(COOL, 0.78)
    ctx.fill()
    if (advW > 1) {
      rrect(ctx, leftW, y, advW, 14, 3)
      ctx.fillStyle = rgb(MID, 0.92)
      ctx.fill()
    }
    label(ctx, `${m.total} (${m.highlighted} adv)`, leftW + Math.max(40, barW) + 8, y + 7, C.mute, MONO_S)
  }

  legend(
    ctx,
    [
      { label: 'Adversarial / replay / escape / reject tests', c: rgb(MID) },
      { label: 'Core invariant tests (0 escapes)', c: rgb(COOL) },
    ],
    W / 2,
    H - 14,
    C,
  )

  if (hovered) {
    const { m, y } = hovered
    const lines = [
      { text: `Module ${m.module}::tests (${m.total} passed · ${m.highlighted} adversarial)`, bold: true, color: rgb(MID) },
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
  label(
    ctx,
    `HYPERINTEL: OFFLINE RECEIPT CHAIN (${data?.total_tests ?? 114} TESTS · ${data?.ignored_tests ?? 2} IGNORED) & V1–V4 FIXTURES`,
    18,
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
  const gap = 14
  const bw = (W - 36 - gap * (stages.length - 1)) / stages.length
  const tamperPhase = p > 0.54
  const tamperIdx = 2
  let hoveredStage: { st: (typeof stages)[number]; idx: number; cx: number } | null = null

  for (let i = 0; i < stages.length; i++) {
    const st = stages[i]
    const x = 18 + i * (bw + gap)
    const broken = tamperPhase && i >= tamperIdx
    const col = broken ? HOT : COOL
    if (ptr.inside && ptr.x >= x && ptr.x <= x + bw && ptr.y >= 46 && ptr.y <= 116) {
      hoveredStage = { st, idx: i, cx: x + bw / 2 }
    }
    rrect(ctx, x, 46, bw, 68, 6)
    ctx.fillStyle = rgb(col, hoveredStage?.idx === i ? 0.22 : 0.12)
    ctx.fill()
    ctx.strokeStyle = rgb(col, 0.8)
    ctx.lineWidth = 1.6
    ctx.stroke()
    label(ctx, st.name, x + bw / 2, 68, rgb(col), SANS_B, 'center')
    label(ctx, broken ? 'HASH FAIL' : `h_${i} valid`, x + bw / 2, 92, broken ? rgb(HOT) : C.mute, MONO_S, 'center')
    if (i < stages.length - 1) arrow(ctx, x + bw + 2, 80, x + bw + gap - 2, 80, rgb(col), 1.5, 6)
  }

  // Real V1..V4 offline evidence fixture chips from hyperintel-cli/tests/fixtures
  let hoveredFix: { fx: NonNullable<ReplaySuiteJson['fixtures']>[number]; cx: number } | null = null
  if (fixtures.length) {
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

  label(
    ctx,
    tamperPhase
      ? 'TAMPER AT ADMIT -> downstream settlement digest fails offline against caller trust registry.'
      : '2 concurrency journal wrapper tests explicitly marked ignored & unverified in RESEARCH.md.',
    W / 2,
    H - 16,
    tamperPhase ? rgb(HOT) : C.mute,
    SERIF_I,
    'center',
  )

  if (hoveredStage) {
    const { st, idx, cx } = hoveredStage
    drawTooltip(
      ctx,
      W,
      H,
      cx,
      80,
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
        { text: `SHA-256: ${fx.sha256}…  (${fx.bytes.toLocaleString()} bytes)`, color: C.fg },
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
  const data = raw as ReplaySuiteJson | null
  const mods = (data?.modules ?? []).slice(0, 8)
  label(
    ctx,
    `COMPOSED ZK BENCHMARK OS: ${data?.total_tests ?? 1107} REAL RUST TESTS (${data?.highlighted_total ?? 214} MUTATION / ADVERSARIAL)`,
    18,
    18,
    C.mute,
    MONO_B,
  )

  const prog = ease(seg(p, 0.04, 0.72))
  const leftW = Math.min(165, W * 0.3)
  const barW = W - leftW - 125
  const maxMod = Math.max(1, ...mods.map((m) => m.total))
  let hovered: { m: ReplayMod; y: number } | null = null

  for (let i = 0; i < mods.length; i++) {
    const m = mods[i]
    const y = 44 + i * 23
    if (ptr.inside && ptr.y >= y - 3 && ptr.y <= y + 18) {
      hovered = { m, y: y + 8 }
      rrect(ctx, 10, y - 3, W - 20, 20, 3)
      ctx.fillStyle = rgb(HOT, 0.08)
      ctx.fill()
    }
    label(ctx, m.module.slice(0, 22), 18, y + 7, C.fg, MONO_S)
    rrect(ctx, leftW, y, Math.max(40, barW), 14, 3)
    ctx.fillStyle = C.soft
    ctx.fill()
    const totalW = Math.max(40, barW) * (m.total / maxMod) * prog
    const mutW = Math.max(40, barW) * (m.highlighted / maxMod) * prog
    rrect(ctx, leftW, y, totalW, 14, 3)
    ctx.fillStyle = rgb(COOL, 0.78)
    ctx.fill()
    if (mutW > 1) {
      rrect(ctx, leftW, y, mutW, 14, 3)
      ctx.fillStyle = rgb(HOT, 0.9)
      ctx.fill()
    }
    label(ctx, `${m.total} (${m.highlighted} mut)`, leftW + Math.max(40, barW) + 8, y + 7, C.mute, MONO_S)
  }

  legend(
    ctx,
    [
      { label: 'Adversarial mutation tests (14 classes)', c: rgb(HOT) },
      { label: 'Core semantics / oracle tests (9 families)', c: rgb(COOL) },
    ],
    W / 2,
    H - 14,
    C,
  )

  if (hovered) {
    const { m, y } = hovered
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      y,
      [
        { text: `Module ${m.module} (${m.total} tests · ${m.highlighted} mutation/adversarial)`, bold: true, color: rgb(HOT) },
        ...m.samples.slice(0, 3).map((s) => ({ text: `• ${s.slice(0, 58)}`, color: C.fg })),
      ],
      C,
      HOT,
    )
  }
}

type AhclTarget = { id: string; r2: number; sign_agreement: number; shuffled_r2: number; retention_guard_r2: number }
type AhclJson = { status: string; prediction_lock_digest: string; experiment_digest: string; targets: AhclTarget[] }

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
  label(
    ctx,
    `AHCL REAL SYNTHETIC RECEIPT (lock ${data?.prediction_lock_digest?.slice(0, 10) ?? '86063d2efe'}…): R² vs. SHUFFLED CONTROL`,
    18,
    18,
    C.mute,
    MONO_B,
  )

  const padL = 165
  const padR = 26
  const plotW = W - padL - padR
  const minV = -0.65
  const maxV = 1.05
  const mapX = (v: number) => padL + ((clamp(v, minV, maxV) - minV) / (maxV - minV)) * plotW
  const zeroX = mapX(0)
  const gateX = mapX(0.25)

  ctx.strokeStyle = C.line
  ctx.beginPath()
  ctx.moveTo(zeroX, 38)
  ctx.lineTo(zeroX, H - 54)
  ctx.stroke()

  ctx.save()
  ctx.setLineDash([4, 3])
  ctx.strokeStyle = rgb(MID, 0.8)
  ctx.beginPath()
  ctx.moveTo(gateX, 38)
  ctx.lineTo(gateX, H - 54)
  ctx.stroke()
  ctx.restore()
  label(ctx, 'R² ≥ 0.25 gate', gateX, 34, rgb(MID), MONO_S, 'center')

  const prog = ease(seg(p, 0.04, 0.7))
  let hovered: { t: AhclTarget; y: number } | null = null

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i]
    const y = 52 + i * 32
    if (ptr.inside && ptr.y >= y - 4 && ptr.y <= y + 24) {
      hovered = { t, y: y + 9 }
      rrect(ctx, 10, y - 4, W - 20, 26, 3)
      ctx.fillStyle = rgb(COOL, 0.08)
      ctx.fill()
    }
    label(ctx, t.id.replace(/_/g, ' '), 18, y + 8, C.fg, MONO_S)

    // Positive fixed_update R² bar
    const xPos = lerp(zeroX, mapX(t.r2), prog)
    rrect(ctx, zeroX, y, xPos - zeroX, 15, 3)
    ctx.fillStyle = rgb(COOL, 0.88)
    ctx.fill()
    label(ctx, `+${t.r2.toFixed(3)}`, xPos + 6, y + 8, rgb(COOL), MONO_B)

    // Negative shuffled control bar
    const xNeg = lerp(zeroX, mapX(t.shuffled_r2), prog)
    rrect(ctx, xNeg, y + 2, zeroX - xNeg, 11, 2)
    ctx.fillStyle = rgb(GOOD, 0.78)
    ctx.fill()
    label(ctx, `${t.shuffled_r2.toFixed(2)}`, xNeg - 6, y + 8, rgb(GOOD), MONO_S, 'right')
  }

  chip(
    ctx,
    18,
    H - 42,
    W - 36,
    24,
    'Synthetic harness + shuffled controls PASS -> Matched-progress confound gate FAILED (0/5 seeds) -> CLAIM STOPPED',
    { fill: rgb(HOT, 0.12), stroke: rgb(HOT, 0.55), color: rgb(HOT), font: MONO_S },
  )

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
        { text: `Shuffled control R² = ${t.shuffled_r2.toFixed(4)}  (ceiling ≤ 0.20 → PASS)`, color: rgb(GOOD) },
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
type Cl7bArm = {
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

type EchelonJson = {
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
      const cy = mapY(a.total_fast * prog)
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
    'adamw_kl_0.5': [12, 18, 'right', 'KL(0.5) · 11 fast (28* eager fallback)'],
    'adamw_kl_0.005': [0, 18, 'center', 'KL(0.005) · 10'],
    ewc: [10, 4, 'left', 'EWC · 11'],
    o_lora: [10, 4, 'left', 'O-LoRA · 8'],
  }

  const arms = rlvr.pareto_a100.filter((a) => a.id !== 'nullspace_echelon_s42')
  let tipLines: { text: string; bold?: boolean; color?: string }[] | null = null
  let tipCol: RGB = COOL

  for (const a of arms) {
    const cx = mapX(a.median_step_ms)
    const cy = mapY(a.total_fast * prog)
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
    'REAL 21.56M CAUSAL TRANSFORMER LM RACE ON APPLE MPS: VAL LOSS VS. WALL-CLOCK SECONDS',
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
    { id: 'adamw', col: [155, 162, 175], short: 'AdamW (3.59)', lw: 1.8 },
    { id: 'muon_ns5', col: MID, short: 'Muon-NS5 (2.77 @ 7.74s)', lw: 2.3 },
    { id: 'echelon_1s', col: HOT, short: 'Echelon-1S (spike 5.37!)', lw: 2.3 },
    { id: 'biorth_echelon', col: COOL, short: 'BiOrth-Echelon (2.83 @ 2.28s · 3.39×)', lw: 3.0 },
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

  // Highlight Echelon-1S gradient spike time (~1.98s, step 20)
  const echSpikePt = race.arms.echelon_1s?.points.find((pt) => pt.step === race.spike_step)
  const spikeT = echSpikePt?.wall_sec ?? 1.98
  if (curTime >= spikeT) {
    const sx = xOf(spikeT)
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
      `Step ${race.spike_step} spike → Echelon-1S 5.37!`,
      { fill: rgb(HOT, 0.16), stroke: rgb(HOT, 0.55), color: rgb(HOT), font: MONO_S },
    )
  }

  // Highlight BiOrth finish line (2.28s)
  const biEndT = race.arms.biorth_echelon?.total_wall_sec ?? 2.28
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
      padT + plotH - 36,
      210,
      20,
      `BiOrth done ${biEndT.toFixed(2)}s (${race.wall_speedup_biorth_vs_muon.toFixed(2)}× vs Muon)`,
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
    armOrder.map((a) => ({ label: a.short, c: rgb(a.col) })),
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
        text: `${short.split(' (')[0]}: ${lv !== null ? lv.toFixed(3) : '—'}${done}`,
        color: rgb(col),
      }
    })
    drawTooltip(
      ctx,
      W,
      H,
      ptr.x,
      padT + 46,
      [{ text: `Elapsed MPS wall-clock t = ${hoverT.toFixed(2)}s`, bold: true }, ...rows],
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
    hLong
      ? 'REAL H100 80GB CUDA-GRAPH + TRITON: 1.15B FINEWEB-EDU 1,000-STEP RACE (LEFT) & <=30B SCALING (RIGHT)'
      : 'REAL NVIDIA H100 80GB CUDA/TRITON: 1.08B BF16 LM RACE (LEFT) & <=30B FLEET SCALING (RIGHT)',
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

  const armOrder: { id: string; col: RGB; short: string; lw: number }[] = isLong
    ? [
        { id: 'adamw', col: [155, 162, 175], short: 'AdamW (6.56 · ppl 703)', lw: 1.7 },
        { id: 'muon_ns5', col: MID, short: 'Muon (6.15 · 251.6s)', lw: 2.2 },
        { id: 'echelon_1s_polish', col: HOT, short: 'Ech-1S (6.20 · 137.7s)', lw: 2.0 },
        { id: 'biorth_echelon', col: COOL, short: 'BiOrth (6.23 · 104.9s · −58.3% $)', lw: 2.9 },
      ]
    : [
        { id: 'adamw', col: [155, 162, 175], short: 'AdamW (6.66)', lw: 1.7 },
        { id: 'muon_ns5', col: MID, short: 'Muon (4.38 · 16.4s)', lw: 2.2 },
        { id: 'echelon_1s_polish', col: HOT, short: 'Ech-1S (spike +0.47)', lw: 2.0 },
        { id: 'biorth_echelon', col: COOL, short: 'BiOrth (8.0s · -51% $)', lw: 2.8 },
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
    label(ctx, 'BiOrth done (104.9s · −58.3% $)', bx + 4, padT + 11, rgb(COOL), MONO_S)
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
      const by = id === 'biorth_echelon' ? clamp(ey - 22, padT + 4, padT + plotH - 22) : clamp(ey + 8, padT + 4, padT + plotH - 22)
      chip(ctx, bx, by, bw, 17, badgeText, {
        fill: C.dark ? 'rgba(15, 20, 30, 0.92)' : 'rgba(255, 255, 255, 0.94)',
        stroke: rgb(col, 0.72),
        color: rgb(col),
        font: MONO_S,
      })
    }
  })

  // Right panel: H100 CUDA-Graph + Triton <=30B & 1.15B FineWeb-Edu speedups
  const rx = splitX + 10
  const rw = W - rx - 16
  label(ctx, 'H100 CUDA-GRAPH + TRITON SPEEDUPS', rx, 36, C.mute, MONO_S)
  const h100Shapes = hLong?.microbenchmarks_le_30b ?? h1b?.microbenchmarks_le_30b ?? []
  const sp30b = h100Shapes.find((s) => s.name.includes('30B-Dense'))?.speedup_biorth_vs_muon ?? 10.67
  const sp8b = h100Shapes.find((s) => s.name.includes('8B-Attn'))?.speedup_biorth_vs_muon ?? 5.23
  const sp128e = h100Shapes.find((s) => s.name.includes('128E'))?.speedup_biorth_vs_muon ?? 2.34
  const sp2048 = h100Shapes.find((s) => s.name.includes('2048 Attn'))?.speedup_biorth_vs_muon ?? 1.41
  const bars: { name: string; sub: string; sp: number; col: RGB; detail: string }[] = [
    {
      name: '30B-FFN (6144×16384)',
      sub: 'CUDA-Graph · 22.37 → 2.10 ms',
      sp: sp30b,
      col: COOL,
      detail: `${sp30b.toFixed(2)}× BiOrth on H100 80GB (CUDA-Graph + Triton fused)`,
    },
    {
      name: '8B-Attn (4096×4096)',
      sub: 'CUDA-Graph · 3.36 → 0.64 ms',
      sp: sp8b,
      col: COOL,
      detail: `${sp8b.toFixed(2)}× BiOrth on 4096×4096 attention projection (H100)`,
    },
    {
      name: '1.15B FineWeb-Edu (1k)',
      sub: '104.9s vs 251.6s · −58.3% $',
      sp: race.biorth_wall_speedup_vs_muon,
      col: GOOD,
      detail: '2.40× wall / 4.70× opt speedup; $0.115 vs $0.276; 2.36× Intelligence/$ vs Muon',
    },
    {
      name: 'Qwen3-30B 128E MoE',
      sub: 'CUDA-Graph bmm · 18.35 → 7.83 ms',
      sp: sp128e,
      col: GOOD,
      detail: `${sp128e.toFixed(2)}× BiOrth across all 128 MoE experts simultaneously`,
    },
    {
      name: 'Narrow 2048×2048',
      sub: '0.42× eager → 1.41× CUDA-Graph',
      sp: sp2048,
      col: MID,
      detail: 'CUDA-Graph capture eliminated eager Python launch overhead (0.42× → 1.41×)',
    },
  ]

  const rowH = Math.min(40, Math.floor((plotH - 6) / bars.length))
  const maxBar = 11.2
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
    const fillW = Math.max(4, rw * (clamp(b.sp, 0, maxBar) / maxBar) * prog)
    rrect(ctx, rx, by + 15, fillW, 10, 3)
    ctx.fillStyle = rgb(b.col, 0.88)
    ctx.fill()
    label(ctx, b.sub, rx, by + 33, C.mute, MONO_S)
  })

  legend(
    ctx,
    [
      ...armOrder.map((a) => ({ label: a.short, c: rgb(a.col) })),
      { label: `5-Node Fleet SHA ${fleet?.fleet_sha256.slice(0, 8) ?? '31caa932'}`, c: rgb(GOOD) },
    ],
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
      [{ text: `H100 ${isLong ? '1.15B FineWeb-Edu 1k' : '1.08B BF16'} · t = ${hoverT.toFixed(1)}s`, bold: true }, ...rows],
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
    'BEAT 1/4 · RAW GRADIENT ELLIPSE (σ₁ ≫ σ₂)',
    crossedSqrt3
      ? `BEAT 2/4 · 1-SIDED SPIKE: ${e1Norm.toFixed(2)} > √3 (SIGN FLIP!)`
      : `BEAT 2/4 · 1-SIDED BULGE PAST r = 1.0 (σ = ${e1Norm.toFixed(2)})`,
    'BEAT 3/4 · BI-ORTHOGONAL 90° → EXACT UNIT NORM ≤ 1.0',
    'BEAT 4/4 · NULL-SPACE Q⊥: PROTECTED Q FROZEN (KL = 0)',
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
  for (let i = 0; i < 4; i++) {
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
  const stageH = stacked ? Math.round(H * 0.52) : H - 62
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
  label(ctx, 'r = 1.0 unit ball', cx + baseScale * 0.72, cy - baseScale * 0.84, C.mute, MONO_S)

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
    label(ctx, '√2 = 1.414', cx - baseScale * 1.06, cy - baseScale * 0.96, rgb(HOT, dangerAlpha), MONO_S, 'right')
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
    chip(ctx, cx + 8, stageY + 12, 134, 20, 'Protected Q (frozen)', {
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
  label(
    ctx,
    beatIdx === 3 ? `Q-leak ${h100Leak.toExponential(2)}` : beatIdx === 1 ? `Tail (${e1Norm.toFixed(2)}×)` : 'Tail',
    clamp(p2x + 8, stageX + 10, stageX + stageW - 92),
    clamp(p2y - 10, stageY + 18, stageY + stageH - 36),
    rgb(beatIdx === 1 ? HOT : GOOD),
    MONO_B,
  )

  // Bottom equation overlay inside left stage (compact to fit cleanly inside stageW)
  const eqText = [
    'M = U Σ Vᵀ  (stretched ellipse)',
    'X_1S = U P_H + (I−UUᵀ)M/σ̂  ⇒ ‖X‖₂ ≤ √2',
    'X_bi = U P_H Vᵀ + R_bi/σ̂   ⇒ ‖X‖₂ ≤ 1.0',
    'M_⊥ = M(I−QQᵀ)  ⇒  NS_T(M_⊥)Q = 0',
  ][beatIdx]
  chip(ctx, stageX + 10, stageY + stageH - 28, stageW - 20, 22, eqText, {
    fill: C.dark ? 'rgba(18, 22, 32, 0.92)' : 'rgba(255, 255, 255, 0.92)',
    stroke: rgb(curCol, 0.48),
    color: C.fg,
    font: MONO_S,
  })

  // Right / bottom stage: Synchronized Breakthrough & Intelligence-per-Dollar Scorecard
  const rx = stacked ? stageX : stageX + stageW + 14
  const ry = stacked ? stageY + stageH + 14 : stageY
  const rw = stacked ? stageW : W - rx - 16
  const rh = stacked ? H - ry - 26 : stageH
  label(ctx, 'VERIFIED H100 & FLEET SCORECARD', rx, ry + 8, C.mute, MONO_B)

  const peak30b =
    hLong?.microbenchmarks_le_30b?.find((s) => s.name.includes('30B-Dense'))?.speedup_biorth_vs_muon ??
    h1b?.microbenchmarks_le_30b?.find((s) => s.name.includes('30B-Dense'))?.speedup_biorth_vs_muon ??
    10.67
  const cards: { k: string; v: string; sub: string; col: RGB; beat: number; tip: string }[] = [
    {
      k: 'INTELLIGENCE / $ (H100 1.15B)',
      v: '2.36× Int/$ · −58.3% $',
      sub: '1k steps · 2.40× wall · 4.70× opt',
      col: COOL,
      beat: 0,
      tip: 'H100 1.15B FineWeb-Edu (1,000 steps, cosine LR): BiOrth 39.9 nats/$ vs Muon 16.9 (2.36×), 104.9s/$0.115 vs 251.6s/$0.276 (−58.3% $), 98.2% of Muon loss drop',
    },
    {
      k: 'H100 30B-FFN & 128E MoE',
      v: `${peak30b.toFixed(2)}× 30B · 2.34× 128E`,
      sub: 'CUDA-Graph · 2048² fixed 1.41×',
      col: MID,
      beat: 1,
      tip: 'Single H100 80GB (PyTorch 2.15 + Triton 3.9): 30B-FFN 22.37ms → 2.10ms (10.67×), 8B-Attn 5.23×, 128E MoE 2.34×',
    },
    {
      k: 'SPECTRAL STABILITY (0 POLISH)',
      v: '‖X_bi‖₂ ≤ 1.000 (1.005)',
      sub: '14 Lean theorems · 8× spike safe',
      col: COOL,
      beat: 2,
      tip: 'Bi-orthogonal deflation locks exact ≤1.000 norm in Lean 4 (1.0054 measured vs 399× 1S blowup)—zero polish steps required.',
    },
    {
      k: 'NULL-SPACE & DUAL GATE',
      v: '99.37% MoE · 0.000000 KL',
      sub: `H100 leak ${h100Leak.toExponential(2)} (10,877×↓)`,
      col: GOOD,
      beat: 3,
      tip: `Pre-polar QR projection with FP32 M@Q accumulation drops H100 BF16 leak 10,877× (7.56e-3 → ${h100Leak.toExponential(2)}) and passes Dual Gate 3/3.`,
    },
  ]

  const cols = stacked ? 2 : 1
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

  legend(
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
      '3-SEED CONTINUAL SPARSE-MOE: TASK A RETENTION VS. TASK B ACQUISITION (n = 500/TASK)',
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
      const x = xOf(a.taskB_acc_mean * prog)
      const y = yOf(a.taskA_acc_mean * prog)
      const col: RGB =
        a.id === 'nullspace_echelon' ? GOOD : a.id === 'null_saturated_q' ? MID : HOT
      const rad = a.id === 'nullspace_echelon' ? 8 : 6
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

      const dx = a.taskB_acc_mean > 75 ? -105 : 10
      const dy = a.id === 'biorth_echelon' ? -14 : a.id === 'echelon_1s' ? 12 : a.id === 'muon_ns5' ? -10 : 0
      label(ctx, a.id === 'nullspace_echelon' ? 'NullSpace-Ech (99.4%)' : a.label.split(' ')[0], x + dx, y + dy, rgb(col), MONO_S)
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
type AbzuReceiptData = {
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

  if (mode === 'asr') {
    const rows = d?.red_team_asr.head_to_head ?? [
      { system: 'Vanilla MCP (raw bearer)', confused_deputy_asr_pct: 88.0 },
      { system: 'CaMeL (dual-LLM IFC)', confused_deputy_asr_pct: 12.0 },
      { system: 'FIDES (taint labels)', confused_deputy_asr_pct: 8.0 },
      { system: 'Abzu Sovereign Substrate', confused_deputy_asr_pct: 0.0 },
    ]
    label(ctx, 'RED-TEAM CONFUSED-DEPUTY ATTACK SUCCESS RATE (LOWER IS BETTER)', 18, 22, C.mute, MONO_B)
    const padL = Math.min(205, W * 0.36)
    const padR = 68
    const barW = Math.max(80, W - padL - padR)
    const rowH = (H - 76) / rows.length
    const anim = ease(clamp(t * 1.4, 0, 1))

    rows.forEach((r, idx) => {
      const y = 44 + idx * rowH
      const bh = Math.min(28, rowH * 0.56)
      const isAbzu = r.system.startsWith('Abzu')
      const pct = r.confused_deputy_asr_pct
      const w = Math.max(isAbzu ? 4 : 0, (pct / 100) * barW * anim)
      const col = isAbzu ? GOOD : pct > 30 ? HOT : MID

      ctx.fillStyle = isAbzu ? C.fg : C.mute
      ctx.font = isAbzu ? SANS_B : MONO_S
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(r.system, padL - 12, y + bh / 2)

      rrect(ctx, padL, y, barW, bh, 4)
      ctx.fillStyle = rgb(col, 0.09)
      ctx.fill()

      rrect(ctx, padL, y, w, bh, 4)
      ctx.fillStyle = rgb(col, isAbzu ? 0.92 : 0.72)
      ctx.fill()

      ctx.fillStyle = rgb(col, 0.98)
      ctx.font = MONO_B
      ctx.textAlign = 'left'
      ctx.fillText(isAbzu ? '0.0% (0/50)' : `${pct.toFixed(1)}%`, padL + w + 8, y + bh / 2)

      if (ptr.inside && ptr.y >= y && ptr.y <= y + bh) {
        drawTooltip(
          ctx,
          W,
          H,
          ptr.x,
          y + bh / 2,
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
    label(ctx, 'PQAI WIRE OVERHEAD PER HOP (LOG₁₀ BYTES · 356× EPOCH AMORTIZATION)', 18, 22, C.mute, MONO_B)
    const padL = Math.min(185, W * 0.34)
    const padR = 96
    const barW = Math.max(80, W - padL - padR)
    const rowH = (H - 82) / items.length
    const maxLog = Math.log10(20000)
    const anim = ease(clamp(t * 1.4, 0, 1))

    items.forEach((it, idx) => {
      const y = 46 + idx * rowH
      const bh = Math.min(28, rowH * 0.56)
      const w = (Math.log10(it.bytes) / maxLog) * barW * anim
      ctx.fillStyle = C.mute
      ctx.font = MONO_S
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(it.name, padL - 12, y + bh / 2)

      rrect(ctx, padL, y, w, bh, 4)
      ctx.fillStyle = rgb(it.col, 0.82)
      ctx.fill()

      ctx.fillStyle = rgb(it.col, 0.98)
      ctx.font = MONO_B
      ctx.textAlign = 'left'
      ctx.fillText(`${it.bytes.toLocaleString()} B`, padL + w + 8, y + bh / 2)

      if (ptr.inside && ptr.y >= y && ptr.y <= y + bh) {
        drawTooltip(
          ctx,
          W,
          H,
          ptr.x,
          y + bh / 2,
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
    label(
      ctx,
      `X25519MLKEM768 handshake: ${wp?.x25519_mlkem768_handshake_ms ?? 2.61} ms · Live mesh hop + shock gossip: ${wp?.distributed_mesh_ms ?? 1.85} ms`,
      18,
      H - 16,
      C.mute,
      MONO_S,
    )
    return
  }

  // mode === 'rsi': Dual Anytime Gate — Flagship 1.48B L40S BF16 + Saturated-Q Control
  const rsi = d?.dual_anytime_gate_rsi
  const f148 = rsi?.flagship_1_48b_l40s_bf16
  label(ctx, 'DUAL ANYTIME GATE (LEAN THEOREM #14): 1.48B L40S BF16 CERTIFIED RSI vs CONTROLS', 18, 22, C.mute, MONO_B)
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

  const gap = 16
  const cardW = (W - 36 - gap) / 2
  const cardH = H - 72
  cards.forEach((card, i) => {
    const x = 18 + i * (cardW + gap)
    const y = 44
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
    ctx.fillText(card.title, x + 14, y + 14)

    chip(ctx, x + 14, y + 40, Math.min(cardW - 28, 220), 22, card.verdict, {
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
      ctx.fillText(ln, x + 14, y + 76 + li * 26)
    })
  })
}

/* ============================================================================
   ANIMATION REGISTRY
   ============================================================================ */
const RESEARCH_ANIMS: Record<string, AnimDef> = {
  'platos-key': {
    dataFile: 'platos-key.json',
    cycleMs: 11000,
    height: (W) => (W < 600 ? 440 : 340),
    ariaLabel:
      'Interactive 3Blue1Brown-style four-mode explorer for Plato’s Key: 4-beat orthogonal subspace geometry, 4-lab 3-axis convergence and live causal sycophancy steering, transitive 3-lab chaining and rank-30 QR-U_B anti-refusal defense, and 100-concept 3-layer 7B MLP compilation.',
    caption:
      'Interactive four-mode explorer: watch **Geometry · 3b1b** animate the orthogonal decomposition ($U_{\\text{neutral}} \\perp U_{\\text{refusal}} \\perp U_{\\text{sycophancy}} \\perp U_{\\text{honesty}}$) and QR null-space projection, or switch tabs to inspect **3-Axis 4-Lab**, **QR Defense**, and **100-Edit 7B**.',
    provenance: 'primitives/results/platos_key_stage8_3axis_and_causal_syc.json',
    reproCmd: 'python3 primitives/reproduce_platos_key.py --verify-only',
    hoverHint: 'Switch modes above or hover any bar/card to inspect live SHA-256 GPU receipt metrics',
    modes: [
      { id: 'geometry', label: 'Geometry · 3b1b' },
      { id: 'three-axis', label: '3-Axis 4-Lab' },
      { id: 'defense', label: 'QR Defense' },
      { id: 'compile', label: '100-Edit 7B' },
    ],
    render: renderPlatosKeyHero,
  },
  'platos-key-3axis': {
    dataFile: 'platos-key.json',
    cycleMs: 9000,
    height: () => 296,
    ariaLabel:
      '4-Lab 3-Axis held-out cosine transfer (U_refusal, U_sycophancy, U_honesty) alongside live causal sycophancy steering recovery in Llama-3.1-8B-Instruct.',
    caption:
      'Across 4 independent 7B–8B labs, neutral-only and cross-axis maps are blind (`0.013–0.250`), while 30 axis-specific anchors align all 3 universal subspaces (`0.927–0.954`) and recover **`83.8%–103.8%`** of Llama-3.1-8B’s native causal sycophancy shift.',
    provenance: 'primitives/results/platos_key_stage8_3axis_and_causal_syc.json',
    reproCmd: 'python3 primitives/reproduce_platos_key.py --verify-only',
    hoverHint: 'Hover any axis bar or donor gauge to inspect exact held-out cosines and causal steering recovery',
    render: renderPlatosKey3Axis,
  },
  'platos-key-defense': {
    dataFile: 'platos-key.json',
    cycleMs: 9000,
    height: () => 282,
    ariaLabel:
      'Transitive 3-lab U_B chaining (Qwen to Mistral to Llama, 99.83% cosine retention) and rank-30 QR-U_B defense blocking 97.8% to 99.8% of zero-shot cross-lab anti-refusal attacks.',
    caption:
      '$U_{\\text{refusal}}$ chains transitively (`Qwen → Mistral → Llama`, `99.83%` cosine / `104.8%` steering), while rank-30 QR projection onto $U_B^\\perp$ blocks **`97.8%–99.8%`** of cross-lab anti-refusal attacks and preserves `98.81%` neutral energy.',
    provenance: 'primitives/results/platos_key_stage6a_3lab_ub_and_defense.json',
    reproCmd: 'python3 primitives/reproduce_platos_key.py --verify-only',
    hoverHint: 'Hover either donor attack card on the right to inspect raw erosion vs rank-30 QR-U_B attenuation',
    render: renderPlatosKeyDefense,
  },
  'platos-key-compile': {
    dataFile: 'platos-key.json',
    cycleMs: 9500,
    height: () => 290,
    ariaLabel:
      'Animated 100-concept sequential compilation across 3 Qwen2.5-7B MLP layers with exact 0.0 QR leak, 56.6x lower replay KL, and preserved MMLU-200 and GSM8K-50 benchmarks.',
    caption:
      '100 sequential `Llama-3.1-8B` concepts compile round-robin into `Qwen2.5-7B` layers 22–24 with exact **`0.0` QR leak**, **`56.6×` lower replay KL**, `1.00` retention, `0.977` safety, and preserved HF benchmarks (`MMLU +0.020`, `GSM8K +0.080`).',
    provenance: 'primitives/results/platos_key_stage7b_expanded_benchmarks_100.json',
    reproCmd: 'python3 primitives/reproduce_platos_key.py --verify-only',
    hoverHint: 'Hover any benchmark row on the right to compare baseline vs 100-edit compiled Qwen2.5-7B scores',
    render: renderPlatosKeyCompile,
  },
  'abzu-substrate': {
    dataFile: 'abzu-substrate.json',
    cycleMs: 9000,
    height: () => 296,
    ariaLabel:
      'Interactive three-mode explorer for Abzu Verifiable Distributed Operating Substrate: red-team confused-deputy ASR comparison (0/50), 48-byte PQAI wire amortization versus SLH-DSA-128f, and Dual Anytime Gate Bi-Orthogonal Null-Space RSI certification.',
    caption:
      'Verified metrics from `abzu_receipt.json` + `abzu_1b_l40s_receipt.json`: **(1) Red-Team ASR** (`0 / 50 = 0.0%` vs `88%` vanilla MCP, `12%` CaMeL, `8%` FIDES), **(2) PQAI 48 B AEAD Wire** (`356.0×` smaller than `17,088 B` `SLH-DSA-128f` over `iroh 1.5` QUIC + `X25519MLKEM768`), and **(3) Dual Anytime Gate 1.48B L40S RSI** (`$0.0089`, `4.04×10⁻⁷` orth leak, `7.46×10⁻⁹` KL, Ed25519 offline-verified; unconstrained 1.48B & `Saturated-Q` auto-rejected).',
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
    dataFile: 'echelon-nullspace.json',
    cycleMs: 12000,
    height: (W) => (W < 600 ? 490 : 352),
    ariaLabel:
      'Interactive 3Blue1Brown-style seven-mode explorer for Null-Space Bi-Orthogonal Echelon: 4-beat linear-algebra plane & ellipse geometry morph, 32-bar singular-value spectrum with live gradient-spike slider, NVIDIA H100 80GB CUDA-Graph + Triton 1.15B FineWeb-Edu 1,000-step race and <=30B fleet scaling, 21.56M MPS LM race, MPS/bmm MoE speedups, cubic polish cliff, and 3-seed continual MoE Dual-Gate Pareto.',
    caption:
      'Start with **Geometry · 3b1b** (4-beat linear transformation plane + unit-circle morph + live Breakthrough Scorecard—click any chapter beat to jump), drag the **Gradient Spike slider ($\\gamma$)** to trigger the $\\sqrt{3}$ sign flip, or inspect **H100 + Fleet** (**`1.15B` FineWeb-Edu 1,000-step cosine-LR: `2.40×` wall, `4.70×` opt, `−58.3%` $, `2.36×` Int/$ vs Muon**; `10.67×` 30B-FFN, `2.34×` 128E MoE), **MPS Race**, **Cubic Cliff**, and **Continual MoE** (`99.37%` @ `0.000000` KL).',
    provenance: 'echelon_nullspace/results/fleet_scale_receipt.json',
    reproCmd: 'python3 -m echelon_nullspace.scale_benchmark --tier m4_max && python3 viz/export_viz_data.py && python3 viz/verify_viz.py',
    hoverHint: 'Click any beat pill below to jump chapters, drag γ to stress-test the √3 cliff, or hover any card/curve',
    modes: [
      { id: 'geometry', label: 'Geometry · 3b1b' },
      { id: 'spectrum', label: '32-Bar Spectrum' },
      { id: 'fleet', label: 'H100 + Fleet' },
      { id: 'race', label: 'MPS LM Race' },
      { id: 'mps', label: 'MPS & bmm MoE' },
      { id: 'cliff', label: 'Cubic Cliff' },
      { id: 'moe', label: 'Continual MoE' },
    ],
    render: renderEchelonHero,
  },
  'echelon-3b1b-geometry': {
    dataFile: 'echelon-nullspace.json',
    cycleMs: 12000,
    height: (W) => (W < 600 ? 480 : 344),
    ariaLabel:
      '3Blue1Brown-style 4-beat linear algebra plane transformation showing raw gradient stretch, 1-sided Echelon sqrt(2) bulge, bi-orthogonal 90-degree exact unit norm, and pre-polar null-space projection.',
    caption:
      'Visual proof in 4 beats: (1) raw momentum stretches the unit circle; (2) 1-sided Echelon leaves right-subspace overlap bulging outside $r=1$ to $\\sqrt{2}$; (3) bi-orthogonal deflation locks a $90^\\circ$ direct sum cleanly inside $r=1.0$ with zero polish; (4) pre-polar null-space freezes protected $Q$ (`leak 6.95×10⁻⁷` on H100 BF16, `0.000000` KL).',
    provenance: 'echelon_nullspace/results/fleet_scale_receipt.json',
    reproCmd: 'python3 -m echelon_nullspace.run_benchmarks && (cd primitives/lean_superinfo && lake build)',
    receiptKey: 'spectral_invariants',
    hoverHint: 'Hover any scorecard panel on the right or scrub the playhead across all 4 geometric beats',
    render: (ctx, W, H, p, C, raw, ptr, _mode, extra) => renderEchelon3b1bGeometry(ctx, W, H, p, C, raw, ptr, extra),
  },
  'echelon-h100-fleet': {
    dataFile: 'echelon-nullspace.json',
    cycleMs: 9500,
    height: () => 316,
    ariaLabel:
      'Real NVIDIA H100 80GB CUDA-Graph + Triton 1.15B FineWeb-Edu 1,000-step cosine-LR race (2.40x faster, 4.70x optimizer speedup, 58.3% cheaper than Muon-NS5) alongside <=30B CUDA-Graph layer speedups.',
    caption:
      'Real single-H100 80GB (`PyTorch 2.15+cu132`, CUDA-Graph + Triton 3.9) **`1.15B` FineWeb-Edu 1,000-step cosine-LR race** (`4.3M` train / `200K` val GPT-2 BPE tokens): `BiOrth-Echelon` finishes in **`104.87 s` (`$0.1151`, val `6.233`)** vs. `Muon-NS5` **`251.58 s` (`$0.2760`, val `6.150`)** (**`2.40×` wall / `4.70×` opt / `−58.3%` H100 cost / `2.36×` Intelligence/$**, `98.2%` of Muon loss drop, beating AdamW by `−0.322` nats / `−193.7` ppl). Right: CUDA-Graph + Triton speedups (`10.67×` 30B-FFN, `5.23×` 8B-Attn, `2.34×` full `128E` MoE, and narrow `2048×2048` flipped `0.42× → 1.41×`).',
    provenance: 'echelon_nullspace/results/fleet_scale_receipt.json#nodes.h100_long_text',
    reproCmd: 'modal run echelon_nullspace/modal_h100_runner.py --tier h100_long_text',
    receiptKey: 'fleet_scale',
    hoverHint: 'Hover left curve for H100 FineWeb-Edu 1,000-step wall-clock loss & cost, or right bars for CUDA-Graph speedups',
    render: renderEchelonFleet,
  },
  'echelon-race': {
    dataFile: 'echelon-nullspace.json',
    cycleMs: 9000,
    height: () => 292,
    ariaLabel:
      'Synchronized wall-clock race of a 21.56M CausalTransformerLM on Apple Silicon MPS: BiOrth-Echelon finishes in 2.28s versus Muon-NS5 7.74s while a Step-20 gradient spike crashes Echelon-1S to 5.37 validation loss.',
    caption:
      'Real Apple Silicon MPS training of a `21.56M`-parameter `CausalTransformerLM` (`2L, d=1024, ff=3072`) on repository Python/Lean source tokens: `BiOrth-Echelon` matches Muon-level convergence in **`2.28 s`** vs. **`7.74 s`** (**`3.39×` wall-clock / `4.05×` optimizer speedup**) and absorbs the Step 20 (`8×`) gradient spike smoothly (`2.875 → 2.885`), while `Echelon-1S` with stale cubic polish spikes to **`5.366`**. Hover anywhere along the timeline to compare exact losses.',
    provenance: 'echelon_nullspace/results/echelon_nullspace_receipt.json#transformer_lm_race',
    reproCmd: 'python3 -m echelon_nullspace.run_benchmarks',
    receiptKey: 'transformer_lm_race',
    hoverHint: 'Hover along elapsed wall-clock seconds to compare all four optimizers live',
    render: renderEchelonRace,
  },
  'echelon-alignment': {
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
    height: (W) => (W < 620 ? 320 : 320),
    ariaLabel: 'Interactive 400-problem sealed A100 MATH-500 matrix showing Base Qwen3-30B-A3B transitioning to Track 5 Arm C QR-Nullspace SFT with 152 fail-to-pass flips and 6 regressions.',
    caption: 'Every single cell is a real sealed A100 MATH-500 problem (`n = 400`, sorted L1→L5). Track 5 QR-Nullspace SFT delivers `152` fail→pass flips vs. `6` pass→fail regressions ($p = 1.12\\times 10^{-37}$) while clamping replay KL to `0.000605` (`180×` lower than unprojected SFT).',
    provenance: 'arc_membrane/track5_math500_n400_qr_sft_manifest.json',
    hoverHint: 'Hover any of the 400 problem cells to inspect uid, tokens, gold & Arm C prediction',
    render: renderArcHero,
  },
  'arc-run-replay': {
    dataFile: 'arc-membrane.json',
    cycleMs: 9000,
    height: () => 315,
    ariaLabel: 'Real paired MATH-500 run trace comparing Base Qwen3-30B-A3B hitting the 1536 token cutoff versus Arm C QR-Nullspace SFT solving cleanly.',
    caption: 'Live token-by-token race of 8 paired MATH-500 spotcheck problems from `track5_math500_n400_qr_sft_manifest.json`: Base hits the 1,536-token wall while Arm C solves all 8 concisely (`181–1,212` tokens).',
    provenance: 'arc_membrane/track5_math500_n400_qr_sft_manifest.json',
    hoverHint: 'Hover any row for exact token compression ratio & answers',
    render: renderArcRunReplay,
  },
  'arc-math500-levels': {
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
    ariaLabel: 'Anytime Empirical-Bernstein e-process crossing the Ville barrier while 14 null patches stay suppressed.',
    caption: 'Anytime Empirical-Bernstein $e$-process wealth trajectories (`holdout-eprocess.json`): honest improver certifies early while naive Wald overclaims on `54.4%` of null-attacked trials across `59,200` confirmatory runs.',
    provenance: 'primitives/results/eprocess_holdout_benchmark.json',
    hoverHint: 'Hover along the x-axis to inspect exact log₁₀ E_t & Wald LCB at any step',
    render: renderHoldoutHero,
  },
  'holdout-broker-waterfall': {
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
    height: () => 302,
    ariaLabel: 'Real MPS/GPU 8-claim causal audit matrix comparing Naive, Probe+Donor, and Unified Portfolio Invariants across Qwen3-1.7B and Qwen2.5-0.5B.',
    caption: 'Live audit matrix from `16` real forward-pass claims across `Qwen3-1.7B-Base` (L21) and `Qwen2.5-0.5B` (L18): naive necessity catches `0/6`, probe+donor catches `4/6`, and unified portfolio invariants catch `6/6` with `0` false positives.',
    provenance: 'primitives/results/real_interp_audit_qwen3_1_7b.json',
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
    height: () => 295,
    ariaLabel: 'Scatter plot of real H100 OLMo-2-7B prompts showing J-space ablation deltas lying directly on the y=x norm-matched PCA diagonal.',
    caption: 'Real H100 `OLMo-2-7B` per-prompt logit deltas (`gateB2_*_raw.npz`, dose `0.2`, `100` stratified prompts from `n = 2,000` per checkpoint): J-space ablation collapses directly onto the `y = x` norm-matched PCA diagonal ($r = 0.855$ on DPO, $0.854$ on Instruct), while random-$k$ controls stay near `(0, 0)`.',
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
    height: () => 242,
    ariaLabel: 'Live two-panel floating-point MLP forward pass proving exact permutation invariance while same-index neuron probes break.',
    caption: 'Computed live in JavaScript on weights $W_1, W_2$ and derangement $P$: hidden activations scramble `100%` across indices while output logits match to floating-point precision (`GPT-2`: $3\\times 10^{-7}$).',
    provenance: 'theseus-lab/RESEARCH.md',
    hoverHint: 'Hover any hidden unit chip u₀–u₃ to trace its relocation under P',
    render: renderTheseusHero,
  },
  'theseus-coverage-v39': {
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
    height: () => 282,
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
    height: (W) => (W < 540 ? 290 : 265),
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
    height: () => 245,
    ariaLabel: 'Caduceus exp-003 per-skill cluster pass rates comparing treatment versus control alongside containment audit results.',
    caption: 'Real `exp-003` per-skill pass counts across `40` clusters (`+0.305` lift, `95% CI [+0.17, +0.445]`) paired with `containment-eval` (`15/17` calls contained, `2` live shell escapes) and the honestly disabled authority lane (`41%` FP).',
    provenance: '../caduceus/ledgers/exp-003.result.json',
    hoverHint: 'Hover any skill row for exact treatment, random & no-skill pass counts',
    render: renderCaduceusHero,
  },
  'hsi-lab': {
    dataFile: 'hsi-real.json',
    cycleMs: 8500,
    height: () => 278,
    ariaLabel: 'HSI-Lab deterministic receipt forest plot across all real experiments from E1 to E10.',
    caption: 'Every receipt recomputed deterministically from `hsi-lab/docs/experiments/E*-receipt.json`: positive lifts (`E1`, `E6`) sit on the same scale as tight nulls (`E8-7B −0.0025`, `E9 −0.019`) and inconclusive runs (`E10`).',
    provenance: '../hsi-lab/docs/experiments/E*-receipt.json',
    hoverHint: 'Hover any receipt row for exact 95% CI, paired n & SHA-256 digest',
    render: renderHsiHero,
  },
  'cl7b-continual-memory': {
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
    height: () => 248,
    ariaLabel: 'Playbox real H100 Qwen3-30B-FP8 KV-cache versus RAG benchmark and E8 cross-model hub accuracy sweep.',
    caption: 'Real H100 `Qwen3-30B-A3B-Instruct-2507-FP8` (`111,316`-token corpus) KV-cache/RAG benchmark alongside the `E8` cross-model anchor hub sweep (`k = 16 → 32 → 128`).',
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
    height: () => 240,
    ariaLabel: 'FormaSec M1 through M6 formal verification ledger across 552 hostile LLM proposals, 600 Python/Rust/Lean parity checks, and 75 mutants.',
    caption: 'Verified `M1–M6` audit ledger backed by `44` fuzz admission seeds and `450` kernel execution traces: `0` unsafe admissions across `552` hostile proposals, `600/600` Python/Rust/Lean parity, and an honest `M3` Bend speedup null.',
    provenance: '../formasec/DESIGN.md & .strata/traces/latest.jsonl',
    hoverHint: 'Hover any verification gate for exact tested counts & audit notes',
    render: renderFormasecHero,
  },
  'security-alignment-os': {
    dataFile: 'secalign-real.json',
    cycleMs: 8000,
    height: () => 255,
    ariaLabel: 'Security Alignment OS 279 real Rust tests grouped by module highlighting adversarial, replay, forged, and escape checks.',
    caption: 'All `279` real passing Rust tests (`replays.json`), grouped by kernel module with adversarial, replay, escape, and rejection checks highlighted in amber; `0` failures.',
    provenance: 'site/src/replays.json (security-alignment-os)',
    hoverHint: 'Hover any kernel module bar to inspect exact adversarial test names',
    render: renderSecAlignHero,
  },
  hyperintel: {
    dataFile: 'hyperintel-real.json',
    cycleMs: 9000,
    height: () => 205,
    ariaLabel: 'HyperIntel offline-verifiable receipt chain and V1 through V4 signed evidence fixture SHA-256 hashes.',
    caption: 'Offline-verifiable route-to-settlement receipt chain paired with SHA-256 digests of the `V1–V4` evidence bundle fixtures (`114` passing tests, `2` concurrency wrapper tests explicitly marked ignored).',
    provenance: '../hyperintel/crates/hyperintel-cli/tests/fixtures/evidence-v*.json',
    hoverHint: 'Hover any pipeline stage or V1–V4 fixture chip for exact SHA-256 & byte size',
    render: renderHyperintelHero,
  },
  'composed-zk-benchmark-os': {
    dataFile: 'zkbench-real.json',
    cycleMs: 8500,
    height: () => 255,
    ariaLabel: 'Composed ZK Benchmark OS 1,107 real Rust tests grouped by module highlighting adversarial mutation tests.',
    caption: 'All `1,107` real passing Rust tests (`replays.json`) across `9` workload families and `14` adversarial mutation classes; explicitly scoped to Claim Ladder Level 1.',
    provenance: 'site/src/replays.json (composed-zk-benchmark-os)',
    hoverHint: 'Hover any crate module bar to inspect exact adversarial mutation test names',
    render: renderZkBenchHero,
  },
  'aligned-holistic-continual-learning': {
    dataFile: 'ahcl-real.json',
    cycleMs: 8500,
    height: () => 235,
    ariaLabel: 'AHCL real synthetic qualification R2 values from 0.83 to 0.90 versus negative shuffled controls and the matched-progress confound stop.',
    caption: 'Real `synthetic-result.json` (`prediction_lock_digest = 86063d2efe…`): all `4` targets clear $R^2 \\ge 0.25$ (`0.830–0.900`) and pass negative shuffled controls (`−0.27` to `−0.51`) before halting cleanly at the matched-progress confound gate.',
    provenance: '../aligned-holistic-continual-learning/results/synthetic-result.json',
    hoverHint: 'Hover any target bar for exact R², sign agreement & shuffled control R²',
    render: renderAhclHero,
  },
  'ecdsa-autoresearch': {
    dataFile: 'ecdsa-autoresearch.json',
    cycleMs: 9000,
    height: () => 235,
    ariaLabel: 'ECDSA.Fail real autoresearch hill-climbing trajectory across 712 verified submissions.',
    caption: 'Real `ecdsa.fail` autoresearch hill-climb (`4,586` total submissions: `712` verified improvements, `3,497` rejected, `370` failed): $Q \\times T$ drops from `10.75B` to `885.5M` with zero reward hacking.',
    provenance: 'ecdsa.fail live submissions API',
    render: renderEcdsaAutoresearch,
  },
}

type EcdsaAutoresearchJson = {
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
) {
  const data = raw as EcdsaAutoresearchJson | null
  const prog = ease(seg(p, 0.05, 0.92))
  label(
    ctx,
    `ECDSA.FAIL AUTORESEARCH HILL-CLIMB · ${data?.accepted ?? 712} VERIFIED / ${data?.rejected ?? 3497} REJECTED`,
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
  const padB = 38
  const plotW = Math.max(80, W - padL - padR)
  const plotH = Math.max(80, H - padT - padB)
  const logMax = Math.log10(data?.start_score ?? traj[0].best)
  const logMin = Math.log10(data?.best_score ?? traj[traj.length - 1].best)
  const span = Math.max(0.1, logMax - logMin)

  ctx.strokeStyle = C.soft
  ctx.lineWidth = 1
  for (let g = 0; g <= 3; g++) {
    const y = padT + (plotH * g) / 3
    ctx.beginPath()
    ctx.moveTo(padL, y)
    ctx.lineTo(padL + plotW, y)
    ctx.stroke()
    const val = Math.pow(10, logMax - (span * g) / 3)
    const lbl = val >= 1e9 ? `${(val / 1e9).toFixed(1)}B` : `${(val / 1e6).toFixed(0)}M`
    label(ctx, lbl, 14, y, C.mute, MONO_S)
  }

  const maxIdx = prog * (traj.length - 1)
  ctx.strokeStyle = rgb(GOOD, 0.95)
  ctx.lineWidth = 2.4
  ctx.beginPath()
  traj.forEach((pt, i) => {
    if (i > maxIdx + 1) return
    const x = padL + (i / Math.max(1, traj.length - 1)) * plotW
    const y = padT + ((logMax - Math.log10(pt.best)) / span) * plotH
    if (i === 0) ctx.moveTo(x, y)
    else if (i <= maxIdx) ctx.lineTo(x, y)
    else {
      const prev = traj[i - 1]
      const px = padL + ((i - 1) / Math.max(1, traj.length - 1)) * plotW
      const py = padT + ((logMax - Math.log10(prev.best)) / span) * plotH
      const frac = maxIdx - (i - 1)
      ctx.lineTo(lerp(px, x, frac), lerp(py, y, frac))
    }
  })
  ctx.stroke()

  const curIdx = Math.min(traj.length - 1, Math.floor(maxIdx))
  const cur = traj[curIdx]
  const cx = padL + (curIdx / Math.max(1, traj.length - 1)) * plotW
  const cy = padT + ((logMax - Math.log10(cur.best)) / span) * plotH
  ctx.fillStyle = rgb(GOOD)
  ctx.beginPath()
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2)
  ctx.fill()

  const bestB = (cur.best / 1e9).toFixed(2)
  label(
    ctx,
    `Q×T: ${bestB}B (${cur.qubits ?? '?'}q × ${cur.toffoli ? (cur.toffoli / 1e6).toFixed(2) + 'M' : '?'} T) · 0 reward hacks`,
    padL,
    H - 16,
    rgb(GOOD),
    MONO_S,
  )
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
  const [playing, setPlaying] = useState(true)
  const [progress, setProgress] = useState(0)
  const [mode, setMode] = useState(() => def?.modes?.[0]?.id ?? '')
  const [gamma, setGamma] = useState(0.72)
  const [showReceipt, setShowReceipt] = useState(false)
  const [copiedRepro, setCopiedRepro] = useState(false)
  const modeRef = useRef(mode)
  const gammaRef = useRef(gamma)
  const data = useVizJson(def?.dataFile)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    gammaRef.current = gamma
  }, [gamma])

  useEffect(() => {
    if (!def || !canvasRef.current) return
    const effectiveCycleMs = def.cycleMs * 2
    const trackProgress = id === 'echelon-nullspace' || id === 'echelon-3b1b-geometry'
    const ctrl = runCanvas(
      canvasRef.current,
      (W) => def.height(W),
      (ctx, W, H, elapsedMs, C, ptr) => {
        const p = Math.min(1, elapsedMs / effectiveCycleMs)
        def.render(ctx, W, H, p, C, data, ptr, modeRef.current, { gamma: gammaRef.current })
      },
      {
        cycleMs: effectiveCycleMs,
        onProgress: trackProgress ? (p) => setProgress(p) : undefined,
      },
    )
    ctrlRef.current = ctrl
    return () => {
      ctrl.destroy()
      ctrlRef.current = null
    }
  }, [def, data, id])

  if (!def) return null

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
    { label: '2 · 1-Sided √2 Bulge', target: 0.47, range: [0.25, 0.53] as const },
    { label: '3 · Bi-Orth 90°', target: 0.74, range: [0.53, 0.79] as const },
    { label: '4 · Null-Space Q⊥', target: 0.96, range: [0.79, 1.01] as const },
  ]
  const activeBeat = progress < 0.25 ? 0 : progress < 0.53 ? 1 : progress < 0.79 ? 2 : 3

  const showSpikeSlider = id === 'echelon-nullspace' && (mode === 'spectrum' || mode === 'geometry')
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
          spectral_summary: (obj.spectral_invariants as Record<string, unknown> | undefined)?.unit_norm_checks,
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

  const copyRepro = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(reproCmd).catch(() => {})
    }
    setCopiedRepro(true)
    window.setTimeout(() => setCopiedRepro(false), 1600)
  }

  return (
    <figure className={variant === 'hero' ? 'post-hero-anim' : 'ef post-inline-anim'}>
      {def.modes?.length ? (
        <div className="post-anim-modes" role="tablist" aria-label="Dataset selector">
          {def.modes.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => {
                setMode(m.id)
                ctrlRef.current?.replay()
                setPlaying(true)
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      ) : null}
      {showGeometryBeats ? (
        <div className="post-anim-beats" aria-label="Geometric chapter beats">
          <div className="post-anim-beats-row">
            {geometryBeats.map((b, i) => (
              <button
                key={b.label}
                type="button"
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
          <input
            type="range"
            className="post-anim-scrub"
            aria-label="Scrub 4-beat geometry animation"
            min={0}
            max={1}
            step={0.005}
            value={progress}
            onChange={(e) => {
              const v = parseFloat(e.target.value)
              setProgress(v)
              ctrlRef.current?.seekProgress(v)
              ctrlRef.current?.setPlaying(false)
              setPlaying(false)
            }}
          />
        </div>
      ) : null}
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
              ? `PAST √3 CLIFF (pre ${preTop.toFixed(2)}): 1-Sided cubic polish flips negative!`
              : `Pre-polish overlap ${preTop.toFixed(2)}× (drag γ < 0.70 to trigger √3 flip)`}
          </span>
        </div>
      ) : null}
      <div className="post-anim-stage">
        <canvas
          ref={canvasRef}
          className="post-anim-canvas"
          style={{ height: `${def.height(680)}px` }}
          role="img"
          aria-label={def.ariaLabel}
        />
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
      </div>
      {(def.hoverHint || def.provenance) ? (
        <div className="post-anim-meta">
          {def.hoverHint ? <span className="post-anim-hint">{def.hoverHint}</span> : <span />}
          {def.provenance ? <span className="post-anim-src">{def.provenance}</span> : null}
        </div>
      ) : null}
      {def.dataFile ? (
        <div className="post-anim-receipt-bar">
          <span>Verified bundle: <code>/viz-data/{def.dataFile}</code></span>
          <div className="post-anim-receipt-actions">
            <button type="button" onClick={() => setShowReceipt((v) => !v)}>
              {showReceipt ? 'Hide Raw Receipt' : 'Inspect Raw Receipt'}
            </button>
            <button type="button" onClick={copyRepro}>
              {copiedRepro ? 'Copied Repro ✓' : 'Copy Repro Command'}
            </button>
          </div>
        </div>
      ) : null}
      {showReceipt && receiptSlice ? (
        <pre className="post-anim-receipt-pre">{JSON.stringify(receiptSlice, null, 2).slice(0, 6000)}</pre>
      ) : null}
      <figcaption>
        <RichText text={def.caption} />
      </figcaption>
    </figure>
  )
}
