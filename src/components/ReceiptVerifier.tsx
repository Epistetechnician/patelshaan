import { useState } from 'react'
import { studyData } from '../studies'
import { checkBundle } from '../viz/bundles'

export function ReceiptVerifier({ slug }: { slug: string }) {
  const entry = studyData[slug]
  const [state, setState] = useState<
    | { status: 'idle' }
    | { status: 'running' }
    | { status: 'ok'; result: Awaited<ReturnType<typeof checkBundle>>; elapsed: number }
    | { status: 'error'; message: string }
  >({ status: 'idle' })

  if (!entry) return null

  const verify = async () => {
    setState({ status: 'running' })
    try {
      const start = performance.now()
      const result = await checkBundle(entry.file, true)
      setState({status: 'ok', result, elapsed: Math.round(performance.now() - start)})
    } catch (err) {
      setState({
        status: 'error',
        message: err instanceof Error ? err.message : 'WebCrypto verification failed',
      })
    }
  }

  return (
    <div className="receipt-verifier">
      <div className="receipt-verifier__head">
        <div>
          <strong>Dataset integrity</strong>
          <div className="receipt-verifier__sub">{entry.label}</div>
        </div>
        <button type="button" onClick={verify} disabled={state.status === 'running'}>
          {state.status === 'running' ? 'Checking…' : state.status === 'ok' ? 'Check again' : 'Check SHA-256'}
        </button>
      </div>
      <div className="receipt-verifier__meta">
        <a href={`/viz-data/${entry.file}`} download>Download {entry.file}</a>
        <a href="/viz-data/viz-manifest.json">View manifest</a>
        {entry.ed25519 ? <code>Key ID (not checked): {entry.ed25519}…</code> : null}
      </div>
      <div className="receipt-verifier__result" role="status">
        {state.status === 'running' && 'Checking the extract and available source files…'}
        {state.status === 'ok' ? (
          <div>
            <span className="receipt-verifier__ok">SHA-256 matched · {state.result.entry.bytes.toLocaleString()} bytes · {state.elapsed} ms including download</span>
            <div>Bundle: <code>{state.result.entry.sha256}</code></div>
            {state.result.entry.sources.length ? <details>
              <summary>Source files: {state.result.publicCount} checked here, {state.result.entry.sources.length - state.result.publicCount} listed only</summary>
              {state.result.entry.sources.map((s, i) => {
                const published = s.path.startsWith('site/public/evidence/')
                return <p key={i}>
                  {published ? <>Checked: <a href={s.path.slice('site/public'.length)}>{s.path.slice('site/public/evidence/'.length)}</a></> : <>Listed only: {s.path}</>}
                  <br/><code>{s.sha256}</code>
                </p>
              })}
            </details> : <div>No source hashes published for this extract.</div>}
          </div>
        ) : state.status === 'error' ? (
          <span className="receipt-verifier__err">✗ {state.message}</span>
        ) : null}
      </div>
      <small>This checks files against the manifest on this site. It does not reproduce the experiment or authenticate its author.</small>
      {slug === 'playbox' && <div><small>Both original runs are archived. Their hashes are listed, but the source files are unavailable for comparison.</small></div>}
      {(slug === 'abzu-substrate' || slug === 'ecdsa-autoresearch') && <div><small>Only the extract can be checked. The original source hashes were not published.</small></div>}
      {slug === 'platos-key' && <div><small>Stage IDs in the bundle identify run payloads, not the source file hashes.</small></div>}
    </div>
  )
}
