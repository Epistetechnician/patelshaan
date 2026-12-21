import type { FieldStrand } from './field'
import editorial from './editorial.json'

const copy = editorial.idiolect
export const idiolect: FieldStrand = {
  slug: 'idiolect', kind: 'field', category: 'evaluation', name: 'Idiolect',
  status: 'Prose experiment', year: '2026',
  startedAt: '2026-12-11', updatedAt: '2026-12-12',
  dateNote: 'local idiolect-14b created Dec 11; evidence exported Dec 12, 2026',
  question: copy.question, headline: copy.finding, tagline: copy.question, notShown: copy.limit,
  threads: [], shelf: [], people: 'Shaan Patel',
  results: [
    { value: '30.5 → 8.2', label: 'Slop Index, lower is closer to the reference texts' },
    { value: '1,120', label: 'paired drafts and rewrites' },
    { value: '82.89%', label: 'mean literal numeral recall on 760 drafts containing numbers' },
  ],
  essay: {
    callout: 'A developer says two extra features will extend the timeline by “about 2 weeks.” The rewrite promises “2 weeks.” The number survived. The word that made it an estimate disappeared.',
    tldr: {
      problem:
        'Measure whether stripping model syntax through a note-taking bottleneck reduces templated “slop” prose without corrupting factual commitments.',
      fix:
        'Two-stage Qwen3-14B-Base rewrite pipeline: extract factual notes, sample k = 4 candidates from human-prose LoRA, and select using structure, numeric overlap, and NLI entailment.',
      proof:
        'Combined Slop Index fell from 30.5 (claude-sonnet-5) to 8.2 (−73.1%; templating 57.5 → 3.9, cleanest in 100% of 500 random reweightings across 19 systems) on 1,120 paired drafts.',
      boundary:
        'Literal numeral recall was only 82.89% (n = 760), entailment both selected and scored candidates, and subtle epistemic qualifiers (“about 2 weeks” → “2 weeks”) still vanished.',
    },
    sections: [
      {
        title: 'Taking a sentence apart',
        body: [
          'I wanted to know how much of a draft’s rhythm survives if the next writer never sees the sentences. So the first model takes notes. It keeps the people, the amounts, the dates and who said what, and tries to leave the syntax behind.',
          'A second model writes from those notes. It starts with Qwen3-14B-Base, adapted on pairs of notes and human prose written before 2022. For each draft the pipeline considers four versions. Structure, numeric overlap and a model’s estimate of entailment help choose among them.[^selection]',
        ],
        sidenotes: [{id: 'selection', text: 'Entailment helps select a candidate and is also reported as a metric. It is not an independent assessment of the result.'}],
      },
      {
        title: 'The repeated opening',
        body: [
          'One polite opening in one email is unremarkable. Write a hundred emails and the same opening starts to give the game away. This is where rewriting made the largest difference: the templating score fell from 57.5 to 3.9.',
          'The test used ten drafts from Claude Sonnet 5 for each of 112 scenarios. The combined index fell by $(30.5 - 8.2) / 30.5 \\approx 73.1\\%$. A score near zero means the statistic resembles that of the reference corpus. It says nothing about whether the sentence was worth writing.',
        ],
        figures: [
          {
            kind: 'table',
            title: 'Slop Index component breakdown (lower = closer to pre-2022 human reference)',
            head: ['System', 'Overall', 'Conciseness', 'Templating', 'Rhythm', 'Tells', 'Rank (500 boot.)'],
            rows: [
              ['mistral-large', '40.6', '4.7', '91.2', '6.1', '43.2', '19 (19)'],
              ['gpt-5.6-sol', '31.7', '2.7', '72.3', '13.7', '30.8', '15 (12–17)'],
              ['claude-sonnet-5 (source)', '30.5', '12.9', '57.5', '6.0', '32.9', '12 (11–16)'],
              ['gpt-5.4-mini', '26.8', '3.6', '56.3', '18.3', '27.1', '9 (8–11)'],
              ['deepseek-v4-pro', '23.8', '19.2', '24.8', '1.2', '43.0', '5 (2–11)'],
              ['kimi-k2p6', '21.1', '8.0', '32.2', '12.6', '35.5', '2 (2–4)'],
              ['idiolect-14b (rewrite)', '8.2', '5.6', '3.9', '0.0', '27.3', '1 (1)'],
            ],
            numericCols: [1, 2, 3, 4, 5],
            highlightRows: [6],
            highlight: [
              { row: 6, col: 1, rank: 'best' },
              { row: 5, col: 1, rank: 'second' },
              { row: 1, col: 2, rank: 'best' },
              { row: 3, col: 2, rank: 'second' },
              { row: 6, col: 3, rank: 'best' },
              { row: 4, col: 3, rank: 'second' },
              { row: 6, col: 4, rank: 'best' },
              { row: 4, col: 4, rank: 'second' },
              { row: 3, col: 5, rank: 'best' },
              { row: 6, col: 5, rank: 'second' },
            ],
            caption: 'Representative slice of all 19 evaluated systems from /evidence/idiolect/scores.txt (weights: conciseness 0.35, templating 0.30, rhythm 0.20, tells 0.15; ceiling 3.0× human = 100). Sensitivity warning: exact ranking survived 0% of 500 random reweightings, though idiolect-14b stayed rank 1 in 100%.',
          },
          {
            kind: 'scatter',
            title: 'Templating vs. Tells across evaluated systems (lower-left is more human-like)',
            xLabel: 'Templating score',
            yLabel: 'Tells score',
            xDomain: [0, 100],
            yDomain: [22, 48],
            points: [
              { label: 'idiolect-14b', x: 3.9, y: 27.3, tone: 'good', pareto: true, note: 'Overall 8.2 · rhythm 0.0 · rank 1/19' },
              { label: 'deepseek-v4-pro', x: 24.8, y: 43.0, tone: 'muted', note: 'Overall 23.8 · conciseness 19.2' },
              { label: 'minimax-m3', x: 28.1, y: 41.5, tone: 'muted', note: 'Overall 23.1' },
              { label: 'kimi-k2p6', x: 32.2, y: 35.5, tone: 'muted', note: 'Overall 21.1 · rank 2/19' },
              { label: 'muse-spark-1.1', x: 39.9, y: 27.5, tone: 'muted', note: 'Overall 23.1 · rhythm 18.0' },
              { label: 'gpt-5.4-mini', x: 56.3, y: 27.1, tone: 'warn', pareto: true, note: 'Overall 26.8 · lowest Tells (27.1)' },
              { label: 'claude-sonnet-5', x: 57.5, y: 32.9, tone: 'bad', note: 'Source drafts · overall 30.5' },
              { label: 'gpt-5.6-sol', x: 72.3, y: 30.8, tone: 'muted', note: 'Overall 31.7 · lowest Conciseness (2.7)' },
              { label: 'mistral-large', x: 91.2, y: 43.2, tone: 'bad', note: 'Overall 40.6 · rank 19/19' },
            ],
            caption: 'Two-axis view showing why single indices mislead: idiolect-14b collapses templating (57.5 → 3.9) while gpt-5.4-mini slightly edges tells (27.1 vs 27.3). Values verbatim from /evidence/idiolect/scores.txt.',
          },
          {
            kind: 'bars',
            title: 'Source → Rewrite Slop Index by genre (claude-sonnet-5 → idiolect-14b)',
            max: 40,
            rows: [
              { label: 'Email · source', value: 34.7, tone: 'bad' },
              { label: 'Email · idiolect-14b', value: 7.3, note: '−79.0%', tone: 'good' },
              { label: 'Essay · source', value: 28.9, tone: 'bad' },
              { label: 'Essay · idiolect-14b', value: 8.7, note: '−69.9%', tone: 'good' },
              { label: 'Slack · source', value: 22.8, tone: 'bad' },
              { label: 'Slack · idiolect-14b', value: 5.5, note: '−75.9%', tone: 'good' },
              { label: 'Social · source', value: 35.6, tone: 'bad' },
              { label: 'Social · idiolect-14b', value: 11.3, note: '−68.3%', tone: 'good' },
            ],
            caption: '112 scenarios × 10 drafts across 4 genres (1,120 pairs). Style distance falls sharply across every genre; factual commitment preservation still requires human review.',
          },
        ],
      },
      {
        title: 'What the score missed',
        body: [
          'The classifier flagged no contradictions. Its mean entailment probability was 0.9158. Neither number settles the question a client might ask: did you promise me a date?',
          'In the 760 drafts containing numbers, the mean fraction of numerals recovered literally was 0.8289. Spelling a number out can cost a match. Keeping every digit can conceal a change in meaning. I would read the two sentences side by side before accepting either edit.',
        ],
        figures: [{
          kind: 'table', title: 'A negotiation email · email.negotiation.002',
          head: ['Draft', 'Rewrite'], rows: [['“will extend the timeline by about 2 weeks”', '“I’ll extend the timeline by 2 weeks”']],
          caption: 'Excerpts from the same benchmark pair. The qualifier matters as much as the number.',
        }],
      },
    ],
  },
  limits: [
    'Email, essays, Slack and social posts are not a test of long mathematical articles or of one author’s voice.',
    'The comparison changes several things at once. It cannot isolate the effect of post-training.',
    'The downloads contain aggregate scores and one example pair. Repeating the generation and grading would require the original inputs, models and scoring harness.',
  ],
  sources: [
    {label: 'Negotiation email, sample 1', url: '/evidence/idiolect/example.json', why: 'Read the entire draft and rewrite, including the missing qualifier.'},
    {label: 'Score log', url: '/evidence/idiolect/scores.txt', why: 'Compare the source and rewrite rows by genre and by measure.'},
    {label: 'Fidelity summary', url: '/evidence/idiolect/fidelity.json', why: 'Sample sizes, candidate count, classifier scores and numeric recall.'},
  ],
}
