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
  const us = voices.filter((v) => v.lang.toLowerCase().includes('us'))
  const pool = us.length ? us : voices
  const re = gender === 'female' ? FEMALE : MALE
  return pool.find((v) => re.test(v.name)) ?? (gender === 'male' ? pool[1] ?? pool[0] : pool[0])
}

export interface SpeakOptions {
  rate?: number
  gender?: Gender
}

/** Dice un texto en inglés. Se resuelve al terminar (o enseguida si no hay voz). */
export function speak(text: string, { rate = 0.95, gender = 'female' }: SpeakOptions = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak) return resolve()
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    u.rate = rate
    const voice = pickVoice(gender)
    if (voice) u.voice = voice
    let done = false
    const finish = () => {
      if (!done) {
        done = true
        resolve()
      }
    }
    u.onend = finish
    u.onerror = finish
    // red de seguridad: algunos navegadores no disparan onend
    setTimeout(finish, Math.max(2500, (text.length * 90) / rate))
    synth.speak(u)
  })
}

export function stopSpeaking(): void {
  if (canSpeak) window.speechSynthesis.cancel()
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
