/** Deterministic PRNG so a shuffle can be replayed from a seed. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31)
}

export function shuffle<T>(items: T[], seed = randomSeed()): T[] {
  const rand = mulberry32(seed)
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function pickRandom<T>(items: T[], count: number, seed = randomSeed()): T[] {
  return shuffle(items, seed).slice(0, count)
}

/**
 * Weighted ordering: cards missed more often (and seen less recently) float to
 * the front. Keeps a little randomness so the order never feels memorized.
 */
export function weightedOrder<T>(
  items: T[],
  weightOf: (item: T) => number,
  seed = randomSeed()
): T[] {
  const rand = mulberry32(seed)
  return items
    .map(item => ({ item, key: (weightOf(item) + 0.35) * (0.6 + rand() * 0.8) }))
    .sort((a, b) => b.key - a.key)
    .map(entry => entry.item)
}
