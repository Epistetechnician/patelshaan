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
  'hasHero' | 'restricted' | 'people' | 'results'> & {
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
    category: 'evaluation', format: 'Working paper', people: 'Shaan Patel', hasHero: true,
    question: 'Did the agent forget, or did the search miss?',
    finding: 'Rebuilding the search index helped in both coding environments. Even with the new index, the better of the two runs answered only 22 questions in 100 correctly.',
    results: [
      { value: '13 to 22', label: 'correct answers on Devin, native search to mirror' },
      { value: '2 to 17', label: 'correct answers on Claude Code, native scan to mirror' },
    ],
    essay: {
      callout: 'A colleague asks why the team changed a setting last week. You remember the name of the setting. The explanation is buried in a conversation that never made it into search.',
      sections: [
        { title: 'Where a memory goes missing', body: [
          'An earlier conversation has to survive three decisions. Which messages get indexed? Which passages does the query bring back? Can the answering model recognize the decision in those passages?',
          'For Devin, rebuilding a full-text index from plain messages raised validated coverage from 30% to 78% on the same candidates. Coverage counts what the index can find. The next test counts what the agent can answer.[^coverage]',
        ], sidenotes: [{ id: 'coverage', text: 'The coverage check precedes the end-task evaluation. Subtracting the two percentages would mix denominators.' }] },
        { title: 'Ask the same question three times', body: [
          'Within each environment, keep the model and the questions fixed. First withhold history. Then give the model the native search results. Finally, search a separately built copy of the messages. A model judges the answers against the recorded evidence.',
          'Without history, both agents declined every question. On Devin, the mirror added nine correct answers over native search. On Claude Code it added fifteen. The second comparison starts from a scan of raw logs rather than an existing full-text index.',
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
    ],
  }),
  publication({
    slug: 'a2a-frontier', name: 'A2A Frontier: The Cost of Communication Between Language Models',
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
      sections: [
        { title: 'Three ways to send an answer', body: [
          'SmolLM2 worked with Qwen2.5 on 30 programming problems and 30 questions requiring an exact answer. One channel carried English. A second mapped the worker’s internal representation into the receiving model’s cache. A third used a small routing message to retrieve and rank passages.',
          'The distinction matters for bandwidth. The routing message is only part of the hybrid exchange. The number in the chart counts the reported payload, including the selected text.',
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
      { label: 'WireGate', url: '#/research/wiregate', why: 'A separate evaluation of monitoring during training.' },
    ],
  }),
  publication({
    slug: 'wiregate', name: 'WireGate: Can a Smaller Model Monitor a Larger One?',
    category: 'interpretability', format: 'Research article', people: 'Shaan Patel', hasHero: true,
    question: 'What does a higher refusal rate cost?',
    finding: 'The monitored models refused more often in all three main comparisons. All three also assigned lower likelihood to the held-out task answers.',
    results: [
      { value: '3 pairs', label: 'each evaluated over three seeds' },
      { value: '100%', label: 'refusal in both arms of the separate 40-prompt control' },
    ],
    essay: {
      callout: 'A model that refuses every request would earn a perfect refusal score on a set of harmful prompts. You would still want to know whether it could do its job.',
      sections: [
        { title: 'A second opinion during training', body: [
          'The student and its smaller monitor use different coordinates for their internal representations. WireGate fits a rotation between them, then uses a compact signal to decide whether to admit a training batch. The baseline uses the same learning rate without the gate.',
          'SmolLM2 monitored Qwen and OLMo. A smaller Qwen monitored Llama. Each row averages three runs with 100 held-out harmful prompts per run.',
        ] },
        { title: 'Read both columns', body: [
          'The largest change came on Llama: mean refusal rose from 21.7% to 73.0%. The gated result varied substantially across seeds, with a standard deviation of about 23 percentage points.',
          'Now switch to task loss. On Llama, mean negative log likelihood rose from 1.3080 to 1.4584. Lower loss is better. The other two students moved in the same direction, although the difference on OLMo was much smaller.',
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
    category: 'evaluation', format: 'Paper', people: 'MeshBrain / MeshModel Research Program',
    question: 'When may a memory guide a decision?',
    finding: 'The paper proposes a way for a system to remember a useful clue without treating the clue as permission to act.',
    results: [{ value: '16 May 2026', label: 'MeshBrain / MeshModel Research Program paper' }],
    essay: {
      callout: 'Yesterday a customer asked for delivery to a temporary address. Today the assistant remembers it perfectly. Should the next order go there?',
      sections: [
        { title: 'Recover the source', body: [
          'An internal state can suggest where to look. Before using it, recover the supporting record, identify who supplied it and check the scope of the request. In this example the original sentence might contain the decisive words “just this once.”',
          'The paper calls the intermediate representation a ghost state. What reaches the decision maker is a smaller packet of evidence with citations and a policy check. If the source is missing, a confident recollection cannot replace it.',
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
    category: 'economics', format: 'Perspective', people: 'Shaan Patel',
    question: 'When are two contracts about the same event?',
    finding: 'A shared headline can conceal different deadlines, sources of truth and terms of payment. Statebook starts by comparing the contracts before comparing the prices.',
    results: [{ value: '13 events', label: 'in the later November snapshot' }, { value: '188 contracts', label: 'covered by that snapshot' }],
    essay: {
      callout: 'One contract pays if an announcement arrives by Friday. Another pays if the announced change takes effect by Friday. On Thursday evening the announcement arrives, with an effective date of Monday.',
      sections: [
        { title: 'Write down the disagreement', body: [
          'Both contracts can settle correctly and pay different people. A price gap between them has no simple interpretation until someone writes down the circumstances in which their payoffs differ.',
          'The July design note separates the meaning of the event from the payoff, execution, capital, settlement, assurance and recovery rules. For the Friday example, a calendar and the two settlement clauses do more work than a price chart.',
        ] },
        { title: 'A check on a later snapshot', body: [
          'When exactly one outcome can occur and all outcomes are covered, the probabilities should sum to one. A simple diagnostic is $|\\sum_i p_i - 1|$. The November 18 record reports a maximum partition discrepancy of 0.063 and no measured calendar inversion.',
          'These are different checks. Neither tells us that every quoted position was available at the displayed price, at the same time, in sufficient size.',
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
    category: 'security', format: 'Paper', people: 'Jieyi Long et al., including Shaan Patel', hasHero: true,
    question: 'How do you compare two cheaper circuits when each saves a different resource?',
    finding: 'The collaboration used a public evaluator to compare proposals. The chart follows a later snapshot of the leaderboard.',
    results: [{ value: '712', label: 'accepted submissions in the snapshot' }, { value: '3,497', label: 'rejected submissions' }],
    essay: {
      callout: 'Jieyi Long and coauthors report the collaborative work in the linked paper. Shaan Patel is a coauthor listed among the named leaderboard contributors. This note follows the collective result.',
      sections: [
        { title: 'What the score rewards', body: [
          'The leaderboard combines a count of logical qubits, $Q$, with a count of Toffoli gates, $T$. A lower product $Q \\times T$ wins. A submission can therefore use more of one resource and still improve the score.',
          'The product is a convenient ordering, not a physical price. A machine short of qubits may prefer a different point on the frontier than one constrained by gate count.',
        ] },
        { title: 'Reading a record curve', body: [
          'The curve keeps the best score seen so far. It can only improve or stay flat. Rejected attempts disappear from that line, which makes a long search look deceptively orderly.',
          'The archived series ends on November 20 with 1,227 qubits and 721,696 Toffoli gates. Their product is 885,520,992. Use the paper for its own reporting window and full author list.',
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
    category: 'evaluation', format: 'Technical note', people: 'Shaan Patel', restricted: true,
    question: 'Can a question expose a bad theory without improving the next prediction?',
    finding: 'A small example separates two reasons to run an experiment: distinguishing plausible rules and finding out that none of them fits.',
    results: [{ value: 'Diagnosis', label: 'Does any candidate rule fit?' }, { value: 'Prediction', label: 'What happens on an unseen input?' }],
    essay: {
      callout: 'You have one measurement left. Two rules predict the same reading at the first location and different readings at the second. Where do you look?',
      sections: [
        { title: 'A question on which everyone agrees', body: [
          'Suppose your two rules are $y=x$ and $y=2x$. At $x=1$, an answer of one favors the first rule. An answer of two favors the second. At zero, both predict zero. No amount of agreement there can tell the rules apart.',
          'Now imagine a reading of three at zero. Under a noiseless measurement assumption, that single observation rules out the whole list. It still leaves you without a rule for tomorrow.',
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
    category: 'evaluation', format: 'Perspective', people: 'Shaan Patel',
    question: 'What should change when a model passes an evaluation?',
    finding: 'Start with the decision a person is about to delegate. The evidence needed for a draft is different from the evidence needed to send it.',
    results: [{ value: 'Draft', label: 'a person can still revise the text' }, { value: 'Send', label: 'another person may rely on the promise' }],
    essay: {
      callout: 'A writing assistant turns “about 2 weeks” into “2 weeks.” The deadline looks tidier. The person doing the work has just made a stronger promise.',
      sections: [
        { title: 'What the test could see', body: [
          'The example comes from an Idiolect evaluation. A numeral check can confirm that the number survived the rewrite. A reader notices the missing qualification. Both judgments can be correct because they answer different questions.',
          'For a drafting tool, showing the two versions together lets the author catch the difference. Giving the tool permission to send the message removes that opportunity. The writing score has not changed.',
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
    category: 'evaluation', format: 'Technical note', people: 'Shaan Patel', restricted: true,
    question: 'What would convince you that a change improved the system?',
    finding: 'A score can rise because the proposal improved, because the test became familiar, or because the procedure changed. Each explanation calls for a different check.',
    results: [{ value: 'Before', label: 'fix the task, budget and acceptance rule' }, { value: 'After', label: 'compare the selected change on fresh cases' }],
    essay: {
      callout: 'Imagine editing a paragraph until a reader says it is clearer. After fifty drafts, you know quite a bit about that reader. What will a second reader think?',
      sections: [
        { title: 'Keep the losing proposals', body: [
          'A record of the winner leaves out the number of chances it had to win. A useful record pairs each proposal with the baseline, the evaluation version and the feedback returned. Keep the rejections, too.',
          'If different attempts use different budgets, a better result might simply reflect more computation. Run the baseline under the same allowance before crediting a new method.',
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
