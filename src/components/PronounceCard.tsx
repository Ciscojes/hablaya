import { useEffect, useRef, useState } from 'react'
import { scorePronunciation, verdict, type PronResult } from '../lib/scoring'
import { soundFor, tipFor } from '../lib/sounds'
import { canListen, listen, LISTEN_ERRORS, speak, SLOW_RATE, type ListenError } from '../lib/speech'
import { displayWords } from '../lib/scoring'
import { usePron } from '../lib/pron'
import { Icon } from './Icon'
import { SpeakButtons } from './ui'

interface Props {
  text: string
  es?: string
  /** se llama después de cada intento */
  onAttempt?: (r: PronResult, soundId?: string) => void
  /** se llama cuando el usuario puede pasar a la siguiente (≥70% o tras 3 intentos) */
  onReady?: () => void
}

/** El asistente de pronunciación: escucha el modelo, dilo, y recibe colores + consejo. */
export function PronounceCard({ text, es, onAttempt, onReady }: Props) {
  const [result, setResult] = useState<PronResult | null>(null)
  const [attempts, setAttempts] = useState(0)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const stopRef = useRef<() => void>(() => {})
  const readyRef = useRef(false)

  useEffect(() => {
    setResult(null)
    setAttempts(0)
    setError(null)
    readyRef.current = false
  }, [text])

  useEffect(() => () => stopRef.current(), [])

  function ready() {
    if (!readyRef.current) {
      readyRef.current = true
      onReady?.()
    }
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
      const r = scorePronunciation(text, alternatives)
      setResult(r)
      const n = attempts + 1
      setAttempts(n)
      onAttempt?.(r, r.worst ? soundFor(r.worst.text)?.id : undefined)
      if (r.score >= 70 || n >= 3) ready()
    } catch (e) {
      setError(LISTEN_ERRORS[(e as ListenError) in LISTEN_ERRORS ? (e as ListenError) : 'other'])
    } finally {
      setListening(false)
    }
  }

  async function wordByWord() {
    for (const w of displayWords(text)) await speak(w, { rate: SLOW_RATE })
    await speak(text, { rate: 0.8 })
  }

  const words = displayWords(text)
  const prons = usePron(words)
  const v = result ? verdict(result.score) : null

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="card" style={{ gap: 14 }}>
        <div className="row" style={{ flexWrap: 'wrap', gap: '12px 8px', alignItems: 'flex-start' }}>
          {words.map((w, i) => (
            <span key={i} className="stack" style={{ gap: 4, alignItems: 'center' }}>
              <span className={`word ${result ? result.words[i]?.status ?? 'idle' : 'idle'}`} style={{ fontSize: 24, letterSpacing: -0.3 }}>
                {w}
              </span>
              <span className="pron">{prons[i] ?? '\u00a0'}</span>
            </span>
          ))}
        </div>
        {es && <span className="muted">{es}</span>}
        <span className="small muted">Debajo de cada palabra ves cómo se lee. La sílaba fuerte va en MAYÚSCULAS y "ii" es una i larga.</span>
        <SpeakButtons text={text} />
      </div>

      {result && v && (
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <span className="dot" style={{ width: 40, height: 40, background: 'var(--blue-dark)' }} aria-hidden="true">
            <Icon name="bulb" color="#fff" size={18} />
          </span>
          <div className={`feedback ${v.level} grow`} role="status">
            <strong style={{ display: 'block', fontSize: 15 }}>{v.title}</strong>
            {result.worst ? (
              <>
                {result.worst.status === 'miss' ? (
                  <>No escuché bien <strong>"{result.worst.text}"</strong>. </>
                ) : (
                  <><strong>"{result.worst.text}"</strong> casi está. </>
                )}
                {tipFor(result.worst.text)}
              </>
            ) : (
              <>Se te entiende clarito. ¡Sigue así!</>
            )}
            {result.heard && <div className="small" style={{ marginTop: 6, opacity: 0.85 }}>Entendí: "{result.heard}"</div>}
          </div>
        </div>
      )}

      {attempts >= 3 && result && result.score < 70 && (
        <div className="feedback info">
          Vamos palabra por palabra. Escucha despacio y repite cada una.
          <button className="btn soft small block" style={{ marginTop: 8 }} onClick={wordByWord}>
            <Icon name="slow" size={16} /> Palabra por palabra
          </button>
        </div>
      )}

      {error && <div className="feedback warn" role="alert">{error}</div>}

      {canListen ? (
        <div className="stack" style={{ alignItems: 'center', gap: 8 }}>
          <button className={`mic ${listening ? 'listening' : ''}`} aria-label={listening ? 'Detener' : 'Toca para hablar'} onClick={record}>
            <Icon name="mic" size={34} color="#fff" stroke={2.2} />
          </button>
          <span className="small" style={{ fontWeight: 700 }}>
            {listening ? 'Te escucho…' : attempts ? `Intento ${attempts} · toca y dilo otra vez` : 'Toca y dilo en voz alta'}
          </span>
        </div>
      ) : (
        <div className="stack">
          <div className="feedback info">{LISTEN_ERRORS['not-supported']} Por ahora: escucha el modelo y repítelo en voz alta.</div>
          <button className="btn secondary block" onClick={ready}>Ya lo dije en voz alta</button>
        </div>
      )}
    </div>
  )
}
