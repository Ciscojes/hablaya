import { useState, type ReactNode } from 'react'
import type { ChoiceQuestion } from '../content/types'
import { speak, SLOW_RATE, canSpeak } from '../lib/speech'
import { Icon } from './Icon'

export function Header({ title, kicker, onBack, right }: { title: string; kicker?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <div className="row" style={{ minHeight: 44 }}>
      {onBack && (
        <button className="icon-btn" aria-label="Volver" onClick={onBack}>
          <Icon name="back" />
        </button>
      )}
      <div className="grow stack" style={{ gap: 0 }}>
        {kicker && <span className="small muted" style={{ fontWeight: 600 }}>{kicker}</span>}
        <h2>{title}</h2>
      </div>
      {right}
    </div>
  )
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
      <div style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

/** Botón para escuchar un texto en inglés (normal y lento). */
export function SpeakButtons({ text, gender = 'female' }: { text: string; gender?: 'female' | 'male' }) {
  if (!canSpeak) return null
  return (
    <div className="row" style={{ gap: 8 }}>
      <button className="btn soft small grow" onClick={() => speak(text, { gender })}>
        <Icon name="speaker" size={16} /> Escuchar
      </button>
      <button className="btn soft small grow" onClick={() => speak(text, { gender, rate: SLOW_RATE })}>
        <Icon name="slow" size={16} /> Lento
      </button>
    </div>
  )
}

export function SpeakIcon({ text, label = 'Escuchar' }: { text: string; label?: string }) {
  if (!canSpeak) return null
  return (
    <button className="icon-btn" aria-label={`${label}: ${text}`} onClick={() => speak(text)} style={{ width: 40, height: 40 }}>
      <Icon name="speaker" size={18} color="#2F5BEA" />
    </button>
  )
}

/** Preguntas de opción múltiple, una por una, con retroalimentación. */
export function ChoiceQuiz({ questions, onDone, doneLabel = 'Continuar' }: { questions: ChoiceQuestion[]; onDone: (correct: number) => void; doneLabel?: string }) {
  const single = questions.length === 1
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [correct, setCorrect] = useState(0)
  const q = questions[i]
  if (!q) return null
  const answered = picked !== null
  const isLast = i === questions.length - 1

  function pick(idx: number) {
    if (answered) return
    setPicked(idx)
    if (idx === q.answer) setCorrect((c) => c + 1)
  }
  function next() {
    if (isLast) {
      onDone(correct)
      return
    }
    setI(i + 1)
    setPicked(null)
  }

  return (
    <div className="stack">
      {!single && (
        <>
          <span className="small muted" style={{ fontWeight: 600 }}>Pregunta {i + 1} de {questions.length}</span>
          <ProgressBar value={(i / questions.length) * 100} />
        </>
      )}
      <h3 style={{ fontSize: 18, lineHeight: 1.35 }}>{q.q}</h3>
      <div className="stack" role="group" aria-label="Opciones">
        {q.options.map((opt, idx) => {
          let cls = 'option'
          if (answered && idx === q.answer) cls += ' correct'
          else if (answered && idx === picked) cls += ' wrong'
          return (
            <button key={idx} className={cls} onClick={() => pick(idx)} aria-pressed={picked === idx}>
              <span className="grow">{opt}</span>
              {answered && idx === q.answer && <Icon name="check" color="#166534" />}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className={`feedback ${picked === q.answer ? 'ok' : 'bad'}`}>
          <strong>{picked === q.answer ? '¡Correcto!' : 'Casi. La respuesta correcta está en verde.'}</strong>
          {q.explain && <div>{q.explain}</div>}
        </div>
      )}
      {answered && (
        <button className="btn block" onClick={next}>
          {isLast ? doneLabel : 'Siguiente'}
        </button>
      )}
    </div>
  )
}

/** Ordenar palabras para formar una oración. */
export function OrderExercise({ words, answer, es, onDone }: { words: string[]; answer: string; es: string; onDone: (ok: boolean) => void }) {
  const [chosen, setChosen] = useState<number[]>([])
  const [checked, setChecked] = useState<boolean | null>(null)
  const sentence = chosen.map((i) => words[i]).join(' ')

  function check() {
    const ok = sentence === answer
    setChecked(ok)
    if (ok) speak(answer)
  }

  return (
    <div className="stack">
      <h3 style={{ fontSize: 18 }}>Ordena la oración</h3>
      <p className="muted">"{es}"</p>
      <div className="card" style={{ minHeight: 64, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} aria-live="polite">
        {chosen.length === 0 && <span className="muted small">Toca las palabras en orden</span>}
        {chosen.map((wi, pos) => (
          <button key={pos} className="chip" disabled={checked !== null} onClick={() => setChosen(chosen.filter((_, p) => p !== pos))}>
            {words[wi]}
          </button>
        ))}
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
        {words.map((w, wi) =>
          chosen.includes(wi) ? null : (
            <button key={wi} className="chip" style={{ minHeight: 44, fontSize: 15 }} disabled={checked !== null} onClick={() => setChosen([...chosen, wi])}>
              {w}
            </button>
          ),
        )}
      </div>
      {checked === null ? (
        <button className="btn block" disabled={chosen.length !== words.length} onClick={check}>
          Revisar
        </button>
      ) : (
        <>
          <div className={`feedback ${checked ? 'ok' : 'bad'}`}>
            {checked ? '¡Perfecto!' : <>La oración correcta es: <strong>{answer}</strong></>}
          </div>
          <button className="btn block" onClick={() => onDone(checked)}>
            Siguiente
          </button>
        </>
      )}
    </div>
  )
}

export function DoneCard({ title, text, onContinue, label = 'Continuar' }: { title: string; text: string; onContinue: () => void; label?: string }) {
  return (
    <div className="stack" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 24, gap: 14 }}>
      <span className="dot" style={{ width: 72, height: 72, background: 'var(--green-soft)' }}>
        <Icon name="check" size={36} color="#15803D" stroke={3} />
      </span>
      <h1 style={{ fontSize: 24 }}>{title}</h1>
      <p className="muted">{text}</p>
      <button className="btn block" onClick={onContinue}>
        {label}
      </button>
    </div>
  )
}
