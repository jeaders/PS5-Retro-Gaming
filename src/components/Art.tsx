import { useEffect, useState } from 'react'

interface ArtProps {
  src: string
  alt: string
  /** Iniziali mostrate se l'immagine non è disponibile (rete assente). */
  initials: string
  className?: string
  fallbackClassName?: string
}

/** Immagine con fallback grafico se il caricamento fallisce (nessun placeholder finto). */
export function Art({ src, alt, initials, className, fallbackClassName = 'game-tile__fallback' }: ArtProps) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (failed || !src) {
    return <div className={fallbackClassName}>{initials}</div>
  }

  return <img src={src} alt={alt} loading="lazy" decoding="async" className={className} onError={() => setFailed(true)} />
}
