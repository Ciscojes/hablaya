/**
 * Genera la pronunciación escrita "como se lee en español".
 * - src/content/pron-core.json: palabras del curso (va dentro de la app, funciona sin internet)
 * - public/pron-dict.json: diccionario completo (se descarga solo si el usuario practica otra palabra)
 *
 * Uso: npm run pron
 */
import { writeFileSync } from 'node:fs'
import { dictionary } from 'cmu-pronouncing-dictionary'
import { BASIC_LEVEL } from '../src/content'
import { SOUNDS } from '../src/lib/sounds'
import { respell, wordKey as key } from '../src/lib/respell'

const texts: string[] = []
for (const u of BASIC_LEVEL) {
  texts.push(...u.pronunciation.items.map((i) => i.text))
  texts.push(...u.grammar.examples.map((e) => e.en))
  texts.push(...u.vocab.map((v) => v.en))
  texts.push(...u.listening.script.map((l) => l.text))
  texts.push(u.reading.text, u.writing.model)
  for (const m of [u.mission, ...Object.values(u.jobMissions ?? {})]) {
    if (!m) continue
    texts.push(m.closing, ...m.steps.flatMap((s) => [s.ai, s.sample, s.reply ?? '']))
  }
}
texts.push(...SOUNDS.map((s) => s.practice))

const core: Record<string, string> = {}
const missing = new Set<string>()
for (const t of texts) {
  for (const raw of t.split(/[\s/—-]+/)) {
    const k = key(raw)
    if (!k || /[^a-z']/.test(k)) continue
    const ar = dictionary[k]
    if (ar) core[k] = respell(ar)
    else missing.add(k)
  }
}

const full: Record<string, string> = {}
for (const [w, ar] of Object.entries(dictionary)) {
  if (/^[a-z][a-z']*$/.test(w)) full[w] = respell(ar)
}

writeFileSync('src/content/pron-core.json', JSON.stringify(core))
writeFileSync('public/pron-dict.json', JSON.stringify(full))
console.log(`curso: ${Object.keys(core).length} palabras · completo: ${Object.keys(full).length}`)
if (missing.size) console.log('sin pronunciación:', [...missing].join(', '))
