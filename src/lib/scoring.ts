import { normalize, similarity } from './text'

export type WordStatus = 'good' | 'close' | 'miss'

export interface WordResult {
  text: string
  status: WordStatus
  sim: number
}

export interface PronResult {
  words: WordResult[]
  score: number
  heard: string
  /** la palabra con más problemas (si hay) */
  worst?: WordResult
}

/** Palabras de la frase objetivo tal como se muestran, sin puntuación pegada. */
export function displayWords(target: string): string[] {
  return target
    .split(/\s+/)
    .map((w) => w.replace(/^[^\w']+|[^\w']+$/g, ''))
    .filter(Boolean)
}

function scoreAgainst(target: string, heard: string): PronResult {
  const heardWords = normalize(heard).split(' ').filter((w) => w && w !== '?')
  const results: WordResult[] = displayWords(target).map((text) => {
    const parts = normalize(text).split(' ').filter(Boolean)
    const sims = parts.map((p) => (heardWords.length ? Math.max(...heardWords.map((h) => similarity(p, h))) : 0))
    const sim = sims.length ? sims.reduce((a, b) => a + b, 0) / sims.length : 0
    const status: WordStatus = sim >= 0.999 ? 'good' : sim >= 0.6 ? 'close' : 'miss'
    return { text, status, sim }
  })
  const score = results.length
    ? Math.round((results.reduce((a, r) => a + (r.status === 'good' ? 1 : r.sim * 0.8), 0) / results.length) * 100)
    : 0
  const bad = results.filter((r) => r.status !== 'good').sort((a, b) => a.sim - b.sim)
  return { words: results, score, heard, worst: bad[0] }
}

/**
 * Compara lo que entendió el reconocedor de voz (varias alternativas) con la frase objetivo.
 * Se queda con la alternativa que mejor coincide.
 */
export function scorePronunciation(target: string, alternatives: string[]): PronResult {
  const alts = alternatives.filter((a) => a && a.trim())
  if (!alts.length) return scoreAgainst(target, '')
  return alts.map((a) => scoreAgainst(target, a)).sort((a, b) => b.score - a.score)[0]
}

export function verdict(score: number): { level: 'ok' | 'warn' | 'bad'; title: string } {
  if (score >= 90) return { level: 'ok', title: `¡Perfecto! ${score}%` }
  if (score >= 70) return { level: 'warn', title: `¡Muy cerca! ${score}%` }
  return { level: 'bad', title: `Repitamos. ${score}%` }
}
