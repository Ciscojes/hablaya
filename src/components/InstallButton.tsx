import { useState } from 'react'
import { useInstall } from '../lib/install'
import { AppIcon, Icon } from './Icon'

/** Tarjeta "Instalar HablaYa English" para llevar la app en el teléfono. */
export function InstallCard({ compact = false }: { compact?: boolean }) {
  const { mode, install } = useInstall()
  const [help, setHelp] = useState(false)
  if (mode === 'installed') return null

  async function onClick() {
    if (mode === 'prompt') await install()
    else setHelp(true)
  }

  return (
    <div className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, background: 'var(--blue-soft)', borderColor: '#c7d2fe' }}>
      <AppIcon size={compact ? 40 : 48} />
      <div className="grow stack" style={{ gap: 2 }}>
        <strong style={{ fontSize: 15 }}>Lleva HablaYa English en tu teléfono</strong>
        {!compact && <span className="small muted">Ábrela con un toque y practica donde sea.</span>}
        {help && (
          <span className="small" style={{ color: 'var(--blue-dark)', marginTop: 6 }}>
            {mode === 'ios'
              ? 'En Safari toca el botón Compartir (el cuadro con la flecha) y luego "Agregar a inicio".'
              : 'En el menú del navegador (⋮) elige "Instalar app" o "Agregar a la pantalla principal".'}
          </span>
        )}
      </div>
      <button className="btn small" onClick={onClick}>
        <Icon name="download" size={16} color="#fff" /> Instalar
      </button>
    </div>
  )
}
