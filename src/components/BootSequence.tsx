import { useEffect, useRef, useState } from 'react'
import { PsMark } from './Icons'
import { audio } from '../lib/audio'
import { useSystem } from '../state/useSystem'

type Phase = 'idle' | 'booting' | 'done'

/**
 * Sequenza di avvio in stile PS5: logo, barra di caricamento e avvio audio.
 * Il primo tasto serve anche a sbloccare l'audio del browser (autoplay policy).
 */
export function BootSequence() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState(0)
  const setBooted = useSystem((s) => s.setBooted)
  const ambientMusic = useSystem((s) => s.prefs.ambientMusic)
  const started = useRef(false)

  const begin = () => {
    if (started.current) return
    started.current = true
    audio.resume()
    audio.play('startup')
    setPhase('booting')
  }

  useEffect(() => {
    if (phase !== 'booting') return
    let p = 0
    const id = window.setInterval(() => {
      p = Math.min(100, p + Math.random() * 16 + 6)
      setProgress(p)
      if (p >= 100) {
        window.clearInterval(id)
        window.setTimeout(() => setPhase('done'), 420)
      }
    }, 190)
    return () => window.clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase !== 'done') return
    const id = window.setTimeout(() => {
      setBooted(true)
      if (ambientMusic) audio.startAmbient()
    }, 700)
    return () => window.clearTimeout(id)
  }, [phase, setBooted, ambientMusic])

  useEffect(() => {
    const onKey = () => {
      if (phase === 'idle') begin()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  return (
    <div className="boot" style={{ opacity: phase === 'done' ? 0 : 1, transition: 'opacity 0.7s ease' }}>
      <div className="boot__inner">
        <PsMark size={92} className="boot__logo" />
        <div className="boot__brand">
          <div className="boot__word">
            PlayStation<span className="boot__five">5</span>
          </div>
          <span className="boot__rule" aria-hidden="true" />
          <div className="boot__sub">
            {phase === 'idle' ? 'Esperienza web' : 'Accensione'}
          </div>
        </div>

        {phase === 'idle' ? (
          <div className="boot__cta">Premi un tasto o tocca lo schermo per iniziare</div>
        ) : (
          <div className="boot__bar">
            <span style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
    </div>
  )
}
