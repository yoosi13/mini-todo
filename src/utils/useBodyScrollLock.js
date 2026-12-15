import { useEffect } from 'react'

export function useBodyScrollLock(locked) {
  useEffect(() => {
    if (!locked) return undefined

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [locked])
}