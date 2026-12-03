import type { Area, PartKey, Unit } from '../content/types'
import { PARTS, PART_LABELS } from '../content/types'
import { jobMissionFor } from '../content'
import { Icon } from '../components/Icon'
import { Header } from '../components/ui'
import { nextPart, PASS_SCORE, type Progress } from '../lib/progress'

const PART_ICON: Record<PartKey, Parameters<typeof Icon>[0]['name']> = {
  grammar: 'book',
  pronunciation: 'mic',
  listening: 'headphones',
  reading: 'read',
  writing: 'pen',
  mission: 'chat',
  test: 'star',
}

const PART_SUB = (u: Unit, area: Area | null): Record<PartKey, string> => ({
  grammar: u.grammar.title,
  pronunciation: u.pronunciation.focus,
  listening: u.listening.title,
  reading: u.reading.title,
  writing: u.writing.prompt,
  mission: jobMissionFor(u, area) ? `${u.mission.title} + misión de tu trabajo` : u.mission.title,
  test: `Necesitas ${PASS_SCORE}% para avanzar`,
})

export function UnitScreen({ unit, progress, onBack, openPart }: { unit: Unit; progress: Progress; onBack: () => void; openPart: (p: PartKey) => void }) {
  const done = progress.parts[unit.id] ?? []
  const next = nextPart(progress, unit.id)
  const subs = PART_SUB(unit, progress.area)
  const best = progress.tests[unit.id]

  return (
    <>
      <Header kicker={unit.id === 10 ? 'Examen final' : `Unidad ${unit.id}`} title={unit.title} onBack={onBack} />
      <div className="card">
        <span className="label" style={{ color: 'var(--orange-ink)' }}>La situación</span>
        <strong style={{ fontSize: 15, lineHeight: 1.35 }}>{unit.situation}</strong>
        <span className="small muted">Meta: {unit.goal}</span>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        {PARTS.map((k, i) => {
          const isDone = done.includes(k) && (k !== 'test' || (best ?? 0) >= PASS_SCORE)
          const isNext = k === next
          const isMission = k === 'mission'
          return (
            <button
              key={k}
              className={`unit-row ${isNext ? 'current' : ''}`}
              style={isMission ? { background: 'var(--orange-soft)', borderColor: isNext ? 'var(--blue)' : '#fed7aa' } : undefined}
              onClick={() => openPart(k)}
            >
              <span className="dot" style={{ borderRadius: 12, width: 40, height: 40, background: isMission ? 'var(--orange)' : isDone ? 'var(--green-soft)' : isNext ? 'var(--blue-soft)' : '#f3f4f6' }}>
                <Icon name={PART_ICON[k]} size={20} color={isMission ? '#fff' : isDone ? '#15803d' : isNext ? '#2f5bea' : '#4b5563'} />
              </span>
              <span className="grow stack" style={{ gap: 0 }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>{i + 1}. {PART_LABELS[k]}</span>
                <span className="small muted">{subs[k]}</span>
              </span>
              {isDone ? (
                <span className="small" style={{ fontWeight: 700, color: 'var(--green-ink)' }}>{k === 'test' && best ? `${best}%` : 'Hecho'}</span>
              ) : isNext ? (
                <span className="small" style={{ fontWeight: 700, color: 'var(--blue)' }}>Ahora</span>
              ) : null}
            </button>
          )
        })}
      </div>
      <div className="spacer" />
      {next ? (
        <button className="btn block" onClick={() => openPart(next)}>Continuar con {PART_LABELS[next]}</button>
      ) : (
        <div className="feedback ok">¡Unidad completada! Ya puedes: {unit.canDo.toLowerCase()}.</div>
      )}
    </>
  )
}
