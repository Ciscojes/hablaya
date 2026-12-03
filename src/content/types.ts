export type Area = 'callcenter' | 'turismo' | 'ventas' | 'restaurante' | 'tecnologia' | 'vida'

export interface Pair {
  en: string
  es: string
}

export interface ChoiceQuestion {
  q: string
  options: string[]
  /** índice de la opción correcta */
  answer: number
  explain?: string
}

export type GrammarExercise =
  | ({ type: 'choice' } & ChoiceQuestion)
  | { type: 'order'; words: string[]; answer: string; es: string }

export interface Grammar {
  title: string
  points: string[]
  examples: Pair[]
  trap?: string
  exercises: GrammarExercise[]
}

export interface PronItem {
  text: string
  es: string
}

export interface Pronunciation {
  focus: string
  tip: string
  items: PronItem[]
}

export interface Line {
  speaker: 'A' | 'B'
  name: string
  text: string
}

export interface Listening {
  title: string
  intro: string
  script: Line[]
  questions: ChoiceQuestion[]
}

export interface Reading {
  title: string
  text: string
  questions: ChoiceQuestion[]
}

export interface Writing {
  prompt: string
  promptEs: string
  hint: string
  model: string
  /** cada grupo debe aparecer (cualquiera de sus variantes) */
  mustInclude: { any: string[]; tip: string }[]
  minWords: number
}

export interface MissionStep {
  ai: string
  aiEs: string
  /** grupos de palabras clave: basta con que aparezca una palabra de cada grupo */
  expect: string[][]
  /** índice del objetivo que se cumple al responder bien */
  objective?: number
  /** respuesta de ejemplo que se muestra como pista */
  sample: string
  /** respuesta de la IA cuando el usuario contesta bien (opcional) */
  reply?: string
}

export interface Mission {
  title: string
  character: string
  setting: string
  objectives: string[]
  steps: MissionStep[]
  closing: string
}

export interface Unit {
  id: number
  title: string
  goal: string
  situation: string
  canDo: string
  grammar: Grammar
  vocab: Pair[]
  pronunciation: Pronunciation
  listening: Listening
  reading: Reading
  writing: Writing
  mission: Mission
  jobMissions?: Partial<Record<Area, Mission>>
}

export const PARTS = ['grammar', 'pronunciation', 'listening', 'reading', 'writing', 'mission', 'test'] as const
export type PartKey = (typeof PARTS)[number]

export const PART_LABELS: Record<PartKey, string> = {
  grammar: 'Gramática',
  pronunciation: 'Pronunciación',
  listening: 'Listening',
  reading: 'Lectura',
  writing: 'Writing',
  mission: 'Misión: habla',
  test: 'Mini-test',
}

export const AREAS: { id: Area; label: string; sub: string }[] = [
  { id: 'callcenter', label: 'Call center y servicio al cliente', sub: 'Llamadas, quejas, soporte' },
  { id: 'turismo', label: 'Turismo y hotelería', sub: 'Recepción, tours, huéspedes' },
  { id: 'ventas', label: 'Ventas', sub: 'Presentar, negociar, cerrar' },
  { id: 'restaurante', label: 'Restaurantes', sub: 'Tomar pedidos, atender mesas' },
  { id: 'tecnologia', label: 'Tecnología', sub: 'Reuniones, soporte técnico' },
  { id: 'vida', label: 'Mi vida diaria', sub: 'Viajar, series, conocer gente' },
]
