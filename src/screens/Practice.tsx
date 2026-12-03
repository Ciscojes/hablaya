import { useState } from 'react'
import { PronounceCard } from '../components/PronounceCard'
import { Header } from '../components/ui'
import { Icon } from '../components/Icon'
import { SOUNDS } from '../lib/sounds'

/** Pestaña "Pronunciar": ¿Cómo se dice…? y los 10 sonidos difíciles. */
export function Practice({ onSoundError }: { onSoundError: (id: string) => void }) {
  const [draft, setDraft] = useState('')
  const [phrase, setPhrase] = useState<{ text: string; es?: string; title?: string } | null>(null)

  if (phrase) {
    return (
      <>
        <Header kicker="Asistente de pronunciación" title={phrase.title ?? 'Dilo en voz alta'} onBack={() => setPhrase(null)} />
        <PronounceCard key={phrase.text} text={phrase.text} es={phrase.es} onAttempt={(r, sid) => { if (sid && r.score < 90) onSoundError(sid) }} />
      </>
    )
  }

  return (
    <>
      <Header title="Pronunciar" kicker="Asistente de pronunciación" />
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault()
          if (draft.trim()) setPhrase({ text: draft.trim() })
        }}
      >
        <label htmlFor="say" style={{ fontWeight: 800 }}>¿Cómo se dice…?</label>
        <span className="small muted">Escribe cualquier palabra o frase en inglés y practícala con el asistente.</span>
        <input id="say" type="text" placeholder="Ej.: Nice to meet you" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" />
        <button className="btn" type="submit" disabled={!draft.trim()}>
          <Icon name="mic" size={18} color="#fff" /> Practicar
        </button>
      </form>
      <h3>Los 10 sonidos difíciles para latinos</h3>
      <div className="stack" style={{ gap: 8 }}>
        {SOUNDS.map((s) => (
          <button key={s.id} className="unit-row" onClick={() => setPhrase({ text: s.practice, title: s.name, es: s.tip })}>
            <span className="grow stack" style={{ gap: 2 }}>
              <span style={{ fontWeight: 700 }}>{s.name}</span>
              <span className="small muted">{s.examples}</span>
            </span>
            <span className="tag" style={s.priority === 'alta' ? { background: 'var(--orange-soft)', color: 'var(--orange-ink)' } : undefined}>{s.priority}</span>
          </button>
        ))}
      </div>
    </>
  )
}
