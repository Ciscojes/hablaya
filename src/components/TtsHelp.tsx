import { useEffect, useState } from 'react'
import { isIOS } from '../lib/install'
import { onSpeakFailure } from '../lib/speech'
import { Icon } from './Icon'

function inAppBrowser(): boolean {
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|musical_ly/i.test(navigator.userAgent)
}

/** Aviso con soluciones cuando el teléfono no reproduce la voz en inglés. */
export function TtsHelp() {
  const [open, setOpen] = useState(false)
  useEffect(() => onSpeakFailure(() => setOpen(true)), [])
  if (!open) return null
  const ios = isIOS()
  return (
    <div role="alertdialog" aria-labelledby="tts-title" style={{ position: 'fixed', left: 12, right: 12, bottom: 'calc(84px + env(safe-area-inset-bottom))', zIndex: 50, maxWidth: 456, margin: '0 auto' }}>
      <div className="card" style={{ boxShadow: '0 10px 30px rgba(17,24,39,.18)', gap: 8 }}>
        <div className="row">
          <Icon name="speaker" color="#c2410c" />
          <strong id="tts-title" className="grow">¿No escuchas la voz?</strong>
          <button className="icon-btn" aria-label="Cerrar" onClick={() => setOpen(false)} style={{ width: 36, height: 36 }}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <ul className="clean small">
          {inAppBrowser() && <li><strong>Abre la app en {ios ? 'Safari' : 'Chrome'}:</strong> dentro de Instagram, WhatsApp o Facebook la voz no funciona.</li>}
          <li>Sube el volumen del teléfono.</li>
          {ios ? (
            <li>Quita el <strong>modo silencio</strong> (el interruptor del costado del iPhone): en silencio la voz no suena.</li>
          ) : (
            <li>Revisa que tengas una voz en inglés: <strong>Ajustes → Accesibilidad / Idioma → Texto a voz</strong> → instala inglés (Google).</li>
          )}
          <li>Toca "Escuchar" otra vez.</li>
        </ul>
      </div>
    </div>
  )
}
