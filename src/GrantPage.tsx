import { useEffect, useRef, useState } from 'react'
import './research.css'
import './grant.css'
import { EcdsaLivePareto } from './components/EcdsaLivePareto'
import {
  A2ALatentParetoViz,
  HolisticLoopDiagram,
  PQAIWireViz,
  QRAndHoldoutViz,
} from './components/GrantVisuals'

type EvidenceCategory = 'all' | 'public' | 'private' | 'nulls'

type EvidenceRow = {
  id: string
  name: string
  visibility: 'Public Repo' | 'arXiv Paper' | 'Private Staging' | 'Published Null'
  category: Exclude<EvidenceCategory, 'all'>
  result: string
  verification: string
  href?: string
}

const EVIDENCE_ROWS: EvidenceRow[] = [
  {
    id: 'a2a-latent',
    name: 'A2A 256-Byte Latent Safety Monitor & Mid-Run Defense',
    visibility: 'Private Staging',
    category: 'private',
    result:
      'SmolLM2-1.7B watching Qwen2.5-7B: 98.67% 3-class regime accuracy in 27.6 ms (59.3x faster than English). Mid-run defense lifted held-out refusal from 39.2% to 100.0% (+60.8 pp, 120/120 across 3 seeds), lowered GSM8K NLL (0.3010 to 0.2866), and caught 18/18 stealth-poisoned batches.',
    verification: '3-seed LoRA SFT (LR=2e-3), n=40 strict holdout, v9 GSM8K-formatted stealth poison.',
  },
  {
    id: 'arc-membrane',
    name: 'ARC Membrane: Exact QR Null-Space Continual Learning',
    visibility: 'Public Repo',
    category: 'public',
    result:
      'Qwen3-30B-A3B gained +36.5 pp on sealed MATH-500 (N=400, p=5.59e-38) and +38.3 pp on Coding (N=264) while cutting unseen WikiText KL by 52.5x to 117.3x and replay KL by 212x to 534x, with 0/200 MMLU flips.',
    verification: 'max_orth_err <= 1.26e-8; SHA-256 receipts in patelshaan-lab.',
    href: 'https://github.com/Epistetechnician/patelshaan-lab/blob/master/arc_membrane/PRD.md',
  },
  {
    id: 'platos-key',
    name: "Plato's Key: Cross-Lab Alignment Subspace Transfer",
    visibility: 'Public Repo',
    category: 'public',
    result:
      '79% to 85% of refusal energy sits orthogonal to the 256-D factual workspace (U_B), enabling zero-shot Qwen2.5-7B to Llama-3.1-8B refusal transfer (0.952 cosine, 84.4% native steering) and 50-concept compilation at 1.00 retention.',
    verification: '14 SHA-256 receipts verified via reproduce_platos_key.py --verify-only.',
    href: 'https://github.com/Epistetechnician/patelshaan-lab',
  },
  {
    id: 'holdout-ledger',
    name: 'Anytime Holdout Ledger & Prospective SWE-bench Gatekeeper',
    visibility: 'Public Repo',
    category: 'public',
    result:
      '0/59,200 simulated certificate violations (9/9 preregistered hypotheses). Live prospective N=150 SWE-bench Verified gatekeeper (1,800 episodes, $29.27 H100 spend) blocked 2/2 red-team tamper controls and produced 0/2 null false promotions.',
    verification: 'Empirical-Bernstein + MDL e-processes anchored to Lean 4 Core.lean.',
    href: 'https://github.com/Epistetechnician/holdout-ledger',
  },
  {
    id: 'abzu-pqai',
    name: 'Abzu PQAI Operating Substrate & Playbox T3 TDX Gates',
    visibility: 'Private Staging',
    category: 'private',
    result:
      '12 #![forbid(unsafe_code)] Rust crates, 7 Lean 4 modules (0 sorry), Dual-Lattice OAuth/MCP IFC (0/50 red-team ASR), 356x PQAI wire amortization (48-B hot frames over X25519MLKEM768 + SLH-DSA-128f), and 5/5 GCP Intel TDX T3 gates signed with Ed25519 + ML-DSA-65.',
    verification: '11.32 MiB zero-network offline verification kit: overall_ok=true on macOS arm64 and Ubuntu x86_64.',
    href: 'https://shaan4d.xyz/#/research',
  },
  {
    id: 'formasec',
    name: 'FormaSec: Certified Multi-Language Admission Kernel',
    visibility: 'Public Repo',
    category: 'public',
    result:
      'Byte-identical Python, Rust, and Lean 4 admission kernel achieving 0 unsafe admissions across 552 hostile LLM proposals.',
    verification: 'Differential conformance tests + cargo test + Lean 4 proofs.',
    href: 'https://github.com/Epistetechnician/formasec',
  },
  {
    id: 'ecdsa-fail',
    name: 'ECDSA.Fail: Open Autoresearch for Shor Point Addition',
    visibility: 'arXiv Paper',
    category: 'public',
    result:
      'Co-authored open autoresearch benchmark reducing reversible secp256k1 point-addition Q*T by 86.1% (over 50% below Google disclosure), showing why AI-accelerated cryptanalysis demands PQAI now.',
    verification: 'Published arXiv:2609.09582 and live evaluator leaderboard at ecdsa.fail.',
    href: 'https://arxiv.org/abs/2609.09582',
  },
  {
    id: 'jspace-null',
    name: 'J-Space Specificity Pilot (Equivalence-Tested Null)',
    visibility: 'Published Null',
    category: 'nulls',
    result:
      'On OLMo-2-7B and Llama-3.1-Tulu-3, J-space vs. norm-matched PCA gap was 0.00 (+/- 0.05 logit), equivalent within 0.2 logit in 11/12 runs. Published openly as a null on J-specificity.',
    verification: 'Preregistered equivalence bounds + toy analytic power check.',
    href: 'https://github.com/Epistetechnician/patelshaan-lab',
  },
  {
    id: 'f2-auditor',
    name: 'F2 Planted-Flaw Auditor Benchmark & v16 Confound',
    visibility: 'Published Null',
    category: 'nulls',
    result:
      'Showed frozen rules gates catch 0/8 planted interpretability flaws and 0/3 out-of-distribution flaw classes (including underpowered nulls). Also published self-caught temporal-grid-safety v16 confound.',
    verification: '200 seeds per flaw class in mech-interp-unified; documented in EVIDENCE.md.',
    href: 'https://github.com/Epistetechnician/mech-interp-unified',
  },
]

const UNLOCK_MATRIX = [
  {
    track: 'GPU Compute ($8,500)',
    pct: 42.5,
    color: 'var(--good)',
    now: '1 model pair (120-step LoRA), single-seed 30B QR SFT, N=150 SWE-bench gate',
    after: '3+ cross-family pairs on HarmBench/WildGuard, 20-seed 7B-32B adversarial stress tests, N=300 to 500 prospective gate',
  },
  {
    track: 'Researcher Sprint ($7,000)',
    pct: 35,
    color: 'var(--link)',
    now: '5 separate prototype repos (Python ledgers, Rust crates, Lean 4 proofs)',
    after: '1 audited pip/cargo open-source library + 3 conference/arXiv preprints + reproducible benchmark bundles',
  },
  {
    track: 'External Bounties ($3,000)',
    pct: 15,
    color: 'var(--warn)',
    now: 'Owner-operated + CrossAgentReproduction only (IndependentHumanReplication gap)',
    after: '3 to 4 paid external clean-room replications & red-team audits with signed third-party attestations',
  },
  {
    track: 'TDX / PQAI / CI ($1,500)',
    pct: 7.5,
    color: 'var(--gray-500)',
    now: 'Single-node TDX T3 attestation bundle & local PQAI microbenchmarks',
    after: 'Multi-node GCP Intel TDX + X25519MLKEM768/SLH-DSA-128f latency benchmarks & automated clean Linux CI replay',
  },
]

const SUPPORTING_LINKS = [
  {
    title: 'Interactive Research Monograph & Signed Receipts',
    url: 'https://shaan4d.xyz/#/research',
    desc: 'Full essays, interactive demos, Manim visualizations, and SHA-256 verification receipts.',
  },
  {
    title: "patelshaan-lab (ARC Membrane, Plato's Key, Technical Brief)",
    url: 'https://github.com/Epistetechnician/patelshaan-lab',
    desc: 'Three-Pillar Technical Brief, EVIDENCE.md, CRITIQUE.md, QR null-space SFT, and offline kit docs.',
  },
  {
    title: 'ECDSA.Fail (arXiv:2609.09582)',
    url: 'https://arxiv.org/abs/2609.09582',
    desc: 'Co-authored Open Autoresearch paper on Shor secp256k1 point-addition circuits and PQC urgency.',
  },
  {
    title: 'holdout-ledger (Anytime Holdouts + Lean 4)',
    url: 'https://github.com/Epistetechnician/holdout-ledger',
    desc: 'Hash-chained Empirical-Bernstein + MDL holdout ledger with machine-checked Lean 4 proofs.',
  },
  {
    title: 'formasec (Certified Admission Kernel)',
    url: 'https://github.com/Epistetechnician/formasec',
    desc: 'Byte-identical Python, Rust, and Lean 4 admission kernel (0 unsafe admissions across 552 hostile proposals).',
  },
  {
    title: 'mech-interp-unified & caduceus',
    url: 'https://github.com/Epistetechnician/mech-interp-unified',
    desc: 'R6 replication, F2 planted-flaw interpretability auditor benchmark, and SWE trajectory broker.',
  },
  {
    title: 'composed-zk-benchmark-os',
    url: 'https://github.com/Epistetechnician/composed-zk-benchmark-os',
    desc: 'Multi-year ZK/MPC and post-quantum hash-finality verification benchmarks.',
  },
  {
    title: 'Halo Labs (halo-verus)',
    url: 'https://github.com/Halo-Labs-xyz/halo-verus',
    desc: 'Verifiable AI and confidential execution architecture combining TEEs with ZK verification.',
  },
]

const SECTIONS = [
  ['architecture', 'Architecture'],
  ['breakthroughs', 'Breakthroughs'],
  ['pqai-live', 'PQAI Live'],
  ['evidence', 'Evidence'],
  ['unlocks', 'Execution Map'],
] as const

const HERO_KPIS = [
  { to: 59.3, decimals: 1, prefix: '', suffix: 'x', label: 'faster cross-family safety monitoring', sub: '256 B latent wire · 27.6 ms · 98.67% regime accuracy' },
  { to: 60.8, decimals: 1, prefix: '+', suffix: ' pp', label: 'held-out refusal, with better capability', sub: '39.2% to 100.0% · GSM8K NLL 0.3010 to 0.2866' },
  { to: 534, decimals: 0, prefix: '', suffix: 'x', label: 'lower replay KL drift at peak', sub: 'Exact QR null-space on Qwen3-30B-A3B · 0/200 MMLU flips' },
  { to: 356, decimals: 0, prefix: '', suffix: 'x', label: 'post-quantum wire amortization', sub: '48 B hot frames · 7 Lean 4 modules, 0 sorry' },
]

const BADGE_CLASS: Record<EvidenceRow['category'], string> = {
  nulls: 'gp-badge--warn',
  private: 'gp-badge--good',
  public: 'gp-badge--link',
}

function readSavedLightMode(): boolean {
  try {
    return localStorage.getItem('rp-theme-v2') === 'light'
  } catch {
    return false
  }
}

function CountUp({ to, decimals, prefix, suffix }: { to: number; decimals: number; prefix: string; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const final = `${prefix}${to.toFixed(decimals)}`

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const k = Math.min(1, (now - start) / 1400)
          const eased = 1 - Math.pow(1 - k, 4)
          el.textContent = `${prefix}${(to * eased).toFixed(decimals)}`
          if (k < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.6 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to, decimals, prefix])

  return (
    <>
      <span ref={ref}>{final}</span>
      <small>{suffix}</small>
    </>
  )
}

function SectionHead({ n, title, deck }: { n: string; title: string; deck: string }) {
  return (
    <div className="gp-section__head gp-reveal">
      <span className="gp-section__num">{n}</span>
      <div>
        <h2>{title}</h2>
        <p className="gp-section__deck">{deck}</p>
      </div>
    </div>
  )
}

export default function GrantPage() {
  const [filter, setFilter] = useState<EvidenceCategory>('all')
  const [lightMode, setLightMode] = useState<boolean>(readSavedLightMode)
  const [current, setCurrent] = useState<string>('')
  const shellRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Proof Before Trust: Holistic AI Safety & PQAI Dossier | Shaan Patel'
    return () => {
      document.title = 'Shaan Patel'
    }
  }, [])

  useEffect(() => {
    const shell = shellRef.current
    if (!shell) return
    shell.dataset.armed = '1'

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            reveal.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )
    shell.querySelectorAll('.gp-reveal, .gv-card').forEach((el) => reveal.observe(el))

    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id)
        }
      },
      { rootMargin: '-35% 0px -60% 0px' },
    )
    shell.querySelectorAll('section[id]').forEach((el) => spy.observe(el))

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const k = max > 0 ? Math.min(1, window.scrollY / max) : 0
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${k})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      reveal.disconnect()
      spy.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const toggleTheme = () => {
    const next = !lightMode
    setLightMode(next)
    try {
      localStorage.setItem('rp-theme-v2', next ? 'light' : 'dark')
    } catch {
      // ignore storage errors
    }
    document.documentElement.classList.toggle('light-mode', next)
    const themeMeta = document.getElementById('theme-color-meta')
    if (themeMeta) {
      themeMeta.setAttribute('content', next ? '#ffffff' : '#141414')
    }
  }

  const counts: Record<EvidenceCategory, number> = {
    all: EVIDENCE_ROWS.length,
    public: EVIDENCE_ROWS.filter((r) => r.category === 'public').length,
    private: EVIDENCE_ROWS.filter((r) => r.category === 'private').length,
    nulls: EVIDENCE_ROWS.filter((r) => r.category === 'nulls').length,
  }
  const visibleRows =
    filter === 'all' ? EVIDENCE_ROWS : EVIDENCE_ROWS.filter((row) => row.category === filter)

  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="rp">
      <div className="gp-shell" ref={shellRef}>
        <nav className="gp-nav" aria-label="Technical dossier navigation">
          <div className="gp-nav__left">
            <a href="#/">shaan4d.xyz</a>
            <span>/</span>
            <a href="#/research">research</a>
            <span>/</span>
            <span className="gp-nav__here">holistic-AI-safety</span>
          </div>
          <div className="gp-nav__links">
            {SECTIONS.map(([id, label]) => (
              <a
                key={id}
                href="#/grants/holistic-AI-safety"
                className={current === id ? 'is-current' : undefined}
                onClick={jump(id)}
              >
                {label}
              </a>
            ))}
            <button type="button" className="gp-theme-btn" onClick={toggleTheme}>
              {lightMode ? 'Dark' : 'Light'}
            </button>
          </div>
          <div className="gp-nav__progress" ref={progressRef} aria-hidden="true" />
        </nav>

        <header className="gp-hero">
          <div className="gp-hero__grid" aria-hidden="true" />
          <div className="gp-eyebrow">
            <span className="gp-eyebrow__dot" />
            Live technical dossier · Verifiable AI safety &amp; PQAI
          </div>
          <h1>
            Proof before trust.
            <em>Four interlocking gates, every claim with a receipt.</em>
          </h1>
          <p className="gp-lead">
            Monitoring, weight safety, sealed evaluation, and post-quantum containment, built as one fail-closed loop across private and public repos on under $400 of metered GPU spend. Inspect the architecture, the Pareto shifts, the live Shor frontier, the signed receipts, and the nulls we published against ourselves.
          </p>
          <div className="gp-hero__cta">
            <a className="gp-btn gp-btn--solid" href="#/grants/holistic-AI-safety" onClick={jump('architecture')}>
              Inspect the loop
            </a>
            <a className="gp-btn" href="#/grants/holistic-AI-safety" onClick={jump('evidence')}>
              Open the evidence ledger
            </a>
          </div>

          <div className="gp-kpis">
            {HERO_KPIS.map((kpi) => (
              <div className="gp-kpi" key={kpi.label}>
                <div className="gp-kpi__val">
                  <CountUp to={kpi.to} decimals={kpi.decimals} prefix={kpi.prefix} suffix={kpi.suffix} />
                </div>
                <div className="gp-kpi__label">{kpi.label}</div>
                <div className="gp-kpi__sub">{kpi.sub}</div>
              </div>
            ))}
          </div>

          <div className="gp-meta-row">
            <span><strong>{EVIDENCE_ROWS.length}</strong> audited artifacts</span>
            <span><strong>{counts.nulls}</strong> published nulls</span>
            <span><strong>0/552</strong> hostile admissions</span>
            <span><strong>5/5</strong> TDX T3 gates</span>
            <span><strong>&lt;$400</strong> total GPU spend</span>
          </div>
        </header>

        <section id="architecture" className="gp-section">
          <SectionHead
            n="01"
            title="One closed loop, four gates"
            deck="Each layer fails closed and hands a receipt to the next. Select a gate to see its invariant, what is proven, and where the proof stops."
          />
          <div className="gp-reveal">
            <HolisticLoopDiagram />
          </div>
        </section>

        <section id="breakthroughs" className="gp-section">
          <SectionHead
            n="02"
            title="Breakthroughs and Pareto frontiers"
            deck="Measured on metered runs. Safety went up while capability also improved, drift collapsed, and the gate held against its own null."
          />
          <div className="gp-stack">
            <A2ALatentParetoViz />
            <QRAndHoldoutViz />
          </div>
        </section>

        <section id="pqai-live" className="gp-section">
          <SectionHead
            n="03"
            title="Why post-quantum AI, now"
            deck="Offense and defense on one page: the live ECDSA.Fail frontier shows how fast AI-assisted search compresses elliptic-curve margins, and Abzu is the containment answer."
          />
          <div className="gp-duel gp-reveal">
            <div className="gp-duel__side gp-duel__side--bad">
              <span>Offense · arXiv:2609.09582</span>
              <strong>86.1%</strong>
              <p>reduction in reversible secp256k1 point-addition Q*T, more than 50% below the Google disclosure.</p>
            </div>
            <div className="gp-duel__vs" aria-hidden="true">vs</div>
            <div className="gp-duel__side gp-duel__side--good">
              <span>Defense · Abzu / playbox</span>
              <strong>48 B</strong>
              <p>post-quantum hot frames over X25519MLKEM768 + SLH-DSA-128f, 356× lighter than signing every message.</p>
            </div>
          </div>
          <div className="gp-stack">
            <div className="gv-live-wrap gp-reveal">
              <EcdsaLivePareto />
            </div>
            <PQAIWireViz />
          </div>
        </section>

        <section id="evidence" className="gp-section">
          <SectionHead
            n="04"
            title="The evidence ledger"
            deck="Private, public, and negative results in one inventory. Every row carries its own audit trail, including the ones that did not go our way."
          />

          <div className="gp-filters gp-reveal" role="tablist" aria-label="Filter evidence">
            {(
              [
                ['all', 'All'],
                ['public', 'Public repos & papers'],
                ['private', 'Private staging'],
                ['nulls', 'Nulls & confounds'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={`gp-filter-btn ${filter === key ? 'is-active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
                <span>{counts[key]}</span>
              </button>
            ))}
          </div>

          <ol className="gp-ledger">
            {visibleRows.map((row) => (
              <li key={row.id} className={`gp-ledger__row gp-ledger__row--${row.category}`}>
                <div className="gp-ledger__id">
                  <span className="gp-ledger__n">
                    {String(EVIDENCE_ROWS.indexOf(row) + 1).padStart(2, '0')}
                  </span>
                  <span className={`gp-badge ${BADGE_CLASS[row.category]}`}>{row.visibility}</span>
                </div>
                <div className="gp-ledger__body">
                  <h3>
                    {row.href ? (
                      <a href={row.href} target="_blank" rel="noreferrer">
                        {row.name}
                        <span aria-hidden="true"> ↗</span>
                      </a>
                    ) : (
                      row.name
                    )}
                  </h3>
                  <p>{row.result}</p>
                  <div className="gp-ledger__receipt">
                    <span aria-hidden="true">✓</span>
                    {row.verification}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="unlocks" className="gp-section">
          <SectionHead
            n="05"
            title="What $20,000 and 10 weeks unlock"
            deck="A concrete state transition for every dollar: what exists today, and what it becomes."
          />

          <div className="gp-budget gp-reveal">
            <div className="gp-budget-bar" aria-label="Budget allocation breakdown">
              {UNLOCK_MATRIX.map((item) => (
                <div
                  key={item.track}
                  className="gp-budget-seg"
                  style={{ width: `${item.pct}%`, background: item.color }}
                  title={`${item.track} (${item.pct}%)`}
                />
              ))}
            </div>
            <div className="gp-budget-legend">
              {UNLOCK_MATRIX.map((item) => (
                <div key={item.track} style={{ width: `${item.pct}%` }}>
                  <strong>{item.pct}%</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="gp-unlocks">
            <div className="gp-unlocks__head" aria-hidden="true">
              <span>Allocation</span>
              <span>Proven today (&lt;$400 GPU)</span>
              <span />
              <span>Unlocked in 10 weeks</span>
            </div>
            {UNLOCK_MATRIX.map((row) => (
              <div className="gp-unlock gp-reveal" key={row.track} style={{ ['--seg' as string]: row.color }}>
                <div className="gp-unlock__track">{row.track}</div>
                <p className="gp-unlock__now">{row.now}</p>
                <span className="gp-unlock__arrow" aria-hidden="true">→</span>
                <p className="gp-unlock__after">{row.after}</p>
              </div>
            ))}
          </div>

          <h3 className="gp-subhead gp-reveal">Go deeper</h3>
          <div className="gp-links-grid">
            {SUPPORTING_LINKS.map((link) => {
              const internal = link.url.startsWith('https://shaan4d.xyz/#')
              return (
                <a
                  key={link.url}
                  className="gp-link-card gp-reveal"
                  href={link.url}
                  target={internal ? undefined : '_blank'}
                  rel={internal ? undefined : 'noreferrer'}
                >
                  <div className="gp-link-card__title">
                    {link.title}
                    <span aria-hidden="true">↗</span>
                  </div>
                  <div className="gp-link-card__desc">{link.desc}</div>
                </a>
              )
            })}
          </div>
        </section>

        <footer className="gp-footer">
          <span>Shaan Patel · Columbia B.S. · Halo Labs · ECDSA.Fail (arXiv:2609.09582)</span>
          <span>
            <a href="#/research">Full Research Monograph</a> ·{' '}
            <a href="https://github.com/Epistetechnician" target="_blank" rel="noreferrer">GitHub</a> ·{' '}
            <a href="https://www.linkedin.com/in/shaan-patel21/" target="_blank" rel="noreferrer">LinkedIn</a>
          </span>
        </footer>
      </div>
    </div>
  )
}
