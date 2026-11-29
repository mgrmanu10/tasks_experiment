'use client'

/**
 * PROTOTIPO: barra flotante para pasar de una variante a otra. Muestra la clave, el
 * nombre y lo que la variante necesita saber quien elige. Las variantes se cambian con
 * las flechas de la barra o con Mayús+←/→ (las flechas solas ya mueven el tutorial).
 * No aparece en producción.
 */
import { useEffect, type ReactNode } from 'react'

type PrototypeSwitcherProps = {
  variants: { key: string; name: string }[]
  current: string
  onChange: (key: string) => void
  children?: ReactNode
}

export default function PrototypeSwitcher({ variants, current, onChange, children }: PrototypeSwitcherProps) {
  const at = Math.max(0, variants.findIndex(v => v.key === current))
  const go = (delta: number) => onChange(variants[(at + delta + variants.length) % variants.length].key)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
      const el = document.activeElement as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      e.preventDefault()
      go(e.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (process.env.NODE_ENV === 'production') return null

  return (
    // A un lado del modal, que ocupa el centro de arriba abajo.
    <div className="fixed left-3 top-1/2 -translate-y-1/2 z-[200] w-64 rounded-2xl bg-fuchsia-950 text-fuchsia-50 shadow-2xl ring-2 ring-fuchsia-400 px-3 py-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => go(-1)} className="px-2 rounded hover:bg-fuchsia-800" aria-label="Variante anterior">←</button>
        <span className="font-semibold text-center">
          PROTOTIPO · {variants[at].key}
          <br />
          <span className="font-normal">{variants[at].name}</span>
        </span>
        <button onClick={() => go(1)} className="px-2 rounded hover:bg-fuchsia-800" aria-label="Variante siguiente">→</button>
      </div>
      {children && <div className="mt-2 text-xs text-fuchsia-200 space-y-1">{children}</div>}
    </div>
  )
}
