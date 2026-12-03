/**
 * Voz con las APIs del navegador:
 * - speechSynthesis para que la app hable en inglés
 * - SpeechRecognition para escuchar al usuario
 */

type Gender = 'female' | 'male'

// Tipos mínimos de SpeechRecognition (no vienen en todos los lib.dom)
interface SRAlternative { transcript: string; confidence: number }
interface SRResult { length: number; [i: number]: SRAlternative; isFinal: boolean }
interface SREvent { results: { length: number; [i: number]: SRResult } }
interface SRErrorEvent { error: string }
interface SR {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  onresult: ((e: SREvent) => void) | null
  onerror: ((e: SRErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type SRCtor = new () => SR

function recognitionCtor(): SRCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
export const canListen = !!recognitionCtor()

let voicesCache: SpeechSynthesisVoice[] = []
function loadVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak) return []
  const v = window.speechSynthesis.getVoices()
  if (v.length) voicesCache = v
  return voicesCache
}
if (canSpeak) {
  loadVoices()
  window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
}

const FEMALE = /(samantha|zira|aria|jenny|female|woman|victoria|karen|moira|tessa|susan|allison|ava|google us english)/i
const MALE = /(daniel|david|guy|male|alex|fred|mark|tom|aaron|google uk english male)/i

function pickVoice(gender: Gender): SpeechSynthesisVoice | undefined {
  const voices = loadVoices().filter((v) => v.lang?.toLowerCase().startsWith('en'))
  if (!voices.length) return undefined
  // primero voces instaladas en el teléfono: las de red a veces no suenan
  const local = voices.filter((v) => v.localService)
  const base = local.length ? local : voices
  const us = base.filter((v) => v.lang.toLowerCase().replace('_', '-').includes('us'))
  const pool = us.length ? us : base
  const re = gender === 'female' ? FEMALE : MALE
  return pool.find((v) => re.test(v.name)) ?? (gender === 'male' ? pool[1] ?? pool[0] : pool[0])
}

export interface SpeakOptions {
  rate?: number
  gender?: Gender
}

// ---- avisos cuando el teléfono no reproduce la voz ----
type TtsListener = () => void
const ttsFailListeners = new Set<TtsListener>()
export function onSpeakFailure(l: TtsListener): () => void {
  ttsFailListeners.add(l)
  return () => {
    ttsFailListeners.delete(l)
  }
}
function reportFailure() {
  ttsFailListeners.forEach((l) => l())
}

// Chrome a veces descarta la frase si nadie guarda una referencia a ella
let current: SpeechSynthesisUtterance | null = null

/** Dice un texto en inglés. Se resuelve al terminar (o enseguida si no hay voz). */
export function speak(text: string, { rate = 0.95, gender = 'female' }: SpeakOptions = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak) {
      reportFailure()
      return resolve()
    }
    const synth = window.speechSynthesis
    // Cancelar solo si algo está sonando: cancelar y hablar seguido falla en Android
    if (synth.speaking || synth.pending) synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    u.rate = rate
    u.volume = 1
    const voice = pickVoice(gender)
    if (voice) u.voice = voice
    current = u
    let done = false
    let started = false
    const finish = () => {
      if (!done) {
        done = true
        if (current === u) current = null
        resolve()
      }
    }
    u.onstart = () => {
      started = true
    }
    u.onend = finish
    u.onerror = (e) => {
      const err = (e as SpeechSynthesisErrorEvent).error
      if (err !== 'interrupted' && err !== 'canceled') reportFailure()
      finish()
    }
    // si en 2.5 s no empezó a sonar, avisamos al usuario
    setTimeout(() => {
      if (!started && !done && current === u) reportFailure()
    }, 2500)
    // red de seguridad: algunos navegadores no disparan onend
    setTimeout(finish, Math.max(3000, (text.length * 90) / rate + 1500))
    synth.resume() // Chrome a veces deja la voz en pausa
    synth.speak(u)
  })
}

export function stopSpeaking(): void {
  if (canSpeak && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) window.speechSynthesis.cancel()
}

export const SLOW_RATE = 0.6

export interface ListenResult {
  alternatives: string[]
  confidence: number
}

export type ListenError = 'not-supported' | 'not-allowed' | 'no-speech' | 'network' | 'aborted' | 'other'

export const LISTEN_ERRORS: Record<ListenError, string> = {
  'not-supported': 'Tu navegador no reconoce voz. Prueba en Chrome o Safari, o escribe tu respuesta.',
  'not-allowed': 'Necesito permiso para usar el micrófono. Actívalo en la configuración del navegador.',
  'no-speech': 'No te escuché. Toca el micrófono y habla cerca del teléfono.',
  network: 'El reconocimiento de voz necesita internet. Revisa tu conexión.',
  aborted: 'Se detuvo la grabación.',
  other: 'Algo falló con el micrófono. Inténtalo otra vez.',
}

export interface Listening {
  result: Promise<ListenResult>
  stop: () => void
}

/** Escucha una frase en inglés y devuelve las alternativas que entendió el navegador. */
export function listen(): Listening {
  const Ctor = recognitionCtor()
  if (!Ctor) return { result: Promise.reject<ListenResult>('not-supported' as ListenError), stop: () => {} }
  stopSpeaking()
  const rec = new Ctor()
  rec.lang = 'en-US'
  rec.interimResults = false
  rec.maxAlternatives = 5
  rec.continuous = false
  const result = new Promise<ListenResult>((resolve, reject) => {
    let got = false
    rec.onresult = (e) => {
      got = true
      const r = e.results[0]
      const alternatives: string[] = []
      let confidence = 0
      for (let i = 0; i < r.length; i++) {
        alternatives.push(r[i].transcript)
        confidence = Math.max(confidence, r[i].confidence || 0)
      }
      resolve({ alternatives, confidence })
    }
    rec.onerror = (e) => {
      const map: Record<string, ListenError> = {
        'not-allowed': 'not-allowed',
        'service-not-allowed': 'not-allowed',
        'no-speech': 'no-speech',
        network: 'network',
        aborted: 'aborted',
      }
      reject(map[e.error] ?? 'other')
    }
    rec.onend = () => {
      if (!got) reject('no-speech' as ListenError)
    }
  })
  try {
    rec.start()
  } catch {
    return { result: Promise.reject<ListenResult>('other' as ListenError), stop: () => {} }
  }
  return { result, stop: () => rec.stop() }
}
