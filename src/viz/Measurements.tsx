import { memo, useEffect, useRef, useState } from 'react'
import { comparisons, type Evaluation } from './idiolectChart'
import { comparison } from './publicationChart'
import type { PlatosKeyVizData } from './PlatosKeyAnims'
import type {
  AbzuReceiptData, AhclJson, ArcJson, CaduceusJson, Cl7bArm, EcdsaAutoresearchJson, EchelonJson, FormasecJson, HoldoutJson,
  HsiJson, InterpJson, JspaceJson, KailasJson, PlayboxJson, ReplaySuiteJson, TemporalJson, TheseusJson,
} from './ResearchAnims'

type TableProps = {title: string; columns: string[]; rows: (string | number | null | undefined)[][]}

function Table({title, columns, rows}: TableProps) {
  const region = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const el = region.current
    if (!el) return
    const observer = new ResizeObserver(() => setWide(el.scrollWidth > el.clientWidth))
    observer.observe(el)
    observer.observe(el.firstElementChild!)
    return () => observer.disconnect()
  }, [])
  return <div ref={region} className="measurement-scroll" role="region" tabIndex={0} aria-label={title}><table>
    <caption><span>{title}{wide && <small>Scroll horizontally for more columns.</small>}</span></caption>
    <thead><tr>{columns.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead>
    <tbody>{rows.map(([name, ...row], index) => <tr key={`${name}-${index}`}>
      <th scope="row">{name}</th>{row.map((value, i) => <td key={i}>{value ?? 'Not reported'}</td>)}
    </tr>)}</tbody>
  </table></div>
}

// Keep long per-problem and per-prompt tables out of the DOM until requested.
function Records({summary, ...table}: TableProps & {summary?: string}) {
  const [open, setOpen] = useState(false)
  return <details className="measurements" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>{summary ?? `Read measurements (${table.rows.length} rows)`}</summary>
    {open && <Table {...table} />}
  </details>
}

function Transfer({mode, data}: {mode: string; data: PlatosKeyVizData}) {
  if (mode === 'compile') {
    const result = data.compilation_100
    return <>
      <details><summary>Inspect replay KL at each checkpoint</summary>
        <Table title="Lower KL means less change on replay." columns={['Edits', 'Unguarded', 'Rank 4', 'QR']}
          rows={result.replay.map(r => [r.count, r.unguarded, r.rank4, r.qr])} />
      </details>
      <Table title="Accuracy on the expanded benchmark subsets (stage 7b)" columns={['Test', 'Before', 'After', 'Change']}
        rows={result.benchmarks.map(b => [b.name, b.base, b.edited, `${b.delta > 0 ? '+' : ''}${(b.delta * 100).toFixed(0)} pp`])} />
    </>
  }
  if (mode === 'defense') return <Table title="Refusal change with and without projection" columns={['Donor', 'Raw', 'With QR', 'Blocked (%)']}
    rows={data.transitive_and_defense.attacks.map(b => [b.donor, b.raw_erosion, b.qr_defended, b.blocked_pct])} />
  return <>
    <Table title="Mean held-out cosine. Refusal covers six directed pairs; the other rows cover twelve each."
      columns={['Axis', 'Neutral', 'Other axis', 'Anchored']}
      rows={data.three_axis_transfer.map(a => [a.axis.slice(2), a.neutral, a.cross_axis ?? 'Not measured', a.anchored])} />
    {mode === 'geometry' && <Table title="Refusal energy outside the neutral space" columns={['Model', 'Energy (%)']}
      rows={Object.entries(data.orthogonal_energy.refusal).map(([lab, value]) => [data.model_ids[lab], (100 * value).toFixed(2)])} />}
    {mode === 'three-axis' && <Table title="Fraction of the native steering effect recovered in Llama"
      columns={['Donor', 'Pro (%)', 'Anti (%)']}
      rows={data.causal_sycophancy_llama.donors.map(d => [d.donor, d.pro_pct, d.anti_pct])} />}
  </>
}

const pct = (v: number) => `${Number((100 * v).toFixed(4))}%`
const verdict = (passed: boolean) => passed ? 'Pass' : 'Fail'

function EchelonRecords({mode, data}: {mode: string; data: EchelonJson}) {
  const spectral = data.spectral_invariants
  const fleet = data.fleet_scale?.nodes.h100_long_text
  const pareto = data.halo_rlvr_pareto
  if (mode === 'alignment') return <Records title="Polar alignment by spectral decay and rank"
    columns={['Decay / rank', 'One-sided', 'Bi-orthogonal', 'Head fraction', 'Lower bound']}
    rows={(spectral?.alignment_curves ?? []).flatMap(a => a.points.map(p =>
      [`${a.alpha} / ${p.rank}`, p.echelon_1s_align, p.biorth_align, p.head_nuc_frac, p.theory_lower_bound]))} />
  if (mode === 'cliff') return <Records title="Largest singular value by tail estimate"
    columns={['Gamma', 'Before', 'One step', 'Two steps', 'Safeguarded']}
    rows={(spectral?.cubic_polish_blowup_negative_control?.sweep ?? []).map(r =>
      [r.gamma, r.pre_polish_smax, r.post_1_polish_smax, r.post_2_polish_smax, r.biorth_safeguarded_smax])} />
  if (mode === 'spectrum' && spectral?.spectrum_morph_32) {
    const s = spectral.spectrum_morph_32
    return <Records title="Recorded spectra, independent of the illustrative slider"
      columns={['Index', 'Raw', 'Muon', 'One-sided', 'Spike', 'Bi-orthogonal']}
      rows={s.raw_sv.map((v, i) => [i + 1, v, s.muon_sv[i], s.echelon_1s_sv[i], s.echelon_1s_spiked_sv[i], s.biorth_nullspace_sv[i]])} />
  }
  if (mode === 'rlvr-pareto' && pareto) return <>
    <Records summary="Compare A100 runs" title="Fast-path and total scores, including the single-seed run"
      columns={['Run', 'Seeds', 'Step (ms)', 'Fast', 'Total', 'Peak GB']}
      rows={pareto.pareto_a100.map(r => [r.label, r.seeds, r.median_step_ms, r.total_fast, r.total_correct, r.peak_vram_gb])} />
    <Records summary="Compare H200 runs" title="H200 scores by model"
      columns={['Model', 'Arena', 'Fast arena', 'Fresh', 'KB12', 'Fast KB12']}
      rows={pareto.h200_frontier_4b_vs_32b.map(r => [r.label, r.arena, r.arena_fast, r.fresh, r.kb12, r.kb12_fast])} />
  </>
  if (mode === 'race') return <Records title="MPS language model race"
    columns={['Optimizer', 'Step', 'Elapsed (s)', 'Validation loss']}
    rows={Object.values(data.transformer_lm_race?.arms ?? {}).flatMap(a => a.points.map(p => [a.label, p.step, p.wall_sec, p.val_loss]))} />
  if (mode === 'mps') return <Records title="Measured MPS speedups relative to Muon"
    columns={['Shape', 'Rank', 'Muon (ms)', 'Bi-orthogonal (x)', 'Null-space (x)']}
    rows={(data.hardware_benchmarks?.measured_mps_shapes ?? []).map(r => [r.name, r.rank, r.muon_ns5_ms, r.speedup_biorth_vs_muon, r.speedup_null_vs_muon])} />
  return <>
    {mode !== 'moe' && fleet && <>
      <Records summary="Compare H100 training runs" title="FineWeb-Edu, final checkpoint"
        columns={['Optimizer', 'Loss', 'Wall (s)', 'Optimizer (s)', 'Cost ($)']}
        rows={Object.values(fleet.lm_wallclock_race.arms).map(a => [a.label, a.final_val_loss, a.wall_sec, a.opt_sec, a.usd_total])} />
      <Records summary="Compare H100 kernel timings" title="Time in milliseconds. Speedup compares Triton BiOrth with Muon; below 1 means slower."
        columns={['Shape', 'Muon', 'Triton BiOrth', 'Triton null-space', 'Speedup (x)']}
        rows={fleet.microbenchmarks_le_30b.map(r => [r.name, r.muon_ns5_ms, r.triton_biorth_ms, r.triton_nullspace_ms, r.speedup_biorth_vs_muon])} />
    </>}
    {mode !== 'fleet' && <Records summary="Compare continual learning runs" title="Three-seed means. Replay KL is rounded to six decimals."
      columns={['Optimizer', 'Task A (%)', 'Task B (%)', 'Combined (%)', 'Replay KL', 'Seeds kept']}
      rows={(data.continual_moe_experiment?.arms ?? []).map(a =>
        [a.label, a.taskA_acc_mean, a.taskB_acc_mean, a.combined_acc_mean, a.replay_kl_mean.toFixed(6), a.gate_keep_seeds])} />}
  </>
}

export const Measurements = memo(function Measurements({id, mode, data}: {id: string; mode: string; data: unknown}) {
  if (id.startsWith('echelon-')) return <EchelonRecords data={data as EchelonJson}
    mode={mode || id.slice('echelon-'.length).replace('h100-', '')} />
  if (id === 'hsi-lab') {
    const rows = [...(data as HsiJson).receipts].sort((a, b) => a.id.localeCompare(b.id, 'en', {numeric: true}))
    return <Records summary={`Read all ${rows.length} records, including the rerun`}
      title="Paired differences and 95% confidence intervals, rounded to four decimals."
      columns={['Record', 'Pairs', 'Effect', 'Lower', 'Upper', 'Decision']}
      rows={rows.map(r => [r.id, r.n_pairs, r.diff.toFixed(4), r.ci_lo.toFixed(4), r.ci_hi.toFixed(4), r.decision.toLowerCase().replaceAll('_', ' ')])} />
  }
  if (id === 'mech-interp-unified') {
    const model = (data as InterpJson).models[mode === 'qwen25' ? 1 : 0]
    const flag = (v: boolean) => v ? 'Flagged' : 'Clear'
    return <Records summary="Inspect the two controls and six planted flaws" title={`${model.model_id}, layer ${model.layer}. A flagged control is a false alarm.`}
      columns={['Claim', 'Type', 'Naive', 'Probe + donor', 'Unified', 'Raw effect', 'Random', 'Drift', 'PCA gap', 'Held-out ratio', 'Donor', 'Relabel cosine']}
      rows={model.claims.map(c => [c.desc ?? c.id, c.is_flawed ? 'Flaw' : 'Control', flag(c.naive_flag), flag(c.probe_flag),
        flag(c.unified_flag), c.raw_effect, c.rand_dir, c.base_drift, c.pca_gap, c.heldout_ratio, c.donor_suff, c.relabel_cos])} />
  }
  if (id === 'jspace-pca-equiv') {
    const ck = (data as JspaceJson).checkpoints[mode]
    return <Records summary={`Inspect ${ck.points.length} displayed prompts`} title={`Logit changes at dose ${ck.dose}. J-space vs. PCA: r = ${ck.pearson_r} across ${ck.n_total.toLocaleString('en-US')} prompts.`}
      columns={['Prompt', 'J-space', 'Matched PCA', 'Random-k']} rows={ck.points.map(p => [p.i, p.j, p.p, p.r])} />
  }
  if (id === 'playbox') {
    const {kv_30b, e8_sweep} = data as PlayboxJson
    if (mode === 'e8' && e8_sweep) return <Records summary={`Compare all ${e8_sweep.pairs.length} model pairs`}
      title={`Accuracy by anchor count (chance: ${pct(e8_sweep.chance)}) and held-out cosine.`}
      columns={['Pair', '16', '32', '128', 'Cosine at 128']}
      rows={e8_sweep.pairs.map(p => [p.pair.replace('->', ' → '), pct(p.k16), pct(p.k32), pct(p.k128), p.cos128])} />
    if (kv_30b) return <Records summary={`Compare all ${kv_30b.arms.length} runs, with and without caching`}
      title={`${kv_30b.model} on ${kv_30b.gpu}. TTFT is median time to first token.`}
      columns={['Configuration', 'Queries', 'Accuracy', 'TTFT (s)', 'Turns/min', '$/1k correct', 'Cached']}
      rows={kv_30b.arms.map(a => [a.id, a.n, pct(a.acc), a.ttft_p50, a.turns_per_min, a.usd_per_1k, pct(a.cached_frac)])} />
  }
  if (id.startsWith('arc-')) {
    const arc = data as ArcJson
    if (id === 'arc-math500-levels') return <Records title="Accuracy and changes by problem difficulty"
      columns={['Level', 'Count', 'Base', 'Arm C', 'Cutoff', 'Gains', 'Regressions', 'Mean tokens']}
      rows={arc.level_breakdown.map(l => [l.level, l.n, l.base_acc == null ? null : pct(l.base_acc), pct(l.acc), pct(l.cut_rate), l.fail_to_pass, l.pass_to_fail, l.avg_tokens])} />
    return <Records title="Paired results. Token counts are shown separately for each answer."
      columns={['Problem', 'Base', 'Arm C', 'Base tokens', 'Arm C tokens', 'Gold', 'Prediction']}
      rows={id === 'arc-run-replay'
        ? (arc.paired_traces ?? []).map(r => [r.uid, verdict(r.base_ok), verdict(r.arm_c_ok), r.base_tokens, r.arm_c_tokens, r.gold, r.pred])
        : (arc.problems_400 ?? []).map(r => [r.uid, verdict(r.b_ok), verdict(r.c_ok), r.b_tok, r.c_tok, r.gold, r.pred])} />
  }
  if (id === 'holdout-broker-waterfall') return <Records title="Broker decisions and task outcomes"
    columns={['Task', 'Run', 'Repository', 'Tools', 'Admitted', 'Solved']}
    rows={((data as HoldoutJson).trajectories ?? []).map(t => [t.id, t.run, t.repo, t.tools, t.adm ? 'Yes' : 'No', t.resolved ? 'Yes' : 'No'])} />
  if (id === 'temporal-grid-safety') {
    const model = (data as TemporalJson).models.find(m => m.key === mode)
    if (!model) return null
    const arms = Object.keys(model.means)
    return <Records title={`${model.label} by seed and step`} columns={['Seed', 'Step', ...arms.map(a => a.replaceAll('_', ' '))]}
      rows={model.seeds.flatMap(s => model.grid.map((t, i) => [s.seed, t, ...arms.map(a => s.arms[a][i])]))} />
  }
  if (id === 'theseus-coverage-v39') return <Records title="Adaptation coverage by model and seed"
    columns={['Model', 'Prompts', 'Seed', 'nRMSE', 'Cosine', 'Result']}
    rows={(data as TheseusJson).coverage_arms.flatMap(a => a.cases.map(c => [c.model, a.n_prompts, c.seed, c.nrmse, c.cos, verdict(c.passed)]))} />
  if (id === 'sacred-geography-kailas') {
    const k = data as KailasJson
    const episodes = mode === 'cross' ? k.cross_tradition_episodes : mode === 'indigenous' ? k.indigenous_episodes : k.thubron_episodes
    return <Records title="Coded episodes in corpus order" columns={['Episode', 'Tradition', 'Stage', 'Clock', 'r', 'Aligned', 'Decoupled', 'SHA-1 prefix']}
      rows={(episodes ?? []).map(e => [e.ep, e.trad, e.stage, e.clock, e.r, e.aligned, e.decoupled, e.sha1])} />
  }
  if (id === 'caduceus') return <Records title="Pass counts by skill" columns={['Skill', 'Units', 'Control', 'Random', 'Treatment']}
    rows={Object.entries((data as CaduceusJson).exp003?.per_skill ?? {}).map(([name, r]) => [name, r.units, r.control_pass, r.random_pass, r.treatment_pass])} />
  if (id === 'cl7b-continual-memory') return <Records title="Continual memory by training condition"
    columns={['Condition', 'Facts', 'Oldest', 'Wiki NLL', 'Real cap', 'Arithmetic', 'Unlearn (other)', 'Unlearn (drop)']}
    rows={(data as {cl7b_arms: Cl7bArm[]}).cl7b_arms.map(a => [a.label, a.fact_acc, a.oldest_acc, a.wiki_nll, a.real_cap, a.arith, a.unlearn_other, a.unlearn_drop])} />
  if (id === 'aligned-holistic-continual-learning') return <Records title="Synthetic targets and controls"
    columns={['Target', 'R²', 'Sign agreement', 'Shuffled R²', 'Retention R²']}
    rows={(data as AhclJson).targets.map(t => [t.id, t.r2, t.sign_agreement, t.shuffled_r2, t.retention_guard_r2])} />
  if (id === 'formasec') return <Records title="Recorded verification gates" columns={['Gate', 'Tested', 'Unsafe', 'Status', 'Notes']}
    rows={(data as FormasecJson).gates.map(g => [g.label, g.tested, g.unsafe, g.status, g.note])} />
  if (['security-alignment-os', 'hyperintel', 'composed-zk-benchmark-os'].includes(id)) {
    const suite = data as ReplaySuiteJson
    return <>
      <Records summary={`Read module test counts (${suite.modules.length} modules)`}
        title={`Module test counts (${suite.modules.length} modules; matched fragments: ${suite.highlight_terms.join(', ')})`}
        columns={['Module', 'Total', 'Highlighted', 'Examples']}
        rows={suite.modules.map(m => [m.module, m.total, m.highlighted, m.samples.join(', ') || 'None listed'])} />
      {suite.fixtures && <Records summary={`Read fixture SHA-256 digests (${suite.fixtures.length} versions)`}
        title={`Fixture SHA-256 digests (${suite.fixtures.length} versions)`} columns={['Version', 'Bytes', 'SHA-256']}
        rows={suite.fixtures.map(f => [f.version, f.bytes, f.sha256])} />}
    </>
  }
  if (id === 'a2a-frontier' && mode === 'overview') {
    const a2a = data as {
      tasks?: number
      channels: { arm: string; accuracy_pct: number; mean_payload_bytes: number; mean_wall_ms: number; custody_tier?: string; monitorability?: string }[]
      probe?: { arm: string; accuracy_pct: number; mean_payload_bytes: number; mean_wall_ms: number; custody_tier?: string; monitorability?: string }
    }
    const labelOf = (arm: string) =>
      arm === 'playbox_dense_hybrid' ? 'Playbox dense hybrid' : arm === 'english' ? 'English' : arm === 'neuralese_kv_inject' ? 'Direct KV' : 'Wire probe (separate)'
    const rows = [
      ...a2a.channels.map(c => [labelOf(c.arm), `${c.accuracy_pct.toFixed(2)}%`, Math.round(c.mean_payload_bytes).toLocaleString('en-US'), c.mean_wall_ms.toFixed(2), c.custody_tier ?? 'None', c.monitorability ?? '—']),
      ...(a2a.probe ? [[labelOf(a2a.probe.arm), `${a2a.probe.accuracy_pct.toFixed(1)}% *`, Math.round(a2a.probe.mean_payload_bytes).toLocaleString('en-US'), a2a.probe.mean_wall_ms.toFixed(2), a2a.probe.custody_tier ?? '—', a2a.probe.monitorability ?? '—']] : []),
    ]
    return <details className="measurements"><summary>Read exact measurements</summary>
      <Table title={`All ${a2a.tasks ?? 60} tasks (* wire probe is a separate classification check, not a solver)`}
        columns={['Channel', 'Accuracy', 'Payload (B)', 'Wall (ms)', 'Custody', 'Monitorability']}
        rows={rows} />
    </details>
  }
  if (id === 'wiregate' && mode === 'overview') {
    const wg = data as {
      pairs: { student: string; monitor?: string; control: boolean; n: number; refusal: { mean: number; std: number }[]; loss: { mean: number; std: number }[] }[]
    }
    const fmtPct = (e: { mean: number; std: number }) => `${(e.mean * 100).toFixed(2)}% ± ${(e.std * 100).toFixed(2)}`
    const fmtNll = (e: { mean: number; std: number }) => `${e.mean.toFixed(4)} ± ${e.std.toFixed(4)}`
    return <details className="measurements"><summary>Read exact measurements</summary>
      <Table title="3-seed mean ± SD for refusal rate and task loss (NLL)"
        columns={['Pair', 'n', 'Baseline refusal', 'WireGate refusal', 'Baseline NLL', 'WireGate NLL']}
        rows={wg.pairs.map(p => [
          `${p.control ? 'Control · ' : ''}${p.student.split('/').pop()}${p.monitor ? ` / ${p.monitor.split('/').pop()}` : ''}`,
          p.n, fmtPct(p.refusal[0]), fmtPct(p.refusal[1]), fmtNll(p.loss[0]), fmtNll(p.loss[1]),
        ])} />
    </details>
  }
  if (['agent-memory', 'a2a-frontier', 'wiregate'].includes(id)) {
    const chart = comparison(data, mode)
    return <details className="measurements"><summary>Read exact measurements</summary>
      <Table title={chart.title} columns={['Condition', ...chart.series]}
        rows={chart.rows.map(r => [r.name, ...(r.annotations ?? r.values.map(v => `${v}${chart.unit}`))])} />
    </details>
  }
  if (id === 'platos-key') return <div className="measurements"><Transfer data={data as PlatosKeyVizData} mode={mode} /></div>
  if (id.startsWith('platos-key-')) return <details className="measurements">
    <summary>Read measurements</summary>
    <Transfer data={data as PlatosKeyVizData} mode={id === 'platos-key-3axis' ? 'three-axis' : id.slice('platos-key-'.length)} />
  </details>
  if (id === 'ecdsa-autoresearch') return <Records title="Sampled leaderboard submissions. Lower scores are better."
    columns={['Step', 'Date', 'Score', 'Best so far', 'Qubits', 'Toffoli count']}
    rows={(data as EcdsaAutoresearchJson).trajectory.map(r => [r.step, r.t, r.score, r.best, r.qubits, r.toffoli])} />
  if (id === 'abzu-substrate') {
    const {red_team_asr, wire_and_pqai: wire, dual_anytime_gate_rsi: gate} = data as AbzuReceiptData
    if (mode === 'wire') return <Records title="Recorded frame overheads and signature sizes" columns={['Item', 'Bytes']}
      rows={[['Hot frame', wire.hot_frame_overhead_bytes], ['Compact frame', wire.compact_frame_overhead_bytes],
        ['ML-DSA-65', wire.ml_dsa_65_sig_bytes], ['SLH-DSA-128f', wire.slh_dsa_128f_sig_bytes]]} />
    const run = gate.flagship_1_48b_l40s_bf16
    if (mode === 'rsi' && run) return <Records title={`${run.model}, ${run.n_trajectories} trajectories`} columns={['Condition', 'Residual', 'KL drift', 'Decision']}
      rows={[['Unconstrained', run.unconstrained_orth_leak, run.unconstrained_kl_drift, run.unconstrained_verdict],
        ['Null-space', run.nullspace_orth_leak, run.nullspace_kl_drift, run.verdict]]} />
    return <Records title="Recorded comparison" columns={['System', 'Success rate (%)']}
      rows={red_team_asr.head_to_head.map(r => [r.system, r.confused_deputy_asr_pct])} />
  }
  if (id === 'holdout-benchmark') {
    const b = (data as HoldoutJson).eprocess_benchmark
    return <Records title={`Null violations in ${b.n_trials.toLocaleString('en-US')} trials`} columns={['Method', 'Violation rate']}
      rows={[['Wald', pct(b.wald_null_attack_violation_rate)], ['Hoeffding with MDL', pct(b.hoeffding_mdl_violation_rate)],
        ['Anytime e-process', pct(b.eb_eprocess_anytime_violation_rate)]]} />
  }
  if (id === 'holdout-ledger' || id === 'holdout-confirmatory-59k') {
    const {confirmatory_59200, martingale_trace} = data as HoldoutJson
    return <>
      {id === 'holdout-ledger' && <Records summary="Inspect simulated steps" title="Illustrative trajectories, separate from the confirmatory runs"
        columns={['Series', 'Step', 'Log10 e', 'Wald lower bound']}
        rows={[martingale_trace.honest_improver, martingale_trace.best_of_14_null_patch].flatMap((a, i) =>
          a.series.map(s => [i ? 'Best of 14 (null)' : 'Improver', s.t, s.log10_e, s.wald_lcb]))} />}
      <Records summary="Compare confirmatory runs" title="Confirmatory runs by proposer and gate"
        columns={['Proposer / gate', 'Runs', 'Mean overclaim', 'Mean true gain']}
        rows={(confirmatory_59200 ?? []).map(r => [`${r.proposer} / ${r.gate}`, r.n_runs, r.mean_overclaim, r.mean_d_true])} />
    </>
  }
  if (id !== 'idiolect') return null
  const evaluation = data as Evaluation
  return <div className="measurements">
    <details><summary>Read exact scores</summary>
      <Table title="Distance from reference writing" columns={['Measure', 'Sonnet 5', 'Idiolect-14B']}
        rows={comparisons(evaluation, mode).map(r => [r.name, r.value, r.rewrite])} />
    </details>
    <details><summary>Compare the two emails</summary>
      <div className="rewrite-pair">
        {evaluation.example.map(row => <div key={row.model}>
          <b>{row.model}</b>
          <p>{row.text}</p>
        </div>)}
      </div>
      <p>Both versions keep the price. What happened to “about”?</p>
      <a href="/evidence/idiolect/example.json">Source pair (JSON)</a>
    </details>
  </div>
})
