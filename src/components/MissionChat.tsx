import { useEffect, useRef, useState } from 'react'
import type { Mission } from '../content/types'
import { isLifesaver, matchesGroups } from '../lib/text'
import { canListen, canSpeak, listen, LISTEN_ERRORS, speak, SLOW_RATE, stopSpeaking, type ListenError } from '../lib/speech'
import { Icon } from './Icon'

interface Msg {
  from: 'ai' | 'me' | 'note'
  text: string
  es?: string
  badge?: string
}

export interface MissionSummary {
  achieved: number
  total: number
  lifesavers: number
  seconds: number
}

function genderOf(name: string): 'female' | 'male' {
  return /sarah|emma|kate|mia|laura|linda|mary|claire/i.test(name) ? 'female' : 'male'
}

/** Conversación guiada por voz con un personaje. */
export function MissionChat({ mission, onDone }: { mission: Mission; onDone: (s: MissionSummary) => void }) {
  const [step, setStep] = useState(0)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [done, setDone] = useState<Set<number>>(new Set())
  const [fails, setFails] = useState(0)
  const [hint, setHint] = useState(false)
  const [typing, setTyping] = useState(!canListen)
  const [draft, setDraft] = useState('')
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showEs, setShowEs] = useState<Set<number>>(new Set())
  const [finished, setFinished] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const lifesavers = useRef(0)
  const stopRef = useRef<() => void>(() => {})
  const endRef = useRef<HTMLDivElement>(null)
  const gender = genderOf(mission.character)
  const initial = mission.character[0]?.toUpperCase() ?? 'S'

  // Primer mensaje del personaje
  useEffect(() => {
    const first = mission.steps[0]
    setMsgs([{ from: 'ai', text: first.ai, es: first.aiEs }])
    speak(first.ai, { gender })
    return () => {
      stopRef.current()
      stopSpeaking()
    }
  }, [mission, gender])

  useEffect(() => {
    if (finished) return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [finished])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [msgs, hint])

  function say(list: Msg[], spoken: string, rate?: number) {
    setMsgs((m) => [...m, ...list])
    speak(spoken, { gender, rate })
  }

  function advance(achieved: Set<number>) {
    const cur = mission.steps[step]
    const replies: Msg[] = []
    let spoken = ''
    if (cur.reply) {
      replies.push({ from: 'ai', text: cur.reply })
      spoken += cur.reply + ' '
    }
    const nextIdx = step + 1
    if (nextIdx < mission.steps.length) {
      const nx = mission.steps[nextIdx]
      replies.push({ from: 'ai', text: nx.ai, es: nx.aiEs })
      spoken += nx.ai
      setStep(nextIdx)
    } else {
      replies.push({ from: 'ai', text: mission.closing })
      spoken += mission.closing
      setFinished(true)
      setTimeout(() => onDone({ achieved: achieved.size, total: mission.objectives.length, lifesavers: lifesavers.current, seconds }), 0)
    }
    setFails(0)
    setHint(false)
    say(replies, spoken.trim())
  }

  function respond(alternatives: string[]) {
    if (finished) return
    const said = alternatives[0]?.trim()
    if (!said) return
    const cur = mission.steps[step]
    const ok = alternatives.some((a) => matchesGroups(a, cur.expect))
    if (ok) {
      setMsgs((m) => [...m, { from: 'me', text: said }])
      const next = new Set(done)
      if (cur.objective !== undefined) next.add(cur.objective)
      setDone(next)
      advance(next)
      return
    }
    if (alternatives.some(isLifesaver)) {
      lifesavers.current++
      setMsgs((m) => [...m, { from: 'me', text: said, badge: 'Usaste una frase salvavidas' }])
      say([{ from: 'ai', text: `Sure! ${cur.ai}`, es: cur.aiEs }], `Sure! ${cur.ai}`, SLOW_RATE + 0.1)
      return
    }
    const n = fails + 1
    setFails(n)
    setMsgs((m) => [...m, { from: 'me', text: said }])
    if (n >= 2) setHint(true)
    say([{ from: 'ai', text: n >= 2 ? "Hmm, let's try again." : "Sorry, I'm not sure I understand." }], n >= 2 ? "Hmm, let's try again." : "Sorry, I'm not sure I understand.")
  }

  async function record() {
    if (listening) {
      stopRef.current()
      return
    }
    setError(null)
    setListening(true)
    const l = listen()
    stopRef.current = l.stop
    try {
      const { alternatives } = await l.result
      respond(alternatives)
    } catch (e) {
      const key = (e as ListenError) in LISTEN_ERRORS ? (e as ListenError) : 'other'
      setError(LISTEN_ERRORS[key])
      if (key === 'not-allowed') setTyping(true)
    } finally {
      setListening(false)
    }
  }

  function sendTyped() {
    if (!draft.trim()) return
    respond([draft])
    setDraft('')
  }

  function skip() {
    setMsgs((m) => [...m, { from: 'note', text: `Ejemplo de respuesta: "${mission.steps[step].sample}"` }])
    advance(done)
  }

  const cur = mission.steps[step]
  const mm = String(Math.floor(seconds / 60)).padStart(1, '0')
  const ss = String(seconds % 60).padStart(2, '0')

  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="card" style={{ gap: 8 }}>
        <div className="row">
          <span className="label grow">Tu objetivo</span>
          <span className="small muted" style={{ fontWeight: 700 }} aria-label="Tiempo">{mm}:{ss}</span>
        </div>
        <ul className="clean" style={{ listStyle: 'none', paddingLeft: 0 }}>
          {mission.objectives.map((o, i) => (
            <li key={i} className="row small" style={{ gap: 8, fontWeight: 600, color: done.has(i) ? 'var(--green-ink)' : 'var(--ink)' }}>
              {done.has(i) ? <Icon name="check" size={16} color="#15803D" stroke={3} /> : <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: 8, border: '2px solid #9CA3AF', display: 'inline-block' }} />}
              <span className={done.has(i) ? '' : ''}>{o}</span>
              <span className="sr-only">{done.has(i) ? '(cumplido)' : '(pendiente)'}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="stack" style={{ gap: 10 }} aria-live="polite">
        {msgs.map((m, i) =>
          m.from === 'note' ? (
            <div key={i} className="feedback info small">{m.text}</div>
          ) : m.from === 'ai' ? (
            <div key={i} className="row" style={{ alignItems: 'flex-end', gap: 8 }}>
              <span className="avatar" aria-hidden="true">{initial}</span>
              <div className="bubble ai">
                <div>{m.text}</div>
                {(m.es || canSpeak) && (
                  <div className="row" style={{ gap: 12, marginTop: 4 }}>
                    {canSpeak && (
                      <button style={{ border: 'none', background: 'none', padding: 0, color: 'var(--blue)', fontWeight: 700, fontSize: 12 }} onClick={() => speak(m.text, { gender, rate: SLOW_RATE })}>
                        Repetir lento
                      </button>
                    )}
                    {m.es && (
                      <button
                        style={{ border: 'none', background: 'none', padding: 0, color: 'var(--blue)', fontWeight: 700, fontSize: 12 }}
                        onClick={() => setShowEs((s) => new Set(s).add(i))}
                      >
                        Ver traducción
                      </button>
                    )}
                  </div>
                )}
                {m.es && showEs.has(i) && <div className="small muted" style={{ marginTop: 4, fontWeight: 500 }}>{m.es}</div>}
              </div>
            </div>
          ) : (
            <div key={i} className="stack" style={{ alignItems: 'flex-end', gap: 4 }}>
              {m.badge && <span className="tag">{m.badge}</span>}
              <div className="bubble me">{m.text}</div>
            </div>
          ),
        )}
        {hint && !finished && (
          <div className="feedback warn">
            <strong>Pista:</strong> puedes decir algo como <em>"{cur.sample}"</em>
            <div className="row" style={{ gap: 8, marginTop: 8 }}>
              {canSpeak && <button className="btn soft small grow" onClick={() => speak(cur.sample)}>Escuchar ejemplo</button>}
              <button className="btn secondary small grow" onClick={skip}>Seguir</button>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && <div className="feedback warn" role="alert">{error}</div>}

      {!finished && (
        <div className="stack" style={{ gap: 10 }}>
          {typing ? (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault()
                sendTyped()
              }}
            >
              <label className="sr-only" htmlFor="mission-input">Tu respuesta en inglés</label>
              <input id="mission-input" type="text" className="grow" placeholder="Escribe en inglés…" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" autoCapitalize="sentences" />
              <button className="btn small" type="submit" disabled={!draft.trim()}>Enviar</button>
            </form>
          ) : null}
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <button className="btn secondary small" style={{ width: 96 }} onClick={() => setHint(true)}>Pista</button>
            {canListen && (
              <button className={`mic ${listening ? 'listening' : ''}`} style={{ width: 72, height: 72 }} aria-label={listening ? 'Detener' : 'Toca para hablar'} onClick={record}>
                <Icon name="mic" size={30} color="#fff" stroke={2.2} />
              </button>
            )}
            <button className="btn secondary small" style={{ width: 96 }} onClick={() => setTyping((t) => !t)}>
              {typing ? 'Ocultar' : 'Escribir'}
            </button>
          </div>
          {canListen && <span className="small muted" style={{ textAlign: 'center' }}>{listening ? 'Te escucho…' : 'Toca el micrófono y responde en inglés'}</span>}
        </div>
      )}
    </div>
  )
}
