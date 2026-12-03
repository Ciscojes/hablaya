import type { Area, Mission, Unit } from './types'
import { unit0, unit1, unit2 } from './units/u00-u02'
import { unit3, unit4, unit5 } from './units/u03-u05'
import { unit6, unit7, unit8 } from './units/u06-u08'
import { unit9, unit10 } from './units/u09-u10'

export const BASIC_LEVEL: Unit[] = [unit0, unit1, unit2, unit3, unit4, unit5, unit6, unit7, unit8, unit9, unit10]

export const LEVEL_GOAL = 'Tener una conversación de 4 minutos con una persona'

export function getUnit(id: number): Unit | undefined {
  return BASIC_LEVEL.find((u) => u.id === id)
}

/** Misión de trabajo para el área elegida, si la unidad tiene una. */
export function jobMissionFor(unit: Unit, area: Area | null): Mission | undefined {
  if (!area || area === 'vida') return undefined
  return unit.jobMissions?.[area]
}

export * from './types'
