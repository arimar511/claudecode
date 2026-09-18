import type {
  Direction,
  GradedQuestion,
  QuestionKind,
  StudyCard,
  TestConfig,
  TestQuestion,
} from '@/types/study'
import { mulberry32, randomSeed, shuffle, weightedOrder } from './shuffle'
import { getStat, isStruggling, missRate, type SetProgressLike } from './progress'

export const DEFAULT_CONFIG: TestConfig = {
  questionCount: 10,
  kinds: ['multiple-choice', 'true-false', 'written'],
  direction: 'term-first',
  instantFeedback: true,
  starredOnly: false,
  strugglingOnly: false,
  shuffle: true,
}

const MATCH_GROUP = 5

interface Sided {
  card: StudyCard
  prompt: string
  answer: string
}

function sideOf(card: StudyCard, direction: Direction, flip: boolean): Sided {
  const termFirst =
    direction === 'term-first' ? true : direction === 'definition-first' ? false : flip
  return termFirst
    ? { card, prompt: card.term, answer: card.definition }
    : { card, prompt: card.definition, answer: card.term }
}

/** Cards eligible for a session, after the starred / still-learning filters. */
export function poolFor(
  cards: StudyCard[],
  progress: SetProgressLike,
  options: { starredOnly?: boolean; strugglingOnly?: boolean } = {}
): StudyCard[] {
  let pool = cards
  if (options.starredOnly) pool = pool.filter(card => card.starred)
  if (options.strugglingOnly) {
    const struggling = pool.filter(card => isStruggling(getStat(progress, card.id)))
    if (struggling.length >= 2) pool = struggling
  }
  return pool.length ? pool : cards
}

/** Smart order: shakiest cards first, with enough jitter to stay unpredictable. */
export function orderCards(
  cards: StudyCard[],
  progress: SetProgressLike,
  shuffled: boolean,
  seed = randomSeed()
): StudyCard[] {
  if (!shuffled) return cards.slice()
  return weightedOrder(cards, card => missRate(getStat(progress, card.id)), seed)
}

function distractors(
  answer: string,
  pool: Sided[],
  count: number,
  rand: () => number
): string[] {
  const seen = new Set([answer.toLowerCase()])
  const candidates: string[] = []
  for (const entry of pool) {
    const key = entry.answer.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    candidates.push(entry.answer)
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
  }
  return candidates.slice(0, count)
}

/**
 * Builds a fresh test. Every call reshuffles the deck, the choice order, and
 * which cards get which question type, so retakes never repeat verbatim.
 */
export function buildTest(
  cards: StudyCard[],
  config: TestConfig,
  progress: SetProgressLike,
  seed = randomSeed()
): TestQuestion[] {
  const rand = mulberry32(seed)
  const pool = poolFor(cards, progress, config)
  if (!pool.length) return []

  const ordered = orderCards(pool, progress, config.shuffle, seed)
  const selected = ordered.slice(0, Math.max(1, Math.min(config.questionCount, ordered.length)))

  let kinds = config.kinds.filter(kind => kind !== 'multiple-choice' || pool.length >= 3)
  kinds = kinds.filter(kind => kind !== 'matching' || pool.length >= 4)
  if (!kinds.length) kinds = ['written']

  const sided = selected.map((card, index) =>
    sideOf(card, config.direction, rand() > 0.5 || index % 2 === 0)
  )
  const answerPool = pool.map((card, index) =>
    sideOf(card, config.direction, index % 2 === 0)
  )

  const questions: TestQuestion[] = []
  let index = 0
  let kindCursor = 0

  while (index < sided.length) {
    const kind: QuestionKind = kinds[kindCursor % kinds.length]
    kindCursor++
    const entry = sided[index]

    if (kind === 'matching') {
      const group = sided.slice(index, index + MATCH_GROUP)
      if (group.length < 3) {
        questions.push(writtenQuestion(entry))
        index += 1
        continue
      }
      const pairs = group.map(item => ({
        cardId: item.card.id,
        prompt: item.prompt,
        answer: item.answer,
      }))
      questions.push({
        id: `q${questions.length}`,
        kind: 'matching',
        cardIds: group.map(item => item.card.id),
        prompt: 'Match each term with its answer',
        answer: '',
        pairs,
        options: shuffle(pairs.map(pair => pair.answer), Math.floor(rand() * 2 ** 31)),
        points: pairs.length,
      })
      index += group.length
      continue
    }

    if (kind === 'multiple-choice') {
      const wrong = distractors(entry.answer, answerPool, 3, rand)
      if (wrong.length < 2) {
        questions.push(writtenQuestion(entry))
      } else {
        questions.push({
          id: `q${questions.length}`,
          kind: 'multiple-choice',
          cardIds: [entry.card.id],
          prompt: entry.prompt,
          answer: entry.answer,
          choices: shuffle([entry.answer, ...wrong], Math.floor(rand() * 2 ** 31)),
          points: 1,
        })
      }
    } else if (kind === 'true-false') {
      const showTruth = rand() > 0.5
      const wrong = distractors(entry.answer, answerPool, 1, rand)
      const shown = showTruth || !wrong.length ? entry.answer : wrong[0]
      const isTrue = shown === entry.answer
      questions.push({
        id: `q${questions.length}`,
        kind: 'true-false',
        cardIds: [entry.card.id],
        prompt: entry.prompt,
        statement: shown,
        answer: isTrue ? 'true' : 'false',
        points: 1,
      })
    } else {
      questions.push(writtenQuestion(entry))
    }
    index += 1
  }

  return questions.map((question, position) => ({ ...question, id: `q${position}` }))
}

function writtenQuestion(entry: Sided): TestQuestion {
  return {
    id: 'q',
    kind: 'written',
    cardIds: [entry.card.id],
    prompt: entry.prompt,
    answer: entry.answer,
    points: 1,
  }
}

export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\b(a|an|the|to|of)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      )
    }
    previous = current
  }
  return previous[b.length]
}

export function similarity(a: string, b: string): number {
  const left = normalize(a)
  const right = normalize(b)
  if (!left && !right) return 1
  if (!left || !right) return 0
  if (left === right) return 1
  const distance = levenshtein(left, right)
  return 1 - distance / Math.max(left.length, right.length)
}

/** Typos still count; a different answer does not. */
export function isWrittenCorrect(response: string, answer: string): { correct: boolean; close: boolean } {
  const score = similarity(response, answer)
  if (score >= 0.9) return { correct: true, close: false }
  if (score >= 0.72) return { correct: false, close: true }
  return { correct: false, close: false }
}

export function gradeQuestion(
  question: TestQuestion,
  response: string | Record<string, string>
): GradedQuestion {
  if (question.kind === 'matching') {
    const answers = (response as Record<string, string>) ?? {}
    const pairs = question.pairs ?? []
    const earned = pairs.filter(pair => normalize(answers[pair.cardId] ?? '') === normalize(pair.answer)).length
    return {
      question,
      response: answers,
      correct: earned === pairs.length,
      pointsEarned: earned,
    }
  }

  const text = typeof response === 'string' ? response : ''
  if (question.kind === 'written') {
    const { correct, close } = isWrittenCorrect(text, question.answer)
    return { question, response: text, correct, close, pointsEarned: correct ? 1 : 0 }
  }

  const correct = normalize(text) === normalize(question.answer)
  return { question, response: text, correct, pointsEarned: correct ? 1 : 0 }
}

export function correctCardIds(graded: GradedQuestion): string[] {
  if (graded.question.kind !== 'matching') return graded.correct ? graded.question.cardIds : []
  const answers = graded.response as Record<string, string>
  return (graded.question.pairs ?? [])
    .filter(pair => normalize(answers[pair.cardId] ?? '') === normalize(pair.answer))
    .map(pair => pair.cardId)
}
