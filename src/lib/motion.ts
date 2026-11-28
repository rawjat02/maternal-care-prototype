// Shared timing for the card -> detail "container transform" transition.
// Elements carrying a layoutId (avatar/name/stage, the card shell) use this
// directly and most have no opacity animation of their own, so they only
// ever pan/resize — never fade.
export const PAGE_TRANSITION = { duration: 0.55, ease: [0.22, 1, 0.36, 1] } as const;

// How long the card-shell takes to finish expanding before we reveal the
// detail page's own content. Content that reveals any earlier would get
// visually stretched by the shell's still-resizing layout (scale-correction
// only applies to elements that are themselves layout-tracked).
export const CARD_SETTLE_DELAY = 0.32;

// For everything that ISN'T a shared/morphing element: a soft "loading in"
// reveal — a small rise + fade on enter, staggered by section so content
// builds in rather than snapping into place all at once; a plain fade on exit.
const REVEAL_DISTANCE = 24;
const REVEAL_DURATION = 0.4;
const REVEAL_STEP = 0.08;

export function revealUp(step = 0, base = 0) {
  return {
    initial: { opacity: 0, y: REVEAL_DISTANCE },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0 },
    transition: {
      duration: REVEAL_DURATION,
      ease: [0.22, 1, 0.36, 1],
      delay: base + step * REVEAL_STEP,
    } as const,
  };
}

// A plain fade, no movement — for small peripheral bits (badges, dividers)
// that should disappear/appear alongside the rest but don't need their own stagger.
export const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: PAGE_TRANSITION,
};
