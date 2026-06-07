/**
 * Generate a stable, deterministic 7-char hex hash from a string.
 * Used for visual commit hashes in cards. Not a real git hash.
 */
export function shortHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(7, "0").slice(0, 7);
}
