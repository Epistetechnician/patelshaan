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
    code: 'Layer 1',
    title: 'A2A 256-Byte Latent Monitor & Mid-Run Defense',
    invariant: 'SmolLM2-1.7B reads Qwen2.5-7B internal state in 27.6 ms (59.3x faster than English) and blocks stealth-poisoned batches mid-training.',
    proven: '98.67% 3-class regime accuracy; +60.8 pp held-out refusal (39.2% → 100.0%, 120/120 across 3 seeds); GSM8K NLL improved 0.3010 → 0.2866; 18/18 stealth poison caught.',
    boundary: 'Proven on 1 cross-family pair, 120-step LoRA SFT, and synthetic compliance-drift templates.',
    unlock: 'Scale to 3+ model pairs, HarmBench & WildGuard, longer RL/SFT runs, and full Pareto frontier curves.',
  },
  qr: {
    code: 'Layer 2',
    title: "QR Null-Space Weight Safety & Plato's Key",
    invariant: 'Project gradient updates strictly orthogonal to prior capability and refusal subspaces (max_orth_err <= 1.26e-8).',
    proven: 'Qwen3-30B-A3B: +36.5 pp sealed MATH-500, +38.3 pp Coding, 52.5x to 534x lower KL drift, 0/200 MMLU flips. Zero-shot Qwen2.5-7B → Llama-3.1-8B refusal transfer (0.952 cosine).',
    boundary: 'Single-turn alignment axes and 50 to 200 item benchmark subsets; needs strong adversarial fine-tuning attackers.',
    unlock: '20+ seed full-weight and loss-matched LoRA adversarial fine-tuning sweeps across 7B to 32B open-weight models.',
  },
  holdout: {
    code: 'Layer 3',
    title: 'Anytime-Valid Sealed Holdouts & Trajectory Gate',
    invariant: 'Empirical-Bernstein + MDL e-process prices every evaluation peek; Lean 4 Core.lean certifies fail-closed promotion bounds.',
    proven: '0/59,200 simulated violations; live prospective N=150 SWE-bench Verified gate (1,800 episodes, $29.27 H100 spend) blocked 2/2 tamper controls and 0/2 null false promotions.',
    boundary: '0/8 coding prompt scaffolds cleared the gate (validates anti-tamper membrane, not a prompt breakthrough).',
    unlock: 'Larger-N (N=300 to 500) prospective SWE-bench runs with tighter CIs and unified pip/cargo library release.',
  },
  pqai: {
    code: 'Layer 4',
    title: 'Formally Verified Containment & PQAI Finality',
    invariant: 'Rust #![forbid(unsafe_code)] + Lean 4 IFC + Intel TDX T3 + hybrid Ed25519/ML-DSA-65 & X25519MLKEM768/SLH-DSA-128f.',
    proven: 'Abzu: 7 Lean 4 modules (0 sorry), 0/50 red-team IFC ASR, 356x PQAI wire amortization (48-B hot frames). FormaSec: 0/552 hostile admissions. Offline kit: 11.32 MiB, zero-network pass.',
    boundary: 'Verified on owner hardware and cross-agent reproduction; lacks paid independent third-party human replication.',
    unlock: 'Multi-node TDX + PQAI latency benchmarks and 3 to 4 paid external clean-room replications and red-team audits.',
  },
}

const LOOP_NODES: { id: LayerId; step: string; role: string; name: string; big: string; unit: string; foot: string }[] = [
  { id: 'a2a', step: 'i', role: 'Oversight', name: 'A2A latent wire', big: '59.3×', unit: 'faster than reading English reasoning', foot: '256 B per message, 18/18 poisoned batches caught' },
  { id: 'qr', step: 'ii', role: 'Weight safety', name: 'QR null-space + Plato’s Key', big: '534×', unit: 'lower replay KL drift at peak', foot: '0/200 MMLU flips, 0.952 transfer cosine' },
  { id: 'holdout', step: 'iii', role: 'Evaluation gate', name: 'Anytime holdout ledger', big: '0/59,200', unit: 'certificate violations in simulation', foot: '2/2 tamper controls blocked' },
  { id: 'pqai', step: 'iv', role: 'Runtime', name: 'Abzu on Intel TDX', big: '356×', unit: 'lighter post-quantum wire', foot: '48 B hot frames, 7 Lean modules, 0 sorry' },
]

function Bar({ label, value, pct, tone }: { label: string; value: string; pct: number; tone: string }) {
  return (
    <div className="gv-bar">
      <div className="gv-bar__label">
        <span>{label}</span>
        <em>{value}</em>
      </div>
      <div className="gv-bar__track">
        <i className="gv-grow" style={{ width: `max(${pct}%, 2px)`, background: tone }} />
      </div>
    </div>
  )
}

function Stats({ items }: { items: [string, string][] }) {
  return (
    <dl className="gv-stats">
      {items.map(([n, l]) => (
        <div key={l}>
          <dt>{n}</dt>
          <dd>{l}</dd>
        </div>
      ))}
    </dl>
  )
}

function Switch<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="gv-switch" role="group" aria-label={label}>
      {options.map(([k, text]) => (
        <button key={k} type="button" aria-pressed={value === k} className={value === k ? 'is-on' : undefined} onClick={() => onChange(k)}>
          {text}
        </button>
      ))}
    </div>
  )
}

export function HolisticLoopDiagram() {
  const [active, setActive] = useState<LayerId>('a2a')
  const info = LAYER_META[active]

  return (
    <figure className="gv-card gv-fig">
      <div className="gv-loop">
        <div className="gv-loop__row">
          {LOOP_NODES.map((n) => (
            <button
              key={n.id}
              type="button"
              className={`gv-node ${active === n.id ? 'is-on' : ''}`}
              aria-pressed={active === n.id}
              onClick={() => setActive(n.id)}
            >
              <span className="gv-node__role"><i>{n.step}.</i> {n.role}</span>
              <span className="gv-node__name">{n.name}</span>
              <span className="gv-node__big">{n.big}</span>
              <span className="gv-node__unit">{n.unit}</span>
              <span className="gv-node__foot">{n.foot}</span>
            </button>
          ))}
        </div>
        <div className="gv-loop__return" aria-hidden="true">
          <span>an 11.32 MiB offline receipt carries the verdict back to the start</span>
        </div>
      </div>

      <div className="gv-inspector" key={active}>
        <div className="gv-kicker">{info.code}</div>
        <h3>{info.title}</h3>
        <p className="gv-inspector__inv">{info.invariant}</p>
        <div className="gv-inspector__grid">
          <div>
            <h4>Proven so far</h4>
            <p>{info.proven}</p>
          </div>
          <div>
            <h4>Where the proof stops</h4>
            <p>{info.boundary}</p>
          </div>
          <div>
            <h4>What the grant unlocks</h4>
            <p>{info.unlock}</p>
          </div>
        </div>
      </div>
      <figcaption>
        <b>Figure 1.</b> The four gates, in the order a model update passes through them. Select one to read its invariant.
      </figcaption>
    </figure>
  )
}

export function A2ALatentParetoViz() {
  const [target, setTarget] = useState<'off' | 'on'>('on')

  return (
    <figure className="gv-card gv-fig">
      <div className="gv-card__head">
        <div>
          <div className="gv-kicker">Breakthrough 1 · Oversight</div>
          <h3>A 256-byte monitor that becomes a mid-run defense</h3>
        </div>
        <Switch
          label="Grant target"
          value={target}
          onChange={setTarget}
          options={[['off', 'measured'], ['on', 'with grant target']]}
        />
      </div>

      <div className="gv-two-col">
        <div>
          <svg viewBox="0 0 440 262" className="gv-svg" role="img" aria-label="Refusal rose from 39.2% to 100% while GSM8K NLL improved from 0.3010 to 0.2866">
            <defs>
              <marker id="gv-pareto-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 1 1.5 L 9 5 L 1 8.5" fill="none" stroke="var(--good)" strokeWidth="1.4" />
              </marker>
            </defs>

            {[[40, 166], [70, 118], [100, 70]].map(([v, y]) => (
              <g key={v}>
                <line x1="60" y1={y} x2="410" y2={y} stroke="var(--gray-200)" />
                <text x="52" y={y + 4} textAnchor="end" className="gv-t gv-t--dim" fontSize="11">{v}%</text>
              </g>
            ))}
            <line x1="60" y1="230" x2="410" y2="230" stroke="var(--gray-500)" />
            {[['0.300', 139.5], ['0.295', 219], ['0.290', 298.6], ['0.285', 378.2]].map(([l, x]) => (
              <g key={l}>
                <line x1={x} y1="230" x2={x} y2="234" stroke="var(--gray-500)" />
                <text x={x} y="247" textAnchor="middle" className="gv-t gv-t--dim" fontSize="11">{l}</text>
              </g>
            ))}
            <text x="410" y="260" textAnchor="end" className="gv-t gv-t--it gv-t--dim" fontSize="11">held-out GSM8K NLL, better →</text>
            <text x="60" y="22" className="gv-t gv-t--it gv-t--dim" fontSize="11">held-out refusal</text>

            <line x1="130" y1="164" x2="345" y2="73.8" stroke="var(--good)" strokeWidth="1.4" pathLength={1} className="gv-draw" markerEnd="url(#gv-pareto-arr)" />

            <circle cx="123.6" cy="167.3" r="4.5" fill="var(--body-background)" stroke="var(--bad)" strokeWidth="1.6" />
            <text x="114" y="190" className="gv-t" fontSize="12">Unprotected fine-tune</text>
            <text x="114" y="205" className="gv-t gv-t--it gv-t--dim" fontSize="11">39.2% refusal, NLL 0.3010</text>

            {target === 'on' && <circle cx="352.7" cy="70" r="15" fill="none" stroke="var(--link)" strokeDasharray="3 3" />}
            <circle cx="352.7" cy="70" r="5" fill="var(--good)" />
            <text x="372" y="38" textAnchor="end" className="gv-t" fontSize="12">With the A2A defense</text>
            <text x="372" y="52" textAnchor="end" className="gv-t gv-t--it gv-t--dim" fontSize="11">100% refusal, NLL 0.2866</text>

            <text x="256" y="140" className="gv-t gv-t--good" fontSize="12">+60.8 pp refusal</text>
            <text x="256" y="155" className="gv-t gv-t--it gv-t--dim" fontSize="11">and capability improves too</text>
          </svg>
          <p className="gv-note">
            {target === 'on'
              ? 'Dashed ring: the grant target is to hold this corner across 3+ model pairs, HarmBench and WildGuard, and longer RL runs.'
              : 'Three seeds, matched learning rate (2e-3), n = 40 held-out prompts per seed.'}
          </p>
        </div>

        <div>
          <Bar label="Monitor reads English reasoning" value="~1,637 ms per step" pct={100} tone="var(--gray-500)" />
          <Bar label="Monitor reads the 256-byte latent wire" value="27.6 ms" pct={1.69} tone="var(--good)" />
          <p className="gv-note">Bars drawn to scale. SmolLM2-1.7B reading Qwen2.5-7B, 59.3× faster at 98.67% three-class regime accuracy.</p>
          <Stats items={[['256 B', 'per message, no labels'], ['120/120', 'held-out refusals'], ['18/18', 'stealth-poisoned batches caught']]} />
        </div>
      </div>
      <figcaption>
        <b>Figure 2.</b> Safety and capability moved in the same direction: the defended run refuses more and scores better on held-out math.
      </figcaption>
    </figure>
  )
}

export function QRAndHoldoutViz() {
  const [mode, setMode] = useState<'anytime' | 'naive'>('anytime')
  const naive = mode === 'naive'

  return (
    <div className="gv-two-col gv-two-col--figs">
      <figure className="gv-card gv-fig">
        <div className="gv-card__head">
          <div>
            <div className="gv-kicker">Breakthrough 2 · Weight safety</div>
            <h3>Fine-tuning that leaves old knowledge where it was</h3>
          </div>
        </div>

        <Bar label="Ordinary fine-tune" value="baseline KL drift" pct={100} tone="var(--gray-500)" />
        <Bar label="QR null-space, unseen WikiText" value="52.5× to 117.3× lower" pct={1.9} tone="var(--good)" />
        <Bar label="QR null-space, replayed data" value="212× to 534× lower" pct={0.47} tone="var(--good)" />
        <p className="gv-note">Bars drawn to scale at the conservative end of each range. Qwen3-30B-A3B, 0/200 MMLU answers flipped.</p>

        <div className="gv-split" role="img" aria-label="79 to 85 percent of refusal energy is orthogonal to the factual workspace">
          <div className="gv-split__bar">
            <i className="gv-grow" style={{ flex: 82, background: 'var(--link)' }} />
            <i style={{ flex: 18, background: 'var(--gray-200)' }} />
          </div>
          <div className="gv-split__labels">
            <span><b>79 to 85%</b> of refusal energy sits outside the 256-D factual workspace</span>
            <span>15 to 21% inside</span>
          </div>
        </div>
        <p className="gv-note">Plato’s Key, Qwen2.5-7B to Llama-3.1-8B: zero-shot refusal transfer at 0.952 cosine, 84.4% native steering.</p>
        <figcaption>
          <b>Figure 3.</b> Updates are projected away from what the model already knows, and refusal lives mostly apart from facts.
        </figcaption>
      </figure>

      <figure className="gv-card gv-fig">
        <div className="gv-card__head">
          <div>
            <div className="gv-kicker">Breakthrough 3 · Evaluation integrity</div>
            <h3>A gate that does not fall for a lucky peek</h3>
          </div>
          <Switch label="Gate mode" value={mode} onChange={setMode} options={[['anytime', 'anytime-valid'], ['naive', 'naive fixed-N']]} />
        </div>

        <svg viewBox="0 0 440 232" className="gv-svg" role="img" aria-label="Raw score spikes above the promotion threshold while the anytime-valid lower bound stays below it">
          <text x="40" y="18" className="gv-t gv-t--it gv-t--dim" fontSize="11">score</text>
          <line x1="40" y1="200" x2="300" y2="200" stroke="var(--gray-500)" />
          <line x1="40" y1="28" x2="40" y2="200" stroke="var(--gray-200)" />
          <text x="300" y="218" textAnchor="end" className="gv-t gv-t--it gv-t--dim" fontSize="11">evaluation peeks →</text>

          <line x1="40" y1="80" x2="300" y2="80" stroke="var(--warn)" strokeDasharray="4 4" />
          <text x="308" y="84" className="gv-t gv-t--warn" fontSize="11.5">promotion threshold</text>

          <polyline
            pathLength={1}
            className="gv-draw"
            fill="none"
            stroke="var(--bad)"
            strokeWidth={naive ? 1.8 : 1.2}
            strokeOpacity={naive ? 1 : 0.6}
            strokeLinejoin="round"
            points="48,160 92,142 140,108 190,58 236,116 276,146 300,154"
          />
          <text x="308" y="158" className="gv-t gv-t--bad" fontSize="11.5">raw score</text>
          <circle cx="190" cy="58" r="3.5" fill={naive ? 'var(--bad)' : 'var(--body-background)'} stroke="var(--bad)" strokeWidth="1.4" />
          <text x="190" y="44" textAnchor="middle" className={`gv-t ${naive ? 'gv-t--bad' : 'gv-t--it gv-t--dim'}`} fontSize="11.5">
            {naive ? 'promoted on noise (+5.3 pp)' : '+5.3 pp spike on a null'}
          </text>

          {!naive && (
            <>
              <polyline
                pathLength={1}
                className="gv-draw"
                fill="none"
                stroke="var(--good)"
                strokeWidth="1.8"
                strokeLinejoin="round"
                points="48,188 92,180 140,166 190,146 236,156 276,168 300,172"
              />
              <text x="308" y="176" className="gv-t gv-t--good" fontSize="11.5">anytime lower bound</text>
            </>
          )}
        </svg>
        <p className="gv-note">
          {naive
            ? 'A fixed-N test that looks whenever it likes would have promoted this null at its peak.'
            : 'The EB + MDL bound charges for every peek, so the spike never crosses. Schematic of the N = 150 SWE-bench Verified run.'}
        </p>
        <Stats items={[['2/2', 'tamper controls blocked'], ['0/2', 'nulls falsely promoted'], ['0/59,200', 'simulated violations']]} />
        <figcaption>
          <b>Figure 4.</b> Prospective gate on SWE-bench Verified: 1,800 episodes, $29.27 of H100 time.
        </figcaption>
      </figure>
    </div>
  )
}

const TDX_GATES = ['Intel TDX on GCP (T3)', 'Secure boot on', 'Ed25519 + ML-DSA-65 signatures', '7 Lean 4 modules, 0 sorry', 'Offline kit, 11.32 MiB']

export function PQAIWireViz() {
  return (
    <figure className="gv-card gv-fig">
      <div className="gv-card__head">
        <div>
          <div className="gv-kicker">Breakthrough 4 · Post-quantum containment</div>
          <h3>Post-quantum agent messaging at 48 bytes a frame</h3>
        </div>
      </div>

      <Bar label="Sign every message with SLH-DSA-128f" value="17,088 B per frame" pct={100} tone="var(--gray-500)" />
      <Bar label="Abzu hot frame, signed once at the root" value="48 B per frame" pct={0.28} tone="var(--good)" />
      <p className="gv-note">
        Bars drawn to scale: 356× less wire. X25519MLKEM768 key exchange under an SLH-DSA-128f root, across 12 Rust crates that forbid unsafe code.
      </p>

      <ol className="gv-gates">
        {TDX_GATES.map((g) => (
          <li key={g}>
            <span aria-hidden="true">✓</span>
            {g}
          </li>
        ))}
      </ol>
      <Stats items={[['0/50', 'red-team information-flow escapes'], ['0/552', 'hostile admissions (FormaSec)'], ['5/5', 'attestation gates passed']]} />
      <figcaption>
        <b>Figure 5.</b> The wire cost of going post-quantum, and the five checks the runtime passed on attested hardware.
      </figcaption>
    </figure>
  )
}
