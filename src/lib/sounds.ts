/** Los 10 sonidos que más fallamos los hispanohablantes, con el consejo del asistente. */

export interface Sound {
  id: string
  name: string
  mistake: string
  examples: string
  tip: string
  practice: string
  priority: 'alta' | 'media'
}

export const SOUNDS: Sound[] = [
  { id: 'i', name: "'i' corta vs. 'i' larga", mistake: "Decir todo como la 'i' del español.", examples: 'ship / sheep · live / leave · sit / seat', tip: "La 'i' corta es relajada y rápida, casi como una 'e'. La larga es una 'i' estirada y sonriendo: 'iii'.", practice: 'I live here. I leave at six.', priority: 'alta' },
  { id: 'ae', name: "La 'a' de 'cat' vs. la de 'cut'", mistake: "Decir las dos como la 'a' del español.", examples: 'cat / cut · bad / bud · hat / hut', tip: "Para 'cat' abre la boca como para 'a' pero estira los labios, entre 'a' y 'e'. Para 'cut' es una 'a' corta y floja.", practice: 'The cat has a hat.', priority: 'alta' },
  { id: 'schwa', name: 'La vocal floja (schwa)', mistake: 'Pronunciar todas las vocales completas.', examples: 'about · banana · teacher · the', tip: "Las sílabas sin fuerza casi no se dicen: suenan como una 'e' muy suave. 'e-BAUT', no 'A-BAUT'.", practice: 'The teacher has a banana.', priority: 'media' },
  { id: 'th', name: "'th' sin voz", mistake: "Decir 't' o 's': 'tink', 'sink'.", examples: 'think · three · thanks', tip: 'Saca un poquito la punta de la lengua entre los dientes y sopla aire, sin usar la voz.', practice: 'Thank you. I think so.', priority: 'media' },
  { id: 'dh', name: "'th' con voz", mistake: "Decir 'd': 'dis', 'de'.", examples: 'this · the · mother', tip: 'Misma posición, lengua entre los dientes, pero ahora haz vibrar la garganta.', practice: 'This is my mother.', priority: 'media' },
  { id: 'v', name: "'v' vs. 'b'", mistake: "Decir las dos como 'b'.", examples: 'very / berry · vote / boat · van / ban', tip: "Pon los dientes de arriba sobre el labio de abajo y vibra: 'vvvv'. Debes sentir cosquillas en el labio.", practice: 'Very good. I live in a van.', priority: 'alta' },
  { id: 'z', name: "'z' (zumbido)", mistake: "Decirla como 's'.", examples: 'zoo · is · easy · because', tip: "Es como una 's' pero vibrando, como una abeja: 'zzzz'. Toca tu garganta y siente la vibración.", practice: 'It is easy because it is music.', priority: 'media' },
  { id: 'sh', name: "'sh' vs. 'ch'", mistake: "Decir 'ch' en todo.", examples: 'ship / chip · shoes / choose · wash / watch', tip: "La 'sh' es el sonido de pedir silencio: 'shhh', continuo y sin golpe. La 'ch' sí tiene golpe.", practice: 'She washes her shoes.', priority: 'alta' },
  { id: 'es', name: "La 'e' fantasma antes de la 's'", mistake: "Decir 'espeak', 'estudent', 'Espain'.", examples: 'speak · student · school · Spain', tip: "No digas 'e' antes. Empieza directo con una serpiente: 'sssspeak'.", practice: 'I speak Spanish at school.', priority: 'alta' },
  { id: 'ed', name: "Terminaciones '-ed'", mistake: "Decir 'work-ED' o comerse el final.", examples: 'worked (t) · played (d) · wanted (id)', tip: "La '-ed' casi nunca suena 'ed'. Después de k, p, s, sh o ch suena 't': 'workt'. Solo suena 'id' después de t o d.", practice: 'I worked and watched a movie.', priority: 'alta' },
]

const GENERAL_TIP = 'Escucha el modelo en modo lento y repite palabra por palabra. Luego di la frase completa.'

/** Elige el sonido más probable que está fallando en una palabra. */
export function soundFor(word: string): Sound | undefined {
  const w = word.toLowerCase().replace(/[^a-z']/g, '')
  const by = (id: string) => SOUNDS.find((s) => s.id === id)
  if (/^(this|that|the|these|those|they|them|there|mother|father|brother|other|with)$/.test(w)) return by('dh')
  if (w.includes('th')) return by('th')
  if (/^s[ptkcmnlw]/.test(w)) return by('es')
  if (w.includes('v')) return by('v')
  if (w.includes('sh') || w.includes('tion')) return by('sh')
  if (/[^e]ed$/.test(w) && w.length > 4) return by('ed')
  if (w.includes('z') || /^(is|was|his|has|does|because|please|easy|music|busy|goes|days)$/.test(w)) return by('z')
  if (/(ee|ea|ie)/.test(w) || /^(live|leave|sit|seat|ship|sheep|it|big|little|meet|see)$/.test(w)) return by('i')
  if (/^(cat|bad|hat|have|family|thanks|back|black|happy|man|can|and)$/.test(w)) return by('ae')
  if (/^(cut|but|love|fun|much|bus|sun|up|lunch|brother|mother|son|study|month)$/.test(w)) return by('ae')
  if (/(er|or)$/.test(w) && w.length > 4) return by('schwa')
  return undefined
}

export function tipFor(word: string): string {
  return soundFor(word)?.tip ?? GENERAL_TIP
}
