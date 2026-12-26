/** A point on a timeline. Between keys the value follows a smooth curve that never overshoots. */
export interface Key {
  p: number;
  /** Speed is zero here, so the motion settles and leaves gently. */
  rest?: boolean;
}

function slope<K extends Key>(keys: K[], i: number, read: (k: K) => number) {
  if (keys[i].rest) return 0;
  if (i === 0 || i === keys.length - 1) {
    const j = i === 0 ? 1 : i - 1;
    return (read(keys[j]) - read(keys[i])) / (keys[j].p - keys[i].p);
  }
  const [a, b, c] = [keys[i - 1], keys[i], keys[i + 1]];
  const before = (read(b) - read(a)) / (b.p - a.p);
  const after = (read(c) - read(b)) / (c.p - b.p);
  // Opposite signs mean a turning point: stop there, or the value would swing past it.
  return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
}

/** Index of the key that starts the span holding `p`. */
export function spanAt<K extends Key>(keys: K[], p: number) {
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1].p) i++;
  return i;
}

export function curve<K extends Key>(keys: K[], i: number, p: number, read: (k: K) => number) {
  const [a, b] = [keys[i], keys[i + 1]];
  const span = b.p - a.p;
  const t = Math.min(Math.max((p - a.p) / span, 0), 1);
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * read(a) + (t3 - 2 * t2 + t) * span * slope(keys, i, read) +
    (3 * t2 - 2 * t3) * read(b) + (t3 - t2) * span * slope(keys, i + 1, read)
  );
}
