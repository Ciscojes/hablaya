import { describe, expect, it } from 'vitest'
import { BASIC_LEVEL } from './index'
import type { ChoiceQuestion, Mission } from './types'

function checkChoice(q: ChoiceQuestion, where: string) {
  expect(q.options.length, where).toBeGreaterThanOrEqual(2)
  expect(q.answer, where).toBeGreaterThanOrEqual(0)
  expect(q.answer, where).toBeLessThan(q.options.length)
  expect(new Set(q.options).size, `${where}: opciones repetidas`).toBe(q.options.length)
}

function checkMission(m: Mission, where: string) {
  expect(m.steps.length, where).toBeGreaterThan(0)
  const covered = new Set<number>()
  for (const s of m.steps) {
    expect(s.expect.length, `${where}: paso sin palabras clave`).toBeGreaterThan(0)
    if (s.objective !== undefined) {
      expect(s.objective, where).toBeLessThan(m.objectives.length)
      covered.add(s.objective)
    }
  }
  expect(covered.size, `${where}: objetivos sin paso`).toBe(m.objectives.length)
}

describe('contenido del nivel básico', () => {
  it('tiene las unidades 0 a 10 en orden', () => {
    expect(BASIC_LEVEL.map((u) => u.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  for (const unit of BASIC_LEVEL) {
    describe(`Unidad ${unit.id}: ${unit.title}`, () => {
      it('tiene las 6 partes con contenido', () => {
        expect(unit.grammar.exercises.length).toBeGreaterThanOrEqual(5)
        expect(unit.vocab.length).toBeGreaterThanOrEqual(8)
        expect(unit.pronunciation.items.length).toBe(5)
        expect(unit.listening.script.length).toBeGreaterThanOrEqual(5)
        expect(unit.listening.questions.length).toBe(3)
        expect(unit.reading.questions.length).toBe(3)
        expect(unit.writing.mustInclude.length).toBeGreaterThan(0)
      })

      it('ejercicios bien formados', () => {
        unit.grammar.exercises.forEach((ex, i) => {
          const where = `U${unit.id} gramática ${i}`
          if (ex.type === 'choice') checkChoice(ex, where)
          else expect([...ex.words].sort().join(' '), where).toBe(ex.answer.split(' ').sort().join(' '))
        })
        unit.listening.questions.forEach((q, i) => checkChoice(q, `U${unit.id} listening ${i}`))
        unit.reading.questions.forEach((q, i) => checkChoice(q, `U${unit.id} lectura ${i}`))
      })

      it('misiones con objetivos cubiertos', () => {
        checkMission(unit.mission, `U${unit.id} misión`)
        for (const [area, m] of Object.entries(unit.jobMissions ?? {})) {
          if (m) checkMission(m, `U${unit.id} misión ${area}`)
        }
      })
    })
  }

  it('el examen final tiene 8 objetivos', () => {
    expect(BASIC_LEVEL[10].mission.objectives).toHaveLength(8)
  })

  it('todas las unidades tienen misión de call center', () => {
    for (const u of BASIC_LEVEL) expect(u.jobMissions?.callcenter, `U${u.id}`).toBeTruthy()
  })
})
