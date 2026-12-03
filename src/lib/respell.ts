/**
 * Convierte la pronunciación del diccionario CMU (ARPAbet) a una escritura
 * "como se lee en español", con la sílaba fuerte en MAYÚSCULAS.
 *
 *   thank  TH AE1 NG K        -> thenk
 *   very   V EH1 R IY0        -> VE-ri
 *   meet   M IY1 T            -> miit   (ii = i larga)
 *   hello  HH AH0 L OW1       -> he-LOU (h = aire suave)
 */

const VOWELS: Record<string, [string, string]> = {
  // fonema: [con acento, sin acento]
  AA: ['a', 'a'],
  AE: ['e', 'e'], // la 'a' de cat: entre 'a' y 'e'
  AH: ['a', 'e'], // con acento = 'a' corta (cut); sin acento = vocal floja
  AO: ['o', 'o'],
  AW: ['au', 'au'],
  AY: ['ai', 'ai'],
  EH: ['e', 'e'],
  ER: ['er', 'er'],
  EY: ['ei', 'ei'],
  IH: ['i', 'i'],
  IY: ['ii', 'i'], // i larga
  OW: ['ou', 'ou'],
  OY: ['oi', 'oi'],
  UH: ['u', 'u'],
  UW: ['u', 'u'],
}

const CONSONANTS: Record<string, string> = {
  B: 'b', CH: 'ch', D: 'd', DH: 'th', F: 'f', G: 'g', HH: 'h', JH: 'y', K: 'k', L: 'l', M: 'm', N: 'n',
  NG: 'ng', P: 'p', R: 'r', S: 's', SH: 'sh', T: 't', TH: 'th', V: 'v', W: 'u', Y: 'i', Z: 'z', ZH: 'sh',
}

// Grupos de dos consonantes que pueden empezar una sílaba en inglés
const ONSETS = new Set([
  'P R', 'P L', 'B R', 'B L', 'T R', 'D R', 'K R', 'K L', 'G R', 'G L', 'F R', 'F L', 'TH R', 'SH R',
  'S P', 'S T', 'S K', 'S M', 'S N', 'S L', 'S W', 'T W', 'K W', 'D W', 'P Y', 'B Y', 'K Y', 'F Y', 'M Y', 'V Y', 'HH Y',
])

interface Phone {
  p: string
  stress: number | null // null = consonante
}

function parse(arpabet: string): Phone[] {
  return arpabet
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => {
      const m = t.match(/^([A-Z]+)([012])?$/)
      if (!m) return { p: t, stress: null }
      return { p: m[1], stress: m[2] !== undefined ? Number(m[2]) : null }
    })
}

/** Divide en sílabas: cada vocal es un núcleo; las consonantes entre vocales se reparten. */
function syllabify(phones: Phone[]): Phone[][] {
  const vowelIdx = phones.map((ph, i) => (ph.stress !== null ? i : -1)).filter((i) => i >= 0)
  if (vowelIdx.length <= 1) return [phones]
  const syllables: Phone[][] = []
  let start = 0
  for (let v = 0; v < vowelIdx.length - 1; v++) {
    const a = vowelIdx[v]
    const b = vowelIdx[v + 1]
    const cons = phones.slice(a + 1, b)
    let split: number // cuántas consonantes se quedan con la sílaba anterior
    if (cons.length === 0) split = 0
    else if (cons.length === 1) split = 0
    else {
      const lastTwo = cons.slice(-2).map((c) => c.p).join(' ')
      split = ONSETS.has(lastTwo) ? cons.length - 2 : cons.length - 1
    }
    const end = a + 1 + split
    syllables.push(phones.slice(start, end))
    start = end
  }
  syllables.push(phones.slice(start))
  return syllables
}

function spellSyllable(syl: Phone[], next: Phone | undefined): string {
  let out = ''
  syl.forEach((ph, i) => {
    if (ph.stress !== null) {
      const v = VOWELS[ph.p]
      out += v ? (ph.stress === 1 || (ph.stress === 2 && ph.p !== 'IY') ? v[0] : v[1]) : ''
      return
    }
    const following = syl[i + 1] ?? next
    if (ph.p === 'NG' && following && (following.p === 'K' || following.p === 'G')) {
      out += 'n'
      return
    }
    let c = CONSONANTS[ph.p] ?? ''
    // En español 'ge'/'gi' suena 'je': se escribe 'gue'/'gui'
    if (c === 'g' && following && following.stress !== null) {
      const v = VOWELS[following.p]
      const sound = v ? (following.stress > 0 ? v[0] : v[1]) : ''
      if (sound.startsWith('e') || sound.startsWith('i')) c = 'gu'
    }
    out += c
  })
  return out
}

export function respell(arpabet: string): string {
  const phones = parse(arpabet)
  if (!phones.length) return ''
  const syllables = syllabify(phones)
  const parts = syllables.map((syl, i) => spellSyllable(syl, syllables[i + 1]?.[0]))
  if (parts.length === 1) return parts[0]
  // la sílaba fuerte: la última con acento principal (thir-TEEN, en-gi-NEER)
  let strong = -1
  syllables.forEach((syl, i) => {
    if (syl.some((ph) => ph.stress === 1)) strong = i
  })
  return parts.map((s, i) => (i === strong ? s.toUpperCase() : s)).join('-')
}

/** Clave de búsqueda de una palabra: minúsculas, sin comillas ni puntuación alrededor. */
export function wordKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^a-z]+|[^a-z]+$/g, '')
}
