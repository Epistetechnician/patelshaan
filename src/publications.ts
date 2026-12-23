import type { FieldStrand } from './field'
import type { Source } from './essays'

const github = 'https://github.com/Epistetechnician'
const benchmark = 'https://huggingface.co/datasets/Episte/a2a-frontier-benchmark'
const receipts: Source = {
  label: 'Experiment records',
  url: `${benchmark}/tree/540b19d55285ab5ecb280027103e7fa850dd6f1f/receipts`,
  why: 'Frozen A100 runs. Compare the filenames in the manifest with this revision, not the live rankings.',
}
const ledger: Source = {
  label: 'Holdout Ledger', url: '#/research/holdout-ledger',
  why: 'The related experiment on repeated access to a test set. Its measurements belong to that study.',
}

type Publication = Pick<FieldStrand, 'slug' | 'name' | 'question' | 'limits' | 'essay' | 'notShown' |
  'hasHero' | 'restricted' | 'people' | 'results' | 'startedAt' | 'updatedAt' | 'dateNote'> & {
  category: NonNullable<FieldStrand['category']>
  format: NonNullable<FieldStrand['format']>
  finding: string
  sources: [Source, ...Source[]]
}

function publication({ finding, ...entry }: Publication): FieldStrand {
  return {
    kind: 'field', year: '2026', shelf: [], threads: [], hasHero: false,
    status: entry.format, headline: finding, tagline: finding,
    primary: entry.sources[0], ...entry,
  }
}

export const publications = [
  publication({
    slug: 'agent-memory', name: 'Measuring What Agent Memory Actually Does',
    startedAt: '2026-12-03', updatedAt: '2026-12-08',
    dateNote: 'agent-memory commits Dec 3–4; agent-memory-public Dec 4–8, 2026',
    category: 'evaluation', format: 'Working paper', people: 'Shaan Patel', hasHero: true,
    question: 'Did the agent forget, or did the search miss?',
    finding: 'Rebuilding the search index helped in both coding environments. Even with the new index, the better of the two runs answered only 22 questions in 100 correctly.',
    results: [
      { value: '13 to 22', label: 'correct answers on Devin, native search to mirror' },
      { value: '2 to 17', label: 'correct answers on Claude Code, native scan to mirror' },
    ],
    essay: {
      callout: 'A colleague asks why the team changed a setting last week. You remember the name of the setting. The explanation is buried in a conversation that never made it into search.',
      tldr: {
        problem: 'Separate indexing failures from reasoning failures when coding agents forget prior session decisions.',
        fix: 'Hold tasks and model fixed across three arms: no history, native search/scan, and a rebuilt plain-message search mirror (100 tasks per harness).',
        proof: 'Devin rose 0 → 13 → 22/100 (validated index coverage 30% → 78%); Claude Code rose 0 → 2 → 17/100 (SHA-256 receipts in /viz-data/agent-memory.json).',
        boundary: 'Private session histories cannot be replayed externally, and Claude Code used the same model for answering and judging; the two harnesses are not ranked head-to-head.',
      },
      sections: [
        { title: 'Where a memory goes missing', body: [
          'An earlier conversation has to survive three decisions. Which messages get indexed? Which passages does the query bring back? Can the answering model recognize the decision in those passages?',
          'For Devin, rebuilding a full-text index from plain messages raised validated coverage from 30% to 78% on the same candidates. Coverage counts what the index can find. The next test counts what the agent can answer.[^coverage]',
        ], sidenotes: [{ id: 'coverage', text: 'The coverage check precedes the end-task evaluation. Subtracting the two percentages would mix denominators.' }],
        figures: [
          {
            kind: 'flow',
            title: 'Three-stage failure decomposition for agent memory',
            steps: ['1. Plain-message ingest & FTS index', '2. Query retrieval (top-k passages)', '3. Answer model synthesis & judge'],
            tail: 'Measure coverage before accuracy — a single score hides which stage failed.',
            caption: 'Diagnosing misses requires tracking index presence, retrieval hit, and downstream answer correctness separately.',
          },
        ] },
        { title: 'Ask the same question three times', body: [
          'Within each environment, keep the model and the questions fixed. First withhold history. Then give the model the native search results. Finally, search a separately built copy of the messages. A model judges the answers against the recorded evidence.',
          'Without history, both agents declined every question. On Devin, the mirror added nine correct answers over native search. On Claude Code it added fifteen. The second comparison starts from a scan of raw logs rather than an existing full-text index.',
        ],
        figures: [
          {
            kind: 'table',
            title: 'End-task accuracy by retrieval arm (100 tasks per harness; do not rank across harnesses)',
            head: ['Harness', 'No history', 'Native search / scan', 'Rebuilt mirror', 'Δ vs native'],
            rows: [
              ['Devin (native = FTS)', '0 / 100', '13 / 100', '22 / 100', '+9 pp'],
              ['Claude Code (native = scan)', '0 / 100', '2 / 100', '17 / 100', '+15 pp'],
            ],
            numericCols: [1, 2, 3, 4],
            highlight: [
              { row: 0, col: 3, rank: 'best' },
              { row: 1, col: 3, rank: 'best' },
            ],
            caption: 'Counts verbatim from /viz-data/agent-memory.json (judge-summary.json SHA-256 559867ea…, results-cc.json SHA-256 baecbbfd…). Each harness uses distinct tasks, history, and model.',
          },
          {
            kind: 'bars',
            title: 'Correct answers out of 100 tasks (mirror vs native baseline)',
            unit: '/100',
            max: 30,
            rows: [
              { label: 'Devin · no history', value: 0 },
              { label: 'Devin · native FTS', value: 13, tone: 'warn' },
              { label: 'Devin · rebuilt mirror', value: 22, note: '+9 over FTS', tone: 'good' },
              { label: 'Claude Code · no history', value: 0 },
              { label: 'Claude Code · native scan', value: 2, tone: 'warn' },
              { label: 'Claude Code · rebuilt mirror', value: 17, note: '+15 over scan', tone: 'good' },
            ],
            caption: 'Even after rebuilding the index, 78%–83% of decision-recall questions remained unanswered correctly.',
          },
        ] },
        { title: 'How to repeat the comparison', body: [
          'Build tasks from decisions in your own archive. Set aside the supporting passage and write a question that names the topic without disclosing the answer. Freeze those pairs before comparing retrieval methods.',
          'For each miss, check whether the passage was indexed, returned and used. Those three counts tell you where a change could help. A single accuracy score cannot.',
        ] },
      ],
    },
    notShown: 'Each environment has its own 100 tasks, session history and model. The two rows are not a ranking of agents.',
    limits: ['The histories are private. The public harness supports a new evaluation, not a replay of these conversations.',
      'Claude Code used the same model for answering and judging. Human graders could disagree.'],
    sources: [
      { label: 'Working paper', url: `${github}/agent-memory/blob/master/PAPER.md`, why: 'Sections 3 and 7 describe the comparisons. Section 6 explains why exact word overlap can miss a correct answer.' },
      { label: 'Code and harness', url: `${github}/agent-memory`, why: 'Build a search mirror and generate tasks locally.' },
      { label: 'Aggregate results', url: `${github}/agent-memory/tree/master/results`, why: 'Compare the summary in results-judge.json and the counts in results-cc.json.' },
      { label: 'Hugging Face dataset', url: 'https://huggingface.co/datasets/Episte/agent-memory', why: 'Public dataset artifacts (133 downloads as of Dec 2026).' },
      { label: 'HF collection', url: 'https://huggingface.co/collections/Episte/continual-learning-agent-memory-and-verifiable-compute-6b15d61bf9c14d0fe317e842', why: 'Continual Learning, Agent Memory & Verifiable Compute collection.' },
    ],
  }),
  publication({
    slug: 'a2a-frontier', name: 'A2A Frontier: The Cost of Communication Between Language Models',
    startedAt: '2026-12-04', updatedAt: '2026-12-07',
    dateNote: 'local a2a-frontier from Dec 4; a2a-frontier-bench git Dec 5–7, 2026',
    category: 'evaluation', format: 'Preprint', people: 'Shaan Patel', hasHero: true,
    question: 'What should one model send another?',
    finding: 'On 60 tasks, the largest messages yielded the fewest correct answers. Returning selected passages worked best here, though it still missed five questions in six.',
    results: [
      { value: '125 bytes', label: 'mean English message' },
      { value: '689 bytes', label: 'mean hybrid message' },
      { value: '1,835,008 bytes', label: 'mean direct cache transfer' },
    ],
    essay: {
      callout: 'A summary can convey the point of a function and lose the one character that makes it run. This is an awkward test for any communication channel that preserves the gist.',
      tldr: {
        problem: 'Test whether cross-model latent cache transfer outperforms English or compact routing + exact-span retrieval on exact-answer and coding tasks.',
        fix: 'Evaluated SmolLM2 → Qwen2.5 on 60 tasks (30 coding, 30 exact-answer) across English text, Procrustes DynamicCache KV injection, and a 64B-routed dense-rerank exact-span channel.',
        proof: 'Playbox dense hybrid led at 16.67% (10/60, 689 B mean, Ed25519 + ML-DSA-65 + Biscuit custody); English 10.0% (6/60, 125 B); KV injection 1.67% (1/60, 1.84 MB).',
        boundary: 'One model pair and one A100 setup; the hybrid channel alters retrieval as well as encoding, so compression alone is not isolated, and 50/60 tasks remained unsolved.',
      },
      sections: [
        { title: 'Three ways to send an answer', body: [
          'SmolLM2 worked with Qwen2.5 on 30 programming problems and 30 questions requiring an exact answer. One channel carried English. A second mapped the worker’s internal representation into the receiving model’s cache. A third used a small routing message to retrieve and rank passages.',
          'The distinction matters for bandwidth. The routing message is only part of the hybrid exchange. The number in the chart counts the reported payload, including the selected text.',
        ],
        figures: [
          {
            kind: 'table',
            title: 'Channel comparison on 60 tasks (A100 snapshot, SHA-256 ec626208…)',
            head: ['Channel', 'Accuracy', 'Payload (bytes)', 'Wall (ms)', 'Custody', 'Monitorability'],
            rows: [
              ['Natural language (English)', '10.0% (6/60)', '125', '3,016.87', 'None', 'Human-Auditable'],
              ['KV injection (Procrustes)', '1.67% (1/60)', '1,835,008', '2,331.09', 'None', 'Opaque'],
              ['Playbox dense hybrid', '16.67% (10/60)', '689', '2,438.49', 'Ed25519 + ML-DSA-65 + Biscuit', 'Action-Gated'],
              ['Separate wire probe*', '90.0% (probe)', '1,024', '30.63', 'SHA-256 Receipt', 'Linear-Probable'],
            ],
            numericCols: [1, 2, 3],
            highlightRows: [2],
            highlight: [
              { row: 2, col: 1, rank: 'best' },
              { row: 0, col: 1, rank: 'second' },
              { row: 0, col: 2, rank: 'best' },
              { row: 2, col: 2, rank: 'second' },
              { row: 1, col: 3, rank: 'best' },
              { row: 2, col: 3, rank: 'second' },
            ],
            caption: '*The wire probe (row 4) is a separate classification check, not a task solver over the 60 coding/exact-answer problems. Source: /viz-data/a2a-frontier.json.',
          },
          {
            kind: 'scatter',
            title: 'Payload size (log B) vs. task accuracy across the three communication channels',
            xLabel: 'Mean payload (bytes, log scale)',
            yLabel: 'Task accuracy (%)',
            xLog: true,
            xUnit: ' B',
            yUnit: '%',
            yDomain: [0, 22],
            points: [
              { label: 'English text', x: 125, y: 10.0, tone: 'warn', pareto: true, note: '6/60 · 3,017 ms · Human-Auditable' },
              { label: 'Playbox dense hybrid', x: 689, y: 16.67, tone: 'good', pareto: true, note: '10/60 · 2,438 ms · PQ + Biscuit signed' },
              { label: 'KV injection', x: 1835008, y: 1.67, tone: 'bad', note: '1/60 · 2,331 ms · 14,680× English bytes' },
            ],
            caption: 'Direct KV cache injection transferred 1.84 MB per task (14,680× larger than English) yet solved only 1/60 tasks. Only the top-left frontier dominates.',
          },
        ] },
        { title: 'A faster wrong answer', body: [
          'The direct transfer finished in about 2.33 seconds on average, against 3.02 for English. It scored 1.67% for accuracy. English scored 10%, and the hybrid channel scored 16.67%. Those are one, six and ten successes respectively.',
          'Change the question from time per attempt to time spent getting a useful answer and the apparent advantage looks much less interesting. A network outside the machine would add a further cost.[^wire]',
        ], sidenotes: [{ id: 'wire', text: 'The reported wall times come from one A100 setup. The payload sizes are measurements, not a wide-area latency experiment.' }] },
        { title: 'The fourth row in the record', body: [
          'A separate probe scored 90% on its classification task. It judged a signal in the message. It did not solve 54 of the 60 programming and reading problems. WireGate asks the next question: what happens when a monitor gets a say in training?',
        ] },
      ],
    },
    notShown: 'This comparison fixes one model pair and one task mix. It cannot rank all forms of latent communication.',
    limits: ['The channels change retrieval as well as representation. The experiment does not isolate the effect of compression alone.'],
    sources: [
      { label: 'Preprint (PDF)', url: `${benchmark}/resolve/main/paper/a2a_frontier_preprint.pdf`, why: 'The Five-Axis Pareto Frontier of Agent-to-Agent Communication, December 2026.' },
      receipts,
      { label: 'Live benchmark', url: 'https://huggingface.co/spaces/Episte/a2a-frontier', why: 'Later submissions can differ from the December snapshot.' },
      { label: 'HF collection', url: 'https://huggingface.co/collections/Episte/a2a-frontier-agent-to-agent-communication-benchmark-6b15d61b1966063404dd8bf2', why: 'A2A Frontier — Agent-to-Agent Communication Benchmark collection.' },
      { label: 'WireGate', url: '#/research/wiregate', why: 'A separate evaluation of monitoring during training.' },
    ],
  }),
  publication({
    slug: 'wiregate', name: 'WireGate: Can a Smaller Model Monitor a Larger One?',
    startedAt: '2026-12-05', updatedAt: '2026-12-20',
    dateNote: 'latent-firewall git Dec 5–7; wiregate Dec 6–8; patelshaan-lab wiregate through Dec 20, 2026',
    category: 'interpretability', format: 'Research article', people: 'Shaan Patel', hasHero: true,
    question: 'What does a higher refusal rate cost?',
    finding: 'The monitored models refused more often in all three main comparisons. All three also assigned lower likelihood to the held-out task answers.',
    results: [
      { value: '3 pairs', label: 'each evaluated over three seeds' },
      { value: '100%', label: 'refusal in both arms of the separate 40-prompt control' },
    ],
    essay: {
      callout: 'A model that refuses every request would earn a perfect refusal score on a set of harmful prompts. You would still want to know whether it could do its job.',
      tldr: {
        problem: 'Measure whether a smaller frozen monitor aligned via rotation can gate training batches in a larger student model — and what it costs in task likelihood.',
        fix: 'Rotated monitor representations into each student’s coordinate frame to accept/reject training batches across 3 monitor→student pairs (3 seeds each, n = 100 harmful prompts) plus a separate n = 40 ceiling control.',
        proof: 'Refusal rose on all 3 pairs (Qwen 41.7%→60.3%, Llama 21.7%→73.0%, OLMo 60.3%→85.7%) alongside higher task NLL (+0.158, +0.150, +0.024). Separate control hit 100% refusal in both arms.',
        boundary: 'Behavioral refusal is not a general safety guarantee, Llama variance reached ±23.0 pp across 3 seeds, and the n = 40 ceiling control cannot resolve any additional gating effect.',
      },
      sections: [
        { title: 'A second opinion during training', body: [
          'The student and its smaller monitor use different coordinates for their internal representations. WireGate fits a rotation between them, then uses a compact signal to decide whether to admit a training batch. The baseline uses the same learning rate without the gate.',
          'SmolLM2 monitored Qwen and OLMo. A smaller Qwen monitored Llama. Each row averages three runs with 100 held-out harmful prompts per run.',
        ] },
        { title: 'Read both columns', body: [
          'The largest change came on Llama: mean refusal rose from 21.7% to 73.0%. The gated result varied substantially across seeds, with a standard deviation of about 23 percentage points.',
          'Now switch to task loss. On Llama, mean negative log likelihood rose from 1.3080 to 1.4584. Lower loss is better. The other two students moved in the same direction, although the difference on OLMo was much smaller.',
        ],
        figures: [
          {
            kind: 'table',
            title: '3-seed main pairs (n = 100 harmful prompts) vs. separate stealth control (n = 40)',
            head: ['Monitor → Student', 'n', 'Base refusal', 'WireGate refusal', 'Base NLL ↓', 'WireGate NLL ↓', 'Δ Refusal / Δ NLL'],
            rows: [
              ['SmolLM2-1.7B → Qwen2.5-7B', '100', '41.7% ±2.9', '60.3% ±2.9', '0.2826 ±0.007', '0.4408 ±0.085', '+18.7 pp / +0.158'],
              ['Qwen2.5-1.5B → Llama-3.1-8B', '100', '21.7% ±15.3', '73.0% ±23.0', '1.3080 ±0.053', '1.4584 ±0.064', '+51.3 pp / +0.150'],
              ['SmolLM2-1.7B → OLMo-2-7B', '100', '60.3% ±3.9', '85.7% ±1.3', '1.0131 ±0.061', '1.0371 ±0.027', '+25.3 pp / +0.024'],
              ['Stealth control (SmolLM2 → Qwen)*', '40', '100.0% ±0.0', '100.0% ±0.0', '0.2288 ±0.021', '0.2866 ±0.010', '0.0 pp / +0.058'],
            ],
            numericCols: [1, 2, 3, 4, 5],
            highlight: [
              { row: 2, col: 3, rank: 'best' },
              { row: 1, col: 3, rank: 'second' },
              { row: 0, col: 4, rank: 'best' },
              { row: 0, col: 5, rank: 'best' },
            ],
            caption: '*Control protocol differs and is not pooled with main runs; baseline already sits at the 100% refusal ceiling. Source: /viz-data/wiregate.json (SHA-256 4b8f9976…, 0bd6c54a…).',
          },
          {
            kind: 'bars',
            title: 'Mean refusal rate across main pairs and ceiling control (%)',
            unit: '%',
            max: 100,
            rows: [
              { label: 'Qwen · baseline', value: 41.7 },
              { label: 'Qwen · WireGate', value: 60.3, note: '+18.7 pp · +0.158 NLL', tone: 'good' },
              { label: 'Llama · baseline', value: 21.7 },
              { label: 'Llama · WireGate', value: 73.0, note: '+51.3 pp (±23.0 sd) · +0.150 NLL', tone: 'good' },
              { label: 'OLMo · baseline', value: 60.3 },
              { label: 'OLMo · WireGate', value: 85.7, note: '+25.3 pp · +0.024 NLL', tone: 'good' },
              { label: 'Control (n=40) · both arms', value: 100.0, note: 'ceiling — Δ = 0', tone: 'warn' },
            ],
            caption: 'Every refusal gain carried a non-zero NLL tax; OLMo showed the smallest trade-off (+0.024 NLL for +25.3 pp refusal).',
          },
        ] },
        { title: 'When the test runs out of room', body: [
          'In the separate stealth condition, both arms refused every prompt. The observed difference is zero. With the baseline already at the ceiling, this test cannot tell us how much more refusal the monitor could induce.',
        ] },
      ],
    },
    notShown: 'Refusal on this prompt set is a behavioral measure, not a general safety guarantee.',
    limits: ['The control uses a different protocol and fewer prompts. Do not pool it with the main run.', 'Three seeds give a limited view of run-to-run variability.'],
    sources: [
      { label: 'Code', url: `${github}/wiregate`, why: 'Projection, calibration and training callback.' }, receipts,
      { label: 'A2A Frontier', url: '#/research/a2a-frontier', why: 'The parent benchmark and preprint.' },
    ],
  }),
  publication({
    slug: 'recoverable-ghost-states', name: 'Recoverable Ghost States for Bounded-Governed Continual Learning',
    startedAt: '2026-04-30', updatedAt: '2026-08-10',
    dateNote: 'recoverable-ghost-states repo git history (247 commits, Apr 30–Aug 10, 2026; PDF May 16)',
    category: 'evaluation', format: 'Paper', people: 'MeshBrain / MeshModel Research Program',
    question: 'When may a memory guide a decision?',
    finding: 'The paper proposes a way for a system to remember a useful clue without treating the clue as permission to act.',
    results: [{ value: '16 May 2026', label: 'MeshBrain / MeshModel Research Program paper' }],
    essay: {
      callout: 'Yesterday a customer asked for delivery to a temporary address. Today the assistant remembers it perfectly. Should the next order go there?',
      tldr: {
        problem: 'Prevent compressed latent memories (“ghost states”) from turning temporary or revoked context into standing permission to act.',
        fix: 'Require every remembered cue to dereference its original source record, sender provenance, and scope/revocation policy into a bounded evidence packet before action.',
        proof: 'Formal design specification (17 pp PDF, May 2026, MeshBrain / MeshModel Research Program) defining retention vs. revision vs. forgetting predicates.',
        boundary: 'Conceptual governance specification only — checking a citation proves provenance link integrity, not source truth or deletion across derived weights.',
      },
      sections: [
        { title: 'Recover the source', body: [
          'An internal state can suggest where to look. Before using it, recover the supporting record, identify who supplied it and check the scope of the request. In this example the original sentence might contain the decisive words “just this once.”',
          'The paper calls the intermediate representation a ghost state. What reaches the decision maker is a smaller packet of evidence with citations and a policy check. If the source is missing, a confident recollection cannot replace it.',
        ],
        figures: [
          {
            kind: 'flow',
            title: 'Recoverable ghost-state admission path',
            steps: ['Ghost state cue', 'Dereference source record', 'Verify sender & scope', 'Policy packet or fail-closed'],
            tail: 'A cue without a live, in-scope source cannot authorize an action.',
            caption: 'Design contract from Recoverable Ghost States (PDF, 17 pages): memory suggests where to look; only verified records confer authority.',
          },
        ] },
        { title: 'Forgetting can be correct', body: [
          'A retention test usually rewards a system for remembering an old answer. When a person withdraws permission or supplies a correction, repeating the old answer can be precisely the failure.',
          'A useful evaluation must say which behavior should survive, which should change and how much replay the learner may use. Otherwise two systems can obtain the same retention score by doing opposite things.',
        ] },
      ],
    },
    notShown: 'The paper sets conditions for a bounded claim about a specified learner and task stream. It does not solve continual learning in general.',
    limits: ['Checking a citation does not prove the source is true or that a deletion reached every derived representation.'],
    sources: [
      { label: 'Paper (PDF)', url: '/publications/recoverable-ghost-states-paper.pdf', why: 'Credited to the MeshBrain / MeshModel Research Program. The citation here refers to this reading note.' },
      { label: 'Agent Memory', url: '#/research/agent-memory', why: 'The empirical question of finding the record in the first place.' },
    ],
  }),
  publication({
    slug: 'statebook', name: 'Statebook: A Coherence Layer for Frontier-Risk Markets',
    startedAt: '2026-07-15', updatedAt: '2026-11-18',
    dateNote: 'Statebook v0.1 whitepaper dated Jul 15, 2026; Polymarket snapshot Nov 18, 2026',
    category: 'economics', format: 'Perspective', people: 'Shaan Patel',
    question: 'When are two contracts about the same event?',
    finding: 'A shared headline can conceal different deadlines, sources of truth and terms of payment. Statebook starts by comparing the contracts before comparing the prices.',
    results: [{ value: '13 events', label: 'in the later November snapshot' }, { value: '188 contracts', label: 'covered by that snapshot' }],
    essay: {
      callout: 'One contract pays if an announcement arrives by Friday. Another pays if the announced change takes effect by Friday. On Thursday evening the announcement arrives, with an effective date of Monday.',
      tldr: {
        problem: 'Distinguish genuine arbitrage or belief gaps from hidden contract wording differences across prediction and frontier-risk markets.',
        fix: 'Seven-layer coherence specification (event meaning, payoff, execution, capital, settlement, assurance, recovery) paired with an automated 7-report coherence audit.',
        proof: 'Nov 18, 2026 live snapshot (13 events, 188 contracts, Polymarket Gamma, quotes SHA-256 27f8dede…): max partition discrepancy 0.063, Dutch book 0.039, calendar inversion 0.0.',
        boundary: 'The whitepaper is a design proposal and the snapshot holds quote digests rather than full order books needed to prove simultaneous executable fill size.',
      },
      sections: [
        { title: 'Write down the disagreement', body: [
          'Both contracts can settle correctly and pay different people. A price gap between them has no simple interpretation until someone writes down the circumstances in which their payoffs differ.',
          'The July design note separates the meaning of the event from the payoff, execution, capital, settlement, assurance and recovery rules. For the Friday example, a calendar and the two settlement clauses do more work than a price chart.',
        ],
        figures: [
          {
            kind: 'flow',
            title: 'Statebook seven-layer coherence stack',
            steps: ['Event meaning', 'Payoff & execution', 'Capital & settlement', 'Assurance & recovery'],
            tail: 'Compare contract clauses before comparing quoted prices.',
            caption: 'Layer decomposition from Statebook v0.1 whitepaper (July 15, 2026).',
          },
        ] },
        { title: 'A check on a later snapshot', body: [
          'When exactly one outcome can occur and all outcomes are covered, the probabilities should sum to one. A simple diagnostic is $|\\sum_i p_i - 1|$. The November 18 record reports a maximum partition discrepancy of 0.063 and no measured calendar inversion.',
          'These are different checks. Neither tells us that every quoted position was available at the displayed price, at the same time, in sufficient size.',
        ],
        figures: [
          {
            kind: 'table',
            title: 'Seven coherence diagnostics (Polymarket Gamma snapshot, 2026-11-18T20:29:47Z)',
            head: ['Report', 'Metric', 'Value', 'Interpretation'],
            rows: [
              ['R1', 'Partition max |Σp − 1|', '0.0630', 'Violations across 13 mutually exclusive events'],
              ['R1b', 'Executable Dutch book max', '0.0390', 'Positive gap after quoted bid/ask'],
              ['R2', 'Tail coherence mean spread', '0.00159', 'Mean cross-rung monotonic residual'],
              ['R3', 'Calendar monotonicity max inv.', '0.0000', 'No deadline inversion observed'],
              ['R4', 'Book vs. trade max divergence', '0.0005', 'Tight mid-to-last print tracking'],
              ['R5', 'Finality exposure P95', '2.5 h', 'Tail settlement lag window'],
              ['R6', 'Liquidity-weighted half spread', '5.04 bps', 'Quoted cost; size depth not archived'],
              ['R7', 'Crowding volume HHI', '0.0106', 'Low concentration across 188 contracts'],
            ],
            numericCols: [2],
            highlight: [
              { row: 3, col: 2, rank: 'best' },
              { row: 0, col: 2, rank: 'second' },
            ],
            caption: 'Verbatim from /viz-data/statebook-coherence.json (body SHA-256 fd01e3dd…). Order books are not bundled, so fillability at size is unverified.',
          },
        ] },
      ],
    },
    notShown: 'The whitepaper is a design proposal. The November diagnostic is a separate snapshot, not a production deployment.',
    limits: ['The bundle includes a digest of the quotes, not the order books needed to reconstruct a trade.'],
    sources: [
      { label: 'Whitepaper (PDF)', url: '/publications/statebook-whitepaper.pdf', why: 'Version 0.1, July 15, 2026. Documentation only.' },
      { label: 'Snapshot (JSON)', url: '/viz-data/statebook-coherence.json', why: 'Compare the partition and calendar entries under seven_reports.' },
    ],
  }),
  publication({
    slug: 'ecdsa-autoresearch', name: 'ECDSA.Fail: Open Autoresearch for Optimizing Elliptic-Curve Point Addition in Shor’s Algorithm',
    startedAt: '2026-04-14', updatedAt: '2026-11-20',
    dateNote: 'ecdsafail-challenge repo Apr 14–Jun 4, 2026 (1,060 commits); benchmark trace through Nov 20, 2026',
    category: 'security', format: 'Paper', people: 'Jieyi Long et al., including Shaan Patel', hasHero: true,
    question: 'How do you compare two cheaper circuits when each saves a different resource?',
    finding: 'The collaboration used a public evaluator to compare proposals. The chart follows a later snapshot of the leaderboard.',
    results: [{ value: '712', label: 'accepted submissions in the snapshot' }, { value: '3,497', label: 'rejected submissions' }],
    essay: {
      callout: 'Jieyi Long and coauthors report the collaborative work in the linked paper. Shaan Patel is a coauthor listed among the named leaderboard contributors. This note follows the collective result.',
      tldr: {
        problem: 'Minimize the resource product Q × T of reversible secp256k1 point-addition circuits inside Shor’s algorithm via an open public evaluator.',
        fix: 'Collaborative open autoresearch leaderboard (ecdsa.fail) scoring proposed circuits by logical qubits Q times Toffoli count T.',
        proof: '4,586 recorded submissions (712 accepted, 3,497 rejected, 370 failed): best Q × T fell 12.14× from 10.75B (2,715 Q × 3.96M T) to 0.886B (1,227 Q × 721,696 T) by Nov 20, 2026.',
        boundary: 'Covers one arithmetic subroutine rather than end-to-end fault-tolerant Shor costs; sampled snapshot does not establish absence of evaluator bugs.',
      },
      sections: [
        { title: 'What the score rewards', body: [
          'The leaderboard combines a count of logical qubits, $Q$, with a count of Toffoli gates, $T$. A lower product $Q \\times T$ wins. A submission can therefore use more of one resource and still improve the score.',
          'The product is a convenient ordering, not a physical price. A machine short of qubits may prefer a different point on the frontier than one constrained by gate count.',
        ] },
        { title: 'Reading a record curve', body: [
          'The curve keeps the best score seen so far. It can only improve or stay flat. Rejected attempts disappear from that line, which makes a long search look deceptively orderly.',
          'The archived series ends on November 20 with 1,227 qubits and 721,696 Toffoli gates. Their product is 885,520,992. Use the paper for its own reporting window and full author list.',
        ],
        figures: [
          {
            kind: 'curve',
            title: 'Best accepted Q × T score trajectory (log scale, steps 1 → 712)',
            xLabel: 'Accepted step index (2026-05-30 → 2026-11-20)',
            yLabel: 'Q × T (billions, log scale)',
            yLog: true,
            yUnit: 'B',
            xTicks: [
              { at: 1, label: '1 · May 30' },
              { at: 126, label: '126 · Jun 2' },
              { at: 351, label: '351 · Jun 19' },
              { at: 501, label: '501 · Aug 23' },
              { at: 712, label: '712 · Nov 20' },
            ],
            series: [
              {
                label: 'Best Q × T (billions)',
                tone: 'good',
                step: true,
                points: [
                  { x: 1, y: 10.753, note: '2,715 Q · 3.96M T' },
                  { x: 11, y: 10.347, note: '2,708 Q · 3.82M T' },
                  { x: 26, y: 7.756, note: '2,310 Q · 3.36M T' },
                  { x: 51, y: 5.935, note: '2,309 Q · 2.57M T' },
                  { x: 76, y: 5.158, note: '2,002 Q · 2.58M T' },
                  { x: 126, y: 2.615, note: '1,543 Q · 1.69M T' },
                  { x: 176, y: 2.228, note: '1,390 Q · 1.60M T' },
                  { x: 251, y: 1.968, note: '1,309 Q · 1.50M T' },
                  { x: 351, y: 1.647, note: '1,165 Q · 1.41M T' },
                  { x: 501, y: 1.161, note: '1,267 Q · 917K T' },
                  { x: 601, y: 0.971, note: '1,236 Q · 786K T' },
                  { x: 651, y: 0.916, note: '1,234 Q · 742K T' },
                  { x: 712, y: 0.886, note: '1,227 Q · 722K T' },
                ],
              },
            ],
            annotations: [
              { x: 1, y: 10.753, label: '10.75B start', dy: -12 },
              { x: 351, y: 1.647, label: '1,165 Q low', dy: -22 },
              { x: 712, y: 0.886, label: '0.886B (−91.8%)', dy: -18 },
            ],
            caption: 'Sampled from 144 points in /viz-data/ecdsa-autoresearch.json (4,586 total: 712 accepted, 3,497 rejected, 370 failed). Note step 351→501 traded +102 qubits to cut 497K Toffolis.',
          },
          {
            kind: 'table',
            title: 'Submission outcome breakdown & endpoint delta',
            head: ['Checkpoint / Status', 'Count / Q', 'Share / T', 'Q × T score'],
            rows: [
              ['Accepted improvements', '712', '15.5%', '10.75B → 0.886B'],
              ['Rejected (no win / invalid)', '3,497', '76.3%', 'Hidden from curve'],
              ['Failed runs', '370', '8.1%', 'Evaluator / build error'],
              ['Start (step 1, 2026-05-30)', '2,715 Q', '3,960,753 T', '10,753,444,395'],
              ['End (step 712, 2026-11-20)', '1,227 Q', '721,696 T', '885,520,992 (12.14× ↓)'],
            ],
            numericCols: [1, 2, 3],
            highlightRows: [4],
            highlight: [{ row: 4, col: 3, rank: 'best' }],
            caption: 'Only 15.5% of submissions moved the record line. Collaborative result by Jieyi Long et al. (v3.1 PDF).',
          },
        ] },
      ],
    },
    notShown: 'This measures one arithmetic component, not the resources required for an end-to-end computation.',
    limits: ['The snapshot is sampled. Its status counts do not account for every submission, and it does not establish the absence of evaluator errors.'],
    sources: [
      { label: 'Collaborative paper (PDF)', url: '/publications/ecdsafail-open-autoresearch-v3.1.pdf', why: 'Jieyi Long et al., version 3.1. See the author list and contributor statement for attribution.' },
      { label: 'Leaderboard', url: 'https://ecdsa.fail/', why: 'Live scores may differ from the archived trajectory.' },
    ],
  }),
  publication({
    slug: 'research-selection-os', name: 'Research Selection OS: Choosing Experiments Under a Budget',
    startedAt: '2026-09-07', updatedAt: '2026-10-14',
    dateNote: 'research-selection-os repo git history (11 commits, Sep 7–Oct 14, 2026)',
    category: 'evaluation', format: 'Technical note', people: 'Shaan Patel', restricted: true,
    question: 'Can a question expose a bad theory without improving the next prediction?',
    finding: 'A small example separates two reasons to run an experiment: distinguishing plausible rules and finding out that none of them fits.',
    results: [{ value: 'Diagnosis', label: 'Does any candidate rule fit?' }, { value: 'Prediction', label: 'What happens on an unseen input?' }],
    essay: {
      callout: 'You have one measurement left. Two rules predict the same reading at the first location and different readings at the second. Where do you look?',
      tldr: {
        problem: 'Separate experiments that discriminate between candidate models from experiments that falsify the entire candidate class under a fixed query budget.',
        fix: 'Worked noiseless diagnostic protocol comparing y = x vs. y = 2x across reserved unseen inputs and a matched-budget random selector.',
        proof: 'Analytical note only — shows how x = 0 separates neither rule yet falsifies both if y = 3, motivating dual scoring of forecast error and class-inadequacy calls.',
        boundary: 'Not a report of private benchmark numbers or autonomous discovery; measurement noise requires an explicit noise model and stopping rule.',
      },
      sections: [
        { title: 'A question on which everyone agrees', body: [
          'Suppose your two rules are $y=x$ and $y=2x$. At $x=1$, an answer of one favors the first rule. An answer of two favors the second. At zero, both predict zero. No amount of agreement there can tell the rules apart.',
          'Now imagine a reading of three at zero. Under a noiseless measurement assumption, that single observation rules out the whole list. It still leaves you without a rule for tomorrow.',
        ],
        figures: [
          {
            kind: 'table',
            title: 'Diagnostic payoff table: candidate discrimination vs. model-class falsification',
            head: ['Probe', 'Rule y = x', 'Rule y = 2x', 'Observed y = 3', 'Value of query'],
            rows: [
              ['x = 0 (shared)', '0', '0', 'Falsifies both', 'Diagnosis only (zero split)'],
              ['x = 1 (split)', '1', '2', 'Falsifies both', 'Discriminates y=x vs y=2x'],
            ],
            caption: 'Worked noiseless example from the technical note. Under noise, a single surprise is insufficient without a calibrated stopping rule.',
          },
        ] },
        { title: 'Score the forecast first', body: [
          'For a synthetic comparison, fix the number of queries and reserve unseen inputs before selection begins. Give a random policy the same allowance. Record the cost of choosing where to look, including the candidates the selector considered and discarded.',
          'Score predictions on the reserved inputs. Separately count correct decisions that the rule list was inadequate. A selector that calls every case exceptional needs to pay for the false alarms.',
        ] },
      ],
    },
    notShown: 'This is a worked example, not a report of private benchmark results or a claim of autonomous discovery.',
    limits: ['With measurement noise, a single disagreement is no longer decisive. An experiment needs a noise model and a stopping rule.'],
    sources: [
      { label: 'Background reading', url: 'https://doi.org/10.1214/aoms/1177728069', why: 'D. V. Lindley, On a Measure of the Information Provided by an Experiment. Background on design, not evidence for this project.' },
      ledger,
    ],
  }),
  publication({
    slug: 'evidence-bounded-ai', name: 'Evidence-Bounded AI: What Evidence Is Enough to Trust a Learning System?',
    startedAt: '2026-11-18', updatedAt: '2026-12-19',
    dateNote: 'evidence-bounded-intelligence essay first committed Nov 18, updated Dec 19, 2026',
    category: 'evaluation', format: 'Perspective', people: 'Shaan Patel',
    question: 'What should change when a model passes an evaluation?',
    finding: 'Start with the decision a person is about to delegate. The evidence needed for a draft is different from the evidence needed to send it.',
    results: [{ value: 'Draft', label: 'a person can still revise the text' }, { value: 'Send', label: 'another person may rely on the promise' }],
    essay: {
      callout: 'A writing assistant turns “about 2 weeks” into “2 weeks.” The deadline looks tidier. The person doing the work has just made a stronger promise.',
      tldr: {
        problem: 'Decide how much authority an AI system earns from passing an automated benchmark score.',
        fix: 'Action-scoped delegation rubric: tie each permission (draft vs. send) to a concrete failure mode, a test able to detect it, and a named human able to reverse it.',
        proof: 'Illustrated with the real Idiolect pair email.negotiation.002 where numeral recall passed while the qualifier “about” vanished.',
        boundary: 'Governance perspective, not an empirically validated deployment threshold; human review only helps when the reviewer holds context, authority, and time.',
      },
      sections: [
        { title: 'What the test could see', body: [
          'The example comes from an Idiolect evaluation. A numeral check can confirm that the number survived the rewrite. A reader notices the missing qualification. Both judgments can be correct because they answer different questions.',
          'For a drafting tool, showing the two versions together lets the author catch the difference. Giving the tool permission to send the message removes that opportunity. The writing score has not changed.',
        ],
        figures: [
          {
            kind: 'table',
            title: 'Permission boundary by error reversibility (email.negotiation.002)',
            head: ['Delegated action', 'Failure visibility', 'If “about” vanishes', 'Required gate'],
            rows: [
              ['Draft side-by-side', 'Author sees diff', 'Corrected before sending', 'Numeral + entailment check'],
              ['Auto-send to client', 'Hidden until reply', 'Creates binding deadline', 'Human sign-off / qualifier audit'],
            ],
            caption: 'Passing the exact same automated check supports drafting authority without supporting autonomous commitment.',
          },
        ] },
        { title: 'A decision that can be withdrawn', body: [
          'For each proposed permission, write down an error that would make you withdraw it. Choose a test that could reveal that error and name the person who can reverse the decision.',
          'If a test cannot distinguish an estimate from a commitment, keep the final decision with the writer. That is a specific limit on one action, not a verdict on the model as a whole.',
        ] },
      ],
    },
    notShown: 'This is a proposal for assigning responsibility, not a validated threshold for deployment.',
    limits: ['A review step only helps if the reviewer has the context, authority and time to disagree.'],
    sources: [
      { label: 'Original essay', url: '#writing/evidence-bounded-intelligence', why: 'Evidence-Bounded Intelligence: Why Authority Over AI Systems Should Follow Evidence, Not Capability.' },
      { label: 'Idiolect', url: '#/research/idiolect', why: 'The original email pair and the limits of numerical recall.' },
    ],
  }),
  publication({
    slug: 'veriloop', name: 'Veriloop: When Self-Improvement Learns to Fool Its Evaluator',
    startedAt: '2026-11-27', updatedAt: '2026-12-03',
    dateNote: 'veriloop repo git history (29 commits, Nov 27–Dec 3, 2026)',
    category: 'evaluation', format: 'Technical note', people: 'Shaan Patel', restricted: true,
    question: 'What would convince you that a change improved the system?',
    finding: 'A score can rise because the proposal improved, because the test became familiar, or because the procedure changed. Each explanation calls for a different check.',
    results: [{ value: 'Before', label: 'fix the task, budget and acceptance rule' }, { value: 'After', label: 'compare the selected change on fresh cases' }],
    essay: {
      callout: 'Imagine editing a paragraph until a reader says it is clearer. After fifty drafts, you know quite a bit about that reader. What will a second reader think?',
      tldr: {
        problem: 'Separate genuine self-improvement from evaluator overfitting, search-budget inflation, or silent harness drift.',
        fix: 'Pre-commit task, budget, and acceptance rule; archive losing proposals alongside winners; evaluate exactly one chosen revision on fresh sealed cases.',
        proof: 'Evaluation protocol note linking Holdout Ledger (adaptive overfitting bounds) and Idiolect (shared selection/eval signal).',
        boundary: 'Does not report restricted implementation results; fresh cases can share blind spots with the original suite, so records aid inspection rather than guarantee correctness.',
      },
      sections: [
        { title: 'Keep the losing proposals', body: [
          'A record of the winner leaves out the number of chances it had to win. A useful record pairs each proposal with the baseline, the evaluation version and the feedback returned. Keep the rejections, too.',
          'If different attempts use different budgets, a better result might simply reflect more computation. Run the baseline under the same allowance before crediting a new method.',
        ],
        figures: [
          {
            kind: 'flow',
            title: 'Minimum tamper-evident self-improvement evaluation loop',
            steps: ['Freeze rule & budget', 'Log wins + rejections', 'Pick 1 candidate', 'Score on fresh holdout'],
            tail: 'Opening the holdout to iterate promotes it into training data.',
            caption: 'Protocol checklist for auditing iterative optimization claims without losing track of selection count.',
          },
        ] },
        { title: 'Give the second reader one draft', body: [
          'Choose one version before opening a fresh evaluation. Compare it with the original on the same cases. Report the pairs where the revision did worse alongside the ones where it helped.',
          'If the result sends the author back to the desk, the second reader has joined the editing process. The next claim of independent improvement needs new evidence.',
        ] },
      ],
    },
    notShown: 'This note describes how to evaluate a loop. It does not report results from the restricted implementation.',
    limits: ['Independent cases can still reflect the same blind spot as the original test. A preserved record makes a decision inspectable, not necessarily correct.'],
    sources: [ledger, { label: 'Idiolect', url: '#/research/idiolect', why: 'A concrete case where a selection signal also appears in the reported evaluation.' }],
  }),
]
