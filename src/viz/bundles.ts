type Source = { path: string; scope?: string; sha256: string }
type Bundle = { sha256: string; bytes: number; sources: Source[] }
type Manifest = { bundles: Record<string, Bundle> }

async function fetchBytes(url: string, cache: RequestCache) {
  const response = await fetch(url, {cache})
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`)
  return response.arrayBuffer()
}

async function check(bytes: ArrayBuffer, expected: string, file: string) {
  if (!crypto.subtle) throw new Error('SHA-256 needs HTTPS or localhost.')
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const actual = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
  if (actual !== expected) throw new Error(`Digest mismatch for ${file}: got ${actual}, expected ${expected}`)
}

let manifest: Promise<Manifest> | undefined
const cache = new Map<string, Promise<unknown>>()

export async function checkBundle(file: string, fresh = false) {
  const policy = fresh ? 'no-cache' : 'default'
  if (fresh || !manifest) {
    manifest = fetchBytes('/viz-data/viz-manifest.json', policy)
      .then(bytes => JSON.parse(new TextDecoder().decode(bytes)))
      .catch(error => { manifest = undefined; throw error })
  }
  const [bytes, index] = await Promise.all([fetchBytes(`/viz-data/${file}`, policy), manifest])
  const entry = index.bundles[file]
  if (!entry) throw new Error(`No manifest entry for ${file}`)
  await check(bytes, entry.sha256, file)
  if (bytes.byteLength !== entry.bytes) throw new Error(`Length mismatch for ${file}`)
  const publicSources = entry.sources.filter(s => s.path.startsWith('site/public/evidence/'))
  if (fresh) await Promise.all(publicSources.map(async source => {
    const path = source.path.slice('site/public'.length)
    await check(await fetchBytes(path, policy), source.sha256, path)
  }))
  return {entry, publicCount: publicSources.length, data: JSON.parse(new TextDecoder().decode(bytes)) as unknown}
}

export function loadFigure(file: string) {
  const pending = cache.get(file)
  if (pending) return pending
  const request = checkBundle(file).then(result => result.data).catch(error => {
    cache.delete(file)
    throw error
  })
  cache.set(file, request)
  return request
}
