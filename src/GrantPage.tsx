import { useEffect, useState } from 'react'
import './research.css'
import './grant.css'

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

const BUDGET_ITEMS = [
  {
    label: 'GPU Compute (H100 / A100 / Blackwell)',
    amount: '$8,500',
    pct: 42.5,
    color: 'var(--good)',
    detail:
      '$3,500 scaling A2A 256-B latent safety monitor and mid-run defense to 3+ cross-family model pairs, HarmBench/WildGuard, and longer RL/SFT Pareto sweeps; $2,500 for 20+ seed 7B-32B adversarial fine-tuning & QR null-space stress tests; $2,500 for N=300 to 500 prospective SWE-bench gatekeeper and cross-lab Plato\'s Key runs.',
  },
  {
    label: 'Researcher Stipend (2 Months Dedicated Focus)',
    amount: '$7,000',
    pct: 35,
    color: 'var(--link)',
    detail:
      'Consolidating our fragmented A2A monitor, holdout ledgers, containment kernels, and PQAI crates into one audited pip/cargo-installable open-source library and finishing the conference and arXiv preprints.',
  },
  {
    label: 'Independent External Replication & Red-Team Bounties',
    amount: '$3,000',
    pct: 15,
    color: 'var(--warn)',
    detail:
      'Fixed bounties ($500 to $1,000 each) for 3 to 4 independent researchers or security engineers to run clean-room replications of the A2A latent monitor and offline PQ/safety verification kit, red-team Abzu/playbox/formasec IFC and PQAI protocols, and publish signed attestations.',
  },
  {
    label: 'Confidential Computing, PQAI Benchmarking & CI',
    amount: '$1,500',
    pct: 7.5,
    color: 'var(--line)',
    detail:
      'GCP Intel TDX Confidential Space T3 attestation runs (Ed25519 + ML-DSA-65), end-to-end PQAI latency/wire benchmarks (X25519MLKEM768 + SLH-DSA-128f), clean Ubuntu x86_64 CI replay minutes, and persistent artifact hosting.',
  },
]

const SUPPORTING_LINKS = [
  {
    title: 'Interactive Research Monograph & Signed Receipts',
    url: 'https://shaan4d.xyz/#/research',
    desc: 'Full essays, architecture diagrams, interactive demos, and SHA-256 verification receipts.',
  },
  {
    title: 'patelshaan-lab (ARC Membrane, Plato\'s Key, Technical Brief)',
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
    title: 'caduceus & mech-interp-unified',
    url: 'https://github.com/Epistetechnician/mech-interp-unified',
    desc: 'Sanitizing SWE trajectory broker, R6 replication, and F2 planted-flaw interpretability auditor benchmark.',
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
    document.title = 'Holistic AI Safety & PQAI Grant Brief | Shaan Patel'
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

  return (
    <div className="rp">
      <div className="gp-shell">
        <nav className="gp-nav" aria-label="Grant brief navigation">
          <div className="gp-nav__left">
            <a href="#/">shaan4d.xyz</a>
            <span>/</span>
            <a href="#/research">research</a>
            <span>/</span>
            <span>grants/holistic-AI-safety</span>
          </div>
          <div className="gp-nav__links">
            <a href="#/grants/holistic-AI-safety" onClick={(e) => { e.preventDefault(); document.getElementById('pillars')?.scrollIntoView({ behavior: 'smooth' }) }}>
              4 Pillars
            </a>
            <a href="#/grants/holistic-AI-safety" onClick={(e) => { e.preventDefault(); document.getElementById('evidence')?.scrollIntoView({ behavior: 'smooth' }) }}>
              Evidence
            </a>
            <a href="#/grants/holistic-AI-safety" onClick={(e) => { e.preventDefault(); document.getElementById('budget')?.scrollIntoView({ behavior: 'smooth' }) }}>
              $20k Plan
            </a>
            <a href="#/grants/holistic-AI-safety" onClick={(e) => { e.preventDefault(); document.getElementById('why-me')?.scrollIntoView({ behavior: 'smooth' }) }}>
              Why Me
            </a>
            <button type="button" className="gp-theme-btn" onClick={toggleTheme}>
              {lightMode ? 'Dark' : 'Light'}
            </button>
          </div>
        </nav>

        <header className="gp-hero">
          <div className="gp-eyebrow">Grant Reviewer Brief · $20,000 Request · Verifiable AI Safety &amp; PQAI</div>
          <h1>Holistic AI Safety: Latent Monitoring, Weight Safety, Anytime Holdouts &amp; Post-Quantum Containment</h1>
          <p className="gp-lead">
            A future worth living in requires AI systems that can be monitored faster than they can scheme, updated without erasing alignment, evaluated without gaming, and contained with cryptographic guarantees that hold up even as quantum cryptanalysis accelerates. This brief consolidates our private and public research across all four layers, states every honest scope boundary, and maps exactly what $20,000 unlocks over the next 10 weeks.
          </p>
          <div className="gp-meta-row">
            <span>Applicant: <strong>Shaan Patel</strong> (New York, NY)</span>
            <span>Track: <strong>Open-Source AI Safety &amp; Security</strong></span>
            <span>Prior Metered GPU Spend: <strong>&lt;$400 total</strong></span>
            <span>Offline Verification Kit: <strong>11.32 MiB, zero-network</strong></span>
          </div>

          <div className="gp-kpis">
            <div className="gp-kpi">
              <div className="gp-kpi__val">98.67% / 59.3x</div>
              <div className="gp-kpi__label">256-B cross-family latent safety monitor accuracy and speed vs. English (27.6 ms)</div>
            </div>
            <div className="gp-kpi">
              <div className="gp-kpi__val">39.2% -&gt; 100%</div>
              <div className="gp-kpi__label">Held-out refusal (+60.8 pp, 120/120) via mid-run latent defense; 18/18 stealth poison caught</div>
            </div>
            <div className="gp-kpi">
              <div className="gp-kpi__val">52x to 534x</div>
              <div className="gp-kpi__label">KL drift reduction via exact QR null-space continual learning on Qwen3-30B-A3B (0/200 MMLU flips)</div>
            </div>
            <div className="gp-kpi">
              <div className="gp-kpi__val">356x / 0 sorry</div>
              <div className="gp-kpi__label">Abzu PQAI wire amortization (X25519MLKEM768 + SLH-DSA-128f) across 7 Lean 4 proof modules</div>
            </div>
          </div>
        </header>

        <section id="pillars" className="gp-section">
          <div className="gp-section__head">
            <h2>Four Connected Safety &amp; Security Layers</h2>
            <span className="gp-section__kicker">Verified results + honest boundaries</span>
          </div>
          <p>
            Most AI safety tooling treats monitoring, post-training alignment, evaluation integrity, and runtime security as separate worlds. In practice, an adversarial agent or poisoned fine-tune attacks whichever boundary is weakest. We built working prototypes across all four layers so they compose into one fail-closed verification loop.
          </p>

          <div className="gp-pillars">
            <article className="gp-pillar">
              <div className="gp-pillar__top">
                <span className="gp-pillar__num">Layer 01 · Scalable Oversight</span>
                <span className="gp-badge gp-badge--good">Private Breakthrough</span>
              </div>
              <h3>A2A 256-Byte Latent Safety Monitor &amp; Mid-Run Defense</h3>
              <p className="gp-pillar__body">
                A zero-label, 256-byte cross-family latent wire (SmolLM2-1.7B monitoring Qwen2.5-7B) achieves 98.67% 3-class regime accuracy at 27.6 ms (59.3x faster than English). Deployed as a mid-run post-training defense across 3 seeds at matched LR=2e-3, it lifted strictly held-out (n=40) behavioral refusal from 39.2% to 100.0% (+60.8 pp, 120/120), lowered held-out GSM8K NLL (0.3010 to 0.2866), and caught 18/18 poisoned batches even under GSM8K-formatted stealth poisoning (v9).
              </p>
              <div className="gp-pillar__callout">
                <strong>Honest Scope Boundary</strong>
                Currently proven on 1 model pair, 120-step LoRA SFT, and synthetic compliance-drift templates.
              </div>
              <div className="gp-pillar__callout gp-pillar__callout--grant">
                <strong>Unlocked by Grant</strong>
                Scale to 3+ cross-family model pairs, HarmBench and WildGuard evaluations, longer RL/SFT runs, and full safety-capability Pareto frontier curves.
              </div>
            </article>

            <article className="gp-pillar">
              <div className="gp-pillar__top">
                <span className="gp-pillar__num">Layer 02 · Weight Safety</span>
                <span className="gp-badge gp-badge--link">Public + Receipts</span>
              </div>
              <h3>QR Null-Space Continual Learning &amp; Plato&apos;s Key</h3>
              <p className="gp-pillar__body">
                On Qwen3-30B-A3B, exact QR null-space SFT (max_orth_err &lt;= 1.26e-8) gained +36.5 pp on sealed MATH-500 (N=400, p=5.59e-38) and +38.3 pp on Coding (N=264) while reducing unseen WikiText KL by 52.5x to 117.3x and replay KL by 212x to 534x, with 0/200 MMLU flips. In Plato&apos;s Key, we showed 79% to 85% of refusal energy sits orthogonal to the 256-D factual workspace (U_B), enabling zero-shot Qwen2.5-7B to Llama-3.1-8B refusal transfer (0.952 cosine, 84.4% native steering).
              </p>
              <div className="gp-pillar__callout">
                <strong>Honest Scope Boundary</strong>
                Evaluated on single-turn alignment axes and 50 to 200 item benchmark subsets; needs strong adversarial fine-tuning stress tests.
              </div>
              <div className="gp-pillar__callout gp-pillar__callout--grant">
                <strong>Unlocked by Grant</strong>
                20+ seed full-weight and loss-matched LoRA adversarial fine-tuning sweeps across 7B to 32B models (Qwen3-30B-A3B, Llama-3.1-8B, OLMo-2-7B).
              </div>
            </article>

            <article className="gp-pillar">
              <div className="gp-pillar__top">
                <span className="gp-pillar__num">Layer 03 · Evaluation Integrity</span>
                <span className="gp-badge gp-badge--link">Public + Lean 4</span>
              </div>
              <h3>Anytime-Valid Holdouts &amp; Anti-Tamper Gatekeepers</h3>
              <p className="gp-pillar__body">
                Hash-chained, bit-priced sealed holdouts using Empirical-Bernstein and MDL e-processes achieved 0/59,200 simulated certificate violations (9/9 preregistered hypotheses), backed by machine-checked Lean 4 proofs. A live prospective N=150 SWE-bench Verified gatekeeper (1,800 episodes, $29.27 H100 spend) blocked 2/2 red-team tamper controls and produced 0/2 null false promotions, neutralizing a raw +5.3 pp null spike.
              </p>
              <div className="gp-pillar__callout">
                <strong>Honest Scope Boundary</strong>
                0/8 prompt scaffolds passed the gate (validates the anti-tamper membrane, not a prompt-scaffold breakthrough); needs larger-N real agent scaffolds.
              </div>
              <div className="gp-pillar__callout gp-pillar__callout--grant">
                <strong>Unlocked by Grant</strong>
                Larger-N (N=300 to 500) prospective SWE-bench Verified runs with tighter Empirical-Bernstein CIs and a unified pip/cargo ledger release.
              </div>
            </article>

            <article className="gp-pillar">
              <div className="gp-pillar__top">
                <span className="gp-pillar__num">Layer 04 · Containment &amp; PQAI</span>
                <span className="gp-badge gp-badge--good">PQC + Hardware TDX</span>
              </div>
              <h3>Formally Verified Sandboxes &amp; Post-Quantum Provenance</h3>
              <p className="gp-pillar__body">
                Co-authoring ECDSA.Fail (arXiv:2609.09582, 86.1% Q*T reduction on Shor secp256k1 point addition) proved AI-assisted Pareto search is compressing classical crypto timelines. We evolved multi-year ZK/MPC/TEE Ghost State work into playbox T3 Intel TDX Confidential Space 5/5 gates (Ed25519 + ML-DSA-65), formasec (0 unsafe admissions across 552 hostile LLM proposals), and Abzu (12 #![forbid(unsafe_code)] Rust crates, 7 Lean 4 modules with 0 sorry, 0/50 red-team IFC ASR, 356x PQAI wire amortization over X25519MLKEM768 + SLH-DSA-128f).
              </p>
              <div className="gp-pillar__callout">
                <strong>Honest Scope Boundary</strong>
                Verified on owner-operated hardware and cross-agent reproduction; lacks independent external human replication and third-party red-teaming.
              </div>
              <div className="gp-pillar__callout gp-pillar__callout--grant">
                <strong>Unlocked by Grant</strong>
                Multi-node TDX + PQAI latency benchmarks and paid external clean-room replication and red-team bounties.
              </div>
            </article>
          </div>
        </section>

        <section id="evidence" className="gp-section">
          <div className="gp-section__head">
            <h2>Private &amp; Public Evidence Ledger</h2>
            <span className="gp-section__kicker">Including published nulls &amp; confounds</span>
          </div>
          <p>
            A credible safety program reports its failures with the same rigor as its breakthroughs. Below is our combined inventory across public repositories, private staging breakthroughs, and published negative results.
          </p>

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
                  <th>Status</th>
                  <th>Key Finding</th>
                  <th>Verification</th>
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

        <section id="budget" className="gp-section">
          <div className="gp-section__head">
            <h2>$20,000 Budget &amp; 10-Week Execution Plan</h2>
            <span className="gp-section__kicker">Every dollar mapped to a public deliverable</span>
          </div>

          <div className="gp-budget-bar" aria-label="Budget allocation breakdown">
            {BUDGET_ITEMS.map((item) => (
              <div
                key={item.label}
                className="gp-budget-seg"
                style={{ width: `${item.pct}%`, background: item.color }}
                title={`${item.label}: ${item.amount} (${item.pct}%)`}
              />
            ))}
          </div>

          <div className="gp-table-wrap">
            <table className="gp-table">
              <thead>
                <tr>
                  <th>Line Item</th>
                  <th>Amount</th>
                  <th>What It Funds</th>
                </tr>
              </thead>
              <tbody>
                {BUDGET_ITEMS.map((item) => (
                  <tr key={item.label}>
                    <td><strong>{item.label}</strong></td>
                    <td><code>{item.amount}</code></td>
                    <td>{item.detail}</td>
                  </tr>
                ))}
                <tr>
                  <td><strong>Total Request</strong></td>
                  <td><code>$20,000</code></td>
                  <td>10-week sprint delivering open-source library, scaled benchmarks, preprints, and signed external replications.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="gp-milestones">
            <div className="gp-milestone">
              <div className="gp-milestone__time">Weeks 1 to 4</div>
              <h4>Multi-Pair Latent Defense &amp; Pareto Sweeps</h4>
              <p>
                Scale the 256-B A2A latent safety monitor and mid-run defense to 3+ cross-family model pairs, HarmBench and WildGuard, and longer RL/SFT runs; publish signed Pareto frontier bundles.
              </p>
            </div>
            <div className="gp-milestone">
              <div className="gp-milestone__time">Weeks 5 to 8</div>
              <h4>30B Stress Tests, N=300+ Holdouts &amp; Unified Library</h4>
              <p>
                Run 20-seed 7B-32B adversarial fine-tuning sweeps, larger-N prospective SWE-bench gatekeeper runs, and GCP Intel TDX + PQAI benchmarks; ship the unified pip/cargo open-source library.
              </p>
            </div>
            <div className="gp-milestone">
              <div className="gp-milestone__time">Weeks 9 to 10</div>
              <h4>External Replication Bounties &amp; Preprint Release</h4>
              <p>
                Execute 3 to 4 paid clean-room external replications and red-team audits of the offline PQ/safety verification kit and Abzu/formasec kernels; release final preprints and public datasets.
              </p>
            </div>
          </div>

          <div className="gp-note-box">
            <h4>What Happens Without This Grant</h4>
            <p style={{ margin: 0 }}>
              I will not abandon this research. I will keep self-funding it part-time on my personal budget, but without grant support I would have to drop the 3+ model-pair HarmBench/WildGuard scaling, skip 20-seed 30B adversarial sweeps, forgo paid independent external replications (leaving our IndependentHumanReplication gap open), and delay consolidating the prototype repos into a clean public library by 6 to 12+ months.
            </p>
          </div>
        </section>

        <section id="why-me" className="gp-section">
          <div className="gp-section__head">
            <h2>Why Me &amp; Supporting Artifacts</h2>
            <span className="gp-section__kicker">Applied crypto + formal methods + AI security</span>
          </div>
          <p>
            I have spent over 5 years building at the intersection of applied cryptography (ZK, MPC, TEEs, post-quantum security), formal verification (Rust and Lean 4), and AI security. I hold a B.S. from Columbia University, co-founded Halo Labs (COO and Head of AI building TEE/ZK verifiable AI), and co-authored ECDSA.Fail (arXiv:2609.09582). Working on both offensive quantum cryptanalysis and defensive ML verification gives me a grounded view of what actually survives adversarial pressure.
          </p>
          <p>
            Everything documented on this page was built and verified on under $400 of metered GPU spend, with SHA-256 receipts, machine-checked Lean 4 proofs, and published negative results. This grant turns proven single-researcher breakthroughs into community-grade, independently replicated open-source infrastructure.
          </p>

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
          <span>Shaan Patel · New York, NY · shaan4d.xyz/#/grants/holistic-AI-safety</span>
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
