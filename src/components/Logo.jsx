/**
 * Brand mark. Always English - the brand name is never translated.
 *
 * The cow head is drawn as one self-contained SVG so the same artwork is used
 * for the in-app header, the favicon and the PWA install icons.
 */

export const BRAND_NAME = "Mishra's Dairy Farm"
export const BRAND_SHORT = 'Mishra Dairy'

/** Standalone cow mark. `size` in px; decorative by default. */
export default function Logo({ size = 44, withBackground = true, title }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      <defs>
        <linearGradient id="vdf-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22a34a" />
          <stop offset="1" stopColor="#14532d" />
        </linearGradient>
      </defs>

      {withBackground && <rect width="100" height="100" rx="26" fill="url(#vdf-bg)" />}

      <g fill="#ffffff">
        {/* horns */}
        <path d="M33.5 31.5c-4.6-4.4-7-9.6-5.4-14.2 4.2 2.4 7.9 6.6 9.9 11.4z" />
        <path d="M66.5 31.5c4.6-4.4 7-9.6 5.4-14.2-4.2 2.4-7.9 6.6-9.9 11.4z" />
        {/* ears */}
        <ellipse cx="26.5" cy="45" rx="9.5" ry="6" transform="rotate(-22 26.5 45)" />
        <ellipse cx="73.5" cy="45" rx="9.5" ry="6" transform="rotate(22 73.5 45)" />
        {/* head */}
        <path d="M50 27c13.3 0 21 9.6 21 23.5C71 65.4 62 77 50 77S29 65.4 29 50.5C29 36.6 36.7 27 50 27z" />
      </g>

      {/* muzzle */}
      <ellipse cx="50" cy="62.5" rx="14.5" ry="11" fill="#14532d" />
      <ellipse cx="44.5" cy="61.5" rx="2.8" ry="3.4" fill="#ffffff" />
      <ellipse cx="55.5" cy="61.5" rx="2.8" ry="3.4" fill="#ffffff" />

      {/* eyes */}
      <circle cx="40" cy="47.5" r="4" fill="#14532d" />
      <circle cx="60" cy="47.5" r="4" fill="#14532d" />
      <circle cx="41.4" cy="46.1" r="1.3" fill="#ffffff" opacity="0.9" />
      <circle cx="61.4" cy="46.1" r="1.3" fill="#ffffff" opacity="0.9" />
    </svg>
  )
}
