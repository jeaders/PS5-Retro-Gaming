import { useId, type CSSProperties } from 'react'

/** Set di icone disegnate a mano (SVG, nessuna dipendenza esterna). */

interface IconProps {
  name: IconName
  size?: number
  className?: string
  style?: CSSProperties
}

export type IconName =
  | 'gear'
  | 'store'
  | 'trophy'
  | 'user'
  | 'sound'
  | 'mute'
  | 'mic'
  | 'wifi'
  | 'wifiOff'
  | 'battery'
  | 'power'
  | 'bell'
  | 'play'
  | 'media'
  | 'home'
  | 'library'
  | 'download'
  | 'search'
  | 'chevronLeft'
  | 'chevronRight'
  | 'check'
  | 'plus'
  | 'close'
  | 'save'
  | 'gamepad'
  | 'clock'
  | 'info'
  | 'heart'
  | 'globe'
  | 'external'
  | 'refresh'
  | 'fastForward'

const PATHS: Record<IconName, JSX.Element> = {
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 0 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 0 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.09A1.7 1.7 0 0 0 10 3.05V3a2 2 0 0 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 0 1 0 4h-.09a1.7 1.7 0 0 0-1.51.91z" />
    </>
  ),
  store: (
    <>
      <path d="M5.5 8h13l1 12h-15z" />
      <path d="M8.5 8a3.5 3.5 0 0 1 7 0" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 5H5.5a2.5 2.5 0 0 0 2.6 3M16 5h2.5a2.5 2.5 0 0 1-2.6 3" />
      <path d="M12 13v4M9 20h6M10 17h4l.6 3h-5.2z" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9h3l4-3v12l-4-3H4z" />
      <path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9h3l4-3v12l-4-3H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" />
    </>
  ),
  wifi: (
    <>
      <path d="M3.5 9a13 13 0 0 1 17 0M6.5 12.5a9 9 0 0 1 11 0M9.5 16a4.5 4.5 0 0 1 5 0" />
      <circle cx="12" cy="19" r="0.8" fill="currentColor" />
    </>
  ),
  wifiOff: (
    <>
      <path d="M3.5 9a13 13 0 0 1 17 0M6.5 12.5a9 9 0 0 1 11 0" />
      <path d="M3 3l18 18" />
      <circle cx="12" cy="19" r="0.8" fill="currentColor" />
    </>
  ),
  battery: (
    <>
      <rect x="2.5" y="7.5" width="16" height="9" rx="2.5" />
      <path d="M21 10.5v3" />
      <rect x="5" y="10" width="7" height="4" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  power: (
    <>
      <path d="M12 3v8" />
      <path d="M6.5 6.5a8 8 0 1 0 11 0" />
    </>
  ),
  bell: (
    <>
      <path d="M6 10a6 6 0 0 1 12 0c0 5 1.5 6 1.5 6H4.5S6 15 6 10z" />
      <path d="M10 19.5a2 2 0 0 0 4 0" />
    </>
  ),
  play: <path d="M8 5.5l10 6.5-10 6.5z" />,
  media: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M10.5 9l5 3-5 3z" fill="currentColor" stroke="none" />
    </>
  ),
  home: (
    <>
      <path d="M4 10.5L12 4l8 6.5" />
      <path d="M6 10v10h12V10" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  library: (
    <>
      <rect x="3.5" y="4" width="5" height="16" rx="1.4" />
      <rect x="10" y="4" width="5" height="16" rx="1.4" />
      <path d="M18 5l2.4 14.4" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="M7.5 10.5L12 15l4.5-4.5" />
      <path d="M5 19h14" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  chevronLeft: <path d="M14.5 6l-6 6 6 6" />,
  chevronRight: <path d="M9.5 6l6 6-6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  save: (
    <>
      <path d="M5 4.5h10.5L19.5 8.5V19.5H5z" />
      <path d="M8.5 4.5v5h7v-5" />
      <path d="M8 19.5v-5.5h8v5.5" />
    </>
  ),
  gamepad: (
    <>
      <path d="M7 8h10a5 5 0 0 1 4.8 6.4l-.8 3A2.6 2.6 0 0 1 16.5 18l-2-2h-5l-2 2a2.6 2.6 0 0 1-4.5-1.6l-.8-3A5 5 0 0 1 7 8z" />
      <path d="M8.5 11.5v2M7.5 12.5h2M15 12h.01M17 13.5h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  heart: <path d="M12 20s-7-4.3-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.7-7 9-7 9z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4l-8.5 8.5" />
      <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 1 0-.7 4.3" />
      <path d="M20 5v6h-6" />
    </>
  ),
  fastForward: (
    <>
      <path d="M5.5 5.5L12 12l-6.5 6.5z" />
      <path d="M12.5 5.5L19 12l-6.5 6.5z" />
    </>
  ),
}

const FILLED: IconName[] = ['play', 'heart', 'media', 'fastForward']

export function Icon({ name, size = 22, className, style }: IconProps) {
  const filled = FILLED.includes(name)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      style={style}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}

/**
 * Marchio PlayStation: i quattro simboli dei tasti (△ ○ ✕ □) nei colori
 * ufficiali, con riempimenti sfumati per un effetto smaltato e premium.
 */
export function PsMark({
  size = 64,
  className,
  mono = false,
}: {
  size?: number
  className?: string
  mono?: boolean
}) {
  const uid = useId().replace(/:/g, '')

  if (mono) {
    return (
      <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-label="PlayStation">
        <g fill="currentColor">
          <path d="M50 8 66 36H34z" />
          <circle cx="21" cy="51" r="13.5" />
          <rect x="64" y="38" width="27" height="27" rx="6.5" />
          <g transform="translate(50 76)">
            <rect x="-14" y="-4.5" width="28" height="9" rx="3.5" transform="rotate(45)" />
            <rect x="-14" y="-4.5" width="28" height="9" rx="3.5" transform="rotate(-45)" />
          </g>
        </g>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-label="PlayStation">
      <defs>
        <linearGradient id={`${uid}-t`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8bffe2" />
          <stop offset="1" stopColor="#0fb98e" />
        </linearGradient>
        <linearGradient id={`${uid}-c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9aa0" />
          <stop offset="1" stopColor="#e2303f" />
        </linearGradient>
        <linearGradient id={`${uid}-s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb3e2" />
          <stop offset="1" stopColor="#e0449f" />
        </linearGradient>
        <linearGradient id={`${uid}-x`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a7d3ff" />
          <stop offset="1" stopColor="#1668d6" />
        </linearGradient>
      </defs>
      <path d="M50 8 66 36H34z" fill={`url(#${uid}-t)`} />
      <circle cx="21" cy="51" r="13.5" fill={`url(#${uid}-c)`} />
      <rect x="64" y="38" width="27" height="27" rx="6.5" fill={`url(#${uid}-s)`} />
      <g transform="translate(50 76)" fill={`url(#${uid}-x)`}>
        <rect x="-14" y="-4.5" width="28" height="9" rx="3.5" transform="rotate(45)" />
        <rect x="-14" y="-4.5" width="28" height="9" rx="3.5" transform="rotate(-45)" />
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Pulsanti del controller PlayStation                                */
/* ------------------------------------------------------------------ */

export type PsButtonKind = 'cross' | 'circle' | 'triangle' | 'square'

/** Colori ufficiali dei quattro tasti: ✕ blu, ○ rosso, △ verde, □ rosa. */
export const PS_COLOR: Record<PsButtonKind, string> = {
  triangle: '#3ee0b3',
  circle: '#ff5d6c',
  cross: '#5aa2ff',
  square: '#ff7ad1',
}

export const PS_LABEL: Record<PsButtonKind, string> = {
  cross: '✕ Seleziona',
  circle: '○ Indietro',
  triangle: '△',
  square: '□',
}

const PS_GLYPH: Record<PsButtonKind, JSX.Element> = {
  cross: <path d="M10.6 10.6l10.8 10.8M21.4 10.6L10.6 21.4" />,
  circle: <circle cx="16" cy="16" r="6.6" />,
  triangle: <path d="M16 9.4 23.4 22.6H8.6z" />,
  square: <rect x="9.6" y="9.6" width="12.8" height="12.8" rx="2.2" />,
}

/**
 * Singolo tasto PlayStation: disco smaltato tinto del colore del simbolo,
 * con riflesso in alto e glifo inciso. Sostituisce i vecchi caratteri testo.
 */
export function PsButton({
  kind,
  size = 24,
  className,
  label,
}: {
  kind: PsButtonKind
  size?: number
  className?: string
  label?: string
}) {
  const color = PS_COLOR[kind]
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={`psbtn ${className ?? ''}`}
      role="img"
      aria-label={label ?? kind}
    >
      <circle cx="16" cy="16.5" r="15" fill={color} fillOpacity="0.1" />
      <circle cx="16" cy="16.5" r="15" fill="none" stroke={color} strokeOpacity="0.45" strokeWidth="1.2" />
      <ellipse cx="16" cy="10.4" rx="10" ry="5.6" fill="#fff" fillOpacity="0.13" />
      <g fill="none" stroke={color} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
        {PS_GLYPH[kind]}
      </g>
    </svg>
  )
}

/** Croce direzionale (D-pad) stilizzata per il suggerimento di navigazione. */
export function PsDpad({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={`psdpad ${className ?? ''}`}
      role="img"
      aria-label="Naviga"
    >
      <path
        d="M12 3h8v9h9v8h-9v9h-8v-9H3v-8h9z"
        fill="rgba(255,255,255,0.12)"
        stroke="rgba(255,255,255,0.3)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <g fill="none" stroke="#eaf2ff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 8.4 13.7 10.7M16 8.4l2.3 2.3" />
        <path d="M16 23.6l-2.3-2.3M16 23.6l2.3-2.3" />
        <path d="M8.4 16l2.3-2.3M8.4 16l2.3 2.3" />
        <path d="M23.6 16l-2.3-2.3M23.6 16l-2.3 2.3" />
      </g>
    </svg>
  )
}

/** Tasto PS: pastiglia smaltata con il monogramma del sistema. */
export function PsLogo({ className, label = 'Tasto PS' }: { className?: string; label?: string }) {
  return (
    <span className={`pslogo ${className ?? ''}`} role="img" aria-label={label}>
      PS
    </span>
  )
}
