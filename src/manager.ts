import './style.css'
import { encode, hash, hslToHex, hueDist, LABELS, rgbToHsl, SCENES, seedPalette, style, type Overlay, type Scene } from './lib.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const keyInput = $<HTMLInputElement>('key')
const gameInput = $<HTMLInputElement>('game')
const titleInput = $<HTMLInputElement>('title')
const status = (msg: string) => ($('status').textContent = msg)
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

let overlays: Overlay[] = JSON.parse(localStorage.getItem('overlays') ?? '[]')
const preview: Record<string, Scene> = {} // which scene each card is showing
const save = () => {
  localStorage.setItem('overlays', JSON.stringify(overlays))
  render()
}

keyInput.value = localStorage.getItem('rawgKey') ?? ''
keyInput.onchange = () => localStorage.setItem('rawgKey', keyInput.value.trim())

const url = (o: Overlay, s: Scene) => new URL(`overlay.html?scene=${s}#${encode(o)}`, location.href).href

async function fetchGame(name: string) {
  const key = keyInput.value.trim()
  if (!key) return null
  const res = await fetch(`https://api.rawg.io/api/games?key=${encodeURIComponent(key)}&search=${encodeURIComponent(name)}&page_size=1`)
  if (!res.ok) throw new Error(`RAWG lookup failed (${res.status}) — check your API key.`)
  const g = (await res.json()).results?.[0]
  if (!g) return null
  return {
    name: String(g.name),
    // RAWG's resize endpoint keeps the art light enough for an OBS browser source.
    image: String(g.background_image ?? '').replace('/media/games/', '/media/resize/1280/-/games/'),
    genres: (g.genres ?? []).map((x: { name: string }) => x.name) as string[],
  }
}

// Pick a vivid primary + contrasting accent from the game art. Returns null if the CDN blocks canvas reads.
async function paletteFromImage(src: string): Promise<Overlay['colors'] | null> {
  try {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = src
    await img.decode()
    const c = document.createElement('canvas')
    c.width = c.height = 48
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0, 48, 48)
    const d = ctx.getImageData(0, 0, 48, 48).data
    const px: { h: number; s: number; score: number }[] = []
    for (let i = 0; i < d.length; i += 4) {
      const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2])
      px.push({ h, s, score: s * (1 - Math.abs(l - 55) / 50) })
    }
    px.sort((a, b) => b.score - a.score)
    const p = px[0]
    const a = px.find(x => hueDist(x.h, p.h) > 50 && x.score > p.score * 0.4)
    return [hslToHex(p.h, Math.max(p.s, 65), 58), hslToHex(a?.h ?? (p.h + 150) % 360, 85, 62), hslToHex(p.h, 40, 7)]
  } catch {
    return null
  }
}

$('form').onsubmit = async e => {
  e.preventDefault()
  const name = gameInput.value.trim()
  if (!name) return
  status('Generating…')
  let note = ''
  const g = await fetchGame(name).catch((err: Error) => ((note = err.message), null))
  if (!g && !note) note = keyInput.value ? 'Game not found on RAWG — used generated colours.' : 'Tip: add a free RAWG key in Settings for game art + matching colours.'
  const seed = hash(name + Date.now()) // new seed every time → every overlay is unique
  const colors = (g?.image && (await paletteFromImage(g.image))) || seedPalette(seed)
  overlays.unshift({
    id: Date.now().toString(36),
    game: g?.name ?? name,
    title: titleInput.value.trim(),
    image: g?.image ?? '',
    genres: g?.genres ?? [],
    colors,
    seed,
    ...style(seed),
  })
  gameInput.value = ''
  save()
  status(note)
}

$('list').onclick = async e => {
  const b = (e.target as HTMLElement).closest('button')
  const o = overlays.find(x => x.id === b?.dataset.id)
  if (!b || !o) return
  const s = preview[o.id] ?? 'starting'
  switch (b.dataset.act) {
    case 'scene':
      preview[o.id] = b.dataset.scene as Scene
      return render()
    case 'copy':
      await navigator.clipboard.writeText(url(o, s))
      b.textContent = 'Copied!'
      return
    case 'open':
      return void open(url(o, s), '_blank')
    case 'cam':
      o.cam = !o.cam
      preview[o.id] = 'live'
      return save()
    case 'reroll':
      o.seed = hash(o.game + Date.now())
      Object.assign(o, style(o.seed))
      if (!o.image) o.colors = seedPalette(o.seed)
      return save()
    case 'delete':
      if (confirm(`Delete the ${o.game} overlay?`)) {
        overlays = overlays.filter(x => x !== o)
        save()
      }
  }
}

function render() {
  $('list').innerHTML =
    overlays
      .map(o => {
        const s = preview[o.id] ?? 'starting'
        const btn = (act: string, label: string) => `<button class="btn" data-act="${act}" data-id="${o.id}">${label}</button>`
        return `
      <article class="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
        <div class="aspect-video checker"><iframe src="${esc(url(o, s).replace('#', `&v=${Date.now()}#`))}" class="w-full h-full" title="${esc(o.game)} preview"></iframe></div>
        <div class="p-4 space-y-3">
          <div class="flex items-center gap-2">
            <h2 class="font-semibold flex-1 truncate">${esc(o.game)}</h2>
            ${o.colors.map(c => `<span class="size-4 rounded-full border border-zinc-700" style="background:${esc(c)}"></span>`).join('')}
            <span class="text-xs text-zinc-500">${esc(o.effect)} · ${esc(o.font)}</span>
          </div>
          <div class="flex flex-wrap gap-1">
            ${SCENES.map(x => `<button class="tab ${x === s ? 'active' : ''}" data-act="scene" data-scene="${x}" data-id="${o.id}">${LABELS[x]}</button>`).join('')}
          </div>
          <div class="flex flex-wrap gap-2">
            ${btn('copy', `Copy “${LABELS[s]}” URL`)}${btn('open', 'Open')}${btn('cam', `Facecam: ${o.cam ? 'On' : 'Off'}`)}${btn('reroll', 'Reroll style')}${btn('delete', 'Delete')}
          </div>
        </div>
      </article>`
      })
      .join('') || '<p class="text-zinc-500">No overlays yet — type a game name above.</p>'
}

render()
