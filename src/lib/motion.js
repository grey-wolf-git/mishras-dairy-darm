// Shared motion language for the app.
//
// One set of easings and durations keeps every transition feeling like it
// belongs to the same app: quick, soft landings, no bounce except where a
// drawer or sheet settles into place.
export const EASE_OUT = [0.2, 0.8, 0.3, 1]
export const EASE_IN_OUT = [0.4, 0, 0.2, 1]

export const SPRING_SOFT = { type: 'spring', stiffness: 360, damping: 34, mass: 0.9 }
export const SPRING_SNAPPY = { type: 'spring', stiffness: 500, damping: 40, mass: 0.8 }

export const DUR_FAST = 0.16
export const DUR_NORMAL = 0.22

// A pushed screen fades and drifts up a little on the way in, and leaves
// slightly the other way, so forward/back navigation reads as movement.
export const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: DUR_NORMAL, ease: EASE_OUT } },
  exit: { opacity: 0, y: -6, transition: { duration: DUR_FAST, ease: EASE_OUT } },
}

// Scrims behind drawers/sheets simply fade.
export const backdropVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DUR_FAST, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: DUR_FAST, ease: EASE_OUT } },
}

// Bottom sheets rise into place and drop back down on close.
export const sheetVariants = {
  initial: { opacity: 0, y: 28 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { ...SPRING_SOFT, opacity: { duration: DUR_FAST } },
  },
  exit: { opacity: 0, y: 24, transition: { duration: DUR_FAST, ease: EASE_OUT } },
}
