# Overlay Forge

Generate animated, game-themed stream overlays from just a game name. Overlays scale to any
resolution (720p → 4K, ultrawide) and work as an OBS **Browser Source**. 100% free.

**Use it online — nothing to install:** https://pkm3232.github.io/game-overlay/

Every push to `main` redeploys it via GitHub Actions (one-time setup: repo **Settings → Pages →
Source: GitHub Actions**). Overlay links from the hosted site work in OBS with nothing running on your PC.

## What you need

- [OBS Studio](https://obsproject.com) (free) — or any app that supports browser sources
- *Optional but recommended:* a free [RAWG API key](https://rawg.io/apidocs) for game art, genres and colours matched to the game
  (sign up at rawg.io → apidocs → **Get API Key**)
- [Node.js](https://nodejs.org) LTS (v22.6+) — only to run or develop it locally

## Local setup (optional)

```bash
git clone https://github.com/pkm3232/game-overlay.git
cd game-overlay
npm install
npm run dev
```

Open http://localhost:5173.

## Using it

1. **Settings** (top right) → paste your RAWG key (stored only in your browser).
2. Type a **game name** and optionally your **channel name / tagline** → **Generate**.
3. Each overlay has 4 scenes: **In-Game** (transparent frame + webcam border + ticker),
   **Starting Soon**, **Be Right Back**, **Thanks for Watching**. The webcam frame is off by
   default — click **Facecam: Off** to turn it on (re-copy the In-Game URL afterwards).
4. Don't like the look? **Reroll style** picks a new animation, font and layout.
5. Pick a scene tab → **Copy URL**.

### Add to OBS

1. Sources → **+** → **Browser**.
2. Paste the copied URL, set Width/Height to your canvas (e.g. 1920×1080 or 2560×1440).
3. Done — the overlay adapts to whatever size you set. For **In-Game**, place your webcam
   source inside the glowing frame.

> Using localhost links? Then `npm run dev` must be running while OBS uses the overlay —
> use the hosted site instead to avoid that.

## How it works

- Every overlay's settings (game, colours, art, style) are encoded **in the URL**, so a link
  works on any machine/OBS without a database.
- The manager keeps your list in browser `localStorage` (per browser/machine).
- Colours are sampled from the game art; without art, they're generated from a seed.
- Effects: particles, synthwave grid, waves, orbs, rain — drawn on a canvas sized to the screen.

## Scripts

| Command | What |
| --- | --- |
| `npm run dev` | Start the manager at localhost:5173 |
| `npm run build` | Type-check and build to `dist/` |
| `npm test` | Run the small self-check for the core helpers |
