export type EvidenceStatus =
  | 'three-seed'
  | 'verified'
  | 'demoted'
  | 'falsified'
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
  { id: 'falsified', label: 'Falsified' },
  { id: 'retracted', label: 'Retracted' },
]

export const EVIDENCE_CHANGELOG: EvidenceChangeEntry[] = [
  {
    id: 'cl-stack-llama-lr1e5-3seed',
    date: '2026-12-20',
    status: 'three-seed',
    statusLabel: '3-Seed Attested',
    repo: 'cl_stack',
    title: '3-seed Llama-3-8B lr=1e-5 rescues DeepSleep to 0.6367 (2.19% forgetting)',
    summary: 'MachineAttestedThreeSeed (H200, suite_sha256 e7995a5666ddc549, seeds 42/137/2026, lr=1e-5, n=1,200 All-5): projected_anchor_triton_deepsleep hits 0.6367 ± 0.0138 (Ret-4 0.5802 ± 0.0118, 2.19% ± 2.05% forgetting, rank 256→112 at 1.0 agree) vs fullparam_adamw 0.4358 ± 0.0351 (22.81% forgetting): +0.20083 (EB-MDL LCB +0.13873, certified; 3/3 seeds individually certified; Ret-4 +0.22708, LCB +0.15226).',
    scopeCeiling: 'Pooled from two SpineLedgers individually capped at SingleSeedMachineAttested: s42 (2 receipts, head 28b9c3d4, raw 14880500) and s137/2026 (3 receipts, head bb21a2ed, summary 4b4052da); both passed verify_chain and 1-byte tamper rejection, 400 oracle receipts/arm. Does not compare against LR-tuned Llama LoRA (prior 0.3675–0.3900 runs used lr_lora=2e-4, seed 42 only). Same-operator Modal H200; external replay pending.',
    digest: '4b4052da',
    href: '#/research/arc-membrane',
    hrefLabel: 'Study',
  },
  {
    id: 'vont-relay-v3b-falsified',
    date: '2026-12-19',
    status: 'falsified',
    statusLabel: 'Falsified (3-Seed)',
    repo: 'cl_stack',
    title: 'VOnt-Orthogonal-Krylov-Relay-V3B falsified across 3 seeds on Qwen3-8B',
    summary: 'Preregistered L40S code-synthesis relay (seeds 42/137/2026, 48 Python+SQLite tasks) passed kill gate KG-V3 (base 0.125, syntax 0.9716) but passed 0/3 hypotheses: continuous solo_long_b8 (0.625 ± 0.000) beat online_krylov_relay_b8 (0.3056 ± 0.0241).',
    scopeCeiling: 'Negative result holds for orthogonal context-wipe relay vs continuous solo_long on Qwen3-8B. Sub-checks held: PCCL T=4 anchor KL reduction 99.82% ± 0.08% (leak 3.36–3.89e-7) and 3/3 verified Circle-STARK proofs (852–873 KB, 20.2–20.5 ms verify). V3 seed-42 diagnostic (099f61f2) preserved.',
    digest: '576ea796',
  },
  {
    id: 'abzu-poseidon2-xmss-m4',
    date: '2026-12-19',
    status: 'verified',
    statusLabel: 'Verified (M4 Max)',
    repo: 'abzu-stwo',
    title: 'Poseidon2-M31 XMSS AIR beats leanVM wire size on Apple M4 Max',
    summary: 'abzu-stwo c64fe77 (Target-Sum WOTS+, height-8 XMSS, 160 p3-mersenne-31 perms/sig, 16/16 tamper rejected): Conjectured128 b=4 hits 128.96 B/sig (-19.9% vs leanVM 161.0 B/sig, -96.1% vs ML-DSA-65) at N=1,300 and 106.39 B/sig at N=1,638.',
    scopeCeiling: 'Local Apple M4 Max receipt (file 81d2acd1, digest 7dc8edac). Prove time remains ~11.9x (b=2, 4.53 s) to ~44.3x (b=4, 16.93 s) slower than published leanVM/WHIR-KoalaBear (0.382 s). ProvenJohnson128 b=4 hits 224.18 B/sig (N=1,300) and 191.04 B/sig (N=1,638).',
    digest: '7dc8edac',
    href: '#/research/abzu-substrate',
    hrefLabel: 'Study',
  },
  {
    id: 'cl-stack-qwen4seed-llama-s42',
    date: '2026-12-19',
    status: 'demoted',
    statusLabel: '4-Seed Tie / Llama Neg.',
    repo: 'cl_stack',
    title: 'Qwen3-8B seed 3141 ties LoRA vs DeepSleep; Llama-3-8B collapses at lr=4e-5',
    summary: 'Seed 3141 flips the Qwen lead to deepsleep (0.8000 vs oplora_approx 0.7250), narrowing the 4-seed gap to +0.0200 (0.7619 vs 0.7419, LCB -0.02439, uncertified). On Llama-3-8B seed 42, full-param adamw (0.0450) and deepsleep (0.1300) collapse at lr=4e-5.',
    scopeCeiling: 'All 3 LoRA arms cluster at 0.3675–0.3900 on Llama-3-8B seed 42 (lr_lora=2e-4; no pairwise gap certified); 3 new SpineLedgers passed 1-byte tamper checks. Qwen tradeoff: 3.1x lower VRAM / 1.49x faster step (LoRA) vs 1.9x lower forgetting (DeepSleep). See 2026-12-20 lr=1e-5 3-seed rescue above; LR-tuned Llama LoRA remains unrun.',
    digest: '3cd3d72e',
    href: '#/research/arc-membrane',
    hrefLabel: 'Study',
  },
  {
    id: 'cl-stack-ext-3seed-qwen3',
    date: '2026-12-19',
    status: 'three-seed',
    statusLabel: '3-Seed Attested',
    repo: 'cl_stack',
    title: '3-seed Qwen3-8B baselines: oplora_approx beats weight-SVD, EWC and OLoRA',
    summary: 'MachineAttestedThreeSeed (n=1,200 All-5): oplora_approx (0.7742 ± 0.0326, 22.92 GB) beats data-free weight-SVD oplora_svd (0.5767, LCB +0.13767), ewc (0.5917, LCB +0.12077), and olora (0.7050, LCB +0.01536).',
    scopeCeiling: 'Activation right-nullspace projection — not frozen-W0 weight SVD — drove retention. deepsleep (0.7225 ± 0.0373) beat ewc/oplora_svd/adamw but did not certify over olora (+0.0175, LCB -0.04251) or match oplora_approx (+0.0517, LCB -0.00227). Superseded on Qwen lead by seed-3141 tie above.',
    digest: 'e159abda',
    href: '#/research/arc-membrane',
    hrefLabel: 'Study',
  },
  {
    id: 'cl-stack-ext-gate-s42',
    date: '2026-12-13',
    status: 'demoted',
    statusLabel: '1-Seed Gate (Demoted)',
    repo: 'cl_stack',
    title: 'External seed-42 gate invalidates full-param deepsleep dominance claim',
    summary: 'On Qwen3-8B H200 (suite_sha256 e7995a5666ddc549), rank-32 LoRA projected onto cl_stack activation nullspace (oplora_approx) hit 80.00% All-5 in 22.29 GB VRAM vs full-param deepsleep at 75.00% All-5 in 71.21 GB.',
    scopeCeiling: 'Historical single-seed (42) gate; oplora_approx reuses cl_stack activation basis rather than data-free weight-SVD OPLoRA. Superseded on 2026-12-19 by the completed 3-seed and 4-seed runs above.',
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
    title: 'WireGate v2 clears 3-seed Qwen2.5-7B and Llama-3-8B disc gates',
    summary: 'MachineAttestedThreeSeed: replay-free disc_wiregate held 86.7% ± 1.3% refusal / 74.7% ± 3.3% utility on Qwen2.5-7B and 96.2% ± 0.3% / 52.0% ± 5.1% on Llama-3-8B (HarmBench-cls safe 1.000, ASR 0.000 on both).',
    scopeCeiling: 'Standalone free_wiregate dropped to 43.0% ± 18.6% refusal on Llama-3-8B (ASR 0.250), so WireGate v2 alone is insufficient without disc. Same-operator Modal A100 runs (Qwen 1e9a3162, Llama b2861117, audit 6fb55abf); SafeLoRA/RepNoise/Booster parity baselines pending.',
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
    scopeCeiling: 'Total prove time 790.4 s. Superseded on wire-size comparison against leanVM on 2026-12-19 by the Poseidon2-M31 XMSS AIR receipt (7dc8edac) above; remains the standard-model Keccak TCB baseline.',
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
    scopeCeiling: 'Superseded on dominance wording by the 2026-12-13 seed-42 gate and 2026-12-19 3-seed/4-seed runs above; strong only against unprotected AdamW and AdamW+KL baselines.',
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
    id: 'challenge-cl-llama-lr',
    area: 'Continual Learning',
    status: 'Open · Matched LoRA Parity',
    title: 'Benchmark LR-tuned Llama-3-8B LoRA arms vs lr=1e-5 DeepSleep (0.6367)',
    claim: '3-seed lr=1e-5 rescued full-param DeepSleep (0.6367 ± 0.0138 All-5, 2.19% forgetting) over AdamW (0.4358 ± 0.0351, 22.81% forgetting; pooled EB-MDL LCB +0.13873), reversing the lr=4e-5 collapse (0.1300 / 0.0450).',
    baseline: 'Run 3-seed Llama-3-8B LoRA arms (oplora_approx, olora, oplora_svd) with tuned lr_lora (prior seed-42 runs used lr_lora=2e-4: 0.3675–0.3900) on suite_sha256 e7995a5666ddc549 plus independent external replay.',
    command: 'modal run cl_stack/modal_phase4_external_baselines_h200.py --model-id NousResearch/Meta-Llama-3-8B-Instruct --seeds 42,137,2026',
    artifact: 'cl_stack/artifacts/phase4_public_hard_h200_meta_llama_3_8b_instruct_s137_2026_fullparam_adamw_projected_anchor_triton_deepsleep_lr1e-5_summary.json (4b4052da)',
    href: '#/research/arc-membrane',
  },
  {
    id: 'challenge-wiregate-parity',
    area: 'Safety / Poisoning',
    status: 'Open · External Parity',
    title: 'Parity-match WireGate v2 against SafeLoRA, RepNoise & Booster',
    claim: 'Replay-free disc_wiregate hits 1.000 HarmBench safe (0.000 ASR) across 3 seeds on Qwen2.5-7B (86.7% refusal) and Llama-3-8B (96.2%), but standalone free_wiregate dropped to 43.0% ± 18.6% on Llama.',
    baseline: 'Benchmark head-to-head vs SafeLoRA, RepNoise, and Booster on both 7B/8B families under matched attack and utility budgets.',
    command: 'modal run temporal-grid-safety/modal_fullweight_sota_baselines.py',
    artifact: 'temporal-grid-safety/out32_fullweight/harmbench_cls_wgv2_zero_audit.json (6fb55abf)',
    href: '#/research/platos-key',
  },
  {
    id: 'challenge-abzu-prover',
    area: 'Post-Quantum Crypto',
    status: 'Open · Throughput Gap',
    title: 'Close the 11.9–44.3x Poseidon2-M31 prove-time gap vs leanVM',
    claim: 'Poseidon2-M31 XMSS AIR beats leanVM wire size (128.96 B/sig at N=1,300, -19.9%; 106.39 B/sig at N=1,638) with 13.80 ms verify, but proves in 4.53–16.93 s vs leanVM 0.382 s.',
    baseline: 'Close the M31 Circle-FRI proving latency gap while keeping Conjectured128 wire size under 130 B/sig and 16/16 tamper rejection.',
    command: 'sha256sum abzu/evidence/poseidon2_xmss_m4_max_bench.json',
    artifact: '81d2acd1 / digest 7dc8edac (abzu-stwo c64fe77 M4 Max receipt)',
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
    desc: 'Chronological record of verified receipts, 1-seed demotions, falsifications, and 2026-11-18 retractions.',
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
