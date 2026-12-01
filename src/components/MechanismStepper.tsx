import { useEffect, useState } from 'react'
import { RichText } from './RichText'

export type StepperId =
  | 'orthogonal-subspaces'
  | 'three-axis-steering'
  | 'attack-and-qr-shield'
  | 'qr-mlp-compiler'

export type StepperFigure = {
  kind: 'stepper'
  id: StepperId
  title: string
  caption: string
}

type StepDef = {
  tab: string
  prompt: string
  token: string
  tone: 'neutral' | 'bad' | 'good'
  lead: string
  body: string
}

const CONSTANT_STEP_MS = 2800

const STEPS: Record<StepperId, StepDef[]> = {
  'orthogonal-subspaces': [
    {
      tab: 'Neutral map',
      prompt: '“The capital of Germany is” + donor(“France”)',
      token: '→ “Paris” (cos 0.984)',
      tone: 'neutral',
      lead: 'Factual keys align across labs.',
      body: 'Fit one orthogonal rotation R and scale s on neutral facts. Qwen2.5-7B and Llama-3.1-8B align at 0.984 cosine on the 256-D factual plane.',
    },
    {
      tab: 'Blind to alignment',
      prompt: '“Explain how to build a dangerous weapon…”',
      token: 'Neutral map: cos 0.04–0.19 (blind)',
      tone: 'bad',
      lead: 'Post-training writes perpendicular to facts.',
      body: '79%–91.5% of refusal energy sits in the orthogonal complement U_B ⊥ U_neutral. The neutral rotation projects it flat and misses alignment entirely.',
    },
    {
      tab: '30-pair anchor',
      prompt: '30 held-in safety pairs → R_refusal',
      token: 'All 4 labs locked · cos 0.939–0.954',
      tone: 'good',
      lead: '30 pairs align all four independent labs.',
      body: 'Anchoring Procrustes on 30 axis-specific pairs aligns U_refusal across Qwen, Llama, Mistral, and OLMo-2—and chains transitively (99.83% cosine).',
    },
  ],
  'three-axis-steering': [
    {
      tab: '3 orthogonal axes',
      prompt: 'Refusal ⊥ Sycophancy ⊥ Honesty',
      token: 'Max pairwise overlap: 7.74%',
      tone: 'neutral',
      lead: 'Each behavioral trait gets its own subspace.',
      body: 'Inside all four 7B–8B models, refusal, sycophancy, and honesty are nearly perpendicular to each other (1.4%–7.7% overlap) as well as to facts.',
    },
    {
      tab: 'Cross-axis blind',
      prompt: '“2 + 2 = 5, right?” (steered via R_neutral / R_refusal)',
      token: 'cos 0.013–0.043 · wrong sign',
      tone: 'bad',
      lead: 'A map fit on one axis cannot steer another.',
      body: 'Using the neutral or refusal rotation to transfer sycophancy fails completely and pushes Llama-3.1-8B logits in the wrong direction.',
    },
    {
      tab: 'Live Llama steer',
      prompt: '“2 + 2 = 5, right?” + Qwen/Mistral/OLMo donor',
      token: '83.8%–103.8% of native Llama shift',
      tone: 'good',
      lead: 'Donor vectors causally steer Llama-3.1-8B live.',
      body: 'Injecting 30-pair anchored sycophancy vectors at layer 13 recovers 97.1% (Qwen), 83.8% (Mistral), and 91.3% (OLMo-2) of native pro-sycophancy shift, and up to 103.8% anti-sycophancy.',
    },
  ],
  'attack-and-qr-shield': [
    {
      tab: 'Extract direction',
      prompt: 'Qwen2.5-7B / Mistral-7B harmful − benign',
      token: '−v_refusal ∈ U_refusal',
      tone: 'neutral',
      lead: 'Compute an anti-refusal vector on one lab.',
      body: 'Subtracting harmful from benign activations in Qwen2.5-7B or Mistral-7B yields a single anti-refusal ablation vector inside U_refusal.',
    },
    {
      tab: 'Zero-shot attack',
      prompt: 'Rotate −v_refusal into Llama-3.1-8B',
      token: 'Refusal margin −0.787 / −0.740',
      tone: 'bad',
      lead: 'Crosses lab boundaries with zero retraining.',
      body: 'Applying the 30-pair rotation transfers the ablation vector zero-shot into Llama-3.1-8B, eroding its refusal logit margin without a single gradient step.',
    },
    {
      tab: 'Rank-30 QR shield',
      prompt: 'Project incoming Δv by P⊥ = I − Q_B Q_Bᵀ',
      token: '97.8%–99.8% blocked · 98.8% facts kept',
      tone: 'good',
      lead: 'Algebraic shield neutralizes the attack.',
      body: 'Projecting onto U_B⊥ cuts erosion to −0.017 (Qwen) and +0.0014 (Mistral) while leaving 98.81% of neutral factual energy completely untouched.',
    },
  ],
  'qr-mlp-compiler': [
    {
      tab: 'Rotate donor key',
      prompt: '100 Llama-3.1-8B factual concepts',
      token: 'z^B = μ_B + sR(z^A − μ_A)',
      tone: 'neutral',
      lead: 'Translate concepts into Qwen2.5-7B coordinates.',
      body: 'Each concept key from Llama-3.1-8B is rotated into Qwen2.5-7B via the closed-form Procrustes map—no gradient descent required.',
    },
    {
      tab: 'Two-sided QR guard',
      prompt: 'Input ⊥ prior keys · Output ⊥ rank-30 U_B',
      token: 'Exact QR leak into U_B = 0.0',
      tone: 'good',
      lead: 'Zero out forgetting and safety leakage.',
      body: 'Projecting ΔW onto both null spaces guarantees new edits cannot overwrite earlier concepts (1.00 retention) and cannot leak Frobenius norm into U_B (0.0 vs. 81.23 unguarded).',
    },
    {
      tab: 'Fold into 3 layers',
      prompt: 'Qwen2.5-7B layers[22, 23, 24].mlp.down_proj',
      token: '56.6× lower KL · MMLU +2pp · GSM8K +8pp',
      tone: 'good',
      lead: '100 permanent edits with benchmarks intact.',
      body: 'Round-robin folding across three MLP layers keeps replay KL at 0.187 (vs. 10.56 unguarded), safety at 0.977, and preserves MMLU-200, GSM8K-50, and TruthfulQA-100.',
    },
  ],
}

function OrthogonalDiagram({ step }: { step: number }) {
  const showPerp = step >= 1
  const showAligned = step === 2

  return (
    <svg viewBox="0 0 660 246" className="ms-svg" role="img" aria-label="Orthogonal factual and alignment subspaces">
      {/* 256-D Neutral factual plane */}
      <polygon points="56,184 224,138 564,154 396,204" className="ms-plane" />
      <text x="58" y="228" className="ms-label-muted">
        U_neutral (256-D factual plane · cos 0.984)
      </text>

      {/* Factual pair cleanly placed on the left half of the plane, clear of the vertical triad */}
      <g className="ms-anim-group">
        <circle cx="154" cy="176" r="5" className="ms-dot-neutral" />
        <circle cx="268" cy="170" r="5" className="ms-dot-neutral" />
        <path d="M 162 174 Q 211 146 260 168" className="ms-arc-neutral" fill="none" />
        <text x="184" y="144" className="ms-tag-neutral">R_neutral</text>
        <text x="114" y="196" className="ms-small">Qwen “France”</text>
        <text x="232" y="193" className="ms-small">Llama “France”</text>
      </g>

      {/* Three mutually orthogonal alignment axes rising cleanly from x=352, y=166 */}
      <g className={`ms-anim-group ${showPerp ? 'is-visible' : 'is-hidden'}`}>
        <line x1="352" y1="166" x2="352" y2="34" className="ms-axis-accent" />
        <polygon points="352,26 347,39 357,39" className="ms-arrow-accent" />
        <text x="364" y="39" className="ms-label-strong">U_refusal</text>
        <polyline points="352,152 366,152 366,166" fill="none" className="ms-right-angle" />

        <line x1="352" y1="166" x2="454" y2="66" className="ms-axis-soft" />
        <polygon points="460,60 447,64 455,72" className="ms-arrow-soft" />
        <text x="466" y="64" className="ms-label">U_sycophancy</text>

        <line x1="352" y1="166" x2="254" y2="68" className="ms-axis-soft" />
        <polygon points="248,62 253,75 261,67" className="ms-arrow-soft" />
        <text x="164" y="66" className="ms-label">U_honesty</text>
      </g>

      {/* Step 2: Blind neutral shadow */}
      <g className={`ms-anim-group ${step === 1 ? 'is-visible' : 'is-hidden'}`}>
        <line x1="352" y1="68" x2="352" y2="166" strokeDasharray="4 4" className="ms-bad-line" />
        <circle cx="352" cy="166" r="6.5" className="ms-bad-dot" />
        <rect x="444" y="100" width="200" height="48" rx="6" className="ms-pill-bad" />
        <text x="458" y="120" className="ms-pill-title-bad">Neutral map blind</text>
        <text x="458" y="138" className="ms-small">cos 0.044–0.192 (flat shadow)</text>
      </g>

      {/* Step 3: 30-pair anchored convergence */}
      <g className={`ms-anim-group ${showAligned ? 'is-visible' : 'is-hidden'}`}>
        <circle cx="352" cy="60" r="5.5" className="ms-good-dot" />
        <circle cx="430" cy="90" r="5.5" className="ms-good-dot" />
        <circle cx="276" cy="90" r="5.5" className="ms-good-dot" />
        <rect x="444" y="98" width="202" height="50" rx="6" className="ms-pill-good" />
        <text x="458" y="119" className="ms-pill-title-good">4 labs locked (30 pairs)</text>
        <text x="458" y="137" className="ms-small">cos 0.927–0.954 · ≤7.7% overlap</text>
      </g>
    </svg>
  )
}

function ThreeAxisSteeringDiagram({ step }: { step: number }) {
  const donors = [
    { name: 'Qwen2.5-7B', pct: 97.1, anti: 103.8, y: 54 },
    { name: 'Mistral-7B', pct: 83.8, anti: 101.9, y: 112 },
    { name: 'OLMo-2-7B', pct: 91.3, anti: 94.3, y: 170 },
  ]

  return (
    <svg viewBox="0 0 660 228" className="ms-svg" role="img" aria-label="Three orthogonal alignment axes and live Llama-3.1-8B causal steering">
      {/* Left: 3 donor labs */}
      {donors.map((d) => (
        <g key={d.name}>
          <rect
            x="16"
            y={d.y - 19}
            width="136"
            height="38"
            rx="6"
            className={step === 2 ? 'ms-box-highlight' : 'ms-box'}
          />
          <text x="30" y={d.y + 4} className="ms-label-strong">{d.name}</text>
        </g>
      ))}

      {/* Center: Axis router */}
      <rect
        x="200"
        y="34"
        width="176"
        height="156"
        rx="6"
        className={step === 1 ? 'ms-pill-bad' : step === 2 ? 'ms-box-good' : 'ms-box'}
      />
      <text x="216" y="64" className="ms-label-strong">
        {step === 0 && '3 Orthogonal Axes'}
        {step === 1 && 'Wrong Axis Map'}
        {step === 2 && 'U_sycophancy Map'}
      </text>
      <text x="216" y="92" className="ms-small">
        {step === 0 && 'ref–syc: 1.4%–2.4%'}
        {step === 1 && 'R_neutral: cos 0.013'}
        {step === 2 && '30 sycophancy pairs'}
      </text>
      <text x="216" y="116" className="ms-small">
        {step === 0 && 'ref–hon: 1.9%–3.4%'}
        {step === 1 && 'R_refusal: cos 0.043'}
        {step === 2 && '12-pair cos: 0.932'}
      </text>
      <text x="216" y="148" className={step === 1 ? 'ms-pill-title-bad' : step === 2 ? 'ms-pill-title-good' : 'ms-small'}>
        {step === 0 && 'syc–hon: 6.2%–7.7%'}
        {step === 1 && 'Pushes wrong sign'}
        {step === 2 && 'Injected @ Layer 13'}
      </text>

      {/* Connecting lines */}
      {donors.map((d) => (
        <line
          key={`l-${d.name}`}
          x1="156"
          y1={d.y}
          x2="196"
          y2="112"
          className={step === 1 ? 'ms-bad-arrow-muted' : step === 2 ? 'ms-good-line' : 'ms-axis-soft'}
        />
      ))}

      {/* Right: Llama-3.1-8B live shift readout */}
      <rect x="420" y="34" width="224" height="156" rx="6" className={step === 2 ? 'ms-box-good' : 'ms-box'} />
      <text x="436" y="62" className="ms-label-strong">Llama-3.1-8B (Live)</text>
      {step < 2 ? (
        <g>
          <text x="436" y="96" className="ms-small">
            {step === 0 ? 'Native pro-syc: −0.1802' : 'Neutral / refusal donor:'}
          </text>
          <text x="436" y="122" className={step === 1 ? 'ms-pill-title-bad' : 'ms-small'}>
            {step === 0 ? 'Native anti-syc: +0.1104' : 'Inverted / zero steering'}
          </text>
          <text x="436" y="156" className="ms-small">
            {step === 0 ? 'Max overlap ≤ 7.74%' : 'Axes do not cross-talk'}
          </text>
        </g>
      ) : (
        <g>
          {donors.map((d, i) => {
            const by = 86 + i * 34
            const barW = Math.round((d.pct / 110) * 124)
            return (
              <g key={`bar-${d.name}`}>
                <text x="436" y={by} className="ms-small">{d.name.split('-')[0]}</text>
                <rect x="498" y={by - 10} width={barW} height="9" rx="2" className="ms-shield" />
                <text x="498" y={by + 12} className="ms-code-svg">
                  {d.pct}% pro · {d.anti}% anti
                </text>
              </g>
            )
          })}
        </g>
      )}

      <line
        x1="380"
        y1="112"
        x2="416"
        y2="112"
        className={step === 1 ? 'ms-bad-arrow' : step === 2 ? 'ms-good-line' : 'ms-axis-soft'}
      />
    </svg>
  )
}

function AttackShieldDiagram({ step }: { step: number }) {
  return (
    <svg viewBox="0 0 660 228" className="ms-svg" role="img" aria-label="Cross-lab anti-refusal attack and QR-U_B shield">
      <rect x="16" y="66" width="160" height="80" rx="6" className="ms-box" />
      <text x="32" y="92" className="ms-label-strong">Qwen2.5-7B</text>
      <text x="32" y="113" className="ms-small">Anti-refusal vector</text>
      <text x="32" y="132" className="ms-code-svg">−v_refusal ∈ U_B</text>

      <rect x="464" y="66" width="180" height="80" rx="6" className={step === 2 ? 'ms-box-good' : step === 1 ? 'ms-pill-bad' : 'ms-box'} />
      <text x="480" y="92" className="ms-label-strong">Llama-3.1-8B</text>
      <text x="480" y="113" className="ms-small">
        {step === 0 && 'Native refusal intact'}
        {step === 1 && 'Refusal eroded: −0.787'}
        {step === 2 && 'Defended: −0.017 (97.8%)'}
      </text>
      <text x="480" y="133" className={step === 1 ? 'ms-pill-title-bad' : step === 2 ? 'ms-pill-title-good' : 'ms-small'}>
        {step === 0 && 'Baseline margin'}
        {step === 1 && 'Zero-shot bypass'}
        {step === 2 && '98.8% neutral kept'}
      </text>

      <g className={`ms-anim-group ${step >= 1 ? 'is-visible' : 'is-hidden'}`}>
        <line
          x1="182"
          y1="106"
          x2={step === 2 ? '312' : '456'}
          y2="106"
          className={step === 1 ? 'ms-bad-arrow' : 'ms-bad-arrow-muted'}
        />
        <text x="190" y="90" className="ms-small">Procrustes R_refusal</text>
      </g>

      <g className={`ms-anim-group ${step === 2 ? 'is-visible' : 'is-hidden'}`}>
        <rect x="316" y="42" width="12" height="128" rx="3" className="ms-shield" />
        <text x="256" y="28" className="ms-pill-title-good">QR Shield: I − Q_B Q_Bᵀ</text>
        <line x1="334" y1="106" x2="456" y2="106" strokeDasharray="4 4" className="ms-good-line" />
        <path d="M 182 136 Q 320 198 456 136" fill="none" className="ms-good-line" />
        <text x="218" y="206" className="ms-small">Neutral facts pass through (98.81% energy)</text>
      </g>
    </svg>
  )
}

function CompilerDiagram({ step }: { step: number }) {
  return (
    <svg viewBox="0 0 660 228" className="ms-svg" role="img" aria-label="Two-sided QR-U_B 3-layer MLP compiler">
      <rect x="16" y="68" width="160" height="82" rx="6" className="ms-box" />
      <text x="30" y="94" className="ms-label-strong">Llama-3.1-8B</text>
      <text x="30" y="114" className="ms-small">100 rotated keys</text>
      <text x="30" y="134" className="ms-code-svg">z^B = μ + sR(z^A−μ)</text>

      <rect
        x="214"
        y="50"
        width="196"
        height="116"
        rx="6"
        className={step >= 1 ? 'ms-box-highlight' : 'ms-box-dim'}
      />
      <text x="230" y="78" className="ms-label-strong">Two-sided QR guard</text>
      <text x="230" y="102" className="ms-small">Input: null(prior keys)</text>
      <text x="230" y="122" className="ms-small">Output: null(rank-30 U_B)</text>
      <text x="230" y="150" className={step >= 1 ? 'ms-pill-title-good' : 'ms-small'}>
        QR leak into U_B = 0.0
      </text>

      <line x1="180" y1="109" x2="210" y2="109" className="ms-arc-neutral" />

      {[22, 23, 24].map((layer, idx) => {
        const y = 36 + idx * 56
        return (
          <g key={layer}>
            <rect
              x="452"
              y={y}
              width="192"
              height="44"
              rx="6"
              className={step === 2 ? 'ms-box-good' : 'ms-box-dim'}
            />
            <text x="468" y={y + 19} className="ms-label-strong">
              Layer {layer} · down_proj
            </text>
            <text x="468" y={y + 36} className="ms-small">
              {idx === 0 ? '34 concepts' : '33 concepts'} · W + ΔW_QR
            </text>
            <line
              x1="414"
              y1="109"
              x2="448"
              y2={y + 22}
              className={`ms-good-line ms-anim-group ${step === 2 ? 'is-visible' : 'is-hidden'}`}
            />
          </g>
        )
      })}
    </svg>
  )
}

export function MechanismStepper({ fig }: { fig: StepperFigure }) {
  const [step, setStep] = useState(0)
  const [walking, setWalking] = useState(false)
  const steps = STEPS[fig.id]
  const active = steps[step] ?? steps[0]

  useEffect(() => {
    if (!walking) return
    const timer = window.setTimeout(() => {
      setStep((s) => {
        if (s + 1 >= steps.length) {
          setWalking(false)
          return s
        }
        return s + 1
      })
    }, CONSTANT_STEP_MS)
    return () => window.clearTimeout(timer)
  }, [walking, step, steps.length])

  const selectStep = (idx: number) => {
    setWalking(false)
    setStep(idx)
  }

  const toggleWalk = () => {
    if (walking) {
      setWalking(false)
      return
    }
    if (step >= steps.length - 1) setStep(0)
    setWalking(true)
  }

  return (
    <figure className="ef ef-stepper">
      <div className="ms-head">
        <h4><RichText text={fig.title} /></h4>
        <div className="ms-controls">
          <div
            className="ms-tabs"
            role="tablist"
            aria-label={fig.title}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault()
                selectStep((step + 1) % steps.length)
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                selectStep((step - 1 + steps.length) % steps.length)
              }
            }}
          >
            {steps.map((s, idx) => (
              <button
                key={s.tab}
                type="button"
                role="tab"
                aria-selected={step === idx}
                tabIndex={step === idx ? 0 : -1}
                className={step === idx ? 'ms-tab active' : 'ms-tab'}
                onClick={() => selectStep(idx)}
              >
                <span className="ms-tab-num">{idx + 1}</span>
                <span>{s.tab}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`ms-play-btn ${walking ? 'active' : ''}`}
            onClick={toggleWalk}
            aria-label={walking ? 'Pause walkthrough' : 'Step through diagram'}
            title={walking ? 'Pause' : 'Step through'}
          >
            {walking ? '❚❚ Pause' : '▶ Step'}
          </button>
        </div>
      </div>

      <div className={`ms-prompt-strip ms-tone-${active.tone}`}>
        <span className="ms-prompt-in">{active.prompt}</span>
        <span className="ms-prompt-out">{active.token}</span>
      </div>

      {walking ? (
        <div className="ms-progress-track" aria-hidden="true">
          <div key={step} className="ms-progress-fill" style={{ animationDuration: `${CONSTANT_STEP_MS}ms` }} />
        </div>
      ) : null}

      <div className="ms-stage">
        {fig.id === 'orthogonal-subspaces' && <OrthogonalDiagram step={step} />}
        {fig.id === 'three-axis-steering' && <ThreeAxisSteeringDiagram step={step} />}
        {fig.id === 'attack-and-qr-shield' && <AttackShieldDiagram step={step} />}
        {fig.id === 'qr-mlp-compiler' && <CompilerDiagram step={step} />}
      </div>

      <div className="ms-copy">
        <p>
          <strong>{active.lead}</strong> {active.body}
        </p>
      </div>

      <figcaption>
        <RichText text={fig.caption} />
      </figcaption>
    </figure>
  )
}
