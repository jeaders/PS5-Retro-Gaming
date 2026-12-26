import { useEffect } from 'react'
import { useSystem } from '../state/useSystem'
import { audio } from '../lib/audio'

/**
 * Navigazione spaziale: trova l'elemento focusabile più vicino nella direzione
 * premuta usando la geometria reale del DOM. Funziona con qualsiasi layout
 * (griglie, righe, pannelli laterali) come sull'interfaccia PS5.
 */

type Dir = 'up' | 'down' | 'left' | 'right'

function isVisible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect()
  if (r.width < 1 || r.height < 1) return false
  const style = getComputedStyle(el)
  return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0.05
}

function keyToDir(key: string): Dir | null {
  switch (key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up'
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down'
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left'
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right'
    default:
      return null
  }
}

interface Box {
  el: HTMLElement
  id: string
  cx: number
  cy: number
  top: number
  bottom: number
  left: number
  right: number
}

function toBox(el: HTMLElement): Box {
  const r = el.getBoundingClientRect()
  return {
    el,
    id: el.dataset.focusId as string,
    cx: r.left + r.width / 2,
    cy: r.top + r.height / 2,
    top: r.top,
    bottom: r.bottom,
    left: r.left,
    right: r.right,
  }
}

function findNext(current: Box, all: Box[], dir: Dir): Box | null {
  const horizontal = dir === 'left' || dir === 'right'
  let best: Box | null = null
  let bestScore = Infinity

  for (const c of all) {
    if (c.id === current.id) continue
    const dx = c.cx - current.cx
    const dy = c.cy - current.cy
    let valid = false
    let score = 0

    if (dir === 'left' && dx < -2) {
      valid = true
      score = -dx + Math.abs(dy) * 2.5
    } else if (dir === 'right' && dx > 2) {
      valid = true
      score = dx + Math.abs(dy) * 2.5
    } else if (dir === 'up' && dy < -2) {
      valid = true
      score = -dy + Math.abs(dx) * 2.5
    } else if (dir === 'down' && dy > 2) {
      valid = true
      score = dy + Math.abs(dx) * 2.5
    }

    if (valid && score < bestScore) {
      bestScore = score
      best = c
    }
  }

  // Avvolgimento orizzontale: se non c'è nulla a sinistra/destra sulla riga,
  // passa all'estremo opposto della stessa riga (comportamento PS5).
  if (!best && horizontal) {
    const row = all.filter((c) => c.id !== current.id && Math.abs(c.cy - current.cy) < 60)
    if (row.length) {
      best = dir === 'right'
        ? row.reduce((a, b) => (b.cx < a.cx ? b : a))
        : row.reduce((a, b) => (b.cx > a.cx ? b : a))
    }
  }

  return best
}

export function useSpatialNav(enabled: boolean): void {
  const setFocused = useSystem((s) => s.setFocused)

  useEffect(() => {
    if (!enabled) return

    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      const dir = keyToDir(e.key)
      if (!dir) return
      e.preventDefault()

      const els = Array.from(
        document.querySelectorAll<HTMLElement>('[data-focus-id]'),
      ).filter(isVisible)
      if (!els.length) return

      const boxes = els.map(toBox)
      const focusedId = useSystem.getState().focusedId
      let current = boxes.find((b) => b.id === focusedId)

      if (!current) {
        current = boxes[0]
        setFocused(current.id)
        scrollIntoView(current.el)
        return
      }

      const next = findNext(current, boxes, dir)
      if (next && next.id !== current.id) {
        setFocused(next.id)
        scrollIntoView(next.el)
        audio.play('move')
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, setFocused])
}

/** Porta l'elemento in vista nel suo contenitore scrollabile, con animazione. */
export function scrollIntoView(el: HTMLElement): void {
  const reduce = useSystem.getState().prefs.reduceMotion
  let parent: HTMLElement | null = el.parentElement
  while (parent) {
    const style = getComputedStyle(parent)
    const scrollable =
      (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
      parent.scrollHeight > parent.clientHeight + 4
    if (scrollable) {
      const pr = parent.getBoundingClientRect()
      const er = el.getBoundingClientRect()
      const delta =
        er.top - pr.top - 120 < 0
          ? er.top - pr.top - 120
          : er.bottom + 120 - pr.bottom > 0
            ? er.bottom + 120 - pr.bottom
            : 0
      if (delta !== 0) {
        parent.scrollBy({ top: delta, behavior: reduce ? 'auto' : 'smooth' })
      }
      return
    }
    parent = parent.parentElement
  }
  el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
}
