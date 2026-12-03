import { useEffect, useState } from 'react'
import core from '../content/pron-core.json'
import { wordKey } from './respell'

const CORE = core as Record<string, string>
let full: Record<string, string> | null = null
let loading: Promise<void> | null = null

/** Descarga (una sola vez) el diccionario completo para palabras fuera del curso. */
function loadFull(): Promise<void> {
  if (full) return Promise.resolve()
  if (!loading) {
    loading = fetch('/pron-dict.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: Record<string, string>) => {
        full = d
      })
      .catch(() => {
        loading = null // sin internet: se intentará otra vez más tarde
      })
  }
  return loading ?? Promise.resolve()
}

/** Pronunciación escrita "como se lee en español", o undefined si no se conoce. */
export function pronOf(word: string): string | undefined {
  const k = wordKey(word)
  if (!k) return undefined
  return CORE[k] ?? full?.[k]
}

/** Devuelve la pronunciación de cada palabra; si falta alguna, carga el diccionario completo. */
export function usePron(words: string[]): (string | undefined)[] {
  const [, setTick] = useState(0)
  const missing = !full && words.some((w) => wordKey(w) && !CORE[wordKey(w)])
  useEffect(() => {
    if (!missing) return
    let alive = true
    loadFull().then(() => alive && setTick((n) => n + 1))
    return () => {
      alive = false
    }
  }, [missing])
  return words.map(pronOf)
}
