import { BASIC_LEVEL, LEVEL_GOAL } from '../content'
import { AREAS } from '../content/types'
import { Brand, Icon } from '../components/Icon'
import { InstallCard } from '../components/InstallButton'
import { ProgressBar } from '../components/ui'
import { completedUnits, currentUnit, isUnitComplete, isUnitUnlocked, streak, todayKey, type Progress } from '../lib/progress'

export function Home({ progress, unlockAll, openUnit, openDaily }: { progress: Progress; unlockAll: boolean; openUnit: (id: number) => void; openDaily: () => void }) {
  const total = BASIC_LEVEL.length
  const done = completedUnits(progress, total)
  const cur = currentUnit(progress, total)
  const days = streak(progress.days)
  const dailyDone = progress.daily.includes(todayKey())
  const area = AREAS.find((a) => a.id === progress.area)
  const canDo = BASIC_LEVEL.filter((u) => done.includes(u.id)).map((u) => u.canDo)
  const nextCanDo = done.length < total ? BASIC_LEVEL[cur].canDo : null

  return (
    <>
      <div className="row" style={{ minHeight: 44 }}>
        <div className="grow stack" style={{ gap: 0 }}>
          <span className="small muted" style={{ fontWeight: 600 }}>Tu ruta al inglés</span>
          <Brand size={22} />
        </div>
        <span className="chip" style={{ color: '#c2410c', borderColor: '#fed7aa', fontWeight: 700 }} aria-label={`Racha de ${days} días`}>
          <Icon name="flame" size={16} color="#c2410c" /> {days} {days === 1 ? 'día' : 'días'}
        </span>
      </div>

      <div className="hero">
        <span className="label" style={{ color: '#bfd0ff' }}>Nivel básico · Meta</span>
        <span style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.3 }}>{LEVEL_GOAL}</span>
        <ProgressBar value={(done.length / total) * 100} />
        <span className="small" style={{ color: '#dce5ff' }}>
          {done.length} de {total} unidades{area && area.id !== 'vida' ? ` · Misiones: ${area.label.toLowerCase()}` : ''}
        </span>
      </div>

      <button className="card" onClick={openDaily} style={{ textAlign: 'left', flexDirection: 'row', alignItems: 'center', gap: 12, background: dailyDone ? 'var(--green-soft)' : 'var(--orange-soft)', borderColor: dailyDone ? 'transparent' : '#fed7aa', cursor: 'pointer' }}>
        <span className="dot" style={{ width: 44, height: 44, background: dailyDone ? 'var(--green)' : 'var(--orange)' }}>
          <Icon name={dailyDone ? 'check' : 'bolt'} color="#fff" size={22} />
        </span>
        <span className="grow stack" style={{ gap: 2 }}>
          <strong>{dailyDone ? 'Reto de hoy completado' : 'Reto de hoy · 15 minutos'}</strong>
          <span className="small muted">{dailyDone ? '¡Bien! Vuelve mañana para seguir tu racha.' : 'Repaso, pronunciación, listening y conversación.'}</span>
        </span>
        <Icon name="play" size={18} color={dailyDone ? '#166534' : '#c2410c'} />
      </button>

      <div className="stack" style={{ gap: 8 }}>
        <h3>Ya puedes</h3>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {canDo.map((c) => (
            <span key={c} className="chip ok"><Icon name="check" size={14} color="#166534" stroke={3} />{c}</span>
          ))}
          {nextCanDo && <span className="chip todo">{nextCanDo}</span>}
        </div>
      </div>

      <InstallCard compact />

      <h3>Unidades</h3>
      <div className="stack" style={{ gap: 8 }}>
        {BASIC_LEVEL.map((u) => {
          const complete = isUnitComplete(progress, u.id)
          const unlocked = isUnitUnlocked(progress, u.id, unlockAll)
          const isCur = u.id === cur && !complete
          return (
            <button key={u.id} className={`unit-row ${isCur ? 'current' : ''} ${!unlocked ? 'locked' : ''}`} disabled={!unlocked} onClick={() => openUnit(u.id)} aria-label={`Unidad ${u.id}: ${u.title}${complete ? ', completada' : !unlocked ? ', bloqueada' : ''}`}>
              <span className="dot" style={{ background: complete ? 'var(--green)' : isCur ? 'var(--blue)' : '#e5e7eb', color: complete || isCur ? '#fff' : 'var(--muted)' }}>
                {complete ? <Icon name="check" size={16} color="#fff" stroke={3} /> : !unlocked ? <Icon name="lock" size={16} color="#4b5563" /> : u.id}
              </span>
              <span className="grow stack" style={{ gap: 0 }}>
                <span className="small" style={{ fontWeight: 700, color: isCur ? 'var(--blue)' : 'var(--muted)' }}>
                  {u.id === 10 ? 'Examen final' : `Unidad ${u.id}`}{isCur ? ' · En curso' : ''}
                </span>
                <span style={{ fontWeight: 700, fontSize: 15 }}>{u.title}</span>
              </span>
              {isCur && <span className="btn small" style={{ minHeight: 36, pointerEvents: 'none' }}>Seguir</span>}
            </button>
          )
        })}
      </div>
    </>
  )
}
