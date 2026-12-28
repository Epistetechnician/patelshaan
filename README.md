# Shaan Patel — Portfolio & Research Monograph (`shaan4d.xyz`)

[![Live Site](https://img.shields.io/badge/live-shaan4d.xyz-black)](https://shaan4d.xyz)
[![Terminal CV](https://img.shields.io/badge/terminal%20CV-spatel--cv-orange)](https://github.com/Epistetechnician/spatel-cv)
[![Deploy](https://github.com/Epistetechnician/patelshaan/actions/workflows/deploy.yml/badge.svg)](https://github.com/Epistetechnician/patelshaan/actions/workflows/deploy.yml)

Personal site and interactive research monograph for **Shaan Patel**, built with React, TypeScript, Vite, and KaTeX.

**Live site:** [shaan4d.xyz](https://shaan4d.xyz) · **Terminal CV & Personal Model:** [`Epistetechnician/spatel-cv`](https://github.com/Epistetechnician/spatel-cv) · **GitHub:** [@Epistetechnician](https://github.com/Epistetechnician) · **X:** [@epistetechnic](https://x.com/epistetechnic) · **LinkedIn:** [shaan-patel21](https://www.linkedin.com/in/shaan-patel21/)

---

## Architecture & Content Surfaces

1. **Breakthroughs & Approaching Frontiers (`#frontiers`, [`src/frontiers.ts`](src/frontiers.ts))**
   Interactive six-pillar matrix juxtaposing verified results (positive mechanisms, formal kernels, and falsification/equivalence controls) against the exact next open gates across:
   - **Security, Certified Authority & Post-Quantum Readiness** — `formasec`, `security-alignment-os`, `ECDSA.fail`, `devkit`
   - **Scalability, Holdout Pricing & Self-Improving Loops** — `holdout-ledger`, `playbox` F3, `caduceus`, `hsi-lab`, `cl7b`
   - **Computer Science & ML Research** — `mech-interp-unified` R6 & F2, `jspace-pilot`, `temporal-grid-safety`, `theseus-lab`, `aligned-holistic-continual-learning`
   - **Decentralization, Multi-Owner Rooms & Verifiable Markets** — `playbox`, `HyperIntel`, `composed-zk-benchmark-os`, `Halo Labs`
   - **Socio-Economic Architecture** — `Statebook` 72-page whitepaper, Cash-Flow Unsecured Credit, Sacred Economics, DAO Capital Flows, Climate MRV
   - **Socio-Cultural Inquiry & Computational Humanities** — `kailas-corpus` 15-language passage test, 195-episode pilgrimage `kime` coding, and blinded Tibetan/Sanskrit scholar handoff

2. **Research Monograph (`#/research` and `#/research/<slug>`, lazy-loaded via [`src/ResearchPage.tsx`](src/ResearchPage.tsx))**
   17 evidence-bounded repository studies plus the Mount Kailas field study, with copyable reproduction commands, SVG architecture diagrams ([`src/arch.ts`](src/arch.ts)), interactive browser simulations ([`src/Demos.tsx`](src/Demos.tsx)), captured test replays ([`src/Replay.tsx`](src/Replay.tsx)), and a 7-thread humanistic commonplace book ([`src/humanities.ts`](src/humanities.ts), [`src/lineage.ts`](src/lineage.ts)).

3. **Systems, Publications & Machine Discovery (`#systems`, [`scripts/generate-discovery.mjs`](scripts/generate-discovery.mjs))**
   Flagship essays (`approaching-breakthroughs-across-systems`, `evidence-bounded-intelligence`), `ECDSA.fail` (`arXiv:2609.09582` v2) interactive Pareto chart, `Statebook` 72-page whitepaper and architecture SVGs, `Recoverable Ghost States`, `Plato's Key`, browser Linux companion (`shaanOS` at [`os.shaan4d.xyz`](https://os.shaan4d.xyz)), and build-time generated `llms.txt`, `sitemap.xml`, `rss.xml`, and SHA-256 discovery manifests.

4. **Writings (`#writings`), Changelog & Terminal Companion (`#install`, `#model`)**
   19 writings across AI assurance, verifiable systems, and socio-economic design, 15 changelog entries, plus install and local-model Q&A flows for `spatel` ([`Epistetechnician/spatel-cv`](https://github.com/Epistetechnician/spatel-cv)).

---

## Bundled Publications

| Document | File |
|---|---|
| `ECDSA.fail` — Open Autoresearch (v3.1) | [`public/publications/ecdsafail-open-autoresearch-v3.1.pdf`](public/publications/ecdsafail-open-autoresearch-v3.1.pdf) |
| `Statebook` Whitepaper (72 pp.) | [`public/publications/statebook-whitepaper.pdf`](public/publications/statebook-whitepaper.pdf) |
| `Recoverable Ghost States` | [`public/publications/recoverable-ghost-states-paper.pdf`](public/publications/recoverable-ghost-states-paper.pdf) |
| `Plato's Key` | [`public/publications/platos-key-paper.pdf`](public/publications/platos-key-paper.pdf) |

---

## Development & Verification

Requires **Node.js `>= 22.12.0`** and **pnpm `9.15.5`**.

```sh
pnpm install
pnpm run dev           # local Vite dev server
pnpm run verify:full   # eslint + tsc -b + vite build
pnpm run preview       # preview production dist/ bundle
```

| Script | What it runs |
|---|---|
| `pnpm run lint:fast` | `eslint .` |
| `pnpm run test:focused` | `tsc -b` |
| `pnpm run verify:contracts` | `vite build` |
| `pnpm run verify:full` | `lint:fast` + `test:focused` + `verify:contracts` |

---

## Deployment

Pushes to `main` build `dist/` and deploy automatically to Cloudflare Workers (`https://shaan4d.xyz`) via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Deploys need the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.

Pull requests from branches in this repository deploy to staging at `https://preview.shaan4d.xyz`. It is shared, so it shows whichever pull request deployed last.
