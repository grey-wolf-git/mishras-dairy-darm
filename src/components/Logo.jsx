/**
 * Brand mark - the app logo (cow in a rounded green tile).
 *
 * Drawn as SVG rather than shipped as a PNG so it stays sharp at every size:
 * 24px in the navbar, 200px on the login screen, and 512px as the install icon.
 * Colours are sampled from the supplied logo artwork.
 */

export const BRAND_NAME = "Mishra's Dairy Farm"
export const BRAND_SHORT = 'Mishra Dairy'

export const BRAND = {
  green: '#009D2E',
  greenDark: '#00691A',
  greenDeep: '#006314',
  lime: '#78E600',
  cream: '#FBFBEF',
  white: '#FFFFFF',
}

/**
 * The cow head alone, no tile. `size` in px; decorative by default.
 * `color` lets it be painted cream on green or green on cream.
 */
export function CowMark({ size = 40, color = BRAND.white }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      {/* horns */}
      <path
        d="M30 30c-6-3-10-8-10-13 6 1 11 5 14 11z"
        fill={color}
      />
      <path
        d="M70 30c6-3 10-8 10-13-6 1-11 5-14 11z"
        fill={color}
      />
      {/* ears */}
      <ellipse cx="22" cy="46" rx="11" ry="7" fill={color} transform="rotate(-18 22 46)" />
      <ellipse cx="78" cy="46" rx="11" ry="7" fill={color} transform="rotate(18 78 46)" />
      {/* head */}
      <path
        d="M50 26c14 0 21 10 21 24 0 15-9 27-21 27S29 65 29 50c0-14 7-24 21-24z"
        fill={color}
      />
      {/* muzzle (cut out of the head) */}
      <ellipse cx="50" cy="63" rx="15" ry="11" fill={BRAND.green} />
      <ellipse cx="44.5" cy="62" rx="2.9" ry="3.5" fill={color} />
      <ellipse cx="55.5" cy="62" rx="2.9" ry="3.5" fill={color} />
      {/* eyes */}
      <circle cx="40" cy="47" r="4.1" fill={BRAND.green} />
      <circle cx="60" cy="47" r="4.1" fill={BRAND.green} />
      <circle cx="41.4" cy="45.6" r="1.3" fill={color} />
      <circle cx="61.4" cy="45.6" r="1.3" fill={color} />
    </svg>
  )
}

/**
 * Full logo: cow + wordmark + lime swoosh inside a rounded green tile.
 * Use `withWordmark={false}` for small sizes where the text would be unreadable.
 */
export default function Logo({ size = 96, withWordmark = true }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={BRAND_NAME}
      focusable="false"
    >
      <defs>
        <linearGradient id="logo-tile" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stopColor="#12A83A" />
          <stop offset="45%" stopColor={BRAND.green} />
          <stop offset="100%" stopColor={BRAND.greenDark} />
        </linearGradient>
      </defs>

      <rect width="200" height="200" rx="46" fill="url(#logo-tile)" />

      {/* cow head */}
      <g transform="translate(30 14) scale(1.4)">
        <CowMark size={100} />
      </g>

      {withWordmark && (
        <>
          <text
            x="100"
            y="139"
            textAnchor="middle"
            fill={BRAND.white}
            fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
            fontSize="30"
            fontWeight="700"
            letterSpacing="-0.3"
          >
            Mishra&rsquo;s
          </text>
          <text
            x="100"
            y="169"
            textAnchor="middle"
            fill={BRAND.white}
            fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
            fontSize="30"
            fontWeight="700"
            letterSpacing="-0.3"
          >
            Dairy Farm
          </text>
        </>
      )}

      {/* lime swoosh */}
      <path
        d="M42 184c22-7 44-7 66-2 18 4 34 3 50-3-16 12-37 15-57 10-20-5-40-6-59-5z"
        fill={BRAND.lime}
      />
    </svg>
  )
}
