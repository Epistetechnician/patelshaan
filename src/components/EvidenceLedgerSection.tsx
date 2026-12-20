import { useState } from 'react'
import {
  EVIDENCE_CHANGELOG,
  FEATURED_INSTRUMENTS,
  OPEN_CHALLENGES,
  STATUS_FILTERS,
  type EvidenceStatus,
} from '../data/epistemicLedger'

export function InstrumentsAndChallengesSection() {
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const copyCommand = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command)
      setCopiedId(id)
    } catch {
      setCopiedId(`err:${id}`)
    }
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === id || curr === `err:${id}` ? null : curr))
    }, 1500)
  }

  return (
    <>
      <section className="rp-section" id="instruments" aria-label="Featured instruments">
        <div className="rp-section-head">
          <h2>Featured Instruments</h2>
          <span>Tools, live sandboxes &amp; machine-readable artifacts</span>
        </div>
        <div className="rp-lab-grid">
          {FEATURED_INSTRUMENTS.map((item) => (
            <a
              key={item.title}
              className="rp-lab-card"
              href={item.href}
              {...(item.external ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              <span className="rp-lab-card__tag">{item.tag}</span>
              <h3>
                {item.title}{'\u00a0'}{item.external ? '↗' : '→'}
              </h3>
              <p>{item.desc}</p>
            </a>
          ))}
        </div>
      </section>

      <section className="rp-section" id="challenges" aria-label="Open falsification challenges">
        <div className="rp-section-head">
          <h2>Open Falsification Challenges</h2>
          <span>Exact baselines to beat &amp; commands to replay</span>
        </div>
        <div className="rp-challenges">
          {OPEN_CHALLENGES.map((ch) => (
            <article key={ch.id} className="rp-challenge-card">
              <div className="rp-challenge-card__head">
                <span className="rp-challenge-card__area">{ch.area}</span>
                <span className="rp-challenge-card__status">{ch.status}</span>
              </div>
              <h3>
                {ch.href ? <a href={ch.href}>{ch.title}{'\u00a0'}→</a> : ch.title}
              </h3>
              <dl className="rp-challenge-dl">
                <div>
                  <dt>Current claim</dt>
                  <dd>{ch.claim}</dd>
                </div>
                <div>
                  <dt>To falsify / beat</dt>
                  <dd>{ch.baseline}</dd>
                </div>
              </dl>
              <div className="rp-challenge-cmd">
                <code>{ch.command}</code>
                <button
                  type="button"
                  onClick={() => void copyCommand(ch.id, ch.command)}
                  aria-label={`Copy command for ${ch.title}`}
                >
                  {copiedId === ch.id ? 'Copied' : copiedId === `err:${ch.id}` ? 'Failed' : 'Copy'}
                </button>
              </div>
              <p className="rp-challenge-artifact">Artifact: {ch.artifact}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

export function EvidenceLedgerSection() {
  const [statusFilter, setStatusFilter] = useState<'all' | EvidenceStatus>('all')

  const visible =
    statusFilter === 'all'
      ? EVIDENCE_CHANGELOG
      : EVIDENCE_CHANGELOG.filter((entry) => entry.status === statusFilter)

  return (
    <section className="rp-section" id="changelog" aria-label="Evidence changelog and retractions">
      <div className="rp-section-head">
        <h2>Evidence Changelog &amp; Retractions</h2>
        <span>Live revisions, 1-seed demotions &amp; audit withdrawals</span>
      </div>

      <div
        className="rp-status-bar"
        role="tablist"
        aria-label="Filter evidence updates by status"
        onKeyDown={(e) => {
          const idx = STATUS_FILTERS.findIndex((f) => f.id === statusFilter)
          if (idx === -1) return
          let nextIdx = -1
          if (e.key === 'ArrowRight') nextIdx = (idx + 1) % STATUS_FILTERS.length
          else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + STATUS_FILTERS.length) % STATUS_FILTERS.length
          else if (e.key === 'Home') nextIdx = 0
          else if (e.key === 'End') nextIdx = STATUS_FILTERS.length - 1
          if (nextIdx === -1) return
          e.preventDefault()
          setStatusFilter(STATUS_FILTERS[nextIdx].id)
          const tabs = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')
          tabs[nextIdx]?.focus()
        }}
      >
        {STATUS_FILTERS.map((filter) => {
          const count =
            filter.id === 'all'
              ? EVIDENCE_CHANGELOG.length
              : EVIDENCE_CHANGELOG.filter((e) => e.status === filter.id).length
          const active = statusFilter === filter.id
          return (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`rp-status-pill${active ? ' is-active' : ''}`}
              data-status={filter.id}
              onClick={() => setStatusFilter(filter.id)}
            >
              <span>{filter.label}</span>
              <small>{count}</small>
            </button>
          )
        })}
      </div>

      <ol className="rp-changelog">
        {visible.map((entry) => (
          <li key={entry.id} className="rp-changelog__item" data-status={entry.status}>
            <div className="rp-changelog__meta">
              <time dateTime={entry.date}>{entry.date}</time>
              <span className={`rp-status-badge rp-status-badge--${entry.status}`}>
                {entry.statusLabel}
              </span>
              <code className="rp-changelog__repo">{entry.repo}</code>
              {entry.digest ? (
                <code className="rp-changelog__digest" title="SHA-256 digest prefix">
                  sha256:{entry.digest}
                </code>
              ) : null}
            </div>
            <h3>{entry.title}</h3>
            <p className="rp-changelog__summary">{entry.summary}</p>
            <p className="rp-changelog__scope">
              <strong>Scope ceiling:</strong> {entry.scopeCeiling}
            </p>
            {entry.href ? (
              <a className="rp-changelog__link" href={entry.href}>
                {entry.hrefLabel ?? 'Inspect'}{'\u00a0'}→
              </a>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  )
}
