#!/usr/bin/env node
/**
 * Builds the raster assets the app ships, from the exact Figma exports in
 * src/assets/gourney/. Run after replacing any Figma export:
 *
 *   npm run assets:build
 *
 * 1. Filtered artwork → 3x PNG (src/assets/gourney/raster/*@3x.png)
 *    Figma's inner-shadow export builds a hard 0/1 alpha mask, which drops edge
 *    anti-aliasing (jagged edges in every browser), and Safari renders SVG
 *    filters at low resolution. Supersampling fixes both: render at 12x, then
 *    halve twice (12x → 6x → 3x). The artwork itself is not modified.
 *
 * 2. Auth page backgrounds → one JPEG per theme (src/assets/gourney/raster/auth-bg-*.jpg)
 *    The Log-in / Sign-up / Create profile frames layer three 200px-blurred
 *    blobs and a blurred swirl. Composited once here at their Figma positions
 *    (relative to the frame centre) instead of blurring live in the browser.
 *
 * 3. Favicons (public/favicon-*.png, public/apple-touch-icon.png)
 *    "Gourney Logo [Dark]" for light browser chrome, "[Light]" for dark.
 *
 * Needs Playwright with Chromium available (require('playwright')).
 */
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const ROOT = path.join(__dirname, '..')
const SRC = path.join(ROOT, 'src', 'assets', 'gourney')
const OUT = path.join(SRC, 'raster')
const PUBLIC = path.join(ROOT, 'public')

const SCALE = 3
const SUPERSAMPLE = 4

// SVGs with filter effects that are shown at their natural size.
const FILTERED = [
  'logo-light-theme.svg', // "Gourney Logo" on light auth cards
  'logo-dark-theme.svg',
  'wordmark-light.svg', // "gourney" in "Let's gourney" (Log-in)
  'wordmark-dark.svg',
  'hero-wordmark-light.svg', // big "gourney" on Sign-up
  'hero-wordmark-dark.svg',
  'feature-group-person.svg',
  'feature-group-pencil.svg',
  'feature-pin.svg',
  'feature-pin-x.svg',
  'avatar-person-light.svg',
  'avatar-person-dark.svg',
  'avatar-badge-light.svg',
  'avatar-badge-dark.svg',
  'topbar-logo-light-theme.svg', // Home top bar
  'topbar-logo-dark-theme.svg',
  'topbar-avatar-light.svg',
  'topbar-avatar-dark.svg',
  'nav-create.svg',
  'trip-cover-light.svg',
  'trip-cover-dark.svg',
  'plan-trip-cover-header-light.svg', // Planning header cover (default, no photo)
  'plan-trip-cover-header-dark.svg',
  'plan-traveler-avatar-light.svg', // Planning header traveller avatar (no photo)
  'plan-traveler-avatar-dark.svg',
]

// Auth background layers: centre offset from the 1440×1024 frame centre (720, 512).
const AUTH_BG = {
  light: {
    color: '#FBFBFB',
    layers: [
      { file: 'bg-blob-a-light.svg', dx: 203.23, dy: 94.02, rotate: 180 },
      { file: 'bg-blob-b-light.svg', dx: -122, dy: 26.5 },
      { file: 'bg-blob-c-light.svg', dx: 271, dy: -244.5 },
      { file: 'swirl-light.svg', dx: 0, dy: 0 },
    ],
  },
  dark: {
    color: '#102329',
    layers: [
      { file: 'bg-blob-a-dark.svg', dx: 203.23, dy: 94.02, rotate: 180 },
      { file: 'bg-blob-b-dark.svg', dx: -122, dy: 26.5 },
      { file: 'bg-blob-c-dark.svg', dx: 271, dy: -244.5 },
      { file: 'swirl-dark.svg', dx: 0, dy: 0 },
    ],
  },
}
const AUTH_W = 3200
const AUTH_H = 1800

function svgSize(svg) {
  const w = parseFloat(/<svg[^>]*\swidth="([\d.]+)"/.exec(svg)[1])
  const h = parseFloat(/<svg[^>]*\sheight="([\d.]+)"/.exec(svg)[1])
  return { w, h }
}
const dataUrl = (file) => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(SRC, file)).toString('base64')

async function downscale(page, pngBuffer, outW) {
  return page.evaluate(
    async ({ src, outW }) => {
      const img = new Image()
      img.src = src
      await img.decode()
      let canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      canvas.getContext('2d').drawImage(img, 0, 0)
      while (canvas.width / 2 >= outW) {
        const next = document.createElement('canvas')
        next.width = Math.round(canvas.width / 2)
        next.height = Math.round(canvas.height / 2)
        const ctx = next.getContext('2d')
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(canvas, 0, 0, next.width, next.height)
        canvas = next
      }
      return canvas.toDataURL('image/png').split(',')[1]
    },
    { src: 'data:image/png;base64,' + pngBuffer.toString('base64'), outW },
  )
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  const helper = await browser.newPage()

  // 1. Filtered artwork
  const big = await browser.newPage({ deviceScaleFactor: SCALE * SUPERSAMPLE })
  for (const file of FILTERED) {
    const svg = fs.readFileSync(path.join(SRC, file), 'utf8')
    const { w, h } = svgSize(svg)
    const W = Math.ceil(w)
    const H = Math.ceil(h)
    await big.setViewportSize({ width: W, height: H })
    await big.setContent(
      `<body style="margin:0;background:transparent"><img src="${dataUrl(file)}" style="display:block;width:${w}px;height:${h}px"></body>`,
    )
    await big.waitForFunction(() => document.images[0].complete)
    const png = await big.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } })
    const out = path.join(OUT, file.replace(/\.svg$/, '@3x.png'))
    fs.writeFileSync(out, Buffer.from(await downscale(helper, png, W * SCALE), 'base64'))
    console.log(`${file} → raster/${path.basename(out)} (${W * SCALE}×${H * SCALE})`)
  }

  // 2. Auth backgrounds
  const bgPage = await browser.newPage({ viewport: { width: AUTH_W, height: AUTH_H } })
  for (const [theme, { color, layers }] of Object.entries(AUTH_BG)) {
    const imgs = layers
      .map(({ file, dx, dy, rotate = 0 }) => {
        const { w, h } = svgSize(fs.readFileSync(path.join(SRC, file), 'utf8'))
        const left = AUTH_W / 2 + dx - w / 2
        const top = AUTH_H / 2 + dy - h / 2
        return `<img src="${dataUrl(file)}" style="position:absolute;left:${left}px;top:${top}px;width:${w}px;height:${h}px;transform:rotate(${rotate}deg)">`
      })
      .join('')
    await bgPage.setContent(`<body style="margin:0;background:${color};overflow:hidden">${imgs}</body>`)
    await bgPage.waitForFunction(() => [...document.images].every((i) => i.complete))
    await bgPage.waitForTimeout(300)
    const out = path.join(OUT, `auth-bg-${theme}.jpg`)
    await bgPage.screenshot({ path: out, type: 'jpeg', quality: 82 })
    console.log(`auth background (${theme}) → raster/${path.basename(out)} (${AUTH_W}×${AUTH_H})`)
  }

  // 3. Favicons: 64×50 logos centred on a square, transparent background.
  const icon = await browser.newPage({ deviceScaleFactor: 1 })
  for (const [name, file, size, bg] of [
    ['favicon-light.png', 'ci-logo-dark.svg', 64, 'transparent'], // light browser chrome
    ['favicon-dark.png', 'ci-logo-light.svg', 64, 'transparent'], // dark browser chrome
    ['apple-touch-icon.png', 'ci-logo-dark.svg', 180, '#FBFBFB'],
  ]) {
    await icon.setViewportSize({ width: size, height: size })
    const logoW = Math.round(size * 0.8)
    await icon.setContent(
      `<body style="margin:0;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${bg}"><img src="${dataUrl(file)}" style="width:${logoW}px;height:auto"></body>`,
    )
    await icon.waitForFunction(() => document.images[0].complete)
    await icon.screenshot({ path: path.join(PUBLIC, name), omitBackground: bg === 'transparent' })
    console.log(`${file} → public/${name} (${size}×${size})`)
  }

  await browser.close()
})()
