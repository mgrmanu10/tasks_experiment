'use client'

import { useEffect, useRef } from 'react'

export default function UnloadWarning() {
  const handlerRef = useRef<((event: BeforeUnloadEvent) => void) | null>(null)

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
      return ''
    }

    handlerRef.current = handleBeforeUnload
    window.addEventListener('beforeunload', handleBeforeUnload)

    const handleExperimentComplete = () => {
      if (handlerRef.current) {
        window.removeEventListener('beforeunload', handlerRef.current)
        handlerRef.current = null
      }
    }

    window.addEventListener('arstotzka:experiment:complete', handleExperimentComplete)

    return () => {
      if (handlerRef.current) {
        window.removeEventListener('beforeunload', handlerRef.current)
      }
      window.removeEventListener('arstotzka:experiment:complete', handleExperimentComplete)
    }
  }, [])

  return null
}
