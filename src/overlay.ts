import './style.css'
import { decode, FONTS, LABELS, rng, SCENES, type Overlay, type Scene } from './lib.ts'

const app = document.getElementById('app')!

function el(tag: string, cls: string, text = '', parent: HTMLElement = app) {
  const e = document.createElement(tag)
  e.className = cls
  e.textContent = text
  parent.append(e)
  return e
}

// Animated background drawn on a canvas sized to the real screen, so it is crisp at any resolution.
function fx(cv: HTMLCanvasElement, o: Overlay) {
  const ctx = cv.getContext('2d')!
  const r = rng(o.seed)
  const [c1, c2] = o.colors
  const pts = Array.from({ length: 80 }, () => ({ x: r(), y: r(), z: r(), c: r() < 0.5 ? c1 : c2 }))
  const m = (v: number) => ((v % 1) + 1) % 1
  let w = 0, h = 0
  const size = () => {
    const d = devicePixelRatio || 1
    w = cv.width = innerWidth * d
    h = cv.height = innerHeight * d
  }
  size()
  addEventListener('resize', size)

  const frame = (ms: number) => {
    const t = ms / 1000, u = Math.min(w, h)
    ctx.clearRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    switch (o.effect) {
      case 'particles':
        for (const p of pts) {
          ctx.globalAlpha = 0.25 + p.z * 0.6
          ctx.fillStyle = p.c
          ctx.beginPath()
          ctx.arc(m(p.x + Math.sin(t * 0.4 + p.z * 9) * 0.02) * w, m(p.y - t * 0.02 * (0.3 + p.z)) * h, u * 0.003 * (0.5 + p.z * 2), 0, 7)
          ctx.fill()
        }
        break
      case 'rain':
        ctx.lineWidth = u * 0.002
        for (const p of pts) {
          const y = m(p.y + t * 0.25 * (0.4 + p.z)) * h * 1.2 - h * 0.1, x = p.x * w + y * 0.3 - w * 0.15, len = u * 0.08 * (0.4 + p.z)
          ctx.globalAlpha = 0.2 + p.z * 0.5
          ctx.strokeStyle = p.c
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x - len * 0.3, y - len)
          ctx.stroke()
        }
        break
      case 'orbs':
        ctx.globalAlpha = 0.35
        for (const p of pts.slice(0, 6)) {
          const x = (0.5 + 0.45 * Math.sin(t * 0.1 * (1 + p.z) + p.x * 6)) * w
          const y = (0.5 + 0.45 * Math.cos(t * 0.13 * (1 + p.x) + p.y * 6)) * h
          const g = ctx.createRadialGradient(x, y, 0, x, y, u * (0.25 + p.z * 0.25))
          g.addColorStop(0, p.c)
          g.addColorStop(1, p.c + '00')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, w, h)
        }
        break
      case 'waves':
        ctx.lineWidth = u * 0.003
        ctx.globalAlpha = 0.5
        for (let i = 0; i < 5; i++) {
          ctx.strokeStyle = i % 2 ? c2 : c1
          ctx.beginPath()
          for (let x = 0; x <= w; x += w / 100)
            ctx.lineTo(x, h * (0.55 + i * 0.07) + Math.sin((x / w) * 6.28 * (1 + i * 0.3) + t * (0.6 + i * 0.2)) * u * 0.05)
          ctx.stroke()
        }
        break
      case 'grid': {
        const hz = h * 0.6
        ctx.lineWidth = u * 0.002
        ctx.strokeStyle = c1
        for (let i = 0; i < 16; i++) {
          const z = m((i + t * 0.6) / 16), y = hz + (h - hz) * z * z
          ctx.globalAlpha = z
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(w, y)
          ctx.stroke()
        }
        ctx.globalAlpha = 0.5
        ctx.strokeStyle = c2
        for (let i = -12; i <= 12; i++) {
          ctx.beginPath()
          ctx.moveTo(w / 2 + i * w * 0.01, hz)
          ctx.lineTo(w / 2 + i * w * 0.15, h)
          ctx.stroke()
        }
      }
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

function fullScene(o: Overlay, scene: Exclude<Scene, 'live'>) {
  const bg = el('div', 'ov-bg')
  if (o.image.startsWith('https://')) bg.style.backgroundImage = `url(${JSON.stringify(o.image)})`
  fx(el('canvas', 'ov-fx') as HTMLCanvasElement, o)
  el('div', 'ov-vignette')
  const main = el('main', `ov-center layout-${o.layout}`)
  el('p', 'ov-game', o.game, main)
  el('h1', 'ov-title', LABELS[scene], main)
  el('div', 'ov-bar', '', main)
  if (o.title) el('p', 'ov-sub', o.title, main)
}

function liveScene(o: Overlay) {
  const corners = el('div', 'ov-corners')
  for (let i = 0; i < 4; i++) el('i', '', '', corners)
  if (o.cam) {
    const cam = el('div', `ov-cam pos-${o.layout}`)
    el('div', 'ov-cam-ring', '', cam)
    if (o.title) el('span', 'ov-cam-label', o.title, cam)
  }
  const lower = el('div', 'ov-lower')
  el('span', 'ov-chip', 'LIVE', lower)
  el('b', '', o.game, lower)
  const ticker = [o.title, `Now playing ${o.game}`, o.genres.join(' / ')].filter(Boolean).join('   •   ')
  el('span', '', ticker, el('div', 'ov-marquee', '', lower))
}

try {
  const o = decode(location.hash.slice(1))
  const scene = new URLSearchParams(location.search).get('scene') as Scene
  const font = FONTS.includes(o.font) ? o.font : FONTS[0]
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@400;700&display=swap`
  document.head.append(link)
  const s = app.style
  s.setProperty('--c1', o.colors[0])
  s.setProperty('--c2', o.colors[1])
  s.setProperty('--bg', o.colors[2])
  s.setProperty('--font', `"${font}"`)
  if (scene === 'live' || !SCENES.includes(scene)) liveScene(o)
  else fullScene(o, scene)
} catch {
  app.textContent = 'Invalid overlay link — copy it again from the manager.'
}
