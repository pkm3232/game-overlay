import assert from 'node:assert/strict'
import { decode, encode, hslToHex, rgbToHsl, seedPalette, style, type Overlay } from './lib.ts'

const o: Overlay = {
  id: 'x', game: 'Pokémon™ ⚔ Legends', title: 'café_stream', image: '', genres: ['RPG'],
  colors: ['#ff0000', '#00ff00', '#000000'], seed: 42, effect: 'grid', font: 'Teko', layout: 1,
}
assert.deepEqual(decode(encode(o)), o) // unicode-safe round trip
assert.match(encode(o), /^[A-Za-z0-9_-]+$/) // URL-safe
assert.deepEqual(style(42), style(42)) // deterministic
assert.notDeepEqual(style(1), style(2))
assert.equal(hslToHex(0, 100, 50), '#ff0000')
assert.equal(hslToHex(240, 100, 50), '#0000ff')
assert.deepEqual(rgbToHsl(0, 255, 0).map(Math.round), [120, 100, 50])
assert.ok(seedPalette(7).every(c => /^#[0-9a-f]{6}$/.test(c)))
console.log('lib ok')
