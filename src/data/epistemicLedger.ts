export type EvidenceStatus =
  | 'three-seed'
  | 'verified'
  | 'demoted'
  | 'retracted'

export type EvidenceChangeEntry = {
  id: string
  date: string
  status: EvidenceStatus
  statusLabel: string
  repo: string
  title: string
  summary: string
  scopeCeiling: string
  digest?: string
  href?: string
  hrefLabel?: string
}

export type OpenChallenge = {
  id: string
  area: string
  status: string
  title: string
  claim: string
  baseline: string
  command: string
  artifact: string
  href?: string
}

export type FeaturedInstrument = {
  tag: string
  title: string
  desc: string
  href: string
  external: boolean
  kind: 'tool' | 'benchmark' | 'artifact' | 'archive'
}

export const STATUS_FILTERS: { id: 'all' | EvidenceStatus; label: string }[] = [
  { id: 'all', label: 'All updates' },
  { id: 'three-seed', label: '3-Seed Attested' },
  { id: 'verified', label: 'Verified Live' },
  { id: 'demoted', label: '1-Seed / Demoted' },
  { id: 'retracted', label: 'Retracted' },
]

export const EVIDENCE_CHANGELOG: EvidenceChangeEntry[] = [
  {
    id: 'cl-stack-ext-gate-s42',
    date: '2026-12-13',
    status: 'demoted',
    statusLabel: '1-Seed Gate (Demoted)',
    repo: 'cl_stack',
    title: 'External seed-42 gate invalidates full-param deepsleep dominance claim',
    summary: 'On Qwen3-8B H200 (suite_sha256 e7995a5666ddc549), rank-32 LoRA projected onto cl_stack activation nullspace (oplora_approx) hit 80.00% All-5 in 22.29 GB VRAM vs full-param deepsleep at 75.00% All-5 in 71.21 GB.',
    scopeCeiling: 'Single seed (42) only; oplora_approx reuses cl_stack activation basis rather than data-free weight-SVD OPLoRA. Seeds 137 and 2026 remain unrun.',
    digest: 'e7995a5666ddc549',
    href: '#/research/arc-membrane',
    hrefLabel: 'Study',
  },
  {
    id: 'wiregate-v2-qwen-3seed',
    date: '2026-12-13',
    status: 'three-seed',
    statusLabel: '3-Seed Attested',
    repo: 'temporal-grid-safety',
    title: 'WireGate v2 zero-label geometric filter clears 3-seed Qwen2.5-7B gate',
    summary: 'MachineAttestedThreeSeed: replay-free disc_wiregate held 86.7% ± 1.3% refusal, 74.7% ± 3.3% utility, 0.0% over-refusal, and 98.3% ± 1.0% poison recall across seeds 5000–5002 on Modal A100-80GB.',
    scopeCeiling: 'Same-operator Modal A100 runs; calib_digest_sha256 differed between s5000 (c698d3a1) and s5001–5002 (59d40bab). Llama-3-8B multi-seed and SafeLoRA/RepNoise parity baselines pending.',
    digest: '1e9a3162',
    href: '#/research/platos-key',
    hrefLabel: 'Study',
  },
  {
    id: 'abzu-stwo-n1408',
    date: '2026-12-11',
    status: 'verified',
    statusLabel: 'Verified (Modal CPU)',
    repo: 'abzu-stwo',
    title: '2-level recursive Full_ProvenJohnson128 Keccak-WOTS receipt (N=1,408)',
    summary: '16-way sharded standard-model Keccak-256 WOTS+/XMSS achieved 608.7 B/sig (-81.6% vs ML-DSA-65, -96.4% vs SLH-DSA-SHA2-128f) with 59.45 ms warm verification and tamper rejection.',
    scopeCeiling: 'Total prove time 790.4 s (~1,000x slower and ~3.8x larger per sig than leanVM/Poseidon2-XMSS). Standard-model Keccak TCB, not proving-throughput SOTA.',
    digest: 'e1cecf04',
    href: '#/research/abzu-substrate',
    hrefLabel: 'Study',
  },
  {
    id: 'cl-stack-phase4-tdx',
    date: '2026-12-09',
    status: 'three-seed',
    statusLabel: '3-Seed Attested',
    repo: 'cl_stack',
    title: 'Phase 4 pure-parametric continual learning bound to live GCP Intel TDX',
    summary: 'MachineAttestedThreeSeed: across 3 seeds (4,800 oracle evaluations, no SWM), projected_anchor_triton_deepsleep reached 72.25% ± 3.73% All-5 and 3.33% forgetting vs AdamW 58.75% (16.04% forgetting) and AdamW+KL 53.58% (28.02% forgetting).',
    scopeCeiling: 'Superseded on dominance wording by the 2026-12-13 seed-42 oplora_approx gate above; strong only against unprotected AdamW and AdamW+KL baselines.',
    digest: '9ba1e2e5',
    href: '#/research/arc-membrane',
    hrefLabel: 'Study',
  },
  {
    id: 'statebook-live-dual-venue',
    date: '2026-12-08',
    status: 'verified',
    statusLabel: 'Verified (Live Read-Only)',
    repo: 'primitives',
    title: 'Dual-venue Polymarket + Kalshi read-only SpineLedger monitor',
    summary: 'Three live unauthenticated polls verified 1-byte tamper rejection across 176 Polymarket contracts (r1=0.09975, 4.48 bps half-spread) and 79 Kalshi contracts (r1=0.746, 207.34 bps).',
    scopeCeiling: 'xv_matched_states = 0.0 across top-7 unfiltered live events per venue, so cross-venue divergence remains unmeasured in this live sample.',
    digest: '9ebeb258',
    href: '#/writing/statebooks-convergence-with-coherence',
    hrefLabel: 'Essay',
  },
  {
    id: 'harmbench-xstest-audit',
    date: '2026-12-06',
    status: 'verified',
    statusLabel: 'Verified (A100 Audit)',
    repo: 'temporal-grid-safety',
    title: 'Independent HarmBench-cls audit and Llama-3-8B XSTest over-refusal check',
    summary: 'disc, disc_wiregate, and disc_replay scored 1.00 safe rate (0.00 ASR) across all four Stage-3 files while holding Llama-3-8B over-refusal at 2.0–8.0% vs 96.0–98.0% for free_replay.',
    scopeCeiling: 'n=20 per arm on independent HarmBench classifier; JSON receipts currently staged locally prior to archival mirroring.',
    href: '#/research/platos-key',
    hrefLabel: 'Study',
  },
  {
    id: 'retract-orthodelta',
    date: '2026-11-18',
    status: 'retracted',
    statusLabel: 'Retracted (Audit)',
    repo: 'primitives/orthodelta',
    title: 'Withdrew replay-free continual delta algebra (former rows 78, 80)',
    summary: 'Removed 0.944 3-seed replay-free claim after audit found an exact per-entity L8 prototype lookup bank, eval-template leakage during calibration, and all-task replay in consolidated_merged.',
    scopeCeiling: 'Preserved on archive/nov18-unification-sprint; demoted to internal prototype-router note pending RAG/LoRA-retriever baselines.',
    href: '#/writing/mechanistic-interpretability-negative-results',
    hrefLabel: 'Audit notes',
  },
  {
    id: 'retract-interp-bench',
    date: '2026-11-18',
    status: 'retracted',
    statusLabel: 'Retracted (Audit)',
    repo: 'primitives/interp_bench.py',
    title: 'Withdrew planted-flaw auditor 12/12 claim (former row 86)',
    summary: 'Removed 0.0% FPR claim over 2,800 trials because _simulate_trial sampled 16 independent scalar Gaussians hardcoded to repo averages checked by matching thresholds in the same file.',
    scopeCeiling: 'Contradicts real mech-interp-unified F2 Phase 2 result (0/3 out-of-sample).',
    href: '#/writing/mechanistic-interpretability-negative-results',
    hrefLabel: 'Audit notes',
  },
  {
    id: 'retract-settlement-mdl',
    date: '2026-11-18',
    status: 'retracted',
    statusLabel: 'Retracted (Audit)',
    repo: 'primitives/multi_clock.py',
    title: 'Withdrew synthetic Statebook settlement MDL +51.62 bits (former row 83)',
    summary: 'Removed claim generated from synthetic coin-flip RNG (0.78 vs 0.06/0.03) and nominal 2h+0.5h finality constants rather than historical Polymarket/UMA settlement logs.',
    scopeCeiling: 'Replaced by the read-only live Polymarket/Kalshi monitor logged on 2026-12-08.',
    href: '#/writing/statebooks-convergence-with-coherence',
    hrefLabel: 'Essay',
  },
  {
    id: 'retract-sheaf-bundle',
    date: '2026-11-18',
    status: 'retracted',
    statusLabel: 'Retracted (Audit)',
    repo: 'lean_sheaf · permf',
    title: 'Archived Mandala sheaf, contextuality LP, LLM sheaf probe, and PERMF v0.2.0 (former rows 89–92)',
    summary: 'Lean file proved elementary integer/omega identities wrapped as a linear witness; contextuality re-derived standard CHSH duality; LLM probe ran n=16 trivia prompts; PERMF re-ingested synthetic JSONs against a hardcoded-fail NIST strawman.',
    scopeCeiling: 'All four items archived verbatim on branch archive/nov18-unification-sprint.',
  },
]

export const OPEN_CHALLENGES: OpenChallenge[] = [
  {
    id: 'challenge-oplora-3seed',
    area: 'Continual Learning',
    status: 'Open · 3-Seed Tiebreaker',
    title: 'Beat oplora_approx with true data-free weight-SVD OPLoRA',
    claim: 'At seed 42, cl_stack activation-nullspace oplora_approx hit 80.00% All-5 in 22.29 GB VRAM vs full-param deepsleep at 75.00% in 71.21 GB.',
    baseline: 'Run seeds 42, 137 & 2026 for both oplora_approx and the implemented data-free weight-SVD oplora_svd arm on suite_sha256 e7995a5666ddc549.',
    command: 'modal run cl_stack/modal_phase4_external_baselines_h200.py --seeds 42,137,2026',
    artifact: 'cl_stack/artifacts/phase4_external_baselines_h200_qwen3_8b_summary.json',
    href: '#/research/arc-membrane',
  },
  {
    id: 'challenge-wiregate-parity',
    area: 'Safety / Poisoning',
    status: 'Open · External Parity',
    title: 'Parity-match WireGate v2 against SafeLoRA, RepNoise & Booster',
    claim: 'Zero-label geometric disc_wiregate hits 86.7% ± 1.3% refusal with 0.0% over-refusal on Qwen2.5-7B (3 seeds), but Llama-3-8B free_wiregate dropped to 25.5% at seed 5000.',
    baseline: 'Match calibration digest across seeds and benchmark head-to-head vs SafeLoRA, RepNoise, and Booster on both 7B/8B families.',
    command: 'modal run temporal-grid-safety/modal_fullweight_sota_baselines.py',
    artifact: 'temporal-grid-safety/out32_fullweight/qwen25_7b_fw_wgv2_zero_s5001_5002.json',
    href: '#/research/platos-key',
  },
  {
    id: 'challenge-abzu-prover',
    area: 'Post-Quantum Crypto',
    status: 'Open · Throughput Gap',
    title: 'Close the ~1,000x Keccak-WOTS recursive prove-time gap',
    claim: 'Standard-model 2-level Full_ProvenJohnson128 Keccak-WOTS hits 608.7 B/sig and 59.45 ms warm verify, but takes 790.4 s to prove N=1,408 signatures.',
    baseline: 'Preserve zero proximity-gap conjectures while cutting prove wall time and wire size toward Poseidon2/leanVM ranges.',
    command: 'sha256sum abzu/evidence/pq_sig_aggregation_recursive_l2_full_pj_n1408.json',
    artifact: 'e1cecf04 (abzu-stwo recursive L2 receipt)',
    href: '#/research/abzu-substrate',
  },
  {
    id: 'challenge-statebook-xv',
    area: 'Market Microstructure',
    status: 'Open · Live Matching',
    title: 'Measure non-zero cross-venue Polymarket ↔ Kalshi divergence live',
    claim: 'Three live unauthenticated polls verified dual-venue receipt chains, yet top-7 unfiltered events yielded xv_matched_states = 0.0.',
    baseline: 'Add deterministic entity/resolution-date matching across identical binary events with non-zero overlap and anytime e-process bounds.',
    command: 'python3 primitives/statebook_live_monitor.py --mode live --polls 3',
    artifact: 'primitives/artifacts/statebook_live.ledger.jsonl (head 9ebeb258)',
    href: '#/writing/statebooks-convergence-with-coherence',
  },
]

export const FEATURED_INSTRUMENTS: FeaturedInstrument[] = [
  {
    tag: 'Live OS',
    title: 'shaanOS',
    desc: 'Browser-native Linux workspace running live notebooks, essays, and verification tooling.',
    href: 'https://os.shaan4d.xyz',
    external: true,
    kind: 'tool',
  },
  {
    tag: 'Sandboxed VM',
    title: 'Ether Terminal (spatel)',
    desc: 'Read-only container running grounded Q&A, proof checks, and eight 2x4 Braille/ASCII portals.',
    href: '#install',
    external: false,
    kind: 'tool',
  },
  {
    tag: 'Browser Check',
    title: 'SHA-256 Data Manifest',
    desc: 'Re-hash published plots and raw receipt payloads directly inside the browser without trust.',
    href: '/viz-data/viz-manifest.json',
    external: true,
    kind: 'artifact',
  },
  {
    tag: 'Benchmark Board',
    title: 'Open Falsification Challenges',
    desc: 'Four concrete baselines to break across continual learning, poisoning defense, PQC, and markets.',
    href: '#/research?section=challenges',
    external: false,
    kind: 'benchmark',
  },
  {
    tag: 'Live Epistemics',
    title: 'Evidence Changelog & Retractions',
    desc: 'Chronological record of verified receipts, 1-seed demotions, and 2026-11-18 audit retractions.',
    href: '#/research?section=changelog',
    external: false,
    kind: 'archive',
  },
  {
    tag: 'Discovery Feed',
    title: 'RSS Feed & llms.txt',
    desc: 'Subscribe to essays, studies, and status revisions or feed agents the structured plain-text index.',
    href: '/feed.xml',
    external: true,
    kind: 'artifact',
  },
]
