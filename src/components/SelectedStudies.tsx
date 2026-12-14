import editorial from '../editorial.json'

import { selected } from '../studies'

// Decorative chapter marks, not plots of the experiments.
function Engraving({ slug }: { slug: keyof typeof selected }) {
  return (
    <svg viewBox="0 0 180 62" width="180" height="62" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth=".72">
      {Array.from({length: 21}, (_, i) => {
        const t = i / 20
        if (slug === 'platos-key') return <ellipse key={i} cx="90" cy="31" rx="67" ry="17" transform={`rotate(${(t - .5) * 42} 90 31)`} />
        if (slug === 'holdout-ledger') return <path key={i} d={`M8 31 C65 31 43 ${t*56} 95 ${4+t*54} S136 ${58-t*54} 172 ${4+t*54}`} />
        return <path key={i} d={`M5 ${27+8*t} C40 ${-35+130*t} 56 ${110-148*t} 90 31 S136 ${-37+135*t} 175 ${24+14*t}`} />
      })}
    </svg>
  )
}

export function SelectedStudies() {
  return (
    <nav className="selections" aria-label="Selected studies">
      {(Object.keys(selected) as (keyof typeof selected)[]).map((slug, index) => (
        <a key={slug} href={`#/research/${slug}`}>
          <Engraving slug={slug} />
          <span className="folio">0{index + 1} / {selected[slug]}</span>
          <strong>{editorial[slug].question} <i aria-hidden="true">↗</i></strong>
          <span>{editorial[slug].finding}</span>
          <span className="selection-limit"><b>Limit</b> {editorial[slug].limit}</span>
        </a>
      ))}
    </nav>
  )
}
