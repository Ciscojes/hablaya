import { useState } from 'react'
import { AREAS, type Area } from '../content/types'
import { AppIcon, Brand, Icon } from '../components/Icon'
import { InstallCard } from '../components/InstallButton'
import { canListen } from '../lib/speech'

export function Onboarding({ onFinish }: { onFinish: (area: Area) => void }) {
  const [step, setStep] = useState(0)
  const [area, setArea] = useState<Area | null>(null)

  const dots = (
    <div className="row" style={{ gap: 6 }} aria-label={`Paso ${step + 1} de 3`}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: i <= step ? 'var(--blue)' : '#dde3f0' }} />
      ))}
    </div>
  )

  if (step === 0) {
    return (
      <main className="app" style={{ justifyContent: 'center', textAlign: 'center', alignItems: 'center', gap: 20 }}>
        <AppIcon size={96} />
        <Brand size={44} center />
        <h1 style={{ fontSize: 26 }}>
          Deja de estudiar inglés. <span style={{ color: 'var(--orange)' }}>Empieza a hablarlo.</span>
        </h1>
        <p className="muted">Aprende desde cero practicando conversaciones reales, en un lugar seguro donde nadie te juzga.</p>
        <div className="spacer" />
        <button className="btn block" onClick={() => setStep(1)}>Empezar</button>
      </main>
    )
  }

  if (step === 1) {
    return (
      <main className="app">
        <div className="row" style={{ justifyContent: 'space-between', minHeight: 44 }}>
          <Brand />
          <span className="small muted" style={{ fontWeight: 600 }}>Paso 2 de 3</span>
        </div>
        {dots}
        <h1>¿Para qué quieres el inglés?</h1>
        <p className="muted">Elige tu meta. Desde el nivel básico vas a practicar conversaciones reales de ese trabajo.</p>
        <div className="stack" role="radiogroup" aria-label="Tu meta">
          {AREAS.map((a) => (
            <button key={a.id} role="radio" aria-checked={area === a.id} className={`option ${area === a.id ? 'selected' : ''}`} onClick={() => setArea(a.id)}>
              <span className="grow stack" style={{ gap: 2 }}>
                <span style={{ fontWeight: 700 }}>{a.label}</span>
                <span className="small muted" style={{ fontWeight: 500 }}>{a.sub}</span>
              </span>
              {area === a.id && (
                <span className="dot" style={{ width: 24, height: 24, background: 'var(--blue)' }}>
                  <Icon name="check" size={14} color="#fff" stroke={3} />
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="spacer" />
        <button className="btn block" disabled={!area} onClick={() => setStep(2)}>Continuar</button>
      </main>
    )
  }

  return (
    <main className="app">
      <div className="row" style={{ justifyContent: 'space-between', minHeight: 44 }}>
        <Brand />
        <span className="small muted" style={{ fontWeight: 600 }}>Paso 3 de 3</span>
      </div>
      {dots}
      <h1>Así vas a aprender</h1>
      <div className="card">
        <span className="label" style={{ color: 'var(--blue)' }}>Cada unidad</span>
        <p>Gramática, pronunciación, listening, lectura y writing… y todo termina en una <strong>misión de conversación</strong> por voz.</p>
      </div>
      <div className="card">
        <span className="label" style={{ color: 'var(--orange-ink)' }}>Reto diario de 15 minutos</span>
        <p>Repaso, pronunciación, listening y una conversación. Haz tu racha de días seguidos.</p>
      </div>
      <div className="card">
        <span className="label">Tu meta del nivel básico</span>
        <p>Tener una conversación de 4 minutos con una persona, sin congelarte.</p>
      </div>
      {!canListen && (
        <div className="feedback warn small">Este navegador no reconoce voz. Para hablar con la app usa Chrome o Safari. Mientras tanto puedes escribir tus respuestas.</div>
      )}
      <InstallCard />
      <div className="spacer" />
      <button className="btn block" onClick={() => area && onFinish(area)}>¡Vamos a hablar!</button>
    </main>
  )
}
