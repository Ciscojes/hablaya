import { useEffect, useMemo, useState } from 'react'
import { BASIC_LEVEL } from '../content'
import { MissionChat } from '../components/MissionChat'
import { PronounceCard } from '../components/PronounceCard'
import { ChoiceQuiz, DoneCard, Header, ProgressBar } from '../components/ui'
import { Icon } from '../components/Icon'
import { buildDaily, DAILY_BLOCKS } from '../lib/daily'
import { completedUnits, currentUnit, streak, todayKey, type Progress } from '../lib/progress'
import { ListeningBlock } from './parts'

const TOTAL = 15 * 60

export function Daily({ progress, onBack, onFinish, onSoundError }: { progress: Progress; onBack: () => void; onFinish: () => void; onSoundError: (id: string) => void }) {
  const studied = useMemo(() => {
    const done = completedUnits(progress, BASIC_LEVEL.length)
    const cur = currentUnit(progress, BASIC_LEVEL.length)
    return Array.from(new Set([...done, cur]))
  }, [progress])
  const challenge = useMemo(() => buildDaily(BASIC_LEVEL, studied, todayKey()), [studied])
  const [started, setStarted] = useState(false)
  const [block, setBlock] = useState(0)
  const [blockDone, setBlockDone] = useState(false)
  const [pron, setPron] = useState(0)
  const [pronReady, setPronReady] = useState(false)
  const [left, setLeft] = useState(TOTAL)
  const finished = block >= DAILY_BLOCKS.length

  useEffect(() => {
    if (!started || finished) return
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [started, finished])

  useEffect(() => {
    if (finished) onFinish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished])

  const nextBlock = () => {
    setBlock((b) => b + 1)
    setBlockDone(false)
    window.scrollTo(0, 0)
  }

  const mm = Math.floor(left / 60)
  const ss = String(left % 60).padStart(2, '0')
  const timer = (
    <span className="chip" style={{ fontWeight: 700, color: left === 0 ? 'var(--green-ink)' : 'var(--ink)' }} aria-label="Tiempo restante">
      <Icon name="clock" size={16} /> {mm}:{ss}
    </span>
  )

  if (!started) {
    return (
      <>
        <Header kicker="Reto diario" title="15 minutos de inglés" onBack={onBack} />
        <div className="hero" style={{ background: 'var(--orange)' }}>
          <span className="label" style={{ color: '#ffedd5' }}>Racha actual</span>
          <span style={{ fontSize: 28, fontWeight: 800 }}>{streak(progress.days)} {streak(progress.days) === 1 ? 'día seguido' : 'días seguidos'}</span>
          <span className="small">Saca el teléfono, ponte los audífonos y practica. Todo con lo que ya estudiaste.</span>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          {DAILY_BLOCKS.map((b, i) => (
            <div key={b.key} className="unit-row" style={{ cursor: 'default' }}>
              <span className="dot" style={{ background: 'var(--blue-soft)', color: 'var(--blue-dark)' }}>{i + 1}</span>
              <span className="grow" style={{ fontWeight: 700 }}>{b.label}</span>
              <span className="small muted">{b.minutes} min</span>
            </div>
          ))}
        </div>
        <div className="spacer" />
        <button className="btn orange block" onClick={() => setStarted(true)}>
          <Icon name="bolt" color="#fff" size={18} /> Empezar el reto
        </button>
      </>
    )
  }

  if (finished) {
    return (
      <>
        <Header kicker="Reto diario" title="¡Reto completado!" onBack={onBack} />
        <DoneCard title={`¡Racha de ${streak([...progress.days, todayKey()])} ${streak([...progress.days, todayKey()]) === 1 ? 'día' : 'días'}!`} text="Hoy practicaste repaso, pronunciación, listening y una conversación completa. Vuelve mañana para mantener tu racha." onContinue={onBack} label="Volver al inicio" />
      </>
    )
  }

  const meta = DAILY_BLOCKS[block]
  let content: React.ReactNode = null
  if (meta.key === 'review') {
    content = blockDone ? null : <ChoiceQuiz key="review" questions={challenge.review} onDone={() => setBlockDone(true)} doneLabel="Terminar repaso" />
  } else if (meta.key === 'pronunciation') {
    const item = challenge.pronunciation[pron]
    content = item ? (
      <div className="stack">
        <span className="small muted" style={{ fontWeight: 600 }}>Frase {pron + 1} de {challenge.pronunciation.length}</span>
        <PronounceCard key={item.text} text={item.text} es={item.es} onReady={() => setPronReady(true)} onAttempt={(r, sid) => { if (sid && r.score < 90) onSoundError(sid) }} />
        <button
          className="btn block"
          disabled={!pronReady}
          onClick={() => {
            setPronReady(false)
            if (pron + 1 >= challenge.pronunciation.length) setBlockDone(true)
            else setPron(pron + 1)
          }}
        >
          Siguiente
        </button>
        <button className="btn secondary small" onClick={() => setBlockDone(true)}>Saltar pronunciación</button>
      </div>
    ) : null
    if (blockDone) content = null
  } else if (meta.key === 'listening') {
    content = blockDone ? null : <ListeningBlock key="listen" {...challenge.listening} onDone={() => setBlockDone(true)} />
  } else {
    content = blockDone ? null : <MissionChat key="mission" mission={challenge.mission} onDone={() => setBlockDone(true)} />
  }

  return (
    <>
      <Header kicker={`Reto diario · ${block + 1} de ${DAILY_BLOCKS.length}`} title={meta.label} onBack={onBack} right={timer} />
      <ProgressBar value={(block / DAILY_BLOCKS.length) * 100} />
      {left === 0 && <div className="feedback ok small">¡Ya cumpliste tus 15 minutos! Termina este bloque y listo.</div>}
      {content}
      {blockDone && (
        <div className="stack" style={{ gap: 12, paddingTop: 12 }}>
          <div className="feedback ok"><strong>¡{meta.label} listo!</strong></div>
          <button className="btn block" onClick={nextBlock}>{block + 1 < DAILY_BLOCKS.length ? `Siguiente: ${DAILY_BLOCKS[block + 1].label}` : 'Terminar reto'}</button>
        </div>
      )}
    </>
  )
}
