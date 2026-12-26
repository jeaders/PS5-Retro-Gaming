import type { CSSProperties, ReactNode } from 'react'
import { useSystem } from '../state/useSystem'

interface FocusableProps {
  id: string
  children: ReactNode
  className?: string
  style?: CSSProperties
  as?: 'button' | 'div' | 'li'
  onActivate?: () => void
  onHover?: () => void
  ariaLabel?: string
}

/**
 * Elemento selezionabile: gestisce stato di focus condiviso, hover del mouse
 * e attivazione. Il focus è pilotato da tastiera, controller o mouse.
 */
export function Focusable({
  id,
  children,
  className = '',
  style,
  as = 'button',
  onActivate,
  onHover,
  ariaLabel,
}: FocusableProps) {
  const focused = useSystem((s) => s.focusedId === id)
  const setFocused = useSystem((s) => s.setFocused)

  const cls = `${className}${focused ? ' is-focused' : ''}`

  const handlers = {
    onMouseEnter: () => {
      setFocused(id)
      onHover?.()
    },
    onFocus: () => setFocused(id),
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation()
      setFocused(id)
      onActivate?.()
    },
    'data-focus-id': id,
    'aria-label': ariaLabel,
    className: cls,
    style,
  }

  if (as === 'div') return <div {...handlers}>{children}</div>
  if (as === 'li') return <li {...handlers}>{children}</li>
  return <button type="button" {...handlers}>{children}</button>
}
