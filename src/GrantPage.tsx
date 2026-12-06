import { useEffect, useState } from 'react'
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
    color: 'var(--line)',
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

function readSavedLightMode(): boolean {
  try {
    return localStorage.getItem('rp-theme-v2') === 'light'
  } catch {
    return false
  }
}

export default function GrantPage() {
  const [filter, setFilter] = useState<EvidenceCategory>('all')
  const [lightMode, setLightMode] = useState<boolean>(readSavedLightMode)

  useEffect(() => {
    document.title = 'Holistic AI Safety & PQAI Visual Dossier | Shaan Patel'
    return () => {
      document.title = 'Shaan Patel'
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

  const visibleRows =
    filter === 'all' ? EVIDENCE_ROWS : EVIDENCE_ROWS.filter((row) => row.category === filter)

  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="rp">
      <div className="gp-shell">
        <nav className="gp-nav" aria-label="Technical dossier navigation">
          <div className="gp-nav__left">
            <a href="#/">shaan4d.xyz</a>
            <span>/</span>
            <a href="#/research">research</a>
            <span>/</span>
            <span>grants/holistic-AI-safety</span>
          </div>
          <div className="gp-nav__links">
            <a href="#/grants/holistic-AI-safety" onClick={jump('architecture')}>Architecture</a>
            <a href="#/grants/holistic-AI-safety" onClick={jump('breakthroughs')}>Breakthroughs</a>
            <a href="#/grants/holistic-AI-safety" onClick={jump('pqai-live')}>PQAI Live</a>
            <a href="#/grants/holistic-AI-safety" onClick={jump('evidence')}>Evidence</a>
            <a href="#/grants/holistic-AI-safety" onClick={jump('unlocks')}>Execution Map</a>
            <button type="button" className="gp-theme-btn" onClick={toggleTheme}>
              {lightMode ? 'Dark' : 'Light'}
            </button>
          </div>
        </nav>

        <header className="gp-hero">
          <div className="gp-eyebrow">Live Technical Dossier · Interactive Proof Companion · Verifiable AI Safety &amp; PQAI</div>
          <h1>Proof Before Trust: Visual Evidence Across Monitoring, Weight Safety, Holdouts &amp; PQAI</h1>
          <p className="gp-lead">
            Instead of repeating a grant narrative, this companion dossier lets you inspect the actual architecture, Pareto shifts, live Shor cryptanalysis frontier, signed receipts, and published negative results built across our private and public repos on under $400 of metered GPU spend.
          </p>

          <div className="gp-kpis">
            <div className="gp-kpi">
              <div className="gp-kpi__val">59.3x / 98.67%</div>
              <div className="gp-kpi__label">256-B cross-family latent safety wire vs. English CoT (27.6 ms)</div>
            </div>
            <div className="gp-kpi">
              <div className="gp-kpi__val">+60.8 pp Refusal</div>
              <div className="gp-kpi__label">39.2% -&gt; 100% held-out refusal + lower GSM8K NLL + 18/18 stealth poison caught</div>
            </div>
            <div className="gp-kpi">
              <div className="gp-kpi__val">52x to 534x KL</div>
              <div className="gp-kpi__label">Exact QR null-space drift reduction on Qwen3-30B-A3B (0/200 MMLU flips)</div>
            </div>
            <div className="gp-kpi">
              <div className="gp-kpi__val">356x PQAI / &lt;$400</div>
              <div className="gp-kpi__label">48-B post-quantum hot frames (0 sorry Lean 4) shipped on &lt;$400 total GPU spend</div>
            </div>
          </div>
        </header>

        <section id="architecture" className="gp-section">
          <div className="gp-section__head">
            <h2>1. Closed-Loop System Architecture</h2>
            <span className="gp-section__kicker">Click any layer to inspect invariants &amp; honest limits</span>
          </div>
          <HolisticLoopDiagram />
        </section>

        <section id="breakthroughs" className="gp-section">
          <div className="gp-section__head">
            <h2>2. Proven Breakthroughs &amp; Pareto Frontiers</h2>
            <span className="gp-section__kicker">Interactive data visualizations from metered runs</span>
          </div>
          <A2ALatentParetoViz />
          <div style={{ height: 18 }} />
          <QRAndHoldoutViz />
        </section>

        <section id="pqai-live" className="gp-section">
          <div className="gp-section__head">
            <h2>3. Why Post-Quantum AI (PQAI) Now: Live Offensive &amp; Defensive Evidence</h2>
            <span className="gp-section__kicker">Live ECDSA.Fail Pareto feed + Abzu 48-B PQAI mesh</span>
          </div>
          <p>
            Our offensive autoresearch on <code>ECDSA.Fail</code> (arXiv:2609.09582) shows how fast AI-assisted search compresses classical elliptic-curve security margins. Below is the live Pareto frontier from the public evaluator paired with our defensive <code>Abzu</code> / <code>playbox</code> PQAI containment stack.
          </p>
          <div className="gv-live-wrap">
            <EcdsaLivePareto />
          </div>
          <div style={{ height: 18 }} />
          <PQAIWireViz />
        </section>

        <section id="evidence" className="gp-section">
          <div className="gp-section__head">
            <h2>4. Private, Public &amp; Negative Results Ledger</h2>
            <span className="gp-section__kicker">Filterable inventory including published nulls</span>
          </div>

          <div className="gp-filters" role="tablist" aria-label="Filter evidence">
            {(
              [
                ['all', `All (${EVIDENCE_ROWS.length})`],
                ['public', 'Public Repos & Papers'],
                ['private', 'Private Staging Breakthroughs'],
                ['nulls', 'Published Nulls & Confounds'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`gp-filter-btn ${filter === key ? 'is-active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="gp-table-wrap">
            <table className="gp-table">
              <thead>
                <tr>
                  <th>Artifact</th>
                  <th>Visibility</th>
                  <th>Measured Outcome</th>
                  <th>Audit / Receipt</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {row.href ? (
                        <a href={row.href} target="_blank" rel="noreferrer">
                          {row.name}
                        </a>
                      ) : (
                        <strong>{row.name}</strong>
                      )}
                    </td>
                    <td>
                      <span
                        className={`gp-badge ${
                          row.category === 'nulls'
                            ? 'gp-badge--warn'
                            : row.category === 'private'
                              ? 'gp-badge--good'
                              : 'gp-badge--link'
                        }`}
                      >
                        {row.visibility}
                      </span>
                    </td>
                    <td>{row.result}</td>
                    <td>{row.verification}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="unlocks" className="gp-section">
          <div className="gp-section__head">
            <h2>5. Execution Delta: Current Prototype vs. 10-Week Grant Unlock ($20,000)</h2>
            <span className="gp-section__kicker">Concrete before-and-after state transition</span>
          </div>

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

          <div className="gp-table-wrap">
            <table className="gp-table">
              <thead>
                <tr>
                  <th>Allocation</th>
                  <th>Proven Today (&lt;$400 GPU)</th>
                  <th>Unlocked in 10 Weeks ($20k)</th>
                </tr>
              </thead>
              <tbody>
                {UNLOCK_MATRIX.map((row) => (
                  <tr key={row.track}>
                    <td><strong>{row.track}</strong></td>
                    <td>{row.now}</td>
                    <td>{row.after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="gp-links-grid">
            {SUPPORTING_LINKS.map((link) => (
              <a
                key={link.url}
                className="gp-link-card"
                href={link.url}
                target={link.url.startsWith('https://shaan4d.xyz/#') ? undefined : '_blank'}
                rel={link.url.startsWith('https://shaan4d.xyz/#') ? undefined : 'noreferrer'}
              >
                <div className="gp-link-card__title">{link.title}</div>
                <div className="gp-link-card__desc">{link.desc}</div>
              </a>
            ))}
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
