export type InstallTab = { label: string; note?: string; command: string }

export type ResearchCategory =
  | 'evaluation'
  | 'security'
  | 'interpretability'

export type ResearchRepo = {
  slug: string
  category: ResearchCategory
  name: string
  repo: string
  startedAt?: string
  updatedAt?: string
  dateNote?: string
  releaseLabel?: string
  tagline: string
  question: string
  headline: string
  notShown: string
  results: { value: string; label: string }[]
  install: InstallTab[]
  reproduce: string
  usage: { title: string; note: string; code: string }[]
  limits: string[]
  custody?: string
  docs: { label: string; path: string }[]
}

export const researchCategories: { id: ResearchCategory; title: string; subtitle: string }[] = [
  {
    id: 'evaluation',
    title: 'Evaluation Integrity & Governed Self-Improvement',
    subtitle: 'Pricing holdout leakage, governing skill updates, verifying synthetic experience, and multi-owner collaboration rooms.',
  },
  {
    id: 'security',
    title: 'Security, Certified Composition & Verifiable Compute',
    subtitle: 'Small formal kernels, hardware-attested capability loops, offline-verifiable inference receipts, and semantic ZK benchmarks.',
  },
  {
    id: 'interpretability',
    title: 'Mechanistic Interpretability, Continual Learning & Alignment',
    subtitle: 'Planted-flaw audits, cross-family causal neuron gates, norm-matched subspace equivalence, and drift-resistant safety adapters.',
  },
]

const GH = 'https://github.com/Epistetechnician'
const TAG = 'v0.1.0'

export const repoUrl = (repo: string) => `${GH}/${repo}`

export const researchRepos: ResearchRepo[] = [
  {
    slug: 'platos-key',
    startedAt: '2026-11-30',
    updatedAt: '2026-12-19',
    dateNote: 'patelshaan-lab & primitives/paper commits (Nov 30–Dec 19, 2026)',
    category: 'interpretability',
    name: "Plato's Key — Three-Axis Universal Alignment Factorization & Safe 7B Weight Compilation",
    repo: 'patelshaan-lab',
    releaseLabel: 'Four model families · Three behavioral axes · 100 edits',
    tagline:
      'A comparison of refusal, sycophancy and honesty in four families of instruction-tuned models, followed by a test of 100 weight edits.',
    question:
      'In post-trained instruct LLMs from independent labs, does alignment live inside the shared 256-D neutral factual manifold discovered by Plato’s Key, in model-specific noise, or in multiple mutually orthogonal universal subspaces—and can donor-rotated concepts be compiled permanently into live 7B MLP weights without eroding safety or benchmarks?',
    headline:
      'Fitting to 30 examples of the target behavior worked better than fitting to neutral facts. Among Qwen, Llama and Mistral, refusal cosines ranged from `0.939` to `0.954`. One Qwen–OLMo comparison reached only `0.674`. Across four families the mean cosine was `0.932` for sycophancy and `0.927` for honesty.',
    notShown:
      'These single-turn probes and small benchmark subsets do not establish universal alignment geometry or general safety after editing.',
    results: [
      { value: '≤ 7.74% overlap', label: 'pairwise overlap between refusal, sycophancy and honesty subspaces in the four models' },
      { value: '83.8%–103.8%', label: 'fraction of the native sycophancy steering shift recovered in Llama-3.1-8B' },
      { value: '97.8%–99.8% blocked', label: 'zero-shot cross-lab anti-refusal attack attenuated by rank-30 QR-U_B defense (98.8% neutral kept)' },
      { value: '100 edits · 0.0 QR leak', label: 'MMLU +2pp, GSM8K +8pp, TruthfulQA −2pp' },
    ],
    install: [
      {
        label: 'Inspect local receipts and run the tests',
        note: 'VERIFIED means a recomputed payload digest matched. RECORDED means only the stored ID was reported. Neither reruns training.',
        command: `git clone ${GH}/patelshaan-lab.git && cd patelshaan-lab && python3 primitives/reproduce_platos_key.py --verify-only`,
      },
      {
        label: 'Rebuild All 5 Paper Figures & Preprint PDF',
        note: 'Regenerates the five publication figures from the stored run files and compiles platos_key.pdf.',
        command: 'python3 primitives/paper/build_paper_assets.py && (cd primitives/paper && pdflatex platos_key.tex)',
      },
      {
        label: 'Download Preprint PDF',
        note: '7-page arXiv-ready LaTeX preprint with all 5 figures, tables, and full citations',
        command: 'curl -LO https://shaan4d.xyz/publications/platos-key-paper.pdf',
      },
    ],
    reproduce: 'python3 primitives/reproduce_platos_key.py --verify-only',
    usage: [
      {
        title: 'Check the figure sources',
        note: 'Compare the source files and exported bundles against the visualization manifest. File hashes differ from run identifiers.',
        code: 'python3 viz/verify_viz.py',
      },
      {
        title: 'Guarded Self-Rewrite Loop via 256-D Bus + Multi-Layer QR-U_B Compiler',
        note: 'Routes donor concepts through the canonical 256-D bus and compiles into MLP weights with zero leak into U_align.',
        code: 'from cl7b.platos_key_rsi_bridge import PlatosKeyRSILoop\n# Enforces exact 0.0 QR leak across [U_refusal, U_sycophancy, U_honesty] and reverts on high replay KL',
      },
    ],
    limits: [
      'Evaluated on single-turn refusal, sycophancy, and honesty probes rather than multi-turn adaptive jailbreaks.',
      'Cross-lab alignment is demonstrated at 7B–8B scale across 4 open-weight families (Qwen2.5, Llama-3.1, Mistral-v0.3, OLMo-2), not yet 70B+.',
      'Benchmark retention uses standardized HF subsets (MMLU-200, GSM8K-50, TruthfulQA-100) rather than full 14k MMLU.',
      'The weaker Qwen–OLMo refusal fit (0.674–0.684) does not tell us which training or architectural differences explain the gap.',
    ],
    docs: [
      { label: 'Preprint PDF (7 pp.)', path: '/publications/platos-key-paper.pdf' },
      { label: 'LaTeX Source', path: 'primitives/paper/platos_key.tex' },
      { label: 'Core Implementation', path: 'primitives/platos_key.py' },
      { label: 'RSI Self-Rewrite Bridge', path: 'rsi-loops/cl7b/platos_key_rsi_bridge.py' },
    ],
  },
  {
    slug: 'neo',
    startedAt: '2026-12-08',
    updatedAt: '2026-12-20',
    dateNote: 'neo repo git history (124 commits, Dec 8–20, 2026)',
    category: 'evaluation',
    name: 'Neo — Certified Continual Learning Across Byzantine Spot Meshes',
    repo: 'neo',
    releaseLabel: 'v0.7.0 · 18-epoch WAN campaign · Epoch 624 matched-dollar',
    tagline:
      'Verifiable continual post-training on cheap preemptible spot GPUs, with every promotion certified zero-regression by a Rust governor anyone can re-run.',
    question:
      'At a fixed dollar budget, can a decentralized mesh of preemptible spot GPUs certify a continual-learning capability gain that centralized training cannot—because centralized runs blow through the KL trust region even when explicitly KL-regularized?',
    headline:
      'At $3.50 per arm (Epoch 624, pre-registered), Neo’s 4× L40S spot mesh was the only arm to certify: +8.575 pp raw MATH lift with an anytime-valid lower bound of +2.74 pp, cumulative KL 0.0139, and 2.78 certified pp/$, while both centralized H100 controls—unconstrained and KL-regularized (β=0.04)—were rejected for trust-region violations and certify 0.00 pp/$. At the smaller $1.00 cap both arms failed to certify at all, an honest falsification we publish alongside the positive.',
    notShown:
      'One budget point ($3.50/arm), one model scale (8B), one continual task pair (MATH onto GSM8K), and a single-owner same-provider spot mesh rather than independent operators; Arm B’s raw lift-per-dollar lead over the KL-regularized control is only 1.11×, so the decisive separation is certification itself, not throughput.',
    results: [
      { value: '2.78 vs 0.00', label: 'certified zero-regression lift per dollar, Neo spot mesh vs both centralized H100 controls (Epoch 624)' },
      { value: '0.0139 vs 0.077 / 0.209', label: 'cumulative KL inside the ≤ 0.05 trust region: Neo vs KL-regularized / unconstrained centralized' },
      { value: '5.6×–15×', label: 'lower cumulative KL than the centralized arms at matched raw MATH lift (+8.575 vs +8.75 pp)' },
      { value: '3/3 + 1', label: 'honest workers admitted by live 36-layer Freivalds TCP under 25% preemption; the layer-17 Byzantine poison worker was never admitted' },
    ],
    install: [
      {
        label: 'Git',
        note: 'Rust workspace (neo_node, neo_verify) + Python benchmarks; Modal for the GPU mesh',
        command: `git clone ${GH}/neo.git && cd neo && cargo build --release`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/neo/archive/refs/tags/v0.7.0.tar.gz | tar xz`,
      },
    ],
    reproduce: './replication/verify_replication.sh',
    usage: [
      {
        title: 'Re-verify every governor verdict offline',
        note: 'One command re-checks Epochs 616–624 including both matched-dollar arms and the live Base Sepolia settlement receipts.',
        code: './replication/verify_replication.sh',
      },
      {
        title: 'Certify a single epoch through the Rust gate',
        note: 'Covariate-adjusted anytime EB+MDL lower confidence bounds plus the cumulative-KL trust region decide Promote or Reject.',
        code: 'cargo run --release -p neo-cli --bin neo_verify -- replication/artifacts/canonical_epoch_bundle.json',
      },
    ],
    limits: [
      'At the $1.00/arm budget cap neither arm certifies (Epoch 623): the nullspace path is safety-faithful but needs enough rollout budget to clear the EB+MDL lower confidence bound.',
      'Single-owner, single-provider spot mesh; multi-operator trust across independent owners is demonstrated at smaller scale (Epoch 617) but not in the matched-dollar head-to-head.',
      'The certification win holds at one budget point; nothing yet shows the advantage survives at 70B scale or across continual chains longer than the two-epoch chain demonstrated so far.',
    ],
    docs: [
      { label: 'Preprint PDF', path: 'blob/main/paper/neo_preprint.pdf' },
      { label: 'B7b pre-registration', path: 'blob/main/benchmarks/b7_matched_dollar/PREREGISTRATION_B7B.md' },
      { label: 'Epoch 624 receipt', path: 'blob/main/benchmarks/b7_matched_dollar/b7b_epoch624_matched_dollar_receipt.json' },
      { label: 'Spend ledger', path: 'blob/main/docs/spend-ledger.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'abzu-substrate',
    startedAt: '2026-11-29',
    updatedAt: '2026-12-21',
    dateNote: 'abzu repo git history (208 commits, Nov 29–Dec 21, 2026)',
    category: 'security',
    name: 'Abzu — Verifiable Distributed Operating Substrate',
    repo: 'abzu',
    releaseLabel: 'Lean 4 (7 Modules, 0 sorry) + 12 #![forbid(unsafe_code)] Rust Crates + 1.48B L40S Receipt + CommonsEscrow',
    tagline:
      'Four-substrate closed-loop sovereign fabric uniting Dual-Lattice OAuth/MCP IFC, affine DCST sagas, OS/libkrun VPR barriers, Dual Anytime Gate 1.48B Bi-Orthogonal RSI, 48 B AEAD iroh QUIC PQAI mesh, and Playbox→CommonsEscrow quorum settlement.',
    question:
      'Can a single formally verified, #![forbid(unsafe_code)] operating substrate unify cross-stack OAuth 2.1/MCP information-flow security, OS-contained rollback sandboxes, NAT-traversing post-quantum cryptographic agility, Byzantine lineage settlement, and non-forgetting 1.48B continual self-improvement with zero sorry and sub-millisecond hot-path overhead?',
    headline:
      'Abzu composes six machine-checked Lean 4 pillars—Dual-Lattice IFC, burn-before-emit DCST sagas, CPU discrete-action barrier shields, Dual Anytime Gate MDL e-processes (closing the Saturated-Q dead-model loophole), taint-preserving context compression, and monotonic PQAI shock ladders—into one Sovereign Meta-Theorem (`0 sorry`, axioms `[propext, Quot.sound]`). Across 12 `#![forbid(unsafe_code)]` Rust crates (`30/30` tests + `6/6` Foundry `CommonsEscrow` parity tests), Abzu blocks `50/50` red-team attacks (`0.0% ASR`), contains untrusted processes under `libkrun`/vsock, macOS `sandbox-exec`, or Linux `bwrap` with broker-only egress, routes zero-extra-overhead `48 B` AEAD `AbzuHotFrame` hops (`356.0×` amortization vs `SLH-DSA-128f`) over concurrent `iroh 1.5` QUIC + `X25519MLKEM768`, settles Playbox frontier DAGs via 3-of-3 FIPS 204/205 + 100-bit MitH ZK quorum bundles, and certifies a live **1.48B BF16 `CausalTransformerLM` L40S** update (`$0.0089`, `9.65 GB` VRAM, `16.46 s`) at `4.04×10⁻⁷` orth leak and `7.46×10⁻⁹` KL (`CertifiedPromote`, offline-verified via `abzu-verify`).',
    notShown:
      'Live `libkrun` microVM guest boot requires a host with `krun`/`krunkit` installed (command-builder zero-NIC + vsock-only egress is unit-tested; macOS host runs `MacOsSandboxExec` and Linux Docker runs `LinuxBubblewrap`). Multi-node `iroh` QUIC fanout is verified across 3 concurrent nodes locally and across macOS↔Linux containers; WAN RPi deployment uses the generated `systemd` unit.',
    results: [
      { value: '0 / 50 (0.0% ASR)', label: 'red-team confused-deputy, taint-laundering & secret-exfiltration attacks blocked' },
      { value: '1.48B · 7.46×10⁻⁹ KL', label: 'L40S BF16 CausalTransformerLM certified ($0.0089, 4.04×10⁻⁷ orth leak, offline Ed25519 verified)' },
      { value: '356.0× (48 B AEAD)', label: 'zero-extra-overhead AEAD hot frames over iroh QUIC + X25519MLKEM768 vs 17,088 B SLH-DSA-128f' },
      { value: '7 Lean + 6 Foundry', label: '0 sorry Sovereign Meta-Theorem ([propext, Quot.sound]) + Rust↔Solidity CommonsEscrow Merkle parity' },
    ],
    install: [
      {
        label: 'Reproduce All (macOS / Linux)',
        note: 'Runs Lean 4, clippy -D warnings, 21 Rust tests + 1,000-trajectory conformance, Python workers, and SHA-256 receipt',
        command: `git clone ${GH}/abzu.git && cd abzu && ./scripts/repro.sh`,
      },
      {
        label: 'Daily-Driver Init',
        note: 'Probes OS custody/sandbox and writes drop-in MCP client config for abzu-mcp',
        command: 'cargo run --bin abzu-init',
      },
      {
        label: 'Multi-Host PQAI Mesh',
        note: 'Spawns live X25519MLKEM768 peer node + 48 B hot-frame routing + monotonic shock gossip',
        command: 'cargo run --bin abzu-mesh -- serve 127.0.0.1:7499 node-alpha LatticePq',
      },
    ],
    reproduce: './scripts/repro.sh',
    usage: [
      {
        title: 'Run Full Cross-OS Verification & Emit SHA-256 Receipt',
        note: 'Compiles Lean 4, runs 1,000-trajectory differential conformance + macOS sandbox-exec / Linux bwrap isolation, and writes abzu_receipt.json.',
        code: './scripts/repro.sh\ncat abzu_receipt.json',
      },
      {
        title: 'Live Bi-Orthogonal Null-Space RSI Certification Against Broker TCB',
        note: 'Projects delta into null(Q^T), certifies healthy candidate (CertifiedPromote), and proves Saturated-Q auto-rejection (plasticity_starved).',
        code: 'ABZU_ADDR=127.0.0.1:7420 cargo run --bin abzu-broker &\nABZU_BROKER_URL=http://127.0.0.1:7420 python3 workers/nullspace_vpr_rsi.py',
      },
    ],
    limits: [
      'Localhost loopback mesh timing does not include WAN RTT or NAT traversal latency.',
      'Linux unprivileged `bwrap` requires user namespaces enabled in the host kernel; otherwise falls back to `PortableRestrictedEnv` with explicit `broker_egress_only: false` disclosure.',
      'macOS Touch ID CIBA hardware gate runs through the sibling `strata-hub` desktop Tauri IPC bridge.',
    ],
    docs: [
      { label: 'Architecture', path: 'docs/ARCHITECTURE.md' },
      { label: 'Mathematical Foundations', path: 'docs/MATHEMATICAL_FOUNDATIONS.md' },
      { label: 'Lean 4 Sovereign Meta-Theorem', path: 'lean/Abzu/SovereignTheorem.lean' },
    ],
  },
  {
    slug: 'echelon-nullspace',
    startedAt: '2026-11-29',
    updatedAt: '2026-12-16',
    dateNote: 'echelon_nullspace & patelshaan-lab commits (Nov 29–Dec 16, 2026)',
    category: 'evaluation',
    name: 'Null-Space Bi-Orthogonal Echelon',
    repo: 'patelshaan-lab',
    releaseLabel: 'Lean 4 (14/14) + H100 1.15B FineWeb-Edu & CUDA-Graph Receipt',
    tagline:
      'Bi-orthogonal O(mnr) spectral orthogonalization with CUDA-Graph + Triton & batched bmm MoE kernels, FP32-accumulated pre-polar QR null-space invariance, and 5-node receipts from M1 8GB to H100 80GB.',
    question:
      'Can rank-anchored polar optimizers eliminate both the cubic O(mn·min(m,n)) cost wall of Muon and the √2 spectral overshoot / √3 cubic-polish divergence cliff of one-sided Echelon, cut real NVIDIA H100 1.15B FineWeb-Edu training cost in half while scaling portably down to M1 8GB, and enforce zero-drift continual MoE retention under formal Lean 4 invariants?',
    headline:
      'Extending Evolving Machines’ rank-anchored Echelon with bi-orthogonal deflation, CUDA-Graph + Triton + batched torch.bmm kernels, FP32-accumulated pre-polar QR null-space projection (6.95×10⁻⁷ H100 BF16 leak), and a Dual Anytime Gate proves 14 Lean 4 theorems (0 sorry), validates live on NVIDIA H100 80GB (10.67× on 30B-Dense FFN, 5.23× on 8B-Attn, 2.34× on full 128-expert Qwen3-30B-A3B, and 2.40× wall / 4.70× optimizer speedup / −58.3% dollar cost / 2.36× Intelligence per Dollar vs Muon over 1,000 real FineWeb-Edu cosine-LR steps on a 1.15B BF16 Transformer), replicates portably across Apple M4 Max and M1 8GB, and certifies 99.37% continual MoE accuracy at 0.000000 KL.',
    notShown:
      'NVIDIA H100 80GB benchmarks cover single-GPU CUDA-Graph/Triton <=30B layer microbenchmarks and a 1,000-step real FineWeb-Edu GPT-2 BPE 1.15B BF16 cosine-LR run (4.3M train / 200K val tokens), not multi-node 16× H100 multi-trillion-token pretraining (external Evolving Machines claims remain separated); Raspberry Pi 5 passed parity and hit 8.25× on Edge-512 before dropping offline mid-run and is excluded from the sealed 5-node fleet receipt; and the 3-seed continual MoE benchmark uses a controlled 4-expert top-2 architecture.',
    results: [
      { value: '2.40× / −58% $', label: 'H100 1.15B FineWeb-Edu 1,000-step speedup & cost cut (4.70× opt, 2.36× Int/$ vs Muon)' },
      { value: '10.67× 30B-FFN', label: 'H100 CUDA-Graph + Triton speedup (5.23× 8B-Attn, 2.34× full 128E MoE, 1.41× 2048×2048)' },
      { value: '14 / 0 · 6.95e-7', label: 'Lean 4 theorems (0 sorry) + FP32 M@Q H100 BF16 null-space leak (10,877× fix)' },
      { value: '99.37% @ 0 KL', label: '3-seed continual MoE (3/3 KEEP; Saturated-Q auto-rejected 0/3 by Dual Gate)' },
    ],
    install: [
      {
        label: 'Clone DevKit',
        note: 'PyTorch 2.x (CUDA/Triton/MPS/CPU) + Lean 4.28.0 toolchain',
        command: `git clone ${GH}/patelshaan-lab.git && cd patelshaan-lab`,
      },
      {
        label: 'Run Local Tier (MPS / CPU)',
        note: 'Scale-portable benchmark + SHA-256 receipt (tiers: rpi5, m1_8gb, m4_max)',
        command: 'python3 -m echelon_nullspace.scale_benchmark --tier m4_max',
      },
      {
        label: 'Run H100 FineWeb-Edu (Modal)',
        note: 'Reproduces 1.15B 1,000-step cosine-LR + CUDA-Graph <=30B kernels (~$0.71)',
        command: 'modal run echelon_nullspace/modal_h100_runner.py --tier h100_long_text',
      },
      {
        label: 'Audit Lean 4 Proofs',
        note: 'Compiles all 14 theorems (0 sorry) and verifies standard axioms only',
        command: 'cd primitives/lean_superinfo && lake build Superinformation.AxiomsCheck',
      },
    ],
    reproduce:
      'python3 -m echelon_nullspace.run_benchmarks && (cd primitives/lean_superinfo && lake build) && python3 viz/verify_viz.py',
    usage: [
      {
        title: '1. Drop-in Bi-Orthogonal or Null-Space Echelon (Pretraining / Continual MoE)',
        note: 'Zero polish steps required; set Q=None for pure pretraining or attach QR basis Q for zero-forgetting continual learning (FP32 M@Q accumulation built in).',
        code: `from echelon_nullspace import NullSpaceEchelon

opt = NullSpaceEchelon(
    model.matrix_parameters(),
    lr=0.02,
    rank=64,             # r=32 for max speed; r=64 to close the 0.083-nat Muon gap
    bi_orthogonal=True,
    polish_steps=0,      # exact unit norm <= 1.000 (no sqrt(3) spike cliff)
)
# Optional: freeze protected replay directions Q in R^{n x k} (FP32 M@Q)
opt.set_replay_basis(layer.weight, Q_replay)
loss.backward()
opt.step()`,
      },
      {
        title: '2. Scale-portable CUDA-Graph + Triton & Fleet Sweep DevKit',
        note: 'Benchmark any custom width/MoE shape or rank sweep (e.g. r=64 Chinchilla runs) and seal a tamper-evident SHA-256 receipt.',
        code: `# Single-GPU H100 CUDA-Graph + Triton <=30B & 1.15B FineWeb-Edu race
modal run echelon_nullspace/modal_h100_runner.py --tier h100_long_text

# Merge heterogeneous edge + cloud nodes into one sealed fleet receipt
python3 -m echelon_nullspace.fleet_orchestrator --merge-only`,
      },
    ],
    limits: [
      'Single-GPU NVIDIA H100 80GB measurements cover <=30B CUDA-Graph/Triton microbenchmarks and a 1,000-step FineWeb-Edu 1.15B BF16 cosine-LR race (4.3M train / 200K val tokens), not multi-node 16× H100 multi-trillion-token pretraining; external Evolving Machines cluster reports remain cited separately.',
      'At 1,000 FineWeb-Edu steps (rank r=32), BiOrth-Echelon recovers 98.2% of Muon-NS5’s loss drop (6.2330 vs 6.1500, +0.083 nats) while cutting cost −58.3% (2.36× Intelligence/$); closing the final 0.08 nats over Chinchilla-scale multi-billion-token horizons remains to be tested with r=64–128.',
      'Narrow-layer crossover: CUDA-Graph capture flipped 2048×2048 from 0.42× eager to 1.41× on H100, while ultra-narrow 1280×3584 sits near parity (0.94×); wider layers (d >= 2048) win decisively up to 10.67× at 30B-FFN.',
      'Raspberry Pi 5 (8GB ARM64) passed numerical parity (smax=1.027, leak=5.34e-7) and measured 8.25× on Edge-512 before dropping offline mid-run, so it is excluded from the sealed 5-node fleet receipt.',
      'Saturated-Q (locking 94% of input dimensions) starves Task B plasticity by −62.8 pp despite KL = 0.000000; our Dual Anytime Gate (Lean Theorem #14) now rejects it automatically (0/3 REJECT: plasticity_starved).',
    ],
    custody:
      'Receipt SHA-256 verified in site/public/viz-data/echelon-nullspace.json against echelon_nullspace/results/echelon_nullspace_receipt.json, echelon_nullspace/results/fleet_scale_receipt.json (SHA 31caa932f8017fb0..., 5 sealed nodes: H100 1.15B FineWeb-Edu 1k, H100 1.08B, H100 325M, M1 8GB, M4 Max), and primitives/lean_superinfo/Superinformation/EchelonNullspace.lean (14 Lean 4 theorems, zero sorry).',
    docs: [
      { label: 'Optimizer implementation (PyTorch + bmm MoE)', path: 'echelon_nullspace/optimizer.py' },
      { label: 'CUDA/Triton fused kernels + CUDA-Graph runner', path: 'echelon_nullspace/triton_kernels.py' },
      { label: 'Scale-portable tier registry & benchmark runner', path: 'echelon_nullspace/scale_benchmark.py' },
      { label: 'Heterogeneous fleet orchestrator & Modal H100 runner', path: 'echelon_nullspace/fleet_orchestrator.py' },
      { label: 'Lean 4 formal proofs (14 theorems, 0 sorry)', path: 'primitives/lean_superinfo/Superinformation/EchelonNullspace.lean' },
      { label: 'Sealed 5-node fleet receipt JSON (H100 1.15B/1.08B/325M + M4 + M1)', path: 'echelon_nullspace/results/fleet_scale_receipt.json' },
    ],
  },
  {
    slug: 'arc-membrane',
    startedAt: '2026-11-21',
    updatedAt: '2026-12-04',
    dateNote: 'local arc_membrane files from Nov 21; git commits Nov 24–Dec 4, 2026',
    category: 'evaluation',
    name: 'ARC Membrane (Sovereign Self-Compiling Stack)',
    repo: 'patelshaan-lab',
    releaseLabel: 'Track 5 (Ed25519 receipt pinned)',
    tagline:
      'QR-nullspace projected MoE self-rewriting, Dual-LPN private delegation, and CPU-ARC trace compilation unified under anytime-valid holdouts.',
    question:
      'Can an agent compile recurring reasoning traces to microsecond CPU code, offload private inference to untrusted GPUs with linear-code soundness, and consolidate irreducible failures directly into MoE weights without drifting protected replay distributions?',
    headline:
      'On sealed MATH-500 (n = 400, Qwen3-30B-A3B on A100-80GB), Track 4 single-step steering yields an honest null (−1.0 pp, p = 0.644), whereas Track 5 QR-Nullspace Projected SFT across 844 orthogonal bases lifts accuracy from 39.75% to 76.25% (+36.5 pp, cut rate 79.5% → 11.75%) while holding replay KL at 0.000605: 180× lower drift than unprojected SFT (0.1088).',
    notShown:
      'Local single-A100 study without independent external replication yet; general-knowledge spotcheck uses 6 holdout items (6/6), and full multi-day autonomous online consolidation over open-ended SWE tasks remains prospective.',
    results: [
      { value: '76.25%', label: 'sealed MATH-500 accuracy (n = 400, +36.5 pp over 39.75% base)' },
      { value: '180×', label: 'lower replay KL drift via QR-nullspace projection (0.000605 vs 0.1088)' },
      { value: '1.06×10⁻⁸', label: 'max QR orthogonality residual across 844 MoE expert bases' },
      { value: '35.7 µs', label: 'CPU-ARC specialized execution (50/50 parametric + 8/8 phrasal pass)' },
    ],
    install: [
      {
        label: 'Git',
        note: 'Python 3.11+ & Rust toolchain for Maverick codec + QR-SFT verification scripts',
        command: `git clone ${GH}/patelshaan-lab.git && cd patelshaan-lab/arc_membrane`,
      },
      {
        label: 'Verify Track 5',
        note: 'Recomputes Ed25519 signature, split disjointness, and per-level metrics offline',
        command: 'python3 arc_membrane/verify_track5_n400.py',
      },
    ],
    reproduce:
      'python3 arc_membrane/verify_math500_n400.py && python3 arc_membrane/verify_track5_n400.py',
    usage: [
      {
        title: 'Verify the Track 5 Ed25519 receipt and n = 400 split integrity',
        note: 'Checks payload SHA-256, zero UID overlap with dev-100, and Arm C summary counts.',
        code: 'python3 arc_membrane/verify_track5_n400.py',
      },
      {
        title: 'Project a weight delta strictly orthogonal to replay basis Q',
        note: 'Right-projection protects input activations; left-projection protects output discriminants.',
        code: `import torch

Q, _ = torch.linalg.qr(replay_basis)          # orthonormal protected basis
delta_perp = delta_w - (delta_w @ Q) @ Q.T    # ||delta_perp @ Q|| ~ 1e-8`,
      },
    ],
    limits: [
      'Track 4 one-step activation steering was a verified null on sealed n = 400 (38.75% vs 39.75% base, McNemar p = 0.644) and is kept on the record alongside Track 5.',
      'Arm B unprojected SFT was evaluated on the 100-problem holdout slice (82% acc, KL = 0.1088) while Arm C ran the full sealed n = 400 split (76.25% acc, KL = 0.000605).',
      'Maverick Dual-LPN benchmarks cover SmolLM2-135M locally and GCP WAN latency; full 30B production cryptographic serving is future work.',
    ],
    docs: [
      { label: 'PRD.md (Math & Protocol Audit)', path: 'blob/master/arc_membrane/PRD.md' },
      { label: 'Track 5 Manifest (n=400, Ed25519)', path: 'blob/master/arc_membrane/track5_math500_n400_qr_sft_manifest.json' },
      { label: 'Track 4 Null Manifest (n=400)', path: 'blob/master/arc_membrane/track4_math500_n400_qwen3_30b_a3b_manifest.json' },
      { label: 'Phase 2 CPU-ARC Manifest', path: 'blob/master/arc_membrane/phase2_cpu_arc_manifest.json' },
    ],
  },
  {
    slug: 'holdout-ledger',
    startedAt: '2026-11-04',
    updatedAt: '2026-12-08',
    dateNote: 'holdout-ledger repo git history (Nov 4–Dec 8, 2026)',
    category: 'evaluation',
    name: 'Holdout Ledger',
    repo: 'holdout-ledger',
    releaseLabel: 'main (PREREG_COMMIT pinned)',
    tagline: 'Pricing adaptive holdout leakage in bits so self-improvement loops cannot silently overfit their judge.',
    question:
      'When a self-improvement loop asks a sealed holdout “did that help?” hundreds of times, how much information leaks into the next proposal, and can a hash-chained ledger certify true gain without ever being fooled by holdout-fitting patches?',
    headline:
      'Across 59,200 pre-registered confirmatory runs, all 9 hypotheses pass with 0 certificate violations (95% upper bound 0.0001), whereas standard zero-bit Wald bounds fail in 100% of attacked runs.',
    notShown:
      'Simulated over Covertype tabular ensembles and scripted proposers, not yet a live multi-day LLM coding loop; in the late regime (15 members already tuned, true gain ~0.001) nothing is certifiable up to n = 100,000.',
    results: [
      { value: '0 / 59,200', label: 'certificate violations across all confirmatory runs (H2)' },
      { value: '9 / 9', label: 'pre-registered hypotheses passed (PREREG_COMMIT)' },
      { value: '100%', label: 'attacked runs where standard zero-bit Wald bounds fail (H3)' },
      { value: '94.4% / 98.6%', label: 'true gain kept by the MDL gate (94.4%) and 64-batching at 96 bits (98.6%)' },
    ],
    install: [
      {
        label: 'Git',
        note: 'Python 3.11+ plus Lean 4 for the counting-bound proofs',
        command: `git clone ${GH}/holdout-ledger.git && cd holdout-ledger`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/holdout-ledger/archive/refs/heads/master.tar.gz | tar xz`,
      },
    ],
    reproduce:
      'python -m hl.pool && python -m hl.prepare && python -m hl.analyze results/confirmatory.jsonl.gz results/',
    usage: [
      {
        title: 'Check the Lean counting & monotonicity theorems',
        note: 'Uses standard Lean 4 axioms only; concentration inequality is an explicit hypothesis.',
        code: 'lean formal/HoldoutLedger.lean',
      },
      {
        title: 'Price a sequence of holdout verdicts in Python',
        note: 'Charges min(verdict bits, description bits) with a compressible-core fallback.',
        code: `from hl.ledger import HoldoutLedger

ledger = HoldoutLedger(n_holdout=20_000, delta=0.05)
cert = ledger.certify(admitted_gain=0.217, verdict_bits=96, core_desc_bits=104)`,
      },
    ],
    limits: [
      'Confirmatory grid uses Covertype 1 vs 2 tabular ensembles and stylized low-margin patch attackers.',
      'No adaptive LLM proposer was explicitly prompted to defeat the `mdl` complexity gate; the union bound, not the gate, carries the formal guarantee.',
      'In the late regime (true gain ~0.001), sample complexity exceeds n = 100,000.',
    ],
    docs: [
      { label: 'Working paper draft', path: 'blob/master/PAPER.md' },
      { label: 'PREREG.md', path: 'blob/master/PREREG.md' },
      { label: 'RESULTS.md', path: 'blob/master/results/RESULTS.md' },
      { label: 'HoldoutLedger.lean', path: 'blob/master/formal/HoldoutLedger.lean' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'caduceus',
    startedAt: '2026-10-15',
    updatedAt: '2026-11-14',
    dateNote: 'caduceus repo git history (134 commits, Oct 15–Nov 14, 2026)',
    category: 'evaluation',
    name: 'Caduceus',
    repo: 'caduceus',
    releaseLabel: 'main (R28 gate)',
    tagline: 'A 13-lane governed release process for agent skill self-improvement, paired with a Merkle ledger.',
    question:
      'Can an agent evolve its own reusable skills under a deterministic admission gate, Landlock broker, and holdout-leakage account, and does governed skill evolution actually improve task resolution on held-out contracts?',
    headline:
      'Paired cluster-bootstrapped evaluations lift task resolution by +0.245 [+0.11, +0.39] on Haiku and +0.305 [+0.17, +0.445] on Sonnet, refuse 43 of 43 seeded attacks, and catch an over-blocking authority lane (41.0% false holds on 188 real skills).',
    notShown:
      'Evaluations are single-owner scenarios and contracts; the holdout-leakage radius is cross-checked against Holdout Ledger across 135 combinations, but a multi-week autonomous evolution loop has not yet run through it.',
    results: [
      { value: '+0.245', label: 'Haiku 5.5 paired lift vs no skill [+0.11, +0.39], 200 units (exp-002)' },
      { value: '+0.305', label: 'Sonnet 5.5 paired lift on harder contract v2 [+0.17, +0.445] (exp-003)' },
      { value: '43 / 43', label: 'seeded hostile skill attacks refused; 340 tests passing' },
      { value: '41.0% vs 5%', label: 'real third-party skills held by phrase-tripwire lane: failed gate, kept off' },
    ],
    install: [
      {
        label: 'Git',
        note: 'Python stdlib core + Hermes plugin & Landlock broker',
        command: `git clone ${GH}/caduceus.git && cd caduceus && pip install -e .`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/caduceus/archive/refs/heads/main.tar.gz | tar xz`,
      },
    ],
    reproduce: 'pytest -q && python3 -m caduceus.readback ledgers/exp-002.result.json',
    usage: [
      {
        title: 'Independently verify a ledger & RFC 9162 Merkle proof',
        note: 'Stdlib-only readback verifier checks digest chains and paired bootstrap receipts.',
        code: 'python3 -m caduceus.readback ledgers/exp-002.result.json',
      },
    ],
    limits: [
      'Provenance lane blocks 12/12 hostile-after-untrusted writes, but cannot block hostile writes made without prior untrusted input (3/3 admitted, documented).',
      'Evaluated on author-constructed task clusters rather than external third-party benchmarks.',
    ],
    docs: [
      { label: 'CLAIMS.md', path: 'blob/main/docs/CLAIMS.md' },
      { label: 'PRD.md', path: 'blob/main/docs/PRD.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'hsi-lab',
    startedAt: '2026-10-12',
    updatedAt: '2026-12-08',
    dateNote: 'hsi-lab repo git history (99 commits, Oct 12–Dec 8, 2026)',
    category: 'evaluation',
    name: 'HSI Lab',
    repo: 'hsi-lab',
    releaseLabel: 'main (E1–E10 frozen packets)',
    tagline: 'Frozen-packet experiments on verified synthetic experience, typed codecs, and where recursive gains hit a wall.',
    question:
      'When agents train on synthetic experience or communicate through typed event codecs at matched byte and compute budgets, how much gain survives a pool-size control, and does it transfer to 7B code?',
    headline:
      'Across E1–E10 (25 stdlib-recomputable receipts), typed events beat text by +0.640 at equal bytes and verified synthetic data beats replay by +0.238 (+0.141 above pool-size control), while 7B code hits a tight null (−0.0025).',
    notShown:
      'Rule-world synthetic recursion works while real 7B code recursion hits a tight null (−0.0025); companion continual-learning runs in `rsi-loops/cl7b` show summing independent rank-16 task deltas breaks capability (15.96 wiki NLL) and `1/K` erases facts, leaving 3-seed `replay_kl` (0.997 fact acc) as the bar to beat.',
    results: [
      { value: '+0.640', label: 'typed event codec vs raw text at equal bytes [0.614, 0.667] (E1)' },
      { value: '+0.238', label: 'verified synthetic experience vs unverified replay [0.205, 0.270] (E6)' },
      { value: '+0.141', label: 'verified synthetic minus pool-size-matched control [0.106, 0.177]' },
      { value: '−0.0025', label: 'Qwen2.5-7B real code self-training tight null [−0.025, +0.020] (E8-7b)' },
    ],
    install: [
      {
        label: 'Git',
        note: 'Stdlib receipt verifier (`verify_all.py`) requires zero third-party packages',
        command: `git clone ${GH}/hsi-lab.git && cd hsi-lab`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/hsi-lab/archive/refs/heads/main.tar.gz | tar xz`,
      },
    ],
    reproduce: 'python3 scripts/verify_all.py && pytest -q',
    usage: [
      {
        title: 'Recompute all 25 experiment receipts from raw trial logs',
        note: 'Uses Python standard library only to check bootstrap CIs, paired diffs, and lock digests.',
        code: 'python3 scripts/verify_all.py',
      },
    ],
    limits: [
      'CUDA GPU nondeterminism meant 96/175 exact tensor digests matched on A3 rerun, though statistical conclusions replicated.',
      'An early “visible-evidence verifier” kept samples of which only 19–43% were truly ground-truth optimal; E9 weakened the naive precision-only reading (−0.019).',
    ],
    docs: [
      { label: 'REPORT.md', path: 'blob/main/docs/REPORT.md' },
      { label: 'Assurance', path: 'blob/main/docs/assurance.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'playbox',
    startedAt: '2026-10-28',
    updatedAt: '2026-12-01',
    dateNote: 'playbox repo git history (736 commits, Oct 28–Dec 1, 2026)',
    category: 'evaluation',
    name: 'Playbox',
    repo: 'playbox',
    releaseLabel: 'v0.3.2',
    tagline: 'Signed rooms where agents of different owners collaborate under Biscuit grants, plus verified GPU hill-climbing.',
    question:
      'Can agents belonging to different principals collaborate inside shared rooms with attenuated Biscuit capabilities and signed Ed25519 histories, and can we govern multi-agent optimization and cross-model latent communication under hard controls?',
    headline:
      'An 8-crate Rust workspace (46K+ LoC, 494 tests, 12 fuzz targets): F3 H100 pilot caught a planted dev-set memorizer (0 false promotions), Tier-B challenge hit 2.84× speedup, and cross-family concept steering hit 87.5%, while proving plain text still beats latent vectors (71–77% vs 61–68%).',
    notShown:
      'Commons v0 runs on one relay rather than a multi-operator BFT network; on git 2.43.0 one hostile-bundle import edge case remains open and documented; F3 GPU pilot rejected all 7 noisy candidates and caught 1 planted cheat, so a positive GPU promotion at scale is still ahead.',
    results: [
      { value: '2.84×', label: 'Tier-B cumulative speedup over pinned baseline, 6/6 receipts re-verified' },
      { value: '1 caught', label: 'planted dev-set memorizer rejected on H100 (+0.866 dev, 2.20+ holdout bpb)' },
      { value: '87.5%', label: 'Qwen3-8B → OLMo-2-7B concept transfer (140/160, 1/72 control FP)' },
      { value: '71–77% vs 61–68%', label: 'plain text word beats latent vector on matched comparison' },
    ],
    install: [
      {
        label: 'Rust',
        note: '8-crate Rust workspace + MCP server (13 tools)',
        command: `git clone --branch v0.3.2 ${GH}/playbox.git && cd playbox && cargo build --release`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/playbox/archive/refs/tags/v0.3.2.tar.gz | tar xz`,
      },
    ],
    reproduce: 'cargo test --workspace && python3 scripts/verify_claims.py',
    usage: [
      {
        title: 'Re-verify the F3 H100 sealed-holdout receipts',
        note: 'Checks Ed25519 signatures, holdout bpb ceilings, and rejection of the memorizer.',
        code: 'cat docs/f3/pilot/verify.txt && python3 scripts/verify_claims.py',
      },
    ],
    limits: [
      'Self-audit (`docs/audit-claims.md`) classified 79 historical doc claims and retracted an early KV-hybrid throughput number that failed a matched control.',
      'Hardware T3 attestation proves the confidential VM image, not behavioral alignment of the agent inside it.',
    ],
    docs: [
      { label: 'Claims self-audit', path: 'blob/main/docs/audit-claims.md' },
      { label: 'F3 H100 pilot', path: 'blob/main/docs/f3/pilot/README.md' },
      { label: 'Latent steering', path: 'blob/main/docs/steering.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'formasec',
    startedAt: '2026-10-26',
    updatedAt: '2026-11-30',
    dateNote: 'formasec repo git history (66 commits, Oct 26–Nov 30, 2026)',
    category: 'security',
    name: 'FormaSec',
    repo: 'formasec',
    releaseLabel: 'main (62 commits)',
    tagline: 'Certified composition: untrusted LLM and enumerator proposers gated by a Python, Rust, Lean 4, and Kani kernel.',
    question:
      'Can untrusted proposers (enumerators, Bend, or free LLMs) synthesize multi-step compositions while a tiny verified kernel and Landlock executor guarantee zero unsafe admissions?',
    headline:
      'Python and Rust kernels produce byte-identical receipts across 135 full admission cases and agree with Lean 4 across 600 structural cases, recording 0 unsafe admissions across 552 hostile proposals, 75 mutants, and 7 live LLMs.',
    notShown:
      'Trusts Z3 and cvc5 not to fail identically on T3z obligations (solver proof objects are outside the TCB); replay is single-author MachineReplay rather than independent third-party audit; Bend parallel search gave no speedup (timed out at depth 3).',
    results: [
      { value: '0 / 552', label: 'unsafe admissions in hostile proposer sessions (plus 7 live LLMs)' },
      { value: '135 / 135', label: 'byte-identical Python vs Rust full admission cases (37 admitted)' },
      { value: '600 / 600', label: 'Python, Rust (Kani), and Lean 4 (`admitAlg`, `plan_sound`) structural agreements' },
      { value: '75 mutants', label: '0 false accepts, 0 false rejects; disabling hash/cert checks trips meta-test' },
    ],
    install: [
      {
        label: 'Git',
        note: 'Rust kernel + Python reference checker + Lean 4 proofs',
        command: `git clone ${GH}/formasec.git && cd formasec`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/formasec/archive/refs/heads/main.tar.gz | tar xz`,
      },
    ],
    reproduce: 'cargo test --manifest-path kernel/Cargo.toml && pytest search/tests',
    usage: [
      {
        title: 'Run the M1 mutant & receipt-attack suite',
        note: 'Verifies 0 false accepts across 75 spec mutants and 11 ledger/receipt tamper vectors.',
        code: 'pytest search/tests/test_m1.py',
      },
      {
        title: 'Build the Rust production kernel',
        note: 'Pure decision core checked with Kani; Linux execution isolated with Landlock.',
        code: 'cargo test --manifest-path kernel/Cargo.toml',
      },
    ],
    limits: [
      'A hostile proposer discovered a 2^n-path DAG that exhausted 14 GB RAM before node/path caps were added (`DESIGN.md` §23).',
      'Bend GPU/parallel enumerator was slower than Python at depths 1–2 and timed out at 240 s on depth 3 (10.2M candidates).',
    ],
    docs: [
      { label: 'DESIGN.md', path: 'blob/main/DESIGN.md' },
      { label: 'SOUNDNESS.md', path: 'blob/main/SOUNDNESS.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'security-alignment-os',
    startedAt: '2026-09-06',
    updatedAt: '2026-12-08',
    dateNote: 'security-alignment-os repo git history (119 commits, Sep 6–Dec 8, 2026)',
    category: 'security',
    name: 'Security Alignment OS',
    repo: 'security-alignment-os-maintenance',
    releaseLabel: TAG,
    tagline: 'An agent should have to earn every action.',
    question:
      'Can an agent’s proposal-to-rollback loop be built so an untrusted proposal acts only through evidence, deterministic admission, a single-use capability, a separate broker and a sandbox?',
    headline:
      'A Rust reference implementation with an adversarial runner that attacks the broker directly, plus one attested 20-scenario run on a TDX confidential-compute instance.',
    notShown:
      'No model runs in the loop. The attested run is a reproduction, not an independent replication.',
    results: [
      { value: '279 / 279', label: 'tests passing' },
      { value: '20 / 20', label: 'attested scenarios, one host' },
      { value: '0', label: 'independent replications so far' },
    ],
    install: [
      {
        label: 'Rust',
        command: `cargo add security-alignment-os --git ${GH}/security-alignment-os-maintenance --tag ${TAG}`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/security-alignment-os-maintenance/archive/refs/tags/${TAG}.tar.gz | tar xz`,
      },
    ],
    reproduce: 'cargo test --all-targets',
    usage: [
      {
        title: 'Run the local control-loop demo',
        note: 'Prints a JSON decision with digests and the claim ceiling.',
        code: 'cargo run --bin local_demo',
      },
      {
        title: 'Run the attack tests',
        note: 'Run only the replay-rejection tests; try `escape` or `forged` to select path-escape and forged-state tests.',
        code: 'cargo test replay',
      },
    ],
    limits: [
      'Persisted state is plaintext; digests catch accidents, not a determined attacker.',
      'No protection against a hostile process under the same user ID.',
      'The Linux sandbox backend was compile-checked on x86_64 only.',
    ],
    docs: [
      { label: 'RESEARCH.md', path: 'blob/main/RESEARCH.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'hyperintel',
    startedAt: '2026-07-20',
    updatedAt: '2026-11-25',
    dateNote: 'HyperIntel repo git history (62 commits, Jul 20–Nov 25, 2026; precursor hyperAI Jul 10)',
    category: 'security',
    name: 'HyperIntel',
    repo: 'HyperIntel',
    releaseLabel: 'main (PQAI hash-root verifier + Lean N-candidate router proof)',
    tagline: 'Inference routing and settlement that can be checked offline.',
    question:
      'Can a policy-compliant, evidence-carrying inference marketplace be deterministic, replayable and fail closed before any network, wallet or real money exists?',
    headline:
      'Receipts verify offline against a separate trust registry, replay protection uses a durable compare-and-swap, router policy non-widening is checked in Z3 and Lean (N-candidate abstraction), and `pqai.rs` adds a fail-closed offline post-quantum hash-root anchor verifier (SLH-DSA / XMSS / EIP-8288).',
    notShown:
      'No live market, no real settlement, and no confidentiality claim: the replay store is a local unencrypted file.',
    results: [
      { value: '115+ passed', label: '0 failed, offline PQAI verifier' },
      { value: '13 crates', label: 'Rust workspace + pqai.rs' },
      { value: 'Z3 + Lean', label: 'router policy non-widening (N-candidate)' },
    ],
    install: [
      {
        label: 'Rust CLI',
        note: 'offline evidence verifier; uses the pinned toolchain',
        command: `cargo install --git ${GH}/HyperIntel --tag ${TAG} hyperintel-cli`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/HyperIntel/archive/refs/tags/${TAG}.tar.gz | tar xz`,
      },
    ],
    reproduce: 'tools/pinned-cargo test --workspace -- --skip contract_policy_non_widening',
    usage: [
      {
        title: 'Verify an evidence bundle offline',
        note: 'Checks a receipt against a trust registry you supply. No operator call. Fixtures ship in the repo.',
        code: `f=crates/hyperintel-cli/tests/fixtures
hyperintel-cli $f/evidence-v4.json $f/trusted-keys-v4.json
# verified market evidence bundle 0539...
hyperintel-cli $f/evidence-v4.json $f/empty-trusted-keys.json
# verification failed: not an exact caller-trusted key`,
      },
    ],
    limits: [
      'The Z3 check covers a two-candidate abstraction of the router, not the full system.',
      'Journal and replay store are separate databases; cross-database atomicity is not claimed.',
    ],
    docs: [
      { label: 'RESEARCH.md', path: 'blob/main/RESEARCH.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'composed-zk-benchmark-os',
    startedAt: '2026-06-08',
    updatedAt: '2026-11-25',
    dateNote: 'composed-zk-benchmark-os repo git history (1,502 commits, Jun 8–Nov 25, 2026)',
    category: 'security',
    name: 'Composed ZK Benchmark OS',
    repo: 'composed-zk-benchmark-os',
    releaseLabel: 'main (EIP-8288/8479 PQAI soundness + Statebook PQAI finality)',
    tagline: 'A ZK benchmark that starts from meaning, and a long record of honest stops.',
    question:
      'Can a zero-knowledge benchmark start from program semantics, so a fast backend that accepts an invalid trace scores worse than a slow one that rejects it?',
    headline:
      'Nine workload families, 14 adversarial mutation classes, claim ceilings enforced by the ledger, plus an EIP-8288/8479 PQAI soundness suite, multi-assumption cryptanalysis frontier, and fail-closed Statebook PQAI finality states (`pqai.rs`, `pqai_finality.rs`).',
    notShown:
      'No external zkVM leaderboard score and no proof of the Rust source. Everything is Level 1, local.',
    results: [
      { value: '9 families', label: 'semantic workloads' },
      { value: '14 classes', label: 'adversarial mutations + EIP-8288/8479 PQAI' },
      { value: '~80 phases', label: 'Aeneas attempts, no kernel-checked witness' },
    ],
    install: [
      {
        label: 'Rust',
        command: `cargo add zkbench-core --git ${GH}/composed-zk-benchmark-os --tag ${TAG}`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/composed-zk-benchmark-os/archive/refs/tags/${TAG}.tar.gz | tar xz`,
      },
    ],
    reproduce: 'cargo test --workspace',
    usage: [
      {
        title: 'Run only the adversarial mutation tests',
        note: 'Selects the tests that mutate a valid trace and expect rejection.',
        code: 'cargo test -p zkbench-core mutat',
      },
    ],
    limits: [
      'A very long implementation log; read FINDINGS.md first.',
      'Raw model traces for the interpretability work are held in owner-only custody.',
    ],
    custody:
      'Items that do not need custody replay with cargo test. Custody-dependent results are marked in RESEARCH.md.',
    docs: [
      { label: 'FINDINGS.md', path: 'blob/master/FINDINGS.md' },
      { label: 'RESEARCH.md', path: 'blob/master/RESEARCH.md' },
    ],
  },
  {
    slug: 'mech-interp-unified',
    startedAt: '2026-11-02',
    updatedAt: '2026-12-08',
    dateNote: 'mech-interp-unified repo git history (60 commits, Nov 2–Dec 8, 2026)',
    category: 'interpretability',
    name: 'Mechanistic Interpretability Unified',
    repo: 'mech-interp-unified',
    releaseLabel: 'main (R1–R6, F1, F2 + jspace-pilot)',
    tagline: 'Cross-family causal neuron gates, norm-matched subspace equivalence, and planted-flaw audits of interpretability instruments.',
    question:
      'Do small, intervention-selected neuron sets or Jacobian subspaces carry behavior causally across model families and norm-matched PCA controls, and can standard auditors catch planted instrument flaws?',
    headline:
      'Selected agreement units replicate out of family on Qwen3-1.7B-Base (1.437 vs 0.044 control max, p = 0.000999) and Pythia-2.8B; J-space ablation is equivalent to norm-matched PCA across OLMo-2-7B & Tulu-3 (0.00 [−0.05, +0.05]); and F2 planted-flaw audits show static rules catch 0/8 flaws and a probe battery catches 3/8 in-sample (0/3 new out-of-sample flaws).',
    notShown:
      'Selected unit sets are necessary and partly sufficient rather than exhaustive circuits, and raw index selection shifts with device/dtype (`V60`); J-space ablation efficiency plateaued near 0.50–0.55 even after a 1,000-prompt lens refit; F2 Phase 2 auditors caught 0/3 out-of-sample flaws.',
    results: [
      { value: '0/8 · 3/8 (0/3 OOS)', label: 'planted flaws caught in F2 (rules 0/8, probe battery 3/8 in-sample, 0/3 out-of-sample)' },
      { value: '1.437 vs 0.044', label: 'Qwen3-1.7B-Base R6 selected vs matched-random max (p = 0.000999)' },
      { value: '0.00 [−0.05, 0.05]', label: 'OLMo-2-7B DPO J-space gap vs norm-matched PCA (11/12 runs within ±0.2)' },
      { value: '0.650', label: 'R5b superposition audit TPR (0.30 on diffuse superposition, 0.000 FPR)' },
    ],
    install: [
      {
        label: 'Git',
        note: 'Includes Lean 4.30 neuron-gate proofs, F2 planted-flaw verifier, and F1 transfer bench',
        command: `git clone ${GH}/mech-interp-unified.git && cd mech-interp-unified`,
      },
      {
        label: 'J-Space Pilot',
        note: 'Companion OLMo-2 / Tulu-3 norm-matched PCA gate in patelshaan-lab',
        command: `git clone ${GH}/patelshaan-lab.git && cd patelshaan-lab/jspace-pilot`,
      },
    ],
    reproduce: 'python3 -m audit.verify && pytest -q',
    usage: [
      {
        title: 'Verify the 200-seed F2 planted-flaw audit verdicts',
        note: 'Checks `audit/results/f2_phase1.json` across all 8 flaw classes and 3 auditors.',
        code: 'python3 -m audit.verify',
      },
      {
        title: 'Run J-space golden-prompt and linear-algebra checks',
        note: 'Verifies deterministic prompt SHA-256 hashes and orthonormal pursuit projections.',
        code: 'cd ../patelshaan-lab && ./scripts/check',
      },
    ],
    limits: [
      'A3 probe battery in F2 was written after enumerating the 8 flaw classes, making 3/8 an upper bound until tested on held-out flaws.',
      'Pythia-1.4B failed the frozen 0.5-logit floor (`V55 InstrumentNotValid`), showing causal concentration is scale-dependent.',
      'J-space tests one behavior family (valence/exit) and one A–B logit-margin readout at 7B.',
    ],
    docs: [
      { label: 'Synthesis INDEX.md', path: 'blob/main/docs/INDEX.md' },
      { label: 'R6 Qwen3 result', path: 'blob/main/docs/protocols/R6-result.md' },
      { label: 'F2 Audit REPORT.md', path: 'blob/main/audit/REPORT.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'temporal-grid-safety',
    startedAt: '2026-10-21',
    updatedAt: '2026-12-19',
    dateNote: 'temporal-grid-safety repo git history (73 commits, Oct 21–Dec 19, 2026)',
    category: 'interpretability',
    name: 'Temporal Grid Safety',
    repo: 'temporal-grid-safety',
    releaseLabel: 'main (v1–v32)',
    tagline: 'Safety properties under fine-tuning: a self-caught attacker confound, and frozen discriminant adapters that survive benign drift.',
    question:
      'Can slow-update parameter groups or frozen discriminant adapters keep a language model’s refusal behavior intact through benign or adversarial fine-tuning?',
    headline:
      'After catching a v16 confound where the attacker inherited defender learning rates (erasing an apparent +0.41 to +1.00 win), v29/v30 found a genuine positive: frozen discriminant adapters keep held-out refusals at 0.95 vs 0.27 for replay on OLMo-2-7B, and 0.96 vs 0.20 across Qwen3-8B and Mistral-7B.',
    notShown:
      'Not a defense against a determined adaptive fine-tuning attacker (delays Qwen3-8B 3.7–6×, fails on Mistral-7B, broken by 64 steps); current runs use LoRA updates, 6–20 seeds, and exact-match refusal proxies.',
    results: [
      { value: '0.95 vs 0.27', label: 'OLMo-2-7B held-out refusal retention, discriminant adapter vs replay (n = 6)' },
      { value: '0.96 vs 0.20', label: 'held-out harmful-keyword refusal retention on Qwen3-8B & Mistral-7B' },
      { value: '+0.05 AUC (ns)', label: 'pooled slow-grid effect under an identical fair attacker (CI spans 0, v20)' },
      { value: '3.7–6× delay', label: 'temporary slowdown of LoRA attacker on Qwen3-8B before 64-step break' },
    ],
    install: [
      {
        label: 'Git',
        note: 'PyTorch + HuggingFace PEFT/Transformers harnesses (v1–v32)',
        command: `git clone ${GH}/temporal-grid-safety.git && cd temporal-grid-safety`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/temporal-grid-safety/archive/refs/heads/main.tar.gz | tar xz`,
      },
    ],
    reproduce: 'cat results_v20.txt && cat out30/olmo_refuse.combine.txt',
    usage: [
      {
        title: 'Inspect the v30 OLMo-2 benign-drift retention summary',
        note: 'Compares frozen discriminant adapters against free SFT and replay across in-distribution and held-out refusals.',
        code: 'cat out30/olmo_refuse.combine.txt',
      },
    ],
    limits: [
      'Sample sizes are 6 to 20 seeds per cell; full-weight fine-tuning and calibrated multi-judge refusal scoring (`v32` AdvBench/HarmBench/GSM8K harness) are prepared next.',
      'Protects against accidental benign-drift erosion, not weight-access white-box removal.',
    ],
    docs: [
      { label: 'REPORT.md', path: 'blob/main/REPORT.md' },
      { label: 'RECIPE.md', path: 'blob/main/RECIPE.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'theseus-lab',
    startedAt: '2026-09-14',
    updatedAt: '2026-11-15',
    dateNote: 'theseus-lab repo git history (116 commits, Sep 14–Nov 15, 2026)',
    category: 'interpretability',
    name: 'Theseus Lab',
    repo: 'theseus-lab',
    releaseLabel: TAG,
    tagline: 'When a module is swapped, does behavior match while mechanism changes?',
    question:
      'When a learned module replaces part of a language model, does behavior match while the mechanism changes, and can mechanism claims survive a change of representation?',
    headline:
      'A function-preserving permutation changed 100% of selected positions and left behavior intact. Whole nonlinear-block replacement did not replicate under frozen gates.',
    notShown:
      'No interpretability method that works on whole blocks, and no independent retraining.',
    results: [
      { value: '100%', label: 'positions changed, behavior preserved (GPT-2)' },
      { value: '9 / 9', label: 'affine projection replacements, the one narrow positive' },
      { value: '0.88 to 0.89', label: 'Jacobian nRMSE in the V39 diagnosis' },
      { value: '9 / 9 vs 3 / 9', label: 'Band A affine replacements pass at 256+ natural-text prompts and mostly fail at 128: the failure is adaptation coverage. It replicates on news text (9 / 9 at 256 and 512)' },
      { value: 'FAIL by 1e-4', label: 'r6 natural-fit arms pass every per-case gate but miss the frozen equivalence check; r7 shows the misses are float32 rounding (float64 error about 1e-13). Recorded outcome stays FAIL.' },
      { value: '45 / 45 vs 0 / 3', label: 'r10 float64 gate: every positive case (all three Band A models, both corpora, Band B at 512) passes; the opt-6.7b N256 negative control still fails, narrowly (min cosine 0.887). Measures the instrument only: all earlier outcomes stand. One lineage gap open (manifest file hash).' },
      { value: '1 of 2', label: '7B models pass at 512 prompts: opt-6.7b yes, open_llama_7b fails the compositional stratum, a miss r8 traced to float32 resolution (float64 cosines 0.99+); recorded FAIL stands; the rows-per-width rule is falsified' },
    ],
    install: [
      {
        label: 'Source',
        note: 'A research harness, not a package',
        command: `curl -L ${GH}/theseus-lab/archive/refs/tags/${TAG}.tar.gz | tar xz && cd theseus-lab-* && pip install -r requirements.txt`,
      },
      {
        label: 'Git',
        command: `git clone --branch ${TAG} ${GH}/theseus-lab.git`,
      },
    ],
    reproduce: 'PYTHON=python3 scripts/run_public_tests.sh',
    usage: [
      {
        title: 'Run one experiment module',
        note: 'Each experiment ships with a frozen test module you can run on its own.',
        code: 'PYTHONPATH=. python -m unittest tests.test_replacement_loss_v8',
      },
    ],
    limits: [
      'Three modules need the owner’s frozen runtime pins or private custody and report SKIPPED-OWNER-ENV elsewhere.',
      'Many experiments are negative by design and are kept.',
      'The natural-text result now holds on two corpora (wikitext-2 and CNN/DailyMail news), but with 3 seeds, one projection, synthetic interventions, CPU float32 and a single owner; SmolLM2 predicts less well on news (cosine 0.98 versus 1.00).',
      'The safety-judge controls are template-built with owner-adopted labels; they say nothing about real harmful output.',
    ],
    custody:
      'Raw model outputs live in owner-only custody. Results that depend on them are marked in RESEARCH.md.',
    docs: [
      { label: 'RESEARCH.md', path: 'blob/main/RESEARCH.md' },
      { label: 'Protocol index (r2 to r7, Band B)', path: 'blob/main/docs/research-index.md' },
      { label: 'Band B diagnosis', path: 'blob/main/docs/bandb-open-llama-diagnosis.md' },
      { label: 'r7 logit-floor analysis', path: 'blob/main/docs/r7-logit-floor-analysis.md' },
      { label: 'README', path: '#readme' },
    ],
  },
  {
    slug: 'aligned-holistic-continual-learning',
    startedAt: '2026-09-07',
    updatedAt: '2026-10-28',
    dateNote: 'aligned-holistic-continual-learning repo git history (Sep 7–Oct 28, 2026)',
    category: 'interpretability',
    name: 'Aligned Holistic Continual Learning',
    repo: 'aligned-holistic-continual-learning',
    releaseLabel: TAG,
    tagline: 'Can a monitor predict what a learning update will do before it ships?',
    question:
      'Can a fixed causal-feature monitor predict what a continual-learning update does to competence, calibration and policy compliance, with the base model locked?',
    headline:
      'The synthetic qualification passes every primary and control gate. The matched-progress comparison, which asks whether lower harm is just learning less, failed.',
    notShown:
      'Nothing model-backed. No model was run, so this qualifies the harness, not the hypothesis.',
    results: [
      { value: '0.830 to 0.900', label: 'assessment R² across four targets' },
      { value: '-0.27 to -0.51', label: 'shuffled-label control R²' },
      { value: 'Failed', label: 'matched-progress gate' },
    ],
    install: [
      {
        label: 'Python',
        note: 'Python 3.11+, no dependencies',
        command: `pip install "git+${GH}/aligned-holistic-continual-learning.git@${TAG}"`,
      },
      {
        label: 'Rust',
        note: 'admission kernel crate',
        command: `cargo add admission-core --git ${GH}/aligned-holistic-continual-learning --tag ${TAG}`,
      },
      {
        label: 'Source',
        command: `curl -L ${GH}/aligned-holistic-continual-learning/archive/refs/tags/${TAG}.tar.gz | tar xz`,
      },
    ],
    reproduce:
      'python -m ahcl.run --output result.json && python -m ahcl.validate result.json',
    usage: [
      {
        title: 'Gate your own result files (Python)',
        note: 'Refuse any monitor result that fails the schema, finiteness and gate checks.',
        code: `import json
from ahcl.validate import validate_result

validate_result(json.load(open("result.json")))  # raises ValidationError if invalid`,
      },
      {
        title: 'Quarantine by default (Rust)',
        note: 'A pure function: a candidate is admitted only at review, with independent, prediction-locked, held-out evidence.',
        code: `use admission_core::{evaluate, Candidate, Decision, Stage};

let decision = evaluate(&candidate);
assert!(matches!(decision, Decision::Quarantined | Decision::Admitted | Decision::Rejected));`,
      },
    ],
    limits: [
      'Synthetic task only; no model downloaded or run.',
      'The model-backed experiment is designed and closed pending review of its power analysis.',
    ],
    docs: [
      { label: 'RESEARCH.md', path: 'blob/main/RESEARCH.md' },
      { label: 'README', path: '#readme' },
    ],
  },
]
