/** Utilidades de texto para comparar lo que dice o escribe el usuario. */

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, 'i am'],
  [/\byou're\b/g, 'you are'],
  [/\bwe're\b/g, 'we are'],
  [/\bthey're\b/g, 'they are'],
  [/\bhe's\b/g, 'he is'],
  [/\bshe's\b/g, 'she is'],
  [/\bit's\b/g, 'it is'],
  [/\bwhat's\b/g, 'what is'],
  [/\bthat's\b/g, 'that is'],
  [/\bwhere's\b/g, 'where is'],
  [/\bhow's\b/g, 'how is'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bi'll\b/g, 'i will'],
  [/\bi've\b/g, 'i have'],
  [/\bi'd\b/g, 'i would'],
  [/\blet's\b/g, 'let us'],
  [/\bgonna\b/g, 'going to'],
  [/\bwanna\b/g, 'want to'],
  [/\bo'clock\b/g, 'o clock'],
]

const NUMBER_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty',
  'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'noon', 'midnight',
]
const NUM = `(?:\\d+|${NUMBER_WORDS.join('|')})`

/** minúsculas, sin acentos, contracciones expandidas, sin puntuación (salvo '?'). */
export function normalize(text: string): string {
  let t = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/(\d+):(\d+)/g, '$1 $2')
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep)
  t = t.replace(/\?/g, ' ? ')
  t = t.replace(/'s\b/g, ' s') // posesivo: brother's -> brother s
  t = t.replace(/[^a-z0-9?\s]/g, ' ')
  return t.replace(/\s+/g, ' ').trim()
}

export function words(text: string): string[] {
  return normalize(text).split(' ').filter((w) => w && w !== '?')
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * ¿Aparece la palabra clave en el texto (ya normalizado)?
 * - '#num' = cualquier número (en cifras o en palabras)
 * - '-ed'  = alguna palabra que termine en 'ed'
 * - '?'    = el texto tiene signo de pregunta
 */
export function hasKeyword(normText: string, keyword: string): boolean {
  if (keyword === '?') return normText.includes('?')
  if (keyword.startsWith('-')) {
    const suffix = keyword.slice(1)
    return normText.split(' ').some((w) => w.length > suffix.length + 1 && w.endsWith(suffix))
  }
  const parts = keyword.split('#num').map((p) => escapeRe(normalize(p)))
  const pattern = parts
    .map((p) => p.replace(/\s+/g, '\\s+'))
    .join(`\\s*${NUM}\\s*`)
    .replace(/^\\s\*|\\s\*$/g, '')
  return new RegExp(`(^|\\s)${pattern}(?=\\s|$)`).test(normText)
}

/** Cada grupo debe cumplirse con al menos una de sus palabras clave. */
export function matchesGroups(text: string, groups: string[][]): boolean {
  const t = normalize(text)
  if (!t) return false
  return groups.every((g) => g.some((k) => hasKeyword(t, k)))
}

const LIFESAVERS = ['repeat', 'slowly', 'slow down', 'more slowly', 'do not understand', 'again', 'what does', 'how do you say', 'one moment', 'sorry ?', 'pardon']

/** ¿Usó una frase salvavidas (pedir que repitan, más despacio, etc.)? */
export function isLifesaver(text: string): boolean {
  const t = normalize(text)
  if (t === 'sorry ?' || t === 'sorry' || t === 'what ?' || t === 'what') return true
  return LIFESAVERS.some((k) => hasKeyword(t, k))
}

/** Distancia de edición (Levenshtein). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]
}

/** Similitud entre 0 y 1. */
export function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length)
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max
}

export function countWords(text: string): number {
  return words(text).length
}

/** Mezcla determinista según una semilla (para que el reto del día no cambie al recargar). */
export function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items]
  let s = seed || 1
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
