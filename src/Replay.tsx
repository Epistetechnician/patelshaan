import { useEffect, useMemo, useRef, useState } from 'react'
import replays from './replays.json'
import { prefersReducedMotion } from './viz/postAnim'

type TestData = { lines: string[]; highlight: string }
type AhclData = {
  targets: { name: string; r2: number; sign: number; shuffled: number }[]
  gates: Record<string, number>
  status: string
  log: string[]
}

const COMMANDS: Record<string, string> = {
  'security-alignment-os': 'cargo test --all-targets',
  hyperintel: 'tools/pinned-cargo test --workspace',
  'composed-zk-benchmark-os': 'cargo test -p zkbench-core',
  'theseus-lab': 'PYTHON=python3 scripts/run_public_tests.sh',
  'aligned-holistic-continual-learning': 'python -m ahcl.run && python -m ahcl.validate',
}

const HL: Record<string, string> = {
  'security-alignment-os': 'adversarial, replay, forged, escape or tamper',
  hyperintel: 'tamper, replay, stale, crash or forged',
  'composed-zk-benchmark-os': 'mutation',
  'theseus-lab': 'permutation, affine, V31, V39 or derivative',
}

const SUMMARY: Record<string, string> = {
  'security-alignment-os': 'tests passed',
  hyperintel: 'tests passed',
  'composed-zk-benchmark-os': 'tests passed',
  'theseus-lab': 'test modules passed',
}

const REPEAT_PAUSE_MS = 2500

function useRun(total: number, durationMs: number) {
  const [n, setN] = useState(() => prefersReducedMotion() ? total : 0)
  const [run, setRun] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    let timer = 0
    let dead = false
    const finish = () => {
      if (!motion.matches) return
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      setN(total)
    }
    motion.addEventListener('change', finish)
    const startCycle = () => {
      if (dead || (motion.matches && run === 0)) return
      const begin = performance.now()
      const tick = (now: number) => {
        if (dead) return
        const p = Math.min(1, (now - begin) / durationMs)
        setN(Math.floor(p * total))
        if (p < 1) {
          raf = requestAnimationFrame(tick)
        } else {
          setN(total)
          if (!motion.matches) {
            timer = window.setTimeout(startCycle, REPEAT_PAUSE_MS)
          }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    if (visible && (!motion.matches || run > 0)) startCycle()
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      motion.removeEventListener('change', finish)
    }
  }, [visible, run, total, durationMs])

  return {
    n,
    ref,
    replay: () => {
      setN(0)
      setRun((r) => r + 1)
    },
  }
}

function TestReplay({ slug, data }: { slug: string; data: TestData }) {
  const total = data.lines.length
  const { n, ref, replay } = useRun(total, 7000)
  const re = useMemo(() => new RegExp(data.highlight, 'i'), [data.highlight])
  const flags = useMemo(() => data.lines.map((l) => re.test(l)), [data, re])
  const hl = flags.filter(Boolean).length
  const shown = data.lines.slice(Math.max(0, n - 14), n)
  const cols = total > 600 ? 48 : total > 200 ? 28 : 14

  return (
    <figure className="rv" ref={ref}>
      <div className="rv-head">
        <div>
          <span className="rv-chip">real run</span>
          <code>{COMMANDS[slug]}</code>
        </div>
        <div className="rv-stat">
          <strong>{total} {SUMMARY[slug]}</strong> · {hl} with {HL[slug]} in the name
        </div>
      </div>
      <div className="rv-body">
        <div className="rv-progress">Replay: {n} / {total}</div>
        <div className="rv-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }} aria-hidden="true">
          {data.lines.map((_, i) => (
            <i key={i} className={i < n ? (flags[i] ? 'on hl' : 'on') : ''} />
          ))}
        </div>
        <pre className="rv-term" aria-live="off">
          {shown.map((l, i) => (
            <div key={n - shown.length + i}>
              <span className="rv-ok">ok</span> {l}
            </div>
          ))}
        </pre>
      </div>
      <figcaption>
        Output of a real run on the v0.1.0 source, captured 2026-10-20. Test names are
        verbatim; the pacing is compressed.{' '}
        <button type="button" onClick={replay}>
          Replay
        </button>
      </figcaption>
    </figure>
  )
}

function AhclReplay({ data }: { data: AhclData }) {
  const [shuffled, setShuffled] = useState(false)
  const { n, ref, replay } = useRun(data.log.join('\n').length, 2500)
  const text = data.log.join('\n').slice(0, n)
  const gate = data.gates
  return (
    <figure className="rv" ref={ref}>
      <div className="rv-head">
        <div>
          <span className="rv-chip">real run</span>
          <code>{COMMANDS['aligned-holistic-continual-learning']}</code>
        </div>
        <div className="rv-stat">
          status <strong>{data.status}</strong> · validator <strong>valid</strong>
        </div>
        <div className="rv-toggle" role="group" aria-label="Label source">
          <button type="button" aria-pressed={!shuffled} onClick={() => setShuffled(false)}>
            Real labels
          </button>
          <button type="button" aria-pressed={shuffled} onClick={() => setShuffled(true)}>
            Shuffled labels (control)
          </button>
        </div>
      </div>
      <div className="rv-body">
        <div className="rv-bars">
          {data.targets.map((t) => {
            const v = shuffled ? t.shuffled : t.r2
            const pass = shuffled ? v <= gate.shuffled_control_max_r2 : v >= gate.minimum_r2
            return (
              <div key={t.name} className="rv-bar">
                <span>{t.name.replace(/_/g, ' ')}</span>
                <div className="rv-track">
                  <div className="rv-zero" />
                  <div
                    className={`rv-fill ${v < 0 ? 'neg' : ''}`}
                    style={{
                      left: v < 0 ? `${50 + v * 50}%` : '50%',
                      width: `${Math.abs(v) * 50}%`,
                    }}
                  />
                </div>
                <b>
                  R² {v.toFixed(3)} {pass ? '✓' : '✗'}
                </b>
              </div>
            )
          })}
          <p className="rv-gate">
            Gate: R² ≥ {gate.minimum_r2} on real labels; ≤ {gate.shuffled_control_max_r2} on shuffled labels.
          </p>
        </div>
        <pre className="rv-term">{text}</pre>
      </div>
      <figcaption>
        Output of a real run on the v0.1.0 source, captured 2026-10-20 (deterministic, synthetic
        task, no model). Numbers are read from the result file.{' '}
        <button type="button" onClick={replay}>
          Replay
        </button>
      </figcaption>
    </figure>
  )
}

export function Replay({ slug }: { slug: string }) {
  const data = (replays as Record<string, unknown>)[slug]
  if (!data) return null
  if (slug === 'aligned-holistic-continual-learning') return <AhclReplay data={data as AhclData} />
  return <TestReplay slug={slug} data={data as TestData} />
}

export function ReplayWindow({ slug, repo }: { slug: string; repo: string }) {
  if (!(replays as Record<string, unknown>)[slug]) return null
  return (
    <div className="win">
      <div className="win-bar"><i /><i /><i /><span>{repo}</span></div>
      <Replay slug={slug} />
    </div>
  )
}
