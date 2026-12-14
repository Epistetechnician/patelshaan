import type { FieldStrand } from './field'
import editorial from './editorial.json'

const copy = editorial.idiolect
export const idiolect: FieldStrand = {
  slug: 'idiolect', kind: 'field', category: 'evaluation', name: 'Idiolect',
  status: 'Prose experiment', year: '2026',
  question: copy.question, headline: copy.finding, tagline: copy.question, notShown: copy.limit,
  threads: [], shelf: [], people: 'Shaan Patel',
  results: [
    { value: '30.5 → 8.2', label: 'Slop Index, lower is closer to the reference texts' },
    { value: '1,120', label: 'paired drafts and rewrites' },
    { value: '82.89%', label: 'mean literal numeral recall on 760 drafts containing numbers' },
  ],
  essay: {
    callout: 'A developer says two extra features will extend the timeline by “about 2 weeks.” The rewrite promises “2 weeks.” The number survived. The word that made it an estimate disappeared.',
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
