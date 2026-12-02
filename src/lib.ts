// Pure helpers shared by the manager UI and the overlay page (no DOM here, so node can test it).

export type Scene = 'live' | 'starting' | 'brb' | 'ending'
export const SCENES: Scene[] = ['live', 'starting', 'brb', 'ending']
export const LABELS: Record<Scene, string> = {
  live: 'In-Game',
  starting: 'Starting Soon',
  brb: 'Be Right Back',
  ending: 'Thanks for Watching',
}

export const EFFECTS = ['particles', 'grid', 'waves', 'orbs', 'rain'] as const
export type Effect = (typeof EFFECTS)[number]

// Free Google Fonts with a gaming feel.
export const FONTS = [
  'Orbitron', 'Rajdhani', 'Bebas Neue', 'Audiowide', 'Russo One',
  'Teko', 'Exo 2', 'Black Ops One', 'Bungee', 'Press Start 2P',
]

export interface Overlay {
  id: string
  game: string
  title: string // channel name / tagline
  image: string // game art URL ('' when none)
  genres: string[]
  colors: [string, string, string] // primary, accent, background
  seed: number
  effect: Effect
  font: string
  layout: number // 0..2
  cam?: boolean // show facecam frame on the In-Game scene (off by default)
}

export function hash(s: string): number {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619)
  return h >>> 0
}

// mulberry32: tiny seeded PRNG so the same seed always gives the same look.
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function style(seed: number): Pick<Overlay, 'effect' | 'font' | 'layout'> {
  const r = rng(seed)
  return {
    effect: EFFECTS[Math.floor(r() * EFFECTS.length)],
    font: FONTS[Math.floor(r() * FONTS.length)],
    layout: Math.floor(r() * 3),
  }
}

export function hslToHex(h: number, s: number, l: number): string {
  s /= 100
  l /= 100
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(c * 255).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min
  if (!d) return [0, 0, l * 100]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s * 100, l * 100]
}

export const hueDist = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360
  return Math.min(d, 360 - d)
}

// Fallback palette when there is no game art to sample.
export function seedPalette(seed: number): [string, string, string] {
  const r = rng(seed)
  const h = r() * 360
  return [hslToHex(h, 85, 58), hslToHex((h + 120 + r() * 90) % 360, 90, 60), hslToHex(h, 45, 7)]
}

// The whole overlay config lives in the URL, so OBS needs no server or shared storage.
export function encode(o: Overlay): string {
  let bin = ''
  for (const b of new TextEncoder().encode(JSON.stringify(o))) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decode(s: string): Overlay {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))))
}
