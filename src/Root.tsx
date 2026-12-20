import { lazy, Suspense, useEffect, useState } from 'react'
import App from './App.tsx'

const loadResearch = () => import('./ResearchPage.tsx')
const ResearchModule = lazy(loadResearch)
const loadGrant = () => import('./GrantPage.tsx')
const GrantModule = lazy(loadGrant)
const loadStandaloneWriting = () => import('./components/WritingReader.tsx')
const StandaloneWritingModule = lazy(loadStandaloneWriting)

function readSavedLightMode(): boolean {
  try {
    return localStorage.getItem('rp-theme-v2') === 'light'
  } catch {
    return false
  }
}

export default function Root() {
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    const onChange = () => {
      const next = window.location.hash
      setHash(next)
      if ((next.startsWith('#/research') || next.toLowerCase().startsWith('#/grants/') || next === '#/') && !next.includes('?')) {
        window.scrollTo(0, 0)
      }
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const match = hash.match(/^#\/research\/?([\w-]*)(?:\?(.*))?$/)
  const params = new URLSearchParams(match?.[2])
  const writingMatch = hash.match(/^#\/writings?\/([\w-]+)(?:\?(.*))?$/)
  const writingParams = new URLSearchParams(writingMatch?.[2])
  const isGrantRoute = /^#\/grants\/holistic-ai-safety\/?$/i.test(hash)
  const isPaperRoute = Boolean(match) || isGrantRoute

  useEffect(() => {
    const next = hash
    if (next.startsWith('#/writing') && !next.includes('?')) {
      window.scrollTo(0, 0)
    }
  }, [hash])

  useEffect(() => {
    document.documentElement.classList.toggle('paper', isPaperRoute)
    const isLight = readSavedLightMode()
    document.documentElement.classList.toggle('light-mode', isLight)
    const themeMeta = document.getElementById('theme-color-meta')
    if (themeMeta) {
      themeMeta.setAttribute('content', isLight ? '#ffffff' : '#141414')
    }
  }, [isPaperRoute])

  if (isGrantRoute) {
    return (
      <Suspense fallback={<div className="rp" aria-busy="true" />}>
        <GrantModule />
      </Suspense>
    )
  }

  if (writingMatch?.[1]) {
    return (
      <Suspense fallback={<div className="wr-page" aria-busy="true" />}>
        <StandaloneWritingModule
          key={writingMatch[1]}
          slug={writingMatch[1]}
          section={writingParams.get('s') ?? undefined}
        />
      </Suspense>
    )
  }

  if (match) {
    return (
      <Suspense fallback={<div className="rp" aria-busy="true" />}>
        <ResearchModule key={match[1]} slug={match[1] || undefined} thread={params.get('t') ?? undefined} section={params.get('section') ?? undefined} />
      </Suspense>
    )
  }
  return <App />
}
