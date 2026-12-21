import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RichText } from './RichText'

export type RateKeyframe = {
  /** Normalized progress in [0, 1] */
  at: number
  /** Playback rate strictly > 0.50 */
  rate: number
  /** Short phase label shown in tooltip */
  phase?: string
}

export type ManimFilmSpec = {
  title: string
  src: string
  caption: string
  scriptPath?: string
  aspect?: string
  /** Optional custom variable-speed curve (all rates strictly > 0.50) */
  rateCurve?: RateKeyframe[]
  /** Set false for a single cinematic master rather than paired light/dark renders. */
  themeVariants?: boolean
}

const MIN_RATE = 0.55
const REPEAT_PAUSE_MS = 2500

/**
 * Calibrated end-to-end variable speed curves (> 0.50x) matched to what each
 * film describes and the density/immensity of data shown in each act.
 * Runs silently on scroll without exposing speed UI clutter.
 */
const FILM_RATE_PROFILES: Record<string, RateKeyframe[]> = {
  // Dense 4-lab 3x3 matrix -> 12-pair bars -> live causal steering
  'platos-key-3axis-steering': [
    { at: 0.0, rate: 0.85, phase: 'Setup' },
    { at: 0.22, rate: 0.58, phase: '3×3 orthogonality matrix' },
    { at: 0.52, rate: 0.56, phase: '12-pair transfer bars' },
    { at: 0.78, rate: 0.62, phase: 'Live causal steering' },
    { at: 1.0, rate: 0.72, phase: 'Summary' },
  ],
  // Measured endpoints, then paired benchmark scores.
  'platos-key-compiler-100': [
    { at: 0.0, rate: 0.88, phase: 'Setup' },
    { at: 0.19, rate: 0.62, phase: 'Replay KL after 100 edits' },
    { at: 0.52, rate: 0.58, phase: 'Benchmark changes' },
    { at: 1.0, rate: 0.72, phase: 'Summary' },
  ],
  // 4-act 3D subspace geometry + donor triad rotation
  'platos-key-subspaces-3d': [
    { at: 0.0, rate: 0.92, phase: '256-D neutral plane' },
    { at: 0.28, rate: 0.68, phase: '3 orthogonal axes' },
    { at: 0.55, rate: 0.62, phase: 'Blind shadow vs 30-pair lock' },
    { at: 0.84, rate: 0.74, phase: '4-lab convergence' },
    { at: 1.0, rate: 0.8, phase: 'Summary' },
  ],
  // Transitive 3-lab packet + attack slam + physical QR retraction
  'platos-key-transitive-defense': [
    { at: 0.0, rate: 0.9, phase: 'Transitive chain' },
    { at: 0.35, rate: 0.68, phase: 'Cross-lab attack' },
    { at: 0.62, rate: 0.6, phase: 'Rank-30 QR shield' },
    { at: 1.0, rate: 0.76, phase: 'Summary' },
  ],
  // High-density multi-claim / forest / Pareto / audit films
  'hsi-receipt-forest': [
    { at: 0.0, rate: 0.85, phase: 'Setup' },
    { at: 0.25, rate: 0.58, phase: 'E1–E10 receipt forest' },
    { at: 0.8, rate: 0.7, phase: 'Summary' },
    { at: 1.0, rate: 0.75, phase: 'End' },
  ],
  'mech-interp-audit': [
    { at: 0.0, rate: 0.88, phase: 'Setup' },
    { at: 0.22, rate: 0.58, phase: '8-claim causal audit' },
    { at: 0.8, rate: 0.72, phase: 'Verdict' },
    { at: 1.0, rate: 0.78, phase: 'End' },
  ],
  'echelon-nullspace-geometry': [
    { at: 0.0, rate: 0.9, phase: 'Cubic polish cliff' },
    { at: 0.3, rate: 0.62, phase: '3-seed MoE Pareto' },
    { at: 0.82, rate: 0.76, phase: 'Summary' },
    { at: 1.0, rate: 0.82, phase: 'End' },
  ],
  // Cinematic cross-scale KV transfer story: thesis -> hub -> compression/fanout -> rollback gate
  'verified-coordination': [
    { at: 0.0, rate: 0.9, phase: 'Thesis' },
    { at: 0.2, rate: 0.68, phase: 'No measured transport loss' },
    { at: 0.38, rate: 0.58, phase: 'The needle crisis' },
    { at: 0.52, rate: 0.6, phase: 'Diagnosis' },
    { at: 0.62, rate: 0.62, phase: 'Needle-aware fix' },
    { at: 0.74, rate: 0.66, phase: 'Cryptographic control plane' },
    { at: 0.9, rate: 0.78, phase: 'Verified coordination per dollar' },
    { at: 1.0, rate: 0.82, phase: 'End' },
  ],
  // 3D geometric & algebraic derivations
  'subspace-null-projection': [
    { at: 0.0, rate: 0.92, phase: '3D subspace' },
    { at: 0.32, rate: 0.68, phase: 'Null-space projection' },
    { at: 0.78, rate: 0.78, phase: 'Retention' },
    { at: 1.0, rate: 0.85, phase: 'End' },
  ],
  'eprocess-martingale': [
    { at: 0.0, rate: 0.9, phase: 'Martingale setup' },
    { at: 0.28, rate: 0.64, phase: 'EB + MDL derivation' },
    { at: 0.75, rate: 0.76, phase: 'Ville barrier' },
    { at: 1.0, rate: 0.82, phase: 'End' },
  ],
  'maverick-lpn-delegation': [
    { at: 0.0, rate: 0.92, phase: 'Dual-LPN blinding' },
    { at: 0.32, rate: 0.66, phase: 'Syndrome check' },
    { at: 0.78, rate: 0.78, phase: 'Receipt' },
    { at: 1.0, rate: 0.85, phase: 'End' },
  ],
  'theseus-permutation-3d': [
    { at: 0.0, rate: 0.95, phase: 'Basis setup' },
    { at: 0.32, rate: 0.7, phase: '3D permutation' },
    { at: 0.8, rate: 0.82, phase: 'Invariance' },
    { at: 1.0, rate: 0.88, phase: 'End' },
  ],
  // Pipeline / gate / funnel / lattice films
  'formasec-kernel-gate': [
    { at: 0.0, rate: 0.98, phase: 'Proposals' },
    { at: 0.3, rate: 0.74, phase: '13-lane kernel gate' },
    { at: 0.78, rate: 0.86, phase: '0 unsafe admissions' },
    { at: 1.0, rate: 0.9, phase: 'End' },
  ],
  'ahcl-confound-funnel': [
    { at: 0.0, rate: 0.96, phase: 'Candidates' },
    { at: 0.3, rate: 0.74, phase: 'Qualification funnel' },
    { at: 0.78, rate: 0.86, phase: 'Sealed holdout' },
    { at: 1.0, rate: 0.9, phase: 'End' },
  ],
  'zk-mutation-lattice': [
    { at: 0.0, rate: 0.95, phase: 'Mutations' },
    { at: 0.3, rate: 0.72, phase: 'Merkle receipt chain' },
    { at: 0.78, rate: 0.84, phase: 'Offline verify' },
    { at: 1.0, rate: 0.9, phase: 'End' },
  ],
}

const DEFAULT_RATE_CURVE: RateKeyframe[] = [
  { at: 0.0, rate: 0.92, phase: 'Intro' },
  { at: 0.3, rate: 0.7, phase: 'Core data' },
  { at: 0.78, rate: 0.82, phase: 'Takeaway' },
  { at: 1.0, rate: 0.88, phase: 'End' },
]

function resolveRateCurve(film: ManimFilmSpec): RateKeyframe[] {
  if (film.rateCurve && film.rateCurve.length > 0) return film.rateCurve
  const base = film.src
    .split('/')
    .pop()
    ?.replace(/-dark\.mp4$|\.mp4$/i, '')
  if (base && FILM_RATE_PROFILES[base]) return FILM_RATE_PROFILES[base]
  return DEFAULT_RATE_CURVE
}

function sampleCurve(curve: RateKeyframe[], frac: number): { rate: number; phase: string } {
  const t = Math.max(0, Math.min(1, frac))
  if (curve.length === 1) {
    return { rate: Math.max(MIN_RATE, curve[0].rate), phase: curve[0].phase ?? 'Adaptive' }
  }
  for (let i = 0; i < curve.length - 1; i++) {
    const a = curve[i]
    const b = curve[i + 1]
    if (t >= a.at && t <= b.at) {
      const span = Math.max(1e-6, b.at - a.at)
      const u = (t - a.at) / span
      // Smoothstep interpolation so playback rate eases naturally between acts
      const s = u * u * (3 - 2 * u)
      const rate = Math.max(MIN_RATE, a.rate + (b.rate - a.rate) * s)
      return { rate, phase: a.phase ?? 'Adaptive' }
    }
  }
  const last = curve[curve.length - 1]
  return { rate: Math.max(MIN_RATE, last.rate), phase: last.phase ?? 'Adaptive' }
}

function useIsDarkTheme(): boolean {
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? !document.documentElement.classList.contains('light-mode') : true,
  )
  useEffect(() => {
    const update = () => setDark(!document.documentElement.classList.contains('light-mode'))
    update()
    const mo = new MutationObserver(update)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [])
  return dark
}

function themedSrc(src: string, dark: boolean, themeVariants = true): string {
  if (!dark || !themeVariants) return src
  if (src.endsWith('-dark.mp4')) return src
  if (src.endsWith('.mp4')) return src.replace(/\.mp4$/, '-dark.mp4')
  return src
}

export function ManimFilm({ film }: { film: ManimFilmSpec }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const endedRef = useRef(false)
  const userPausedRef = useRef(false)
  const visibleRef = useRef(false)
  const repeatTimerRef = useRef<number | null>(null)
  const dark = useIsDarkTheme()
  const activeSrc = themedSrc(film.src, dark, film.themeVariants !== false)
  const curve = useMemo(() => resolveRateCurve(film), [film])

  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)

  const applyProgressRate = useCallback((v: HTMLVideoElement, frac: number) => {
    const sampled = sampleCurve(curve, frac)
    const rounded = Math.round(sampled.rate * 100) / 100
    if (Math.abs(v.playbackRate - rounded) > 0.015) {
      v.playbackRate = rounded
    }
  }, [curve])

  const clearRepeatTimer = useCallback(() => {
    if (repeatTimerRef.current !== null) {
      window.clearTimeout(repeatTimerRef.current)
      repeatTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    clearRepeatTimer()
    endedRef.current = false
    userPausedRef.current = false
  }, [activeSrc, clearRepeatTimer])

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stopMotion = () => {
      if (!motion.matches) return
      clearRepeatTimer()
      v.pause()
    }
    motion.addEventListener('change', stopMotion)

    applyProgressRate(v, 0)
    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.intersectionRatio >= 0.06
        if (entry.intersectionRatio >= 0.3) {
          if (motion.matches || userPausedRef.current) return
          if (endedRef.current || v.ended) return
          const d = v.duration || 1
          applyProgressRate(v, v.currentTime / d)
          v.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
        } else if (entry.intersectionRatio < 0.06) {
          clearRepeatTimer()
          if (!v.paused) {
            v.pause()
            setPlaying(false)
          }
          // When scrolled completely out after finishing, arm clean replay on next scroll-in
          if (endedRef.current || v.ended) {
            v.currentTime = 0
            setProgress(0)
            endedRef.current = false
            setEnded(false)
          }
        }
      },
      { threshold: [0.05, 0.3] },
    )
    io.observe(v)
    return () => {
      clearRepeatTimer()
      io.disconnect()
      motion.removeEventListener('change', stopMotion)
    }
  }, [activeSrc, applyProgressRate, clearRepeatTimer])

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    clearRepeatTimer()
    if (v.paused || endedRef.current || v.ended) {
      if (endedRef.current || v.ended || (v.duration && v.currentTime >= v.duration - 0.05)) {
        v.currentTime = 0
        setProgress(0)
        endedRef.current = false
        setEnded(false)
        applyProgressRate(v, 0)
      } else {
        const d = v.duration || 1
        applyProgressRate(v, v.currentTime / d)
      }
      userPausedRef.current = false
      v.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    } else {
      userPausedRef.current = true
      v.pause()
      setPlaying(false)
    }
  }

  const replay = () => {
    const v = videoRef.current
    if (!v) return
    clearRepeatTimer()
    endedRef.current = false
    userPausedRef.current = false
    setEnded(false)
    v.currentTime = 0
    setProgress(0)
    applyProgressRate(v, 0)
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
  }

  const seek = (frac: number) => {
    const v = videoRef.current
    if (!v || !duration) return
    clearRepeatTimer()
    v.currentTime = frac * duration
    setProgress(frac * 100)
    applyProgressRate(v, frac)
    if (frac < 0.995) {
      endedRef.current = false
      setEnded(false)
    }
  }

  return (
    <figure className="post-film">
      <div className="plate-label">Film</div>
      <div className="post-film__stage">
        <div className="post-film__frame" style={{ aspectRatio: film.aspect ?? '16 / 9' }}>
          <video
            key={activeSrc}
            ref={videoRef}
            src={activeSrc}
            muted
            playsInline
            preload="metadata"
            aria-label={film.title}
            onLoadedMetadata={(e) => {
              setDuration(e.currentTarget.duration || 0)
              setEnded(false)
              setProgress(0)
              applyProgressRate(e.currentTarget, 0)
            }}
            onPlay={(e) => {
              const d = e.currentTarget.duration || 1
              applyProgressRate(e.currentTarget, e.currentTarget.currentTime / d)
              setPlaying(true)
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => {
              endedRef.current = true
              setEnded(true)
              setPlaying(false)
              setProgress(100)
              clearRepeatTimer()
              const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
              if (motion.matches || userPausedRef.current || !visibleRef.current) return
              repeatTimerRef.current = window.setTimeout(() => {
                repeatTimerRef.current = null
                const v = videoRef.current
                if (!v || motion.matches || userPausedRef.current || !visibleRef.current) return
                endedRef.current = false
                setEnded(false)
                v.currentTime = 0
                setProgress(0)
                applyProgressRate(v, 0)
                v.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
              }, REPEAT_PAUSE_MS)
            }}
            onTimeUpdate={(e) => {
              const d = e.currentTarget.duration || 1
              const frac = e.currentTarget.currentTime / d
              setProgress(frac * 100)
              applyProgressRate(e.currentTarget, frac)
            }}
            onClick={togglePlay}
          />
        </div>

        <div className="post-film__overlay" role="group" aria-label={`${film.title} playback controls`}>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause film' : ended ? 'Replay film' : 'Play film'}
            title={playing ? 'Pause' : ended ? 'Replay' : 'Play'}
          >
            {playing ? '❚❚' : '▶'}
          </button>
          <button type="button" onClick={replay} aria-label="Replay film" title="Replay">
            ↻
          </button>
          <span>{sampleCurve(curve, progress / 100).phase}</span>
        </div>

        <input
          className="post-film__scrubber"
          type="range"
          aria-label="Film progress"
          disabled={!duration}
          min={0}
          max={100}
          step={0.5}
          value={progress}
          onChange={event => seek(event.target.valueAsNumber / 100)}
        />
      </div>

      <figcaption className="post-film__caption">
        <span>
          <RichText text={film.caption} />
        </span>
        {film.scriptPath ? <span className="post-film__src">{film.scriptPath}</span> : null}
      </figcaption>
    </figure>
  )
}
