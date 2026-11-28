// Generates the brand app icons (rounded + maskable) from the same cow artwork
// used in the UI. Run with: node scripts/make-icons.mjs
import { Resvg } from '@resvg/resvg-js'
import fs from 'node:fs'

const COW = `
  <g fill="#ffffff">
    <path d="M33.5 31.5c-4.6-4.4-7-9.6-5.4-14.2 4.2 2.4 7.9 6.6 9.9 11.4z" />
    <path d="M66.5 31.5c4.6-4.4 7-9.6 5.4-14.2-4.2 2.4-7.9 6.6-9.9 11.4z" />
    <ellipse cx="26.5" cy="45" rx="9.5" ry="6" transform="rotate(-22 26.5 45)" />
    <ellipse cx="73.5" cy="45" rx="9.5" ry="6" transform="rotate(22 73.5 45)" />
    <path d="M50 27c13.3 0 21 9.6 21 23.5C71 65.4 62 77 50 77S29 65.4 29 50.5C29 36.6 36.7 27 50 27z" />
  </g>
  <ellipse cx="50" cy="62.5" rx="14.5" ry="11" fill="#14532d" />
  <ellipse cx="44.5" cy="61.5" rx="2.8" ry="3.4" fill="#ffffff" />
  <ellipse cx="55.5" cy="61.5" rx="2.8" ry="3.4" fill="#ffffff" />
  <circle cx="40" cy="47.5" r="4" fill="#14532d" />
  <circle cx="60" cy="47.5" r="4" fill="#14532d" />
  <circle cx="41.4" cy="46.1" r="1.3" fill="#ffffff" opacity="0.9" />
  <circle cx="61.4" cy="46.1" r="1.3" fill="#ffffff" opacity="0.9" />
`

const svg = (rx, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#22a34a"/><stop offset="1" stop-color="#14532d"/>
  </linearGradient></defs>
  <rect width="100" height="100" rx="${rx}" fill="url(#g)"/>
  <g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${COW}</g>
</svg>`

const render = (markup, size) =>
  new Resvg(markup, { fitTo: { mode: 'width', value: size } }).render().asPng()

// Standard icon: rounded corners, cow fills the tile.
fs.writeFileSync('public/icon-192.png', render(svg(26), 192))
fs.writeFileSync('public/icon-512.png', render(svg(26), 512))

// Maskable icon: square background, artwork scaled into the 80% safe zone so
// Android's circular crop never clips the horns.
fs.writeFileSync('public/icon-maskable-512.png', render(svg(0, 0.78), 512))

// Favicon: keep the SVG logo so it stays crisp at any size.
fs.writeFileSync('public/favicon.svg', svg(26))

console.log('icons written')
