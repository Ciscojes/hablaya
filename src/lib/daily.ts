import type { ChoiceQuestion, Line, Mission, PronItem, Unit } from '../content/types'
import { seededShuffle } from './text'

export interface DailyChallenge {
  units: number[]
  review: ChoiceQuestion[]
  pronunciation: PronItem[]
  listening: { title: string; intro: string; script: Line[]; questions: ChoiceQuestion[] }
  mission: Mission
}

export const DAILY_BLOCKS = [
  { key: 'review', label: 'Repaso', minutes: 3 },
  { key: 'pronunciation', label: 'Pronunciación', minutes: 4 },
  { key: 'listening', label: 'Listening', minutes: 3 },
  { key: 'mission', label: 'Misión de conversación', minutes: 5 },
] as const

export type DailyBlock = (typeof DAILY_BLOCKS)[number]['key']

export function seedFromDate(key: string): number {
  return key.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1_000_003, 7)
}

/** Pregunta de vocabulario: ¿qué significa X? */
export function vocabQuestion(unit: Unit, index: number, seed: number): ChoiceQuestion {
  const item = unit.vocab[index % unit.vocab.length]
  const others = seededShuffle(unit.vocab.filter((v) => v.es !== item.es), seed + index).slice(0, 2)
  const options = seededShuffle([item.es, ...others.map((o) => o.es)], seed * 3 + index)
  return { q: `¿Qué significa "${item.en}"?`, options, answer: options.indexOf(item.es) }
}

/** Mini-test de una unidad: gramática, lectura y vocabulario (9 preguntas). */
export function buildUnitTest(unit: Unit, seed = Date.now() % 100000): ChoiceQuestion[] {
  const grammar = unit.grammar.exercises.flatMap((e) =>
    e.type === 'choice' ? [{ q: e.q, options: e.options, answer: e.answer, explain: e.explain }] : [],
  )
  const vocab = [0, 1, 2].map((i) => vocabQuestion(unit, seed + i * 3, seed + i))
  const seen = new Set<string>()
  const uniqueVocab = vocab.filter((q) => (seen.has(q.q) ? false : (seen.add(q.q), true)))
  return seededShuffle([...seededShuffle(grammar, seed).slice(0, 4), ...unit.reading.questions.slice(0, 2), ...uniqueVocab], seed + 9)
}

/**
 * Arma el reto de 15 minutos del día con las unidades que el usuario ya estudió
 * (las completadas más la actual). Es determinista por fecha.
 */
export function buildDaily(all: Unit[], studied: number[], dateKey: string): DailyChallenge {
  const seed = seedFromDate(dateKey)
  const pool = (studied.length ? studied : [0]).map((id) => all[id]).filter(Boolean)
  const units = pool.map((u) => u.id)

  const grammarQs: ChoiceQuestion[] = pool.flatMap((u) =>
    u.grammar.exercises.flatMap((e) => (e.type === 'choice' ? [{ q: e.q, options: e.options, answer: e.answer, explain: e.explain }] : [])),
  )
  const vocabQs = pool.map((u, i) => vocabQuestion(u, seed + i, seed + i))
  const review = seededShuffle([...seededShuffle(grammarQs, seed).slice(0, 3), ...vocabQs.slice(0, 2)], seed + 1).slice(0, 5)
  while (review.length < 5 && vocabQs.length) review.push(vocabQuestion(pool[0], review.length + seed, seed + review.length))

  const pronunciation = seededShuffle(pool.flatMap((u) => u.pronunciation.items), seed + 2).slice(0, 3)
  const listenUnit = seededShuffle(pool, seed + 3)[0]
  const missionUnit = seededShuffle(pool, seed + 4)[0]

  return {
    units,
    review,
    pronunciation,
    listening: listenUnit.listening,
    mission: missionUnit.mission,
  }
}
