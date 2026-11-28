// Holds the clicked home-card's measured rect just long enough for the
// detail page to read it on mount and animate its own shell from there.
// Deliberately outside React state: it's read synchronously in a
// useLayoutEffect before paint, so it never needs to be reactive.
//
// Read is non-destructive (peekPendingCardRect) because React 18 StrictMode
// double-invokes effects in dev — a "consume once" read would get the value
// on the first (discarded) invocation and find nothing on the second (real)
// one. Callers guard against re-applying it themselves (e.g. a ref flag).
let pendingRect: DOMRect | null = null;

export function setPendingCardRect(rect: DOMRect) {
  pendingRect = rect;
}

export function peekPendingCardRect(): DOMRect | null {
  return pendingRect;
}

export function clearPendingCardRect() {
  pendingRect = null;
}
