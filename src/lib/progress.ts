import type { Area, PartKey } from '../content/types'
import { PARTS } from '../content/types'

export interface Progress {
  onboarded: boolean
  area: Area | null
  /** partes completadas por unidad */
  parts: Record<number, PartKey[]>
  /** mejor puntaje del mini-test por unidad (0-100) */
  tests: Record<number, number>
  /** días con actividad (YYYY-MM-DD, hora local) */
  days: string[]
  /** días en que se completó el reto de 15 minutos */
  daily: string[]
  /** sonidos que más falla el usuario (id -> veces) */
  soundErrors: Record<string, number>
}

export const PASS_SCORE = 70
const KEY = 'hablaya:progress:v1'

export function emptyProgress(): Progress {
  return { onboarded: false, area: null, parts: {}, tests: {}, days: [], daily: [], soundErrors: {} }
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyProgress()
    return { ...emptyProgress(), ...JSON.parse(raw) }
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // almacenamiento lleno o bloqueado: la app sigue funcionando en memoria
  }
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return todayKey(new Date(y, m - 1, d + delta))
}

/** Días seguidos con actividad, contando hasta hoy (o hasta ayer si hoy aún no practica). */
export function streak(days: string[], today = todayKey()): number {
  const set = new Set(days)
  let cursor = set.has(today) ? today : addDays(today, -1)
  let count = 0
  while (set.has(cursor)) {
    count++
    cursor = addDays(cursor, -1)
  }
  return count
}

export function isUnitComplete(p: Progress, unitId: number): boolean {
  const done = p.parts[unitId] ?? []
  return PARTS.every((k) => done.includes(k)) && (p.tests[unitId] ?? 0) >= PASS_SCORE
}

export function isUnitUnlocked(p: Progress, unitId: number, unlockAll = false): boolean {
  return unlockAll || unitId === 0 || isUnitComplete(p, unitId - 1)
}

/** Primera unidad no completada (la que toca ahora). */
export function currentUnit(p: Progress, total: number): number {
  for (let i = 0; i < total; i++) if (!isUnitComplete(p, i)) return i
  return total - 1
}

export function completedUnits(p: Progress, total: number): number[] {
  return Array.from({ length: total }, (_, i) => i).filter((i) => isUnitComplete(p, i))
}

export function nextPart(p: Progress, unitId: number): PartKey | null {
  const done = p.parts[unitId] ?? []
  return PARTS.find((k) => !done.includes(k) || (k === 'test' && (p.tests[unitId] ?? 0) < PASS_SCORE)) ?? null
}

// ---- actualizaciones inmutables ----

function withActivity(p: Progress): Progress {
  const t = todayKey()
  return p.days.includes(t) ? p : { ...p, days: [...p.days, t] }
}

export function markPart(p: Progress, unitId: number, part: PartKey): Progress {
  const done = p.parts[unitId] ?? []
  const parts = done.includes(part) ? p.parts : { ...p.parts, [unitId]: [...done, part] }
  return withActivity({ ...p, parts })
}

export function recordTest(p: Progress, unitId: number, score: number): Progress {
  const best = Math.max(score, p.tests[unitId] ?? 0)
  let next: Progress = { ...p, tests: { ...p.tests, [unitId]: best } }
  if (score >= PASS_SCORE) next = markPart(next, unitId, 'test')
  return withActivity(next)
}

export function markDaily(p: Progress): Progress {
  const t = todayKey()
  return withActivity(p.daily.includes(t) ? p : { ...p, daily: [...p.daily, t] })
}

export function recordSoundError(p: Progress, soundId: string): Progress {
  return { ...p, soundErrors: { ...p.soundErrors, [soundId]: (p.soundErrors[soundId] ?? 0) + 1 } }
}
