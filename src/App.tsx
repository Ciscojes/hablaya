import { useCallback, useEffect, useState } from 'react'
import { getUnit } from './content'
import type { PartKey } from './content/types'
import { PART_LABELS } from './content/types'
import { Icon } from './components/Icon'
import { TtsHelp } from './components/TtsHelp'
import { Header } from './components/ui'
import { emptyProgress, loadProgress, markDaily, markPart, recordSoundError, recordTest, saveProgress, type Progress } from './lib/progress'
import { stopSpeaking } from './lib/speech'
import { Daily } from './screens/Daily'
import { Home } from './screens/Home'
import { Onboarding } from './screens/Onboarding'
import { Practice } from './screens/Practice'
import { GrammarPart, ListeningPart, MissionPart, PronunciationPart, ReadingPart, TestPart, WritingPart } from './screens/parts'
import { ProgressScreen } from './screens/ProgressScreen'
import { UnitScreen } from './screens/UnitScreen'

type Tab = 'home' | 'daily' | 'practice' | 'progress'
type Route = { name: Tab } | { name: 'unit'; id: number } | { name: 'part'; id: number; part: PartKey }

// ?demo=1 desbloquea todas las unidades (útil para probar)
const unlockAll = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo')

export default function App() {
  const [progress, setProgress] = useState<Progress>(() => loadProgress())
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }])
  const route = stack[stack.length - 1]

  useEffect(() => saveProgress(progress), [progress])

  const go = useCallback((r: Route) => {
    stopSpeaking()
    setStack((s) => [...s, r])
    history.pushState({ depth: stack.length }, '')
    window.scrollTo(0, 0)
  }, [stack.length])

  const back = useCallback(() => {
    stopSpeaking()
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s))
    window.scrollTo(0, 0)
  }, [])

  const switchTab = (t: Tab) => {
    stopSpeaking()
    setStack([{ name: t }])
    window.scrollTo(0, 0)
  }

  // botón "atrás" del teléfono
  useEffect(() => {
    const onPop = () => back()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [back])

  if (!progress.onboarded) {
    return <Onboarding onFinish={(area) => setProgress((p) => ({ ...p, onboarded: true, area }))} />
  }

  let body: React.ReactNode = null
  let withNav = true

  if (route.name === 'home') {
    body = <Home progress={progress} unlockAll={unlockAll} openUnit={(id) => go({ name: 'unit', id })} openDaily={() => switchTab('daily')} />
  } else if (route.name === 'daily') {
    withNav = false
    body = <Daily progress={progress} onBack={() => switchTab('home')} onFinish={() => setProgress((p) => markDaily(p))} onSoundError={(id) => setProgress((p) => recordSoundError(p, id))} />
  } else if (route.name === 'practice') {
    body = <Practice onSoundError={(id) => setProgress((p) => recordSoundError(p, id))} />
  } else if (route.name === 'progress') {
    body = <ProgressScreen progress={progress} onArea={(area) => setProgress((p) => ({ ...p, area }))} onReset={() => { setProgress(emptyProgress()); setStack([{ name: 'home' }]) }} />
  } else if (route.name === 'unit') {
    const unit = getUnit(route.id)!
    withNav = false
    body = <UnitScreen unit={unit} progress={progress} onBack={back} openPart={(part) => go({ name: 'part', id: unit.id, part })} />
  } else if (route.name === 'part') {
    const unit = getUnit(route.id)!
    withNav = false
    const complete = () => {
      setProgress((p) => markPart(p, unit.id, route.part))
      back()
    }
    const common = { unit, onComplete: complete }
    const partBody = {
      grammar: <GrammarPart {...common} />,
      pronunciation: <PronunciationPart {...common} onSoundError={(id) => setProgress((p) => recordSoundError(p, id))} />,
      listening: <ListeningPart {...common} />,
      reading: <ReadingPart {...common} />,
      writing: <WritingPart {...common} />,
      mission: <MissionPart {...common} area={progress.area} />,
      test: <TestPart unit={unit} onScore={(s) => setProgress((p) => recordTest(p, unit.id, s))} onComplete={back} />,
    }[route.part]
    body = (
      <>
        <Header kicker={`${unit.id === 10 ? 'Examen final' : `Unidad ${unit.id}`} · ${unit.title}`} title={PART_LABELS[route.part]} onBack={back} />
        {partBody}
      </>
    )
  }

  return (
    <>
      <main className={`app ${withNav ? 'with-nav' : ''}`}>{body}</main>
      <TtsHelp />
      {withNav && (
        <nav className="nav" aria-label="Navegación principal">
          <div>
            {([
              ['home', 'home', 'Inicio'],
              ['daily', 'bolt', 'Reto 15 min'],
              ['practice', 'mic', 'Pronunciar'],
              ['progress', 'chart', 'Progreso'],
            ] as const).map(([t, icon, label]) => (
              <button key={t} className={route.name === t ? 'active' : ''} aria-current={route.name === t ? 'page' : undefined} onClick={() => switchTab(t)}>
                <Icon name={icon} size={22} />
                {label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </>
  )
}
