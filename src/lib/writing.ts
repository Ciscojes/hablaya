import type { Writing } from '../content/types'
import { countWords, hasKeyword, normalize } from './text'

export interface WritingResult {
  ok: boolean
  wordCount: number
  missing: string[]
  mistakes: string[]
}

const JOBS = 'nurse|teacher|cashier|waiter|waitress|engineer|student|driver|cook|receptionist|doctor|salesperson|developer|designer|agent'

/** Errores típicos de hispanohablantes, revisados sobre el texto original. */
const RULES: { re: RegExp; msg: string }[] = [
  { re: /\bi\s+(have|has)\s+\d+\s+years?\b/i, msg: "La edad va con 'to be': 'I am 25', no 'I have 25 years'." },
  { re: new RegExp(`\\b(i'?m|i am|he'?s|she'?s|he is|she is)\\s+(${JOBS})\\b`, 'i'), msg: "Con profesiones falta 'a': 'I'm a nurse', no 'I'm nurse'." },
  { re: /\bme\s+(like|love|gusta)\b/i, msg: "Se dice 'I like', no 'me like'." },
  { re: /\b(i'?m|i am)\s+of\b/i, msg: "Para decir tu origen se usa 'from': 'I'm from Costa Rica'." },
  { re: /\b(he|she)\s+(work|like|live|have|go|want|watch|play)\b/i, msg: "Con he / she agrega -s: 'she works', 'he likes', 'she has'." },
  { re: /\bwhere\s+you\s+(live|work)\b/i, msg: "Falta 'do': 'Where do you live?'" },
  { re: /\bi\s+going\s+to\b/i, msg: "Falta 'am': 'I'm going to…'" },
  { re: /\bdid\s*n'?t\s+(went|ate|saw|had|did|played|worked|watched)\b/i, msg: "Después de didn't el verbo va normal: 'I didn't go'." },
  { re: /(^|[.!?]\s+|\s)i(\s|')/, msg: "'I' (yo) siempre va con mayúscula." },
]

export function checkWriting(text: string, task: Writing): WritingResult {
  const norm = normalize(text)
  const wordCount = countWords(text)
  const missing = task.mustInclude.filter((g) => !g.any.some((k) => hasKeyword(norm, k))).map((g) => g.tip)
  if (wordCount < task.minWords) missing.push(`Escribe un poco más: al menos ${task.minWords} palabras (llevas ${wordCount}).`)
  const mistakes = RULES.filter((r) => r.re.test(text)).map((r) => r.msg)
  return { ok: missing.length === 0 && mistakes.length === 0, wordCount, missing, mistakes }
}
