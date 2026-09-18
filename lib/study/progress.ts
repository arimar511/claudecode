import type { CardStat, SetProgress, TestResult } from '@/types/study'

/** Anything that carries per-card stats — the stored progress, or a draft of it. */
export interface SetProgressLike {
  cardStats: Record<string, CardStat>
}

export function emptyStat(): CardStat {
  return { seen: 0, correct: 0, missed: 0, streak: 0 }
}

export function emptyProgress(setId: string): SetProgress {
  return { setId, cardStats: {}, testHistory: [], knownCardIds: [] }
}

export function getStat(progress: SetProgressLike, cardId: string): CardStat {
  return progress.cardStats[cardId] ?? emptyStat()
}

/** Higher means shakier — drives both the smart deck order and "still learning". */
export function missRate(stat: CardStat): number {
  if (!stat.seen) return 0.5
  return stat.missed / stat.seen
}

export function isStruggling(stat: CardStat): boolean {
  return stat.seen > 0 && (stat.streak < 2 || missRate(stat) >= 0.34)
}

export function isMastered(stat: CardStat): boolean {
  return stat.seen > 0 && stat.streak >= 2
}

export function recordAnswer(
  progress: SetProgress,
  cardId: string,
  correct: boolean
): SetProgress {
  const stat = getStat(progress, cardId)
  const next: CardStat = {
    seen: stat.seen + 1,
    correct: stat.correct + (correct ? 1 : 0),
    missed: stat.missed + (correct ? 0 : 1),
    streak: correct ? stat.streak + 1 : 0,
    lastSeen: new Date().toISOString(),
  }
  return { ...progress, cardStats: { ...progress.cardStats, [cardId]: next } }
}

export function recordTest(progress: SetProgress, result: TestResult): SetProgress {
  return { ...progress, testHistory: [result, ...progress.testHistory].slice(0, 20) }
}

export function masteryPercent(progress: SetProgressLike, cardIds: string[]): number {
  if (!cardIds.length) return 0
  const mastered = cardIds.filter(id => isMastered(getStat(progress, id))).length
  return Math.round((mastered / cardIds.length) * 100)
}
