import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    listeners.forEach((l) => l())
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    listeners.forEach((l) => l())
  })
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true
}

export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

/**
 * Estado del botón "Instalar app":
 * - 'prompt': el navegador permite instalar con un toque (Android, Chrome, Edge)
 * - 'ios': hay que hacerlo desde Compartir → Agregar a inicio
 * - 'manual': el navegador no avisa; se muestran instrucciones generales
 * - 'installed': ya está instalada
 */
export function useInstall() {
  const [, force] = useState(0)
  useEffect(() => {
    const l = () => force((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])
  const mode: 'prompt' | 'ios' | 'manual' | 'installed' = isStandalone()
    ? 'installed'
    : deferred
      ? 'prompt'
      : isIOS()
        ? 'ios'
        : 'manual'

  async function install(): Promise<boolean> {
    if (!deferred) return false
    await deferred.prompt()
    const choice = await deferred.userChoice
    deferred = null
    force((n) => n + 1)
    return choice.outcome === 'accepted'
  }

  return { mode, install }
}
