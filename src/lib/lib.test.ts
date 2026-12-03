import { describe, expect, it } from 'vitest'
import { BASIC_LEVEL } from '../content'
import { buildDaily } from './daily'
import { emptyProgress, isUnitComplete, isUnitUnlocked, markPart, nextPart, recordTest, streak } from './progress'
import { scorePronunciation } from './scoring'
import { soundFor } from './sounds'
import { hasKeyword, isLifesaver, matchesGroups, normalize } from './text'
import { checkWriting } from './writing'

describe('normalize', () => {
  it('expande contracciones y quita acentos', () => {
    expect(normalize("Hi! I'm Andrés, I don't know.")).toBe('hi i am andres i do not know')
  })
  it('separa las horas', () => {
    expect(normalize('at 7:30')).toBe('at 7 30')
  })
})

describe('palabras clave', () => {
  it('reconoce números', () => {
    expect(hasKeyword(normalize('I wake up at six'), '#num')).toBe(true)
    expect(hasKeyword(normalize('I wake up at 6'), 'at #num')).toBe(true)
    expect(hasKeyword(normalize('I wake up early'), '#num')).toBe(false)
  })
  it('reconoce terminación -ed', () => {
    expect(hasKeyword(normalize('I visited my mom'), '-ed')).toBe(true)
    expect(hasKeyword(normalize('I go to bed'), '-ed')).toBe(false)
  })
  it('respeta límites de palabra', () => {
    expect(hasKeyword(normalize('this is great'), 'is')).toBe(true)
    expect(hasKeyword(normalize('this'), 'is')).toBe(false)
  })
  it('grupos: todos deben cumplirse', () => {
    const groups = [['thank you for calling', 'calling'], ['my name is', 'i am']]
    expect(matchesGroups('Hello, thank you for calling. My name is Ana.', groups)).toBe(true)
    expect(matchesGroups('Hello, my name is Ana.', groups)).toBe(false)
  })
  it('detecta frases salvavidas', () => {
    expect(isLifesaver('Sorry, can you repeat, please?')).toBe(true)
    expect(isLifesaver('Slowly please')).toBe(true)
    expect(isLifesaver("I don't understand")).toBe(true)
    expect(isLifesaver('I am from Costa Rica')).toBe(false)
  })
})

describe('pronunciación', () => {
  it('frase perfecta = 100', () => {
    const r = scorePronunciation('Thank you very much.', ['thank you very much'])
    expect(r.score).toBe(100)
    expect(r.words.every((w) => w.status === 'good')).toBe(true)
  })
  it('marca en amarillo una palabra parecida', () => {
    const r = scorePronunciation('Thank you very much.', ['tank you very much'])
    expect(r.words[0].status).toBe('close')
    expect(r.worst?.text).toBe('Thank')
    expect(r.score).toBeLessThan(100)
  })
  it('elige la mejor alternativa del reconocedor', () => {
    const r = scorePronunciation('I live in Spain', ['I leave in Spain', 'I live in Spain'])
    expect(r.score).toBe(100)
  })
  it('sin audio = 0', () => {
    expect(scorePronunciation('Hello', []).score).toBe(0)
  })
  it('encuentra el sonido a practicar', () => {
    expect(soundFor('Thank')?.id).toBe('th')
    expect(soundFor('this')?.id).toBe('dh')
    expect(soundFor('Spain')?.id).toBe('es')
    expect(soundFor('very')?.id).toBe('v')
    expect(soundFor('worked')?.id).toBe('ed')
  })
})

describe('writing', () => {
  const task = BASIC_LEVEL[1].writing
  it('acepta una buena respuesta', () => {
    expect(checkWriting('Hi! My name is Andrés. I am 28. Nice to meet you!', task).ok).toBe(true)
  })
  it('detecta la trampa de la edad', () => {
    const r = checkWriting('Hi! My name is Andrés. I have 28 years.', task)
    expect(r.ok).toBe(false)
    expect(r.mistakes.join(' ')).toMatch(/I am 25/)
  })
  it('detecta la i minúscula', () => {
    const r = checkWriting('hi my name is andres i am 28', task)
    expect(r.mistakes.join(' ')).toMatch(/mayúscula/)
  })
  it('detecta la falta de "a" con profesiones', () => {
    const r = checkWriting("I'm nurse. I work at a hospital. What do you do?", BASIC_LEVEL[3].writing)
    expect(r.mistakes.join(' ')).toMatch(/I'm a nurse/)
  })
})

describe('progreso', () => {
  it('desbloquea la siguiente unidad al completar todas las partes', () => {
    let p = emptyProgress()
    expect(isUnitUnlocked(p, 1)).toBe(false)
    for (const part of ['grammar', 'pronunciation', 'listening', 'reading', 'writing', 'mission'] as const) p = markPart(p, 0, part)
    expect(nextPart(p, 0)).toBe('test')
    p = recordTest(p, 0, 50)
    expect(isUnitComplete(p, 0)).toBe(false)
    p = recordTest(p, 0, 80)
    expect(isUnitComplete(p, 0)).toBe(true)
    expect(isUnitUnlocked(p, 1)).toBe(true)
  })
  it('calcula la racha', () => {
    expect(streak(['2026-12-01', '2026-12-02', '2026-12-03'], '2026-12-03')).toBe(3)
    expect(streak(['2026-12-01', '2026-12-02'], '2026-12-03')).toBe(2)
    expect(streak(['2026-11-28', '2026-12-02'], '2026-12-04')).toBe(0)
    expect(streak(['2026-11-30', '2026-12-01'], '2026-12-01')).toBe(2)
  })
})

describe('reto diario', () => {
  it('es igual el mismo día y usa solo unidades estudiadas', () => {
    const a = buildDaily(BASIC_LEVEL, [0, 1, 2], '2026-12-03')
    const b = buildDaily(BASIC_LEVEL, [0, 1, 2], '2026-12-03')
    expect(a).toEqual(b)
    expect(a.review).toHaveLength(5)
    expect(a.pronunciation).toHaveLength(3)
    const allowed = [0, 1, 2].flatMap((i) => BASIC_LEVEL[i].pronunciation.items.map((x) => x.text))
    for (const item of a.pronunciation) expect(allowed).toContain(item.text)
  })
  it('funciona sin unidades estudiadas', () => {
    expect(buildDaily(BASIC_LEVEL, [], '2026-12-03').review.length).toBe(5)
  })
})

import { respell } from './respell'
describe('pronunciación escrita en español', () => {
  it('convierte palabras comunes', () => {
    expect(respell('TH AE1 NG K')).toBe('thenk')
    expect(respell('Y UW1')).toBe('iu')
    expect(respell('V EH1 R IY0')).toBe('VE-ri')
    expect(respell('M AH1 CH')).toBe('mach')
    expect(respell('M IY1 T')).toBe('miit')
    expect(respell('HH AH0 L OW1')).toBe('he-LOU')
    expect(respell('S P AE1 N IH0 SH')).toBe('SPE-nish')
    expect(respell('G EH1 T')).toBe('guet')
  })
  it('marca la sílaba fuerte correcta en 13 y 30', () => {
    expect(respell('TH ER1 T IY1 N')).toBe('ther-TIIN')
    expect(respell('TH ER1 D IY2')).toBe('THER-di')
  })
})
