// Renders the brand logo to high-quality PNGs from vector artwork.
// Run with: node scripts/make-logo.mjs
import { Resvg } from '@resvg/resvg-js'
import fs from 'node:fs'

const GREEN = '#009D2E'
const GREEN_DARK = '#00691A'
const LIME = '#78E600'
const WHITE = '#FFFFFF'

const cowPath = (color) => `
  <g fill="${color}">
    <path d="M30 30c-6-3-10-8-10-13 6 1 11 5 14 11z"/>
    <path d="M70 30c6-3 10-8 10-13-6 1-11 5-14 11z"/>
    <ellipse cx="22" cy="46" rx="11" ry="7" transform="rotate(-18 22 46)"/>
    <ellipse cx="78" cy="46" rx="11" ry="7" transform="rotate(18 78 46)"/>
    <path d="M50 26c14 0 21 10 21 24 0 15-9 27-21 27S29 65 29 50c0-14 7-24 21-24z"/>
  </g>
  <ellipse cx="50" cy="63" rx="15" ry="11" fill="${GREEN}"/>
  <ellipse cx="44.5" cy="62" rx="2.9" ry="3.5" fill="${color}"/>
  <ellipse cx="55.5" cy="62" rx="2.9" ry="3.5" fill="${color}"/>
  <circle cx="40" cy="47" r="4.1" fill="${GREEN}"/>
  <circle cx="60" cy="47" r="4.1" fill="${GREEN}"/>
  <circle cx="41.4" cy="45.6" r="1.3" fill="${color}"/>
  <circle cx="61.4" cy="45.6" r="1.3" fill="${color}"/>
`

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif'

/** Full logo: green tile, cow, wordmark, lime swoosh. */
const fullLogo = ({ rounded = 46, inset = 0 } = {}) => {
  const s = 200 - inset * 2
  const t = inset
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0%" stop-color="#12A83A"/>
      <stop offset="45%" stop-color="${GREEN}"/>
      <stop offset="100%" stop-color="${GREEN_DARK}"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" rx="${rounded}" fill="url(#g)"/>
  <g transform="translate(${30 + t} ${14 + t}) scale(${(1.4 * s) / 200})">
    ${cowPath(WHITE)}
  </g>
  <text x="100" y="${inset ? 139 - inset * 0.1 : 139}" text-anchor="middle" fill="${WHITE}"
    font-family="${FONT}" font-size="30" font-weight="700" letter-spacing="-0.3">Mishra’s</text>
  <text x="100" y="${inset ? 169 - inset * 0.1 : 169}" text-anchor="middle" fill="${WHITE}"
    font-family="${FONT}" font-size="30" font-weight="700" letter-spacing="-0.3">Dairy Farm</text>
  <path d="M42 184c22-7 44-7 66-2 18 4 34 3 50-3-16 12-37 15-57 10-20-5-40-6-59-5z" fill="${LIME}"/>
</svg>`
}

/** Cow head only, on its own (transparent background). */
const cowOnly = (color = WHITE) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  ${cowPath(color)}
</svg>`


/** Green tile with the cow and swoosh only - for small sizes (navbar). */
const logoMark = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <linearGradient id="gm" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0%" stop-color="#12A83A"/>
      <stop offset="45%" stop-color="${GREEN}"/>
      <stop offset="100%" stop-color="${GREEN_DARK}"/>
    </linearGradient>
  </defs>
  <rect width="200" height="200" rx="46" fill="url(#gm)"/>
  <g transform="translate(30 20) scale(1.4)">
    ${cowPath(WHITE)}
  </g>
  <path d="M42 168c22-7 44-7 66-2 18 4 34 3 50-3-16 12-37 15-57 10-20-5-40-6-59-5z" fill="${LIME}"/>
</svg>`

const render = (svg, px, out) => {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: px } }).render().asPng()
  fs.writeFileSync(out, png)
  console.log('  ->', out, `(${px}px, ${(png.length / 1024).toFixed(1)} KB)`)
}

console.log('Full logo:')
render(fullLogo(), 512, 'public/logo.png')          // master, transparency-free tile
render(fullLogo(), 1024, 'public/logo@2x.png')      // for print / large screens
render(fullLogo(), 192, 'public/icon-192.png')
render(fullLogo(), 512, 'public/icon-512.png')
// Maskable: extra padding so Android's circular crop never clips the swoosh.
render(fullLogo({ rounded: 0, inset: 16 }), 512, 'public/icon-maskable-512.png')

console.log('Mark only (no wordmark) - for navbar:')
render(logoMark(), 128, 'public/logo-mark.png')
render(logoMark(), 256, 'public/logo-mark@2x.png')

console.log('Cow mark only:')
render(cowOnly(WHITE), 256, 'public/cow-white.png')
render(cowOnly(GREEN), 256, 'public/cow-green.png')

console.log('done')
