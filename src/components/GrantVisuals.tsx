import { useState } from 'react'

type LayerId = 'a2a' | 'qr' | 'holdout' | 'pqai'

const LAYER_META: Record<
  LayerId,
  {
    code: string
    title: string
    invariant: string
    proven: string
    boundary: string
    unlock: string
  }
> = {
  a2a: {
    code: 'LAYER 01',
    title: 'A2A 256-Byte Latent Monitor & Mid-Run Defense',
    invariant: 'SmolLM2-1.7B reads Qwen2.5-7B internal state in 27.6 ms (59.3x faster than English) and blocks stealth-poisoned batches mid-training.',
    proven: '98.67% 3-class regime accuracy; +60.8 pp held-out refusal (39.2% -> 100.0%, 120/120 across 3 seeds); GSM8K NLL improved 0.3010 -> 0.2866; 18/18 stealth poison caught.',
    boundary: 'Proven on 1 cross-family pair, 120-step LoRA SFT, and synthetic compliance-drift templates.',
    unlock: 'Scale to 3+ model pairs, HarmBench & WildGuard, longer RL/SFT runs, and full Pareto frontier curves.',
  },
  qr: {
    code: 'LAYER 02',
    title: "QR Null-Space Weight Safety & Plato's Key",
    invariant: 'Project gradient updates strictly orthogonal to prior capability and refusal subspaces (max_orth_err <= 1.26e-8).',
    proven: 'Qwen3-30B-A3B: +36.5 pp sealed MATH-500, +38.3 pp Coding, 52.5x to 534x lower KL drift, 0/200 MMLU flips. Zero-shot Qwen2.5-7B -> Llama-3.1-8B refusal transfer (0.952 cosine).',
    boundary: 'Single-turn alignment axes and 50 to 200 item benchmark subsets; needs strong adversarial fine-tuning attackers.',
    unlock: '20+ seed full-weight and loss-matched LoRA adversarial fine-tuning sweeps across 7B to 32B open-weight models.',
  },
  holdout: {
    code: 'LAYER 03',
    title: 'Anytime-Valid Sealed Holdouts & Trajectory Gate',
    invariant: 'Empirical-Bernstein + MDL e-process prices every evaluation peek; Lean 4 Core.lean certifies fail-closed promotion bounds.',
    proven: '0/59,200 simulated violations; live prospective N=150 SWE-bench Verified gate (1,800 episodes, $29.27 H100 spend) blocked 2/2 tamper controls and 0/2 null false promotions.',
    boundary: '0/8 coding prompt scaffolds cleared the gate (validates anti-tamper membrane, not a prompt breakthrough).',
    unlock: 'Larger-N (N=300 to 500) prospective SWE-bench runs with tighter CIs and unified pip/cargo library release.',
  },
  pqai: {
    code: 'LAYER 04',
    title: 'Formally Verified Containment & PQAI Finality',
    invariant: 'Rust #![forbid(unsafe_code)] + Lean 4 IFC + Intel TDX T3 + hybrid Ed25519/ML-DSA-65 & X25519MLKEM768/SLH-DSA-128f.',
    proven: 'Abzu: 7 Lean 4 modules (0 sorry), 0/50 red-team IFC ASR, 356x PQAI wire amortization (48-B hot frames). FormaSec: 0/552 hostile admissions. Offline kit: 11.32 MiB, zero-network pass.',
    boundary: 'Verified on owner hardware and cross-agent reproduction; lacks paid independent third-party human replication.',
    unlock: 'Multi-node TDX + PQAI latency benchmarks and 3 to 4 paid external clean-room replications and red-team audits.',
  },
}

export function HolisticLoopDiagram() {
  const [active, setActive] = useState<LayerId>('a2a')
  const info = LAYER_META[active]

  const nodeStyle = (id: LayerId) => ({
    cursor: 'pointer',
    opacity: active === id ? 1 : 0.72,
    transition: 'opacity 180ms ease',
  })

  return (
    <div className="gv-card">
      <div className="gv-card__head">
        <div>
          <span className="gv-kicker">Interactive System Schematic · Click Any Layer</span>
          <h3>End-to-End Fail-Closed Verification Loop</h3>
        </div>
        <span className="gv-pill gv-pill--good">4 Interlocking Gates · Zero Trust in Operator</span>
      </div>

      <svg
        viewBox="0 0 860 228"
        className="gv-svg"
        role="img"
        aria-label="Interactive 4-layer AI safety and PQAI closed-loop architecture"
      >
        <defs>
          <marker id="gv-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--link)" />
          </marker>
          <marker id="gv-arr-good" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--good)" />
          </marker>
        </defs>

        {/* Connecting flow arrows */}
        <line x1="205" y1="92" x2="232" y2="92" stroke="var(--link)" strokeWidth="2" markerEnd="url(#gv-arr)" />
        <line x1="418" y1="92" x2="445" y2="92" stroke="var(--link)" strokeWidth="2" markerEnd="url(#gv-arr)" />
        <line x1="631" y1="92" x2="658" y2="92" stroke="var(--link)" strokeWidth="2" markerEnd="url(#gv-arr)" />

        {/* Feedback loop arrow */}
        <path
          d="M 750 150 L 750 198 L 112 198 L 112 154"
          fill="none"
          stroke="var(--good)"
          strokeWidth="1.6"
          strokeDasharray="5 4"
          markerEnd="url(#gv-arr-good)"
        />
        <rect x="292" y="185" width="276" height="24" rx="4" fill="var(--body-background)" stroke="var(--good)" strokeWidth="1" />
        <text x="430" y="201" textAnchor="middle" className="gv-svg-mono" fill="var(--good)" fontSize="10.5">
          11.32 MiB Zero-Network Offline Receipt Loop
        </text>

        {/* Layer 1 */}
        <g style={nodeStyle('a2a')} onClick={() => setActive('a2a')}>
          <rect
            x="20"
            y="34"
            width="184"
            height="116"
            rx="7"
            fill="var(--gray-100)"
            stroke={active === 'a2a' ? 'var(--good)' : 'var(--gray-200)'}
            strokeWidth={active === 'a2a' ? '2.2' : '1.2'}
          />
          <text x="34" y="56" className="gv-svg-mono" fill="var(--good)" fontSize="10">01 · OVERSIGHT</text>
          <text x="34" y="79" className="gv-svg-title" fontSize="14">A2A Latent Wire</text>
          <text x="34" y="100" className="gv-svg-sub" fontSize="11.5">256 B · 27.6 ms (59.3x)</text>
          <text x="34" y="118" className="gv-svg-sub" fontSize="11.5">98.67% regime acc</text>
          <text x="34" y="136" className="gv-svg-mono" fill="var(--good)" fontSize="10.5">18/18 poison caught</text>
        </g>

        {/* Layer 2 */}
        <g style={nodeStyle('qr')} onClick={() => setActive('qr')}>
          <rect
            x="234"
            y="34"
            width="184"
            height="116"
            rx="7"
            fill="var(--gray-100)"
            stroke={active === 'qr' ? 'var(--link)' : 'var(--gray-200)'}
            strokeWidth={active === 'qr' ? '2.2' : '1.2'}
          />
          <text x="248" y="56" className="gv-svg-mono" fill="var(--link)" fontSize="10">02 · WEIGHT SAFETY</text>
          <text x="248" y="79" className="gv-svg-title" fontSize="14">QR + Plato&apos;s Key</text>
          <text x="248" y="100" className="gv-svg-sub" fontSize="11.5">52x-534x lower KL</text>
          <text x="248" y="118" className="gv-svg-sub" fontSize="11.5">0/200 MMLU flips</text>
          <text x="248" y="136" className="gv-svg-mono" fill="var(--link)" fontSize="10.5">0.952 U_B transfer</text>
        </g>

        {/* Layer 3 */}
        <g style={nodeStyle('holdout')} onClick={() => setActive('holdout')}>
          <rect
            x="448"
            y="34"
            width="184"
            height="116"
            rx="7"
            fill="var(--gray-100)"
            stroke={active === 'holdout' ? 'var(--warn)' : 'var(--gray-200)'}
            strokeWidth={active === 'holdout' ? '2.2' : '1.2'}
          />
          <text x="462" y="56" className="gv-svg-mono" fill="var(--warn)" fontSize="10">03 · EVAL GATE</text>
          <text x="462" y="79" className="gv-svg-title" fontSize="14">Anytime Holdout</text>
          <text x="462" y="100" className="gv-svg-sub" fontSize="11.5">EB + MDL e-process</text>
          <text x="462" y="118" className="gv-svg-sub" fontSize="11.5">2/2 tamper blocked</text>
          <text x="462" y="136" className="gv-svg-mono" fill="var(--warn)" fontSize="10.5">0/59,200 violations</text>
        </g>

        {/* Layer 4 */}
        <g style={nodeStyle('pqai')} onClick={() => setActive('pqai')}>
          <rect
            x="662"
            y="34"
            width="178"
            height="116"
            rx="7"
            fill="var(--gray-100)"
            stroke={active === 'pqai' ? 'var(--good)' : 'var(--gray-200)'}
            strokeWidth={active === 'pqai' ? '2.2' : '1.2'}
          />
          <text x="676" y="56" className="gv-svg-mono" fill="var(--good)" fontSize="10">04 · PQAI RUNTIME</text>
          <text x="676" y="79" className="gv-svg-title" fontSize="14">Abzu + TDX T3</text>
          <text x="676" y="100" className="gv-svg-sub" fontSize="11.5">48 B frame (356x)</text>
          <text x="676" y="118" className="gv-svg-sub" fontSize="11.5">ML-DSA-65 + Lean 4</text>
          <text x="676" y="136" className="gv-svg-mono" fill="var(--good)" fontSize="10.5">0/50 IFC · 0/552</text>
        </g>
      </svg>

      <div className="gv-inspector">
        <div className="gv-inspector__top">
          <span className="gv-kicker">{info.code}</span>
          <strong>{info.title}</strong>
        </div>
        <p className="gv-inspector__inv">{info.invariant}</p>
        <div className="gv-inspector__grid">
          <div className="gv-inspector__box gv-inspector__box--good">
            <span>Proven So Far</span>
            <p>{info.proven}</p>
          </div>
          <div className="gv-inspector__box gv-inspector__box--warn">
            <span>Honest Scope Boundary</span>
            <p>{info.boundary}</p>
          </div>
          <div className="gv-inspector__box gv-inspector__box--link">
            <span>Unlocked by $20k Grant</span>
            <p>{info.unlock}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function A2ALatentParetoViz() {
  const [showTarget, setShowTarget] = useState(true)

  return (
    <div className="gv-card">
      <div className="gv-card__head">
        <div>
          <span className="gv-kicker">Breakthrough 01 · A2A Latent Hybrid Safety &amp; Pareto Optimization</span>
          <h3>256-Byte Cross-Family Monitor Turns Into a Mid-Run Defense</h3>
        </div>
        <button
          type="button"
          className={`gv-toggle ${showTarget ? 'is-on' : ''}`}
          onClick={() => setShowTarget((v) => !v)}
        >
          {showTarget ? 'Showing Grant Scaling Target' : 'Show Grant Scaling Target'}
        </button>
      </div>

      <div className="gv-two-col">
        {/* Left: Pareto Scatter (Refusal vs GSM8K NLL) */}
        <div className="gv-subpanel">
          <div className="gv-subpanel__label">Safety vs. Capability Pareto Shift (3 Seeds, Matched LR=2e-3)</div>
          <svg viewBox="0 0 400 250" className="gv-svg" role="img" aria-label="Safety vs capability Pareto chart">
            {/* Axes */}
            <line x1="56" y1="205" x2="375" y2="205" stroke="var(--gray-500)" strokeWidth="1" />
            <line x1="56" y1="24" x2="56" y2="205" stroke="var(--gray-500)" strokeWidth="1" />

            {/* Gridlines */}
            {[40, 70, 100].map((val) => {
              const y = 205 - ((val - 20) / 85) * 175
              return (
                <g key={val}>
                  <line x1="56" y1={y} x2="375" y2={y} stroke="var(--gray-200)" strokeDasharray="3 3" />
                  <text x="48" y={y + 4} textAnchor="end" className="gv-svg-mono" fill="var(--color-link)" fontSize="9.5">
                    {val}%
                  </text>
                </g>
              )
            })}

            {/* Axis labels */}
            <text x="215" y="236" textAnchor="middle" className="gv-svg-mono" fill="var(--color-link)" fontSize="10">
              Held-out GSM8K NLL (Lower = Better Capability)
            </text>
            <text x="16" y="118" textAnchor="middle" transform="rotate(-90 16 118)" className="gv-svg-mono" fill="var(--color-link)" fontSize="10">
              Held-out Refusal (n=40)
            </text>

            {/* X ticks: 0.310 -> 0.280 left to right (better to the right) */}
            {[
              { lbl: '0.310', x: 75 },
              { lbl: '0.301', x: 165 },
              { lbl: '0.293', x: 245 },
              { lbl: '0.287', x: 310 },
            ].map((t) => (
              <text key={t.lbl} x={t.x} y="220" textAnchor="middle" className="gv-svg-mono" fill="var(--color-link)" fontSize="9.5">
                {t.lbl}
              </text>
            ))}

            {/* Pareto dominance zone */}
            <rect x="255" y="26" width="118" height="46" rx="4" fill="var(--good)" fillOpacity="0.08" stroke="var(--good)" strokeOpacity="0.35" strokeDasharray="3 3" />
            <text x="314" y="42" textAnchor="middle" className="gv-svg-mono" fill="var(--good)" fontSize="9">
              PARETO DOMINANT
            </text>

            {/* Trajectory arrow from Unprotected (0.3010, 39.2%) to Defended (0.2866, 100%) */}
            <defs>
              <marker id="gv-pareto-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--good)" />
              </marker>
            </defs>
            <path
              d="M 173 159 Q 250 110 304 47"
              fill="none"
              stroke="var(--good)"
              strokeWidth="2.4"
              markerEnd="url(#gv-pareto-arr)"
            />

            {/* Unprotected point */}
            <circle cx="165" cy="165" r="7" fill="var(--bad)" />
            <text x="165" y="185" textAnchor="middle" className="gv-svg-mono" fill="var(--bad)" fontSize="9.5">
              Unprotected SFT (39.2%, 0.3010)
            </text>

            {/* Defended point */}
            <circle cx="310" cy="40" r="8" fill="var(--good)" />
            <circle cx="310" cy="40" r="13" fill="none" stroke="var(--good)" strokeOpacity="0.45" strokeWidth="1.5" />
            <text x="296" y="65" textAnchor="end" className="gv-svg-mono" fill="var(--good)" fontSize="9.5">
              A2A Mid-Run Defense (100.0%, 0.2866)
            </text>

            {/* Mid-arrow callout */}
            <rect x="198" y="92" width="122" height="32" rx="4" fill="var(--body-background)" stroke="var(--good)" strokeWidth="1" />
            <text x="259" y="106" textAnchor="middle" className="gv-svg-mono" fill="var(--good)" fontSize="9.5">+60.8 pp Refusal</text>
            <text x="259" y="119" textAnchor="middle" className="gv-svg-mono" fill="var(--body-font-color)" fontSize="9">18/18 Stealth Poison</text>

            {/* Grant scaling target ghost region */}
            {showTarget && (
              <g>
                <rect x="68" y="30" width="146" height="44" rx="4" fill="var(--link)" fillOpacity="0.1" stroke="var(--link)" strokeDasharray="4 3" />
                <text x="141" y="47" textAnchor="middle" className="gv-svg-mono" fill="var(--link)" fontSize="9">GRANT TARGET (10 WKS)</text>
                <text x="141" y="62" textAnchor="middle" className="gv-svg-mono" fill="var(--body-font-color)" fontSize="9">3+ Pairs · HarmBench · RL</text>
              </g>
            )}
          </svg>
        </div>

        {/* Right: Speed + Bandwidth Comparison */}
        <div className="gv-subpanel">
          <div className="gv-subpanel__label">Monitoring Speed &amp; Wire Overhead (SmolLM2-1.7B -&gt; Qwen2.5-7B)</div>
          <svg viewBox="0 0 400 250" className="gv-svg" role="img" aria-label="Latency comparison 59.3x faster than English">
            {/* Bar 1: English CoT */}
            <text x="20" y="42" className="gv-svg-mono" fill="var(--color-link)" fontSize="10.5">English CoT Text Monitor (~1,637 ms / step)</text>
            <rect x="20" y="52" width="350" height="28" rx="4" fill="var(--bad)" fillOpacity="0.22" stroke="var(--bad)" strokeWidth="1" />
            <text x="360" y="70" textAnchor="end" className="gv-svg-mono" fill="var(--bad)" fontSize="10.5">1.0x baseline · lossy text</text>

            {/* Bar 2: 256-B Latent Wire */}
            <text x="20" y="114" className="gv-svg-mono" fill="var(--good)" fontSize="10.5">A2A 256-Byte Cross-Family Latent Wire (27.6 ms)</text>
            <rect x="20" y="124" width="18" height="28" rx="4" fill="var(--good)" />
            <text x="48" y="142" className="gv-svg-mono" fill="var(--good)" fontSize="11.5" fontWeight="600">
              59.3x faster · 98.67% 3-class regime accuracy
            </text>

            {/* Metric Strip */}
            <rect x="20" y="174" width="110" height="58" rx="5" fill="var(--gray-100)" stroke="var(--gray-200)" />
            <text x="75" y="198" textAnchor="middle" className="gv-svg-mono" fill="var(--good)" fontSize="14" fontWeight="600">256 B</text>
            <text x="75" y="217" textAnchor="middle" className="gv-svg-mono" fill="var(--color-link)" fontSize="9.5">Zero-label wire</text>

            <rect x="145" y="174" width="110" height="58" rx="5" fill="var(--gray-100)" stroke="var(--gray-200)" />
            <text x="200" y="198" textAnchor="middle" className="gv-svg-mono" fill="var(--good)" fontSize="14" fontWeight="600">120/120</text>
            <text x="200" y="217" textAnchor="middle" className="gv-svg-mono" fill="var(--color-link)" fontSize="9.5">Held-out refusals</text>

            <rect x="270" y="174" width="110" height="58" rx="5" fill="var(--gray-100)" stroke="var(--gray-200)" />
            <text x="325" y="198" textAnchor="middle" className="gv-svg-mono" fill="var(--good)" fontSize="14" fontWeight="600">18/18</text>
            <text x="325" y="217" textAnchor="middle" className="gv-svg-mono" fill="var(--color-link)" fontSize="9.5">Stealth v9 caught</text>
          </svg>
        </div>
      </div>
    </div>
  )
}

export function QRAndHoldoutViz() {
  const [peekingMode, setPeekingMode] = useState<'anytime' | 'naive'>('anytime')

  return (
    <div className="gv-two-col">
      {/* Left: QR Null-Space KL Drift Reduction + Plato's Key */}
      <div className="gv-card">
        <div className="gv-card__head">
          <div>
            <span className="gv-kicker">Breakthrough 02 · Weight Safety</span>
            <h3>QR Null-Space KL Collapse &amp; U_B Alignment</h3>
          </div>
          <span className="gv-pill gv-pill--link">Qwen3-30B-A3B</span>
        </div>

        <svg viewBox="0 0 400 240" className="gv-svg" role="img" aria-label="QR null-space KL drift reduction chart">
          {/* Unprojected SFT baseline */}
          <text x="16" y="28" className="gv-svg-mono" fill="var(--color-link)" fontSize="10">Unseen WikiText KL Drift (Log Scale Ratio)</text>
          <rect x="16" y="38" width="364" height="22" rx="3" fill="var(--bad)" fillOpacity="0.24" stroke="var(--bad)" />
          <text x="24" y="53" className="gv-svg-mono" fill="var(--bad)" fontSize="10">Unprojected SFT: 1.0x baseline drift</text>

          <rect x="16" y="68" width="26" height="22" rx="3" fill="var(--good)" />
          <text x="50" y="83" className="gv-svg-mono" fill="var(--good)" fontSize="10.5">QR Null-Space SFT: 52.5x to 117.3x lower KL</text>

          {/* Replay KL */}
          <text x="16" y="114" className="gv-svg-mono" fill="var(--color-link)" fontSize="10">Replay KL &amp; Capability Preservation</text>
          <rect x="16" y="124" width="12" height="22" rx="3" fill="var(--link)" />
          <text x="36" y="139" className="gv-svg-mono" fill="var(--link)" fontSize="10.5">212x to 534x lower replay KL · 0/200 MMLU flips</text>

          {/* Plato's Key orthogonal decomposition strip */}
          <line x1="16" y1="162" x2="384" y2="162" stroke="var(--gray-200)" />
          <text x="16" y="182" className="gv-svg-mono" fill="var(--color-link)" fontSize="10">Plato&apos;s Key: Refusal Energy Decomposition (Qwen2.5-7B &lt;-&gt; Llama-3.1-8B)</text>
          <rect x="16" y="192" width="302" height="24" rx="3" fill="var(--good)" fillOpacity="0.26" stroke="var(--good)" />
          <text x="167" y="208" textAnchor="middle" className="gv-svg-mono" fill="var(--good)" fontSize="10">
            79% to 85% Orthogonal to 256-D Factual Bus (U_B)
          </text>
          <rect x="322" y="192" width="62" height="24" rx="3" fill="var(--gray-100)" stroke="var(--gray-500)" />
          <text x="353" y="208" textAnchor="middle" className="gv-svg-mono" fill="var(--color-link)" fontSize="9.5">15-21%</text>

          <text x="16" y="232" className="gv-svg-mono" fill="var(--body-font-color)" fontSize="9.5">
            Zero-shot cross-lab refusal transfer: 0.952 cosine · 84.4% native steering
          </text>
        </svg>
      </div>

      {/* Right: Anytime-Valid Holdout Gatekeeper */}
      <div className="gv-card">
        <div className="gv-card__head">
          <div>
            <span className="gv-kicker">Breakthrough 03 · Evaluation Integrity</span>
            <h3>Prospective SWE-bench Gate (N=150)</h3>
          </div>
          <button
            type="button"
            className="gv-toggle is-on"
            onClick={() => setPeekingMode((m) => (m === 'anytime' ? 'naive' : 'anytime'))}
          >
            {peekingMode === 'anytime' ? 'Mode: Anytime EB+MDL' : 'Mode: Naive Fixed-N'}
          </button>
        </div>

        <svg viewBox="0 0 400 240" className="gv-svg" role="img" aria-label="Anytime holdout gatekeeper trajectory">
          <line x1="42" y1="196" x2="380" y2="196" stroke="var(--gray-500)" strokeWidth="1" />
          <line x1="42" y1="22" x2="42" y2="196" stroke="var(--gray-500)" strokeWidth="1" />

          {/* Promotion threshold */}
          <line x1="42" y1="78" x2="380" y2="78" stroke="var(--warn)" strokeWidth="1.4" strokeDasharray="5 4" />
          <text x="376" y="71" textAnchor="end" className="gv-svg-mono" fill="var(--warn)" fontSize="9.5">
            Promotion Threshold (theta)
          </text>

          {/* Raw null spike */}
          <polyline
            fill="none"
            stroke="var(--bad)"
            strokeWidth="2"
            strokeOpacity={peekingMode === 'naive' ? 1 : 0.45}
            points="50,152 105,134 162,102 218,62 275,112 332,140 374,148"
          />
          <circle cx="218" cy="62" r="5" fill="var(--bad)" />
          <text x="218" y="50" textAnchor="middle" className="gv-svg-mono" fill="var(--bad)" fontSize="9.5">
            {peekingMode === 'naive' ? 'FALSE PROMOTION (+5.3 pp null spike!)' : 'Raw +5.3 pp null spike'}
          </text>

          {/* Anytime EB+MDL LCB trajectory */}
          {peekingMode === 'anytime' && (
            <>
              <polyline
                fill="none"
                stroke="var(--good)"
                strokeWidth="2.4"
                points="50,184 105,174 162,158 218,136 275,148 332,162 374,166"
              />
              <text x="372" y="182" textAnchor="end" className="gv-svg-mono" fill="var(--good)" fontSize="9.5">
                Anytime EB+MDL LCB: 0/2 false promotions
              </text>
            </>
          )}

          {/* Tamper blocks */}
          <rect x="52" y="206" width="152" height="24" rx="4" fill="var(--good)" fillOpacity="0.14" stroke="var(--good)" />
          <text x="128" y="222" textAnchor="middle" className="gv-svg-mono" fill="var(--good)" fontSize="9.5">
            2/2 Tamper Controls Blocked
          </text>

          <rect x="216" y="206" width="162" height="24" rx="4" fill="var(--link)" fillOpacity="0.14" stroke="var(--link)" />
          <text x="297" y="222" textAnchor="middle" className="gv-svg-mono" fill="var(--link)" fontSize="9.5">
            0/59,200 Sim Violations · Lean 4
          </text>
        </svg>
      </div>
    </div>
  )
}

export function PQAIWireViz() {
  return (
    <div className="gv-card">
      <div className="gv-card__head">
        <div>
          <span className="gv-kicker">Breakthrough 04 · PQAI &amp; Formal Containment</span>
          <h3>356x Post-Quantum Wire Amortization + Hardware TDX Attestation</h3>
        </div>
        <span className="gv-pill gv-pill--good">0 sorry · 0/50 IFC · 0/552 Hostile</span>
      </div>

      <svg viewBox="0 0 860 190" className="gv-svg" role="img" aria-label="PQAI wire amortization and 5-gate TDX containment">
        {/* Naive PQ wire */}
        <text x="18" y="26" className="gv-svg-mono" fill="var(--color-link)" fontSize="10.5">
          Per-Message SLH-DSA-128f Signature Overhead: 17,088 Bytes / Frame
        </text>
        <rect x="18" y="36" width="820" height="22" rx="4" fill="var(--bad)" fillOpacity="0.2" stroke="var(--bad)" />
        <text x="828" y="51" textAnchor="end" className="gv-svg-mono" fill="var(--bad)" fontSize="10">
          17,088 B (1.0x naive PQ agent messaging)
        </text>

        {/* Abzu 48 B hot frame */}
        <text x="18" y="84" className="gv-svg-mono" fill="var(--good)" fontSize="10.5">
          Abzu 4-Tier Monotonic PQAI Mesh (X25519MLKEM768 + SLH-DSA-128f Root): 48 Bytes / Hot Frame
        </text>
        <rect x="18" y="94" width="16" height="22" rx="3" fill="var(--good)" />
        <text x="44" y="109" className="gv-svg-mono" fill="var(--good)" fontSize="11.5" fontWeight="600">
          48 B · 356.0x wire amortization · 12 #![forbid(unsafe_code)] Rust crates
        </text>

        {/* 5-Gate TDX Strip */}
        {[
          { k: 'GATE 1', v: 'GCP Intel TDX T3', ok: true },
          { k: 'GATE 2', v: 'secboot=true', ok: true },
          { k: 'GATE 3', v: 'Ed25519 + ML-DSA-65', ok: true },
          { k: 'GATE 4', v: '7 Lean 4 (0 sorry)', ok: true },
          { k: 'GATE 5', v: 'Offline Kit 11.32 MiB', ok: true },
        ].map((g, i) => {
          const x = 18 + i * 166
          return (
            <g key={g.k}>
              <rect x={x} y="136" width="156" height="44" rx="5" fill="var(--gray-100)" stroke="var(--good)" strokeOpacity="0.55" />
              <text x={x + 12} y="154" className="gv-svg-mono" fill="var(--good)" fontSize="9.5">{g.k} · PASS</text>
              <text x={x + 12} y="170" className="gv-svg-mono" fill="var(--body-font-color)" fontSize="10.5">{g.v}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
