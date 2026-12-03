import { BASIC_LEVEL } from '../content'
import { AREAS, type Area } from '../content/types'
import { AppIcon, Brand, Icon } from '../components/Icon'
import { Header, ProgressBar } from '../components/ui'
import { completedUnits, streak, type Progress } from '../lib/progress'
import { SOUNDS } from '../lib/sounds'

export function ProgressScreen({ progress, onArea, onReset }: { progress: Progress; onArea: (a: Area) => void; onReset: () => void }) {
  const total = BASIC_LEVEL.length
  const done = completedUnits(progress, total)
  const levelDone = done.length === total
  const topSounds = Object.entries(progress.soundErrors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => SOUNDS.find((s) => s.id === id))
    .filter(Boolean)

  return (
    <>
      <Header title="Tu progreso" />
      {levelDone && (
        <div className="card" style={{ alignItems: 'center', textAlign: 'center', background: 'var(--blue-dark)', color: '#fff', borderColor: 'transparent' }}>
          <AppIcon size={56} />
          <span className="label" style={{ color: '#bfd0ff' }}>Certificado</span>
          <h2>¡Nivel básico completado!</h2>
          <p style={{ color: '#dce5ff' }}>Ya puedes tener una conversación básica en inglés. Siguiente paso: nivel intermedio.</p>
        </div>
      )}
      <div className="row" style={{ gap: 10 }}>
        <div className="card grow" style={{ alignItems: 'center' }}>
          <strong style={{ fontSize: 28 }}>{done.length}/{total}</strong>
          <span className="small muted">unidades</span>
        </div>
        <div className="card grow" style={{ alignItems: 'center' }}>
          <strong style={{ fontSize: 28, color: '#c2410c' }}>{streak(progress.days)}</strong>
          <span className="small muted">días de racha</span>
        </div>
        <div className="card grow" style={{ alignItems: 'center' }}>
          <strong style={{ fontSize: 28 }}>{progress.daily.length}</strong>
          <span className="small muted">retos</span>
        </div>
      </div>
      <div className="card">
        <span className="label">Nivel básico</span>
        <ProgressBar value={(done.length / total) * 100} />
        {BASIC_LEVEL.map((u) => (
          <div key={u.id} className="row small">
            <span className="grow" style={{ fontWeight: 600 }}>{u.id}. {u.title}</span>
            {progress.tests[u.id] !== undefined ? <span className="muted">Mini-test {progress.tests[u.id]}%</span> : null}
            {done.includes(u.id) && <Icon name="check" size={16} color="#15803d" stroke={3} />}
          </div>
        ))}
      </div>
      {topSounds.length > 0 && (
        <div className="card">
          <span className="label" style={{ color: 'var(--orange-ink)' }}>Sonidos para practicar</span>
          {topSounds.map((s) => (
            <div key={s!.id} className="stack" style={{ gap: 2 }}>
              <strong>{s!.name}</strong>
              <span className="small muted">{s!.tip}</span>
            </div>
          ))}
        </div>
      )}
      <div className="card">
        <span className="label">Tu meta de trabajo</span>
        <label className="sr-only" htmlFor="area">Área de trabajo</label>
        <select id="area" value={progress.area ?? 'vida'} onChange={(e) => onArea(e.target.value as Area)} style={{ minHeight: 48, borderRadius: 12, border: '2px solid var(--line)', padding: '0 12px', fontSize: 15, background: '#fff' }}>
          {AREAS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      </div>
      <button
        className="btn secondary block"
        onClick={() => {
          if (window.confirm('¿Borrar todo tu progreso en este teléfono? No se puede deshacer.')) onReset()
        }}
      >
        Reiniciar progreso
      </button>
      <p className="small muted" style={{ textAlign: 'center' }}><Brand size={14} /> · v1.0 · Tu progreso se guarda en este dispositivo.</p>
    </>
  )
}
