export interface StudyCard {
  id: string
  term: string
  definition: string
  hint?: string
  starred?: boolean
}

export interface StudySet {
  id: string
  title: string
  description?: string
  cards: StudyCard[]
  createdAt: string
  updatedAt: string
}

export type StudyMode = 'flashcards' | 'test' | 'both'

/** Which side of the card is shown as the prompt. */
export type Direction = 'term-first' | 'definition-first' | 'mixed'

export type QuestionKind = 'multiple-choice' | 'true-false' | 'written' | 'matching'

export interface MatchPair {
  cardId: string
  prompt: string
  answer: string
}

export interface TestQuestion {
  id: string
  kind: QuestionKind
  /** Cards this question covers — one for most kinds, many for matching. */
  cardIds: string[]
  prompt: string
  answer: string
  /** Multiple choice options (includes the answer). */
  choices?: string[]
  /** True/false: the statement shown; answer is 'true' | 'false'. */
  statement?: string
  /** Matching: left column prompts + the shuffled right column. */
  pairs?: MatchPair[]
  options?: string[]
  points: number
}

export interface GradedQuestion {
  question: TestQuestion
  /** Written/MC/TF: the raw response. Matching: cardId -> chosen answer. */
  response: string | Record<string, string>
  correct: boolean
  pointsEarned: number
  /** Written answers that fuzzy-matched but weren't exact. */
  close?: boolean
  overridden?: boolean
}

export interface TestConfig {
  questionCount: number
  kinds: QuestionKind[]
  direction: Direction
  instantFeedback: boolean
  starredOnly: boolean
  strugglingOnly: boolean
  shuffle: boolean
}

export interface TestResult {
  id: string
  setId: string
  takenAt: string
  score: number
  total: number
  percent: number
  missedCardIds: string[]
  durationMs: number
}

export interface CardStat {
  seen: number
  correct: number
  missed: number
  streak: number
  lastSeen?: string
}

export interface SetProgress {
  setId: string
  cardStats: Record<string, CardStat>
  testHistory: TestResult[]
  /** Cards the learner has marked "got it" in the current flashcard round. */
  knownCardIds: string[]
}

export interface StudyState {
  sets: StudySet[]
  progress: Record<string, SetProgress>
}
