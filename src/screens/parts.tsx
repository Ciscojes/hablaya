import { useMemo, useState } from 'react'
import type { Area, Line, Unit } from '../content/types'
import { jobMissionFor } from '../content'
import { MissionChat, type MissionSummary } from '../components/MissionChat'
import { PronounceCard } from '../components/PronounceCard'
import { ChoiceQuiz, DoneCard, OrderExercise, ProgressBar, SpeakIcon } from '../components/ui'
import { Icon } from '../components/Icon'
import { buildUnitTest } from '../lib/daily'
import { PASS_SCORE } from '../lib/progress'
import { canSpeak, speak, SLOW_RATE, stopSpeaking } from '../lib/speech'
import { checkWriting, type WritingResult } from '../lib/writing'

interface PartProps {
  unit: Unit
  onComplete: () => void
}

// ---------- 1. Gramática ----------
export function GrammarPart({ unit, onComplete }: PartProps) {
  const g = unit.grammar
  const [phase, setPhase] = useState<'learn' | number | 'done'>('learn')

  if (phase === 'learn') {
    return (
      <div className="stack" style={{ gap: 14 }}>
        <div className="card">
          <span className="label" style={{ color: 'var(--blue)' }}>La regla</span>
          <h3 style={{ fontSize: 18 }}>{g.title}</h3>
          <ul className="clean">
            {g.points.map((p, i) => <li key={i}>{p}</li>)}
          </ul>
        </div>
        <div className="card">
          <span className="label">Ejemplos</span>
          {g.examples.map((ex, i) => (
            <div key={i} className="row" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <div className="en">{ex.en}</div>
                <div className="small muted">{ex.es}</div>
              </div>
              <SpeakIcon text={ex.en} />
            </div>
          ))}
        </div>
        {g.trap && (
          <div className="feedback warn">
            <strong>Trampa para latinos: </strong>
            {g.trap}
          </div>
        )}
        <div className="card">
          <span className="label">Vocabulario de la unidad</span>
          {unit.vocab.map((v, i) => (
            <div key={i} className="row">
              <span className="en grow">{v.en}</span>
              <span className="small muted" style={{ textAlign: 'right' }}>{v.es}</span>
            </div>
          ))}
        </div>
        <button className="btn block" onClick={() => setPhase(0)}>Practicar ({g.exercises.length} ejercicios)</button>
      </div>
    )
  }
  if (phase === 'done') return <DoneCard title="¡Gramática lista!" text="Ya tienes la base para la conversación de esta unidad." onContinue={onComplete} />

  const ex = g.exercises[phase]
  const next = () => setPhase(phase + 1 < g.exercises.length ? phase + 1 : 'done')
  return (
    <div className="stack">
      <span className="small muted" style={{ fontWeight: 600 }}>Ejercicio {phase + 1} de {g.exercises.length}</span>
      <ProgressBar value={(phase / g.exercises.length) * 100} />
      {ex.type === 'choice' ? (
        <ChoiceQuiz key={phase} questions={[ex]} onDone={next} doneLabel="Siguiente" />
      ) : (
        <OrderExercise key={phase} words={ex.words} answer={ex.answer} es={ex.es} onDone={next} />
      )}
    </div>
  )
}

// ---------- 2. Pronunciación ----------
export function PronunciationPart({ unit, onComplete, onSoundError }: PartProps & { onSoundError: (id: string) => void }) {
  const p = unit.pronunciation
  const [i, setI] = useState(-1)
  const [ready, setReady] = useState(false)
  if (i === -1) {
    return (
      <div className="stack" style={{ gap: 14 }}>
        <div className="card">
          <span className="label" style={{ color: 'var(--orange-ink)' }}>Sonido de la unidad</span>
          <h3 style={{ fontSize: 18 }}>{p.focus}</h3>
          <p>{p.tip}</p>
        </div>
        <div className="feedback info">
          El asistente te dirá cada frase. Tú la repites y te muestra en <strong>verde</strong> lo que dijiste bien, en <strong>amarillo</strong> lo que casi está y en <strong>rojo</strong> lo que hay que repetir.
        </div>
        <button className="btn block" onClick={() => setI(0)}>Empezar ({p.items.length} frases)</button>
      </div>
    )
  }
  if (i >= p.items.length) return <DoneCard title="¡Buena pronunciación!" text="Mientras más hablas, más natural suenas." onContinue={onComplete} />
  const item = p.items[i]
  return (
    <div className="stack">
      <span className="small muted" style={{ fontWeight: 600 }}>Frase {i + 1} de {p.items.length}</span>
      <ProgressBar value={(i / p.items.length) * 100} />
      <PronounceCard key={item.text} text={item.text} es={item.es} onReady={() => setReady(true)} onAttempt={(r, sid) => { if (sid && r.score < 90) onSoundError(sid) }} />
      <div className="row">
        <button className="btn secondary small" onClick={() => { setI(i + 1); setReady(false) }}>Saltar</button>
        <button className="btn grow" disabled={!ready} onClick={() => { setI(i + 1); setReady(false) }}>Siguiente</button>
      </div>
    </div>
  )
}

// ---------- 3. Listening ----------
function voiceFor(line: Line, script: Line[]): 'female' | 'male' {
  const female = /sarah|emma|kate|mia|laura|lucia|ana|claire/i
  if (female.test(line.name)) return 'female'
  const first = script[0]
  return line.speaker === first.speaker && female.test(first.name) ? 'female' : 'male'
}

export function ListeningBlock({ title, intro, script, questions, onDone }: { title: string; intro: string; script: Line[]; questions: import('../content/types').ChoiceQuestion[]; onDone: (correct: number) => void }) {
  const [played, setPlayed] = useState(!canSpeak)
  const [playing, setPlaying] = useState<number | null>(null)
  const [showText, setShowText] = useState(!canSpeak)
  const [quiz, setQuiz] = useState(false)

  async function play(rate = 0.92) {
    for (let i = 0; i < script.length; i++) {
      setPlaying(i)
      await speak(script[i].text, { gender: voiceFor(script[i], script), rate })
      await new Promise((r) => setTimeout(r, 250))
    }
    setPlaying(null)
    setPlayed(true)
  }

  if (quiz) return <ChoiceQuiz questions={questions} onDone={onDone} />

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="card">
        <span className="label" style={{ color: 'var(--blue)' }}>{title}</span>
        <p>{intro}</p>
        {canSpeak && (
          <div className="row" style={{ gap: 8 }}>
            <button className="btn grow small" onClick={() => play()} disabled={playing !== null}>
              <Icon name="headphones" size={16} /> {played ? 'Escuchar otra vez' : 'Escuchar'}
            </button>
            <button className="btn soft grow small" onClick={() => play(SLOW_RATE + 0.1)} disabled={playing !== null}>
              <Icon name="slow" size={16} /> Lento
            </button>
            {playing !== null && (
              <button className="icon-btn" aria-label="Detener" onClick={() => { stopSpeaking(); setPlaying(null); setPlayed(true) }}>
                <Icon name="x" />
              </button>
            )}
          </div>
        )}
      </div>
      {played && (
        <button className="btn secondary small" onClick={() => setShowText(!showText)}>
          {showText ? 'Ocultar texto' : 'Ver el texto de la conversación'}
        </button>
      )}
      {showText && (
        <div className="card" style={{ gap: 8 }}>
          {script.map((l, i) => (
            <div key={i} style={{ fontWeight: playing === i ? 800 : 500, color: playing === i ? 'var(--blue)' : undefined }}>
              <strong>{l.name}:</strong> {l.text}
            </div>
          ))}
        </div>
      )}
      {!showText && playing !== null && <div className="feedback info">Escuchando… ({playing + 1}/{script.length})</div>}
      <button className="btn block" disabled={!played} onClick={() => { stopSpeaking(); setQuiz(true) }}>
        Responder preguntas
      </button>
      {!played && <span className="small muted" style={{ textAlign: 'center' }}>Primero escucha la conversación completa.</span>}
    </div>
  )
}

export function ListeningPart({ unit, onComplete }: PartProps) {
  const [result, setResult] = useState<number | null>(null)
  const l = unit.listening
  if (result !== null) return <DoneCard title={`${result} de ${l.questions.length} correctas`} text={result === l.questions.length ? '¡Tu oído está mejorando!' : 'Puedes volver a escuchar cuando quieras. Lo importante es acostumbrar el oído.'} onContinue={onComplete} />
  return <ListeningBlock {...l} onDone={setResult} />
}

// ---------- 4. Lectura ----------
export function ReadingPart({ unit, onComplete }: PartProps) {
  const r = unit.reading
  const [quiz, setQuiz] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  if (result !== null) return <DoneCard title={`${result} de ${r.questions.length} correctas`} text="Leer en inglés te ayuda a ver cómo se escriben las palabras que ya sabes decir." onContinue={onComplete} />
  if (quiz) return <ChoiceQuiz questions={r.questions} onDone={setResult} />
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="card">
        <div className="row">
          <span className="label grow" style={{ color: 'var(--blue)' }}>{r.title}</span>
          <SpeakIcon text={r.text.replace(/\n/g, '. ')} label="Escuchar el texto" />
        </div>
        <p style={{ whiteSpace: 'pre-line', fontSize: 17, lineHeight: 1.6 }}>{r.text}</p>
      </div>
      <button className="btn block" onClick={() => setQuiz(true)}>Responder preguntas</button>
    </div>
  )
}

// ---------- 5. Writing ----------
export function WritingPart({ unit, onComplete }: PartProps) {
  const w = unit.writing
  const [text, setText] = useState('')
  const [res, setRes] = useState<WritingResult | null>(null)
  const [tries, setTries] = useState(0)
  const [showModel, setShowModel] = useState(false)

  function check() {
    setRes(checkWriting(text, w))
    setTries((t) => t + 1)
  }

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="card">
        <span className="label" style={{ color: 'var(--blue)' }}>Tu tarea</span>
        <h3 style={{ fontSize: 18 }}>{w.prompt}</h3>
        <p>{w.promptEs}</p>
        <p className="small muted">{w.hint}</p>
      </div>
      <label className="sr-only" htmlFor="writing">Escribe tu respuesta en inglés</label>
      <textarea id="writing" rows={5} placeholder="Escribe aquí en inglés…" value={text} onChange={(e) => { setText(e.target.value); setRes(null) }} autoCapitalize="sentences" spellCheck={false} />
      {res && (
        <div className={`feedback ${res.ok ? 'ok' : 'warn'}`} role="status">
          {res.ok ? (
            <strong>¡Muy bien escrito! Cumple con todo.</strong>
          ) : (
            <>
              <strong>Casi. Revisa esto:</strong>
              <ul className="clean" style={{ marginTop: 6 }}>
                {res.mistakes.map((m, i) => <li key={`m${i}`}>{m}</li>)}
                {res.missing.map((m, i) => <li key={`x${i}`}>{m}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
      {(showModel || (res?.ok ?? false)) && (
        <div className="card">
          <div className="row">
            <span className="label grow">Respuesta de ejemplo</span>
            <SpeakIcon text={w.model} />
          </div>
          <p className="en">{w.model}</p>
        </div>
      )}
      {res?.ok ? (
        <button className="btn block" onClick={onComplete}>Continuar</button>
      ) : (
        <>
          <button className="btn block" disabled={!text.trim()} onClick={check}>Revisar</button>
          {tries >= 2 && !showModel && <button className="btn secondary block" onClick={() => setShowModel(true)}>Ver respuesta de ejemplo</button>}
          {showModel && <button className="btn secondary block" onClick={onComplete}>Continuar de todos modos</button>}
        </>
      )}
    </div>
  )
}

// ---------- 6. Misión ----------
export function MissionPart({ unit, area, onComplete }: PartProps & { area: Area | null }) {
  const job = jobMissionFor(unit, area)
  const [stage, setStage] = useState<'main' | 'mainDone' | 'job' | 'jobDone'>('main')
  const [summary, setSummary] = useState<MissionSummary | null>(null)

  if (stage === 'main') {
    return (
      <div className="stack">
        <div className="card" style={{ background: 'var(--orange-soft)', borderColor: '#fed7aa' }}>
          <span className="label" style={{ color: 'var(--orange-ink)' }}>Misión · {unit.mission.character}</span>
          <strong>{unit.mission.title}</strong>
          <p className="small">{unit.mission.setting}</p>
        </div>
        <MissionChat mission={unit.mission} onDone={(s) => { setSummary(s); setStage('mainDone') }} />
      </div>
    )
  }
  if (stage === 'job' && job) {
    return (
      <div className="stack">
        <div className="card" style={{ background: 'var(--blue-soft)', borderColor: '#c7d2fe' }}>
          <span className="label" style={{ color: 'var(--blue-dark)' }}>Misión de tu trabajo</span>
          <strong>{job.title}</strong>
          <p className="small">{job.setting}</p>
        </div>
        <MissionChat mission={job} onDone={(s) => { setSummary(s); setStage('jobDone') }} />
      </div>
    )
  }
  const s = summary
  return (
    <div className="stack" style={{ gap: 14 }}>
      <DoneCard
        title={stage === 'jobDone' ? '¡Misión de trabajo cumplida!' : '¡Misión cumplida!'}
        text={s ? `Cumpliste ${s.achieved} de ${s.total} objetivos${s.lifesavers ? ` y usaste ${s.lifesavers} frase(s) salvavidas` : ''}. Hablaste en inglés durante ${Math.max(1, Math.round(s.seconds / 60))} min.` : ''}
        onContinue={onComplete}
        label="Terminar misión"
      />
      {stage === 'mainDone' && job && (
        <button className="btn orange block" onClick={() => setStage('job')}>
          <Icon name="bolt" size={18} color="#fff" /> Misión extra: practica para tu trabajo
        </button>
      )}
    </div>
  )
}

// ---------- 7. Mini-test ----------
export function TestPart({ unit, onScore, onComplete }: PartProps & { onScore: (score: number) => void }) {
  const [attempt, setAttempt] = useState(0)
  const questions = useMemo(() => buildUnitTest(unit, unit.id * 1000 + attempt * 77 + 13), [unit, attempt])
  const [score, setScore] = useState<number | null>(null)

  if (score !== null) {
    const pass = score >= PASS_SCORE
    return (
      <div className="stack" style={{ gap: 14, textAlign: 'center', alignItems: 'center', paddingTop: 16 }}>
        <span className="dot" style={{ width: 80, height: 80, fontSize: 24, background: pass ? 'var(--green-soft)' : 'var(--amber-soft)', color: pass ? 'var(--green-ink)' : 'var(--amber-ink)' }}>{score}%</span>
        <h1 style={{ fontSize: 24 }}>{pass ? '¡Unidad completada!' : 'Te falta poquito'}</h1>
        <p className="muted">{pass ? `Ya puedes: ${unit.canDo.toLowerCase()}.` : `Necesitas ${PASS_SCORE}% para desbloquear la siguiente unidad. Repasa y vuelve a intentarlo.`}</p>
        {pass ? (
          <button className="btn block" onClick={onComplete}>Continuar</button>
        ) : (
          <button className="btn block" onClick={() => { setScore(null); setAttempt(attempt + 1) }}>Intentar otra vez</button>
        )}
      </div>
    )
  }
  return (
    <div className="stack">
      <div className="feedback info">Mini-test: {questions.length} preguntas. Necesitas {PASS_SCORE}% para desbloquear la siguiente unidad.</div>
      <ChoiceQuiz
        key={attempt}
        questions={questions}
        doneLabel="Ver resultado"
        onDone={(c) => {
          const s = Math.round((c / questions.length) * 100)
          setScore(s)
          onScore(s)
        }}
      />
    </div>
  )
}
