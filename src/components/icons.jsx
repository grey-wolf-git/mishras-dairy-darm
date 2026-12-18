/**
 * Icon set — one stroke style, drawn as SVG.
 *
 * These replace emoji glyphs across the app's chrome: navigation, actions and
 * animal states. Emoji were the single biggest reason the UI looked different
 * on every phone: 🥛 renders as a flat glass on one Android version and a
 * full-colour 3D glass on another, ⚙ as either a gear or a sun-like flower.
 * Their size, baseline and weight never matched the labels beside them.
 *
 * Deliberate exception: the cow and buffalo glyphs stay as emoji (🐄 / 🐃) via
 * typeEmoji() in ../constants. The farm prefers those two, they are recognised
 * at a glance, and everyone already knows them from WhatsApp. There is no
 * CowIcon here on purpose — do not add one back.
 *
 * The icons are hand-written 24×24 stroke paths, so they inherit
 * `currentColor`, line up with text optical-centre, and can be sized by CSS.
 * Same drawing conventions as TrashIcon, which had already solved this problem
 * for delete.
 *
 * Rules for adding one:
 *   - 24×24 viewBox, stroke, no fill (fill comes from `currentColor` where a
 *     shape needs to be solid, e.g. a dot).
 *   - Keep paths on whole/half pixels so it stays crisp at 20–24px.
 *   - `aria-hidden` always: the visible label or `aria-label` carries meaning.
 */

function Svg({ size = 20, children, strokeWidth = 1.9, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

/* ---------------- navigation ---------------- */

export function HomeIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9.5v9a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-9" />
      <path d="M9.75 20v-5.5h4.5V20" />
    </Svg>
  )
}

/** Milk can: body, neck, handle. Reads as "milk" at 20px without any colour. */
export function MilkIcon(props) {
  return (
    <Svg {...props}>
      <path d="M8 3h8" />
      <path d="M9 3v3.2c0 .5-.15.9-.45 1.3L7 10.2a2 2 0 0 0-.4 1.2V19a2 2 0 0 0 2 2h6.8a2 2 0 0 0 2-2v-7.6a2 2 0 0 0-.4-1.2l-1.55-2.7a2.3 2.3 0 0 1-.45-1.3V3" />
      <path d="M6.6 13.5h10.8" />
    </Svg>
  )
}

export function RupeeIcon(props) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
      <path d="M8 9.5h8" />
      <path d="M9.6 9.5c1.9 0 2.9 1.2 2.9 2.9s-1 2.9-2.9 2.9H8l4.3 4.2" />
    </Svg>
  )
}

/** Bar chart in a frame — the Reports tab. */
export function ChartIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3.5 3.5v15a2 2 0 0 0 2 2h15" />
      <path d="M8 16.5v-4" />
      <path d="M12.5 16.5v-8" />
      <path d="M17 16.5v-5.5" />
    </Svg>
  )
}

export function SettingsIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.2 14.4a1.5 1.5 0 0 0 .3 1.65l.05.06a1.8 1.8 0 1 1-2.55 2.55l-.06-.05a1.5 1.5 0 0 0-1.65-.3 1.5 1.5 0 0 0-.9 1.37V20a1.8 1.8 0 1 1-3.6 0v-.1a1.5 1.5 0 0 0-.98-1.37 1.5 1.5 0 0 0-1.65.3l-.06.05A1.8 1.8 0 1 1 4.55 16.3l.05-.06a1.5 1.5 0 0 0 .3-1.65 1.5 1.5 0 0 0-1.37-.9H3.4a1.8 1.8 0 1 1 0-3.6h.1a1.5 1.5 0 0 0 1.37-.98 1.5 1.5 0 0 0-.3-1.65l-.05-.06A1.8 1.8 0 1 1 7.07 4.85l.06.05a1.5 1.5 0 0 0 1.65.3h.07a1.5 1.5 0 0 0 .9-1.37V3.7a1.8 1.8 0 1 1 3.6 0v.1a1.5 1.5 0 0 0 .9 1.37 1.5 1.5 0 0 0 1.65-.3l.06-.05a1.8 1.8 0 1 1 2.55 2.55l-.05.06a1.5 1.5 0 0 0-.3 1.65v.07a1.5 1.5 0 0 0 1.37.9h.1a1.8 1.8 0 1 1 0 3.6h-.1a1.5 1.5 0 0 0-1.37.9Z" />
    </Svg>
  )
}

/* ---------------- actions ---------------- */

export function PlusIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Svg>
  )
}

/** Money leaving: arrow pointing down-and-away. */
export function ExpenseIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 3.5v13" />
      <path d="M6.5 11 12 16.5 17.5 11" />
      <path d="M4.5 20.5h15" />
    </Svg>
  )
}

/** Money arriving. */
export function IncomeIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 20.5v-13" />
      <path d="M6.5 13 12 7.5 17.5 13" />
      <path d="M4.5 3.5h15" />
    </Svg>
  )
}

/** Stethoscope — "needs care". */
export function HealthIcon(props) {
  return (
    <Svg {...props}>
      <path d="M5.5 3v5a4 4 0 0 0 8 0V3" />
      <path d="M4 3h3" />
      <path d="M12 3h3" />
      <path d="M9.5 12v2.5a4.5 4.5 0 0 0 9 0v-1.3" />
      <circle cx="18.5" cy="10.6" r="2.1" />
    </Svg>
  )
}

export function CalendarIcon(props) {
  return (
    <Svg {...props}>
      <rect x="3.2" y="5" width="17.6" height="16" rx="2.5" />
      <path d="M3.2 10h17.6" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
    </Svg>
  )
}

/** Clipboard — "past records" / browse. */
export function ClipboardIcon(props) {
  return (
    <Svg {...props}>
      <path d="M9 4.2H7.2A2.2 2.2 0 0 0 5 6.4v13.2A2.2 2.2 0 0 0 7.2 21.8h9.6a2.2 2.2 0 0 0 2.2-2.2V6.4a2.2 2.2 0 0 0-2.2-2.2H15" />
      <rect x="9" y="2.4" width="6" height="4" rx="1.4" />
      <path d="M8.8 11.5h6.4" />
      <path d="M8.8 15.5h4.4" />
    </Svg>
  )
}

export function SearchIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m20 20-4.7-4.7" />
    </Svg>
  )
}

export function PencilIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 20h4l10.5-10.5a2.5 2.5 0 0 0-3.5-3.5L4.5 16.5 4 20Z" />
      <path d="m14.5 6.5 3 3" />
    </Svg>
  )
}

export function CheckIcon(props) {
  return (
    <Svg {...props}>
      <path d="m4.5 12.5 5 5 10-11" />
    </Svg>
  )
}

export function CloseIcon(props) {
  return (
    <Svg {...props}>
      <path d="m6 6 12 12" />
      <path d="m18 6-12 12" />
    </Svg>
  )
}

export function ChevronRightIcon(props) {
  return (
    <Svg {...props}>
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </Svg>
  )
}

export function ChevronLeftIcon(props) {
  return (
    <Svg {...props}>
      <path d="M14.5 5.5 8 12l6.5 6.5" />
    </Svg>
  )
}

export function StarIcon(props) {
  return (
    <Svg {...props}>
      <path d="m12 3.6 2.6 5.4 5.9.85-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.85Z" />
    </Svg>
  )
}

export function WifiOffIcon(props) {
  return (
    <Svg {...props}>
      <path d="M2.5 8.5a16 16 0 0 1 4.2-2.3" />
      <path d="M21.5 8.5a16 16 0 0 0-9.6-2.9" />
      <path d="M5.8 12.2a11 11 0 0 1 3.4-1.5" />
      <path d="M18.2 12.2a11 11 0 0 0-4.6-1.7" />
      <path d="M9 15.8a6 6 0 0 1 6 0" />
      <path d="M12 19.5h.01" />
      <path d="m3 3 18 18" />
    </Svg>
  )
}

/** Hourglass — used for "dry-off due". */
export function HourglassIcon(props) {
  return (
    <Svg {...props}>
      <path d="M7 3h10" />
      <path d="M7 21h10" />
      <path d="M7 3v3.5c0 1.2.6 2.3 1.6 3L12 12l3.4-2.5A3.7 3.7 0 0 0 17 6.5V3" />
      <path d="M17 21v-3.5c0-1.2-.6-2.3-1.6-3L12 12l-3.4 2.5A3.7 3.7 0 0 1 7 17.5V21" />
    </Svg>
  )
}

/** A calf/suckling marker for a mother link. */
export function MotherIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20.5a7.2 7.2 0 0 1 14.4 0" />
    </Svg>
  )
}

/** Scale/balance — average rate per litre. */
export function ScaleIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 4v16" />
      <path d="M7 20.5h10" />
      <path d="M4.5 7.5h15" />
      <path d="M4.5 7.5 2 14h5L4.5 7.5Z" />
      <path d="M19.5 7.5 17 14h5l-2.5-6.5Z" />
    </Svg>
  )
}

/** Sun — morning milking. */
export function SunIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
    </Svg>
  )
}

/** Moon — evening milking. */
export function MoonIcon(props) {
  return (
    <Svg {...props}>
      <path d="M20.5 14.8A8.6 8.6 0 0 1 9.2 3.5a8.7 8.7 0 1 0 11.3 11.3Z" />
    </Svg>
  )
}

/** Sprout — empty state, and the "nothing recorded" illustration. */
export function SproutIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 20.5v-6" />
      <path d="M12 14.5C12 10.6 9 7.5 4.5 7.5c0 4 3 7 7.5 7Z" />
      <path d="M12 12.5c0-3.3 2.6-6 6.2-6 0 3.3-2.6 6-6.2 6Z" />
    </Svg>
  )
}

export function UsersIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="9.5" cy="8.5" r="3.4" />
      <path d="M3 20.2a6.7 6.7 0 0 1 13 0" />
      <path d="M16.2 5.6a3.4 3.4 0 0 1 0 6.4" />
      <path d="M18.2 14.2a6.7 6.7 0 0 1 3.3 5.3" />
    </Svg>
  )
}

export function LockIcon(props) {
  return (
    <Svg {...props}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </Svg>
  )
}

/** Globe — language / region settings. */
export function GlobeIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.4 2.3 3.7 5.2 3.7 8.5S14.4 18.2 12 20.5C9.6 18.2 8.3 15.3 8.3 12S9.6 5.8 12 3.5Z" />
    </Svg>
  )
}

/** Log out — the door with an arrow out of it. */
export function LogOutIcon(props) {
  return (
    <Svg {...props}>
      <path d="M14.5 3.5h3.2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-3.2" />
      <path d="M9.5 16.5 5 12l4.5-4.5" />
      <path d="M5 12h10.5" />
    </Svg>
  )
}

/** Person — account settings. */
export function UserIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </Svg>
  )
}

/** A small dot, for chart legends. Solid by design. */
export function Dot({ size = 8, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8" aria-hidden="true" focusable="false">
      <circle cx="4" cy="4" r="4" fill={color} />
    </svg>
  )
}
