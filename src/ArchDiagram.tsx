import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { archs } from './arch'
import { RichText } from './components/RichText'

type MermaidApi = {
  initialize: (config: Record<string, unknown>) => void
  render: (id: string, definition: string) => Promise<{ svg: string }>
}

declare global {
  interface Window {
    mermaid?: MermaidApi
  }
}

let mermaidLoader: Promise<MermaidApi> | null = null

function loadMermaid(): Promise<MermaidApi> {
  if (typeof window !== 'undefined' && window.mermaid) {
    return Promise.resolve(window.mermaid)
  }
  if (!mermaidLoader) {
    mermaidLoader = new Promise<MermaidApi>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = '/vendor/mermaid.min.js'
      script.async = true
      script.onload = () => {
        if (window.mermaid) resolve(window.mermaid)
        else reject(new Error('Mermaid failed to initialize'))
      }
      script.onerror = () => reject(new Error('Failed to load /vendor/mermaid.min.js'))
      document.head.appendChild(script)
    })
  }
  return mermaidLoader
}

function useIsLightMode(): boolean {
  const [light, setLight] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('light-mode') : false,
  )
  useEffect(() => {
    const sync = () => setLight(document.documentElement.classList.contains('light-mode'))
    sync()
    const mo = new MutationObserver(sync)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [])
  return light
}

export function ArchDiagram({ slug }: { slug: string }) {
  const spec = archs[slug]
  const light = useIsLightMode()
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [svg, setSvg] = useState<string>('')
  const [err, setErr] = useState<string>('')
  const seqRef = useRef(0)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const figureRef = useRef<HTMLElement>(null)
  const [nearby, setNearby] = useState(false)

  useEffect(() => {
    if (!figureRef.current || nearby) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNearby(true)
    }, {rootMargin: '600px'})
    observer.observe(figureRef.current)
    return () => observer.disconnect()
  }, [spec, nearby])

  useEffect(() => {
    if (!spec || !nearby) return
    let alive = true
    const renderId = `mmd-${rawId}-${++seqRef.current}`

    loadMermaid()
      .then(async (mermaid) => {
        if (!alive) return
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'loose',
          theme: 'base',
          fontFamily: 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          flowchart: {
            useMaxWidth: true,
            htmlLabels: true,
            curve: 'basis',
            nodeSpacing: 44,
            rankSpacing: 54,
            padding: 20,
            wrappingWidth: 360,
            subGraphTitleMargin: { top: 12, bottom: 28 },
          },
          sequence: {
            useMaxWidth: true,
            actorMargin: 44,
            boxMargin: 12,
            messageMargin: 38,
            mirrorActors: false,
            wrap: true,
          },
          themeVariables: light
            ? {
                background: '#ffffff',
                primaryColor: '#f6f8fa',
                primaryTextColor: '#1f2328',
                primaryBorderColor: '#4d7596',
                secondaryColor: '#f6f5f0',
                secondaryTextColor: '#1f2328',
                secondaryBorderColor: '#c98b1e',
                tertiaryColor: '#faf9f7',
                tertiaryTextColor: '#1f2328',
                tertiaryBorderColor: '#d8d4cc',
                lineColor: '#5b8aa6',
                textColor: '#1f2328',
                mainBkg: '#f6f8fa',
                nodeBorder: '#4d7596',
                clusterBkg: '#faf9f7',
                clusterBorder: '#d0d7de',
                actorBkg: '#f6f8fa',
                actorBorder: '#4d7596',
                actorTextColor: '#1f2328',
                actorLineColor: '#8c959f',
                signalColor: '#4d7596',
                signalTextColor: '#1f2328',
                noteBkgColor: '#f6f8fa',
                noteBorderColor: '#d0d7de',
                noteTextColor: '#1f2328',
                labelBoxBkgColor: '#ffffff',
                labelBoxBorderColor: '#d0d7de',
                labelTextColor: '#1f2328',
                edgeLabelBackground: '#ffffff',
                fontSize: '13.5px',
              }
            : {
                background: '#141414',
                primaryColor: '#1c2128',
                primaryTextColor: '#f0f3f6',
                primaryBorderColor: '#5b8aa6',
                secondaryColor: '#221f1a',
                secondaryTextColor: '#f0f3f6',
                secondaryBorderColor: '#e0a83f',
                tertiaryColor: '#181818',
                tertiaryTextColor: '#e6edf3',
                tertiaryBorderColor: '#30363d',
                lineColor: '#6ca2c2',
                textColor: '#f0f3f6',
                mainBkg: '#1c2128',
                nodeBorder: '#5b8aa6',
                clusterBkg: '#171a1f',
                clusterBorder: '#30363d',
                actorBkg: '#1c2128',
                actorBorder: '#5b8aa6',
                actorTextColor: '#f0f3f6',
                actorLineColor: '#484f58',
                signalColor: '#6ca2c2',
                signalTextColor: '#f0f3f6',
                noteBkgColor: '#1c2128',
                noteBorderColor: '#30363d',
                noteTextColor: '#e6edf3',
                labelBoxBkgColor: '#161b22',
                labelBoxBorderColor: '#30363d',
                labelTextColor: '#e6edf3',
                edgeLabelBackground: '#141414',
                fontSize: '13.5px',
              },
        })
        const out = await mermaid.render(renderId, spec.diagram)
        if (alive) {
          const pad = 18
          const paddedSvg = out.svg
            .replace(/viewBox="([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)"/, (_m, x, y, w, h) => {
              const vx = Number(x) - pad
              const vy = Number(y) - pad
              const vw = Number(w) + pad * 2
              const vh = Number(h) + pad * 2
              return `viewBox="${vx} ${vy} ${vw} ${vh}"`
            })
            .replace(/\sheight="[^"]*"/, '')
          setSvg(paddedSvg)
          setErr('')
        }
      })
      .catch((e: unknown) => {
        if (alive) setErr(e instanceof Error ? e.message : 'Diagram render error')
      })

    return () => {
      alive = false
    }
  }, [spec, light, rawId, nearby])

  useLayoutEffect(() => {
    const root = hostRef.current?.querySelector('svg')
    if (!root) return

    const toSvgBox = (el: SVGGraphicsElement) => {
      const ctm = root.getScreenCTM()
      if (!ctm) return null
      const inv = ctm.inverse()
      const r = el.getBoundingClientRect()
      if (!r.width && !r.height) return null
      const p1 = new DOMPoint(r.left, r.top).matrixTransform(inv)
      const p2 = new DOMPoint(r.right, r.bottom).matrixTransform(inv)
      return { x: p1.x, y: p1.y, width: p2.x - p1.x, height: p2.y - p1.y }
    }

    const nodes = Array.from(root.querySelectorAll<SVGGraphicsElement>('g.node'))
      .map((n) => toSvgBox(n))
      .filter((b): b is NonNullable<typeof b> => b !== null)

    const clusters = Array.from(root.querySelectorAll<SVGGElement>('g.cluster'))
    for (const cluster of clusters) {
      const rect = cluster.querySelector<SVGRectElement>(':scope > rect')
      const label = cluster.querySelector<SVGGElement>(':scope > g.cluster-label')
      if (!rect || !label) continue

      const rectBox = toSvgBox(rect)
      const labelBox = toSvgBox(label)
      if (!rectBox || !labelBox) continue

      const insideNodes = nodes.filter(
        (n) =>
          n.x + n.width > rectBox.x + 2 &&
          n.x < rectBox.x + rectBox.width - 2 &&
          n.y + n.height > rectBox.y + 2 &&
          n.y < rectBox.y + rectBox.height - 2,
      )
      if (!insideNodes.length) continue

      const minNodeY = Math.min(...insideNodes.map((n) => n.y))
      const neededGap = 14
      const overlap = labelBox.y + labelBox.height + neededGap - minNodeY
      if (overlap > 0) {
        const y = Number(rect.getAttribute('y') ?? 0)
        const h = Number(rect.getAttribute('height') ?? 0)
        rect.setAttribute('y', String(y - overlap))
        rect.setAttribute('height', String(h + overlap))

        const tf = label.getAttribute('transform') ?? ''
        const m = tf.match(/translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)/)
        if (m) {
          const tx = Number(m[1])
          const ty = Number(m[2]) - overlap
          label.setAttribute('transform', `translate(${tx}, ${ty})`)
        }
      }
    }

    try {
      const bb = root.getBBox()
      if (bb.width > 0 && bb.height > 0) {
        const pad = 20
        root.setAttribute(
          'viewBox',
          `${bb.x - pad} ${bb.y - pad} ${bb.width + pad * 2} ${bb.height + pad * 2}`,
        )
        root.removeAttribute('height')
      }
    } catch {
      // Ignore if SVG is not yet laid out
    }
  }, [svg])

  if (!spec) return null

  return (
    <figure ref={figureRef} className="arch arch-mermaid">
      <div className="arch-mermaid__head">
        <span>{spec.title}</span>
        <code>mermaid</code>
      </div>
      <div className="arch-mermaid__stage">
        {svg ? (
          <div ref={hostRef} className="arch-mermaid__svg" dangerouslySetInnerHTML={{ __html: svg }} />
        ) : err ? (
          <pre className="arch-mermaid__fallback">{spec.diagram}</pre>
        ) : (
          <div className="arch-mermaid__loading">Rendering architecture graph…</div>
        )}
      </div>
      <figcaption>
        <RichText text={spec.caption} />
      </figcaption>
    </figure>
  )
}
