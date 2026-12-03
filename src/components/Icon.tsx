type Name =
  | 'back' | 'check' | 'lock' | 'mic' | 'play' | 'slow' | 'speaker' | 'home' | 'chat' | 'chart' | 'bolt'
  | 'book' | 'headphones' | 'read' | 'pen' | 'flame' | 'download' | 'bulb' | 'star' | 'clock' | 'keyboard' | 'x'

const PATHS: Record<Name, string> = {
  back: 'M15 18l-6-6 6-6',
  check: 'M5 12l5 5L20 7',
  lock: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
  mic: 'M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  play: 'M6 4l14 8-14 8z',
  slow: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  speaker: 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14',
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5V21h16',
  headphones: 'M3 14v-3a9 9 0 0 1 18 0v3M2 14h5v7H4a2 2 0 0 1-2-2zM17 14h5v5a2 2 0 0 1-2 2h-3z',
  read: 'M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  flame: 'M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 2 3 4',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  bulb: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z',
  star: 'M12 2l3 7 7 .6-5.3 4.7 1.6 7L12 17.6 5.7 21.3l1.6-7L2 9.6 9 9z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  x: 'M6 6l12 12M18 6L6 18',
}

export function Icon({ name, size = 20, color = 'currentColor', stroke = 2 }: { name: Name; size?: number; color?: string; stroke?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  )
}

export function Brand({ size = 20, center = false }: { size?: number; center?: boolean }) {
  return (
    <span className="brand" style={{ fontSize: size, display: 'inline-flex', flexDirection: 'column', alignItems: center ? 'center' : 'flex-start', lineHeight: 1 }} aria-label="HablaYa English">
      <span aria-hidden="true">
        Habla<span className="ya"><span className="y">Y</span>a</span>
      </span>
      <span className="brand-english" aria-hidden="true" style={{ fontSize: Math.max(9, size * 0.32) }}>English</span>
    </span>
  )
}

export function AppIcon({ size = 64 }: { size?: number }) {
  return (
    <svg role="img" aria-label="HablaYa English" width={size} height={size} viewBox="0 0 100 100">
      <rect width="100" height="100" rx="26" fill="#2F5BEA" />
      <rect x="16" y="20" width="68" height="52" rx="18" fill="#FFFFFF" />
      <path d="M30 66 L26 86 L46 70 Z" fill="#FFFFFF" />
      <text x="50" y="57" textAnchor="middle" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize="30" fontWeight="800" fill="#2F5BEA" letterSpacing="-1">
        <tspan fontFamily="Fraunces, Georgia, serif" fontStyle="italic" fontWeight="900" fontSize="42">Y</tspan>a
      </text>
      <circle cx="80" cy="22" r="9" fill="#F97316" stroke="#2F5BEA" strokeWidth="4" />
    </svg>
  )
}
