'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, ChevronRight, RotateCcw, Shuffle, ThumbsUp, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { randomSeed } from '@/lib/study/shuffle'
import {
  DEFAULT_CONFIG, buildTest, correctCardIds, gradeQuestion, poolFor,
} from '@/lib/study/test'
import type { SetProgressLike } from '@/lib/study/progress'
import type {
  Direction, GradedQuestion, QuestionKind, StudyCard, TestConfig, TestQuestion,
} from '@/types/study'

type Phase = 'config' | 'taking' | 'results'

interface TestPlayerProps {
  cards: StudyCard[]
  progress: SetProgressLike
  onAnswer: (cardId: string, correct: boolean) => void
  onComplete?: (result: { score: number; total: number; percent: number; missedCardIds: string[]; durationMs: number }) => void
  /** Both mode hands over a fixed deck and skips the setup screen. */
  presetConfig?: Partial<TestConfig>
  autoStart?: boolean
  onExit?: () => void
  exitLabel?: string
}

const KIND_LABELS: Record<QuestionKind, string> = {
  'multiple-choice': 'Multiple choice',
  'true-false': 'True / false',
  written: 'Written',
  matching: 'Matching',
}

export function TestPlayer({
  cards,
  progress,
  onAnswer,
  onComplete,
  presetConfig,
  autoStart = false,
  onExit,
  exitLabel = 'Back',
}: TestPlayerProps) {
  const [config, setConfig] = useState<TestConfig>({
    ...DEFAULT_CONFIG,
    questionCount: Math.min(DEFAULT_CONFIG.questionCount, Math.max(1, cards.length)),
    ...presetConfig,
  })
  const [phase, setPhase] = useState<Phase>(autoStart ? 'taking' : 'config')
  const [questions, setQuestions] = useState<TestQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [responses, setResponses] = useState<Record<string, string | Record<string, string>>>({})
  const [graded, setGraded] = useState<GradedQuestion[]>([])
  const [revealed, setRevealed] = useState<Record<string, GradedQuestion>>({})
  const [startedAt, setStartedAt] = useState(Date.now())

  const available = useMemo(
    () => poolFor(cards, progress, config).length,
    [cards, progress, config]
  )

  const start = useCallback(
    (override?: Partial<TestConfig>, deck?: StudyCard[]) => {
      const nextConfig = { ...config, ...override }
      const built = buildTest(deck ?? cards, nextConfig, progress, randomSeed())
      setConfig(nextConfig)
      setQuestions(built)
      setResponses({})
      setGraded([])
      setRevealed({})
      setIndex(0)
      setStartedAt(Date.now())
      setPhase(built.length ? 'taking' : 'config')
    },
    [cards, config, progress]
  )

  useEffect(() => {
    if (autoStart && !questions.length) start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart])

  const finish = useCallback(
    (finalResponses: Record<string, string | Record<string, string>>) => {
      const results = questions.map(question =>
        gradeQuestion(question, finalResponses[question.id] ?? (question.kind === 'matching' ? {} : ''))
      )
      const missed = new Set<string>()
      for (const result of results) {
        const right = new Set(correctCardIds(result))
        for (const cardId of result.question.cardIds) {
          const wasCorrect = right.has(cardId)
          if (!wasCorrect) missed.add(cardId)
          onAnswer(cardId, wasCorrect)
        }
      }
      setGraded(results)
      setPhase('results')

      const score = results.reduce((sum, result) => sum + result.pointsEarned, 0)
      const total = questions.reduce((sum, question) => sum + question.points, 0)
      onComplete?.({
        score,
        total,
        percent: total ? Math.round((score / total) * 100) : 0,
        missedCardIds: [...missed],
        durationMs: Date.now() - startedAt,
      })
    },
    [questions, onAnswer, onComplete, startedAt]
  )

  const submitCurrent = useCallback(() => {
    const question = questions[index]
    if (!question) return
    const response = responses[question.id] ?? (question.kind === 'matching' ? {} : '')

    if (config.instantFeedback && !revealed[question.id]) {
      setRevealed(current => ({ ...current, [question.id]: gradeQuestion(question, response) }))
      return
    }

    if (index + 1 >= questions.length) finish(responses)
    else setIndex(current => current + 1)
  }, [questions, index, responses, config.instantFeedback, revealed, finish])

  if (phase === 'config') {
    return (
      <ConfigScreen
        cards={cards}
        available={available}
        config={config}
        setConfig={setConfig}
        onStart={() => start()}
        onExit={onExit}
        exitLabel={exitLabel}
      />
    )
  }

  if (phase === 'results') {
    const score = graded.reduce((sum, result) => sum + result.pointsEarned, 0)
    const total = questions.reduce((sum, question) => sum + question.points, 0)
    const percent = total ? Math.round((score / total) * 100) : 0
    const missedIds = [...new Set(
      graded.flatMap(result => {
        const right = new Set(correctCardIds(result))
        return result.question.cardIds.filter(id => !right.has(id))
      })
    )]
    const missedCards = cards.filter(card => missedIds.includes(card.id))

    return (
      <div className="space-y-5 animate-fade-in">
        <div className="glass-panel rounded-xl p-8 text-center">
          <p className="text-sm text-gray-400">You scored</p>
          <p className={`text-5xl font-bold font-display mt-1 ${percent >= 80 ? 'text-green-400' : percent >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
            {percent}%
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {score} of {total} points · {Math.round((Date.now() - startedAt) / 1000)}s
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            <Button onClick={() => start()} icon={<Shuffle className="w-4 h-4" />}>
              Retake, reshuffled
            </Button>
            {missedCards.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => start({ questionCount: missedCards.length, strugglingOnly: false, starredOnly: false }, missedCards)}
                icon={<RotateCcw className="w-4 h-4" />}
              >
                Retest the {missedCards.length} I missed
              </Button>
            )}
            {onExit && <Button variant="ghost" onClick={onExit}>{exitLabel}</Button>}
          </div>
        </div>

        <div className="space-y-3">
          {graded.map((result, position) => (
            <ReviewRow
              key={result.question.id}
              result={result}
              position={position + 1}
              onOverride={() => {
                setGraded(current =>
                  current.map(entry =>
                    entry.question.id === result.question.id
                      ? { ...entry, correct: true, pointsEarned: entry.question.points, overridden: true }
                      : entry
                  )
                )
                result.question.cardIds.forEach(cardId => onAnswer(cardId, true))
              }}
            />
          ))}
        </div>
      </div>
    )
  }

  const question = questions[index]
  if (!question) {
    return <div className="glass-panel rounded-xl p-10 text-center text-gray-400">No questions to ask yet.</div>
  }
  const feedback = revealed[question.id]
  const totalPoints = questions.reduce((sum, entry) => sum + entry.points, 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-white/8 rounded-full overflow-hidden">
          <div
            className="h-full bg-accent-gradient transition-all duration-300"
            style={{ width: `${((index + 1) / questions.length) * 100}%` }}
          />
        </div>
        <span className="text-xs text-gray-400 font-mono">
          {index + 1} / {questions.length} · {totalPoints} pts
        </span>
      </div>

      <div className="glass-panel rounded-xl p-6 md:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wide text-accent-blue-light">
            {KIND_LABELS[question.kind]}
          </span>
          {question.kind === 'written' && (
            <span className="text-xs text-gray-600">Typos are forgiven</span>
          )}
        </div>

        <QuestionView
          question={question}
          response={responses[question.id]}
          feedback={feedback}
          onRespond={value =>
            setResponses(current => ({ ...current, [question.id]: value }))
          }
          onSubmit={submitCurrent}
        />

        {feedback && (
          <div className={`rounded-lg px-4 py-3 text-sm border ${feedback.correct ? 'bg-green-500/10 border-green-500/25 text-green-300' : 'bg-red-500/10 border-red-500/25 text-red-300'}`}>
            {feedback.correct ? 'Correct' : (
              <>
                Correct answer:{' '}
                <span className="text-white font-medium">
                  {question.kind === 'matching'
                    ? (question.pairs ?? []).map(pair => `${pair.prompt} → ${pair.answer}`).join(' · ')
                    : question.answer}
                </span>
                {feedback.close && <span className="ml-2 text-yellow-300">(that was close)</span>}
              </>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => finish(responses)}>
            End test
          </Button>
          <Button onClick={submitCurrent} icon={<ChevronRight className="w-4 h-4" />}>
            {config.instantFeedback && !feedback
              ? 'Check'
              : index + 1 >= questions.length ? 'Finish' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function QuestionView({
  question, response, feedback, onRespond, onSubmit,
}: {
  question: TestQuestion
  response?: string | Record<string, string>
  feedback?: GradedQuestion
  onRespond: (value: string | Record<string, string>) => void
  onSubmit: () => void
}) {
  const locked = Boolean(feedback)

  if (question.kind === 'matching') {
    const answers = (response as Record<string, string>) ?? {}
    return (
      <div className="space-y-3">
        <p className="text-lg text-white font-display">{question.prompt}</p>
        {(question.pairs ?? []).map(pair => (
          <div key={pair.cardId} className="flex flex-col md:flex-row md:items-center gap-2">
            <span className="flex-1 text-sm text-gray-200">{pair.prompt}</span>
            <select
              disabled={locked}
              value={answers[pair.cardId] ?? ''}
              onChange={event => onRespond({ ...answers, [pair.cardId]: event.target.value })}
              className="md:w-1/2 bg-navy-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-blue/60 disabled:opacity-60"
            >
              <option value="">Choose…</option>
              {(question.options ?? []).map(option => (
                <option key={option} value={option} className="bg-navy-800">{option}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    )
  }

  if (question.kind === 'true-false') {
    const value = (response as string) ?? ''
    return (
      <div className="space-y-4">
        <p className="text-lg text-white font-display">{question.prompt}</p>
        <div className="rounded-lg border border-white/10 bg-navy-800/60 px-4 py-3 text-sm text-gray-200">
          {question.statement}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {['true', 'false'].map(option => (
            <ChoiceButton
              key={option}
              label={option === 'true' ? 'True' : 'False'}
              selected={value === option}
              state={feedback ? (option === question.answer ? 'correct' : value === option ? 'wrong' : 'idle') : 'idle'}
              disabled={locked}
              onClick={() => onRespond(option)}
            />
          ))}
        </div>
      </div>
    )
  }

  if (question.kind === 'multiple-choice') {
    const value = (response as string) ?? ''
    return (
      <div className="space-y-4">
        <p className="text-lg text-white font-display">{question.prompt}</p>
        <div className="grid gap-2">
          {(question.choices ?? []).map((choice, position) => (
            <ChoiceButton
              key={choice}
              label={choice}
              index={position + 1}
              selected={value === choice}
              state={feedback ? (choice === question.answer ? 'correct' : value === choice ? 'wrong' : 'idle') : 'idle'}
              disabled={locked}
              onClick={() => onRespond(choice)}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-lg text-white font-display">{question.prompt}</p>
      <input
        autoFocus
        disabled={locked}
        value={(response as string) ?? ''}
        onChange={event => onRespond(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter') onSubmit() }}
        placeholder="Type your answer…"
        className="w-full bg-navy-800 border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-accent-blue/60 focus:ring-1 focus:ring-accent-blue/20 disabled:opacity-60"
      />
    </div>
  )
}

function ChoiceButton({
  label, index, selected, state, disabled, onClick,
}: {
  label: string
  index?: number
  selected: boolean
  state: 'idle' | 'correct' | 'wrong'
  disabled?: boolean
  onClick: () => void
}) {
  const tone =
    state === 'correct'
      ? 'border-green-500/50 bg-green-500/10 text-green-200'
      : state === 'wrong'
        ? 'border-red-500/50 bg-red-500/10 text-red-200'
        : selected
          ? 'border-accent-blue/60 bg-accent-blue/10 text-white'
          : 'border-white/10 bg-white/4 text-gray-300 hover:border-accent-blue/30 hover:text-white'

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors disabled:cursor-not-allowed ${tone}`}
    >
      {index !== undefined && <span className="text-xs text-gray-500 mr-2 font-mono">{index}</span>}
      {label}
    </button>
  )
}

function ReviewRow({
  result, position, onOverride,
}: {
  result: GradedQuestion
  position: number
  onOverride: () => void
}) {
  const { question } = result
  const yours =
    question.kind === 'matching'
      ? (question.pairs ?? [])
          .map(pair => `${pair.prompt} → ${(result.response as Record<string, string>)[pair.cardId] || '—'}`)
          .join(' · ')
      : (result.response as string) || '—'

  return (
    <div className={`glass-panel rounded-lg px-4 py-3 border-l-2 ${result.correct ? 'border-l-green-500/60' : 'border-l-red-500/60'}`}>
      <div className="flex items-start gap-3">
        <span className="text-xs text-gray-500 font-mono mt-0.5">{position}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-white">{question.kind === 'true-false' ? `${question.prompt} — ${question.statement}` : question.prompt}</p>
          <p className="text-xs text-gray-400 mt-1">
            You: <span className={result.correct ? 'text-green-300' : 'text-red-300'}>{yours}</span>
          </p>
          {!result.correct && (
            <p className="text-xs text-gray-400">
              Answer:{' '}
              <span className="text-gray-200">
                {question.kind === 'matching'
                  ? (question.pairs ?? []).map(pair => `${pair.prompt} → ${pair.answer}`).join(' · ')
                  : question.answer}
              </span>
            </p>
          )}
          {!result.correct && result.close && !result.overridden && (
            <button
              type="button"
              onClick={onOverride}
              className="mt-2 inline-flex items-center gap-1.5 text-xs text-accent-blue-light hover:text-white transition-colors"
            >
              <ThumbsUp className="w-3 h-3" /> I was right — count it
            </button>
          )}
        </div>
        {result.correct
          ? <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
          : <X className="w-4 h-4 text-red-400 flex-shrink-0" />}
      </div>
    </div>
  )
}

function ConfigScreen({
  cards, available, config, setConfig, onStart, onExit, exitLabel,
}: {
  cards: StudyCard[]
  available: number
  config: TestConfig
  setConfig: (value: TestConfig) => void
  onStart: () => void
  onExit?: () => void
  exitLabel: string
}) {
  const kinds: QuestionKind[] = ['multiple-choice', 'true-false', 'written', 'matching']

  const toggleKind = (kind: QuestionKind) => {
    const next = config.kinds.includes(kind)
      ? config.kinds.filter(entry => entry !== kind)
      : [...config.kinds, kind]
    setConfig({ ...config, kinds: next.length ? next : [kind] })
  }

  return (
    <div className="glass-panel rounded-xl p-6 md:p-8 space-y-6 max-w-2xl">
      <div>
        <h3 className="text-lg font-semibold text-white font-display">Set up your test</h3>
        <p className="text-sm text-gray-400 mt-1">
          {available} card{available === 1 ? '' : 's'} in play out of {cards.length}. Every test is
          generated fresh — questions, choices, and order all reshuffle.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <label className="space-y-1.5 block">
          <span className="text-sm font-medium text-gray-300">Questions</span>
          <input
            type="number"
            min={1}
            max={Math.max(1, available)}
            value={config.questionCount}
            onChange={event =>
              setConfig({
                ...config,
                questionCount: Math.max(1, Math.min(Number(event.target.value) || 1, Math.max(1, available))),
              })
            }
            className="w-full bg-navy-800 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-accent-blue/60"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-sm font-medium text-gray-300">Ask with</span>
          <select
            value={config.direction}
            onChange={event => setConfig({ ...config, direction: event.target.value as Direction })}
            className="w-full bg-navy-800 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-accent-blue/60"
          >
            <option value="term-first">Term → Definition</option>
            <option value="definition-first">Definition → Term</option>
            <option value="mixed">Mixed sides</option>
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium text-gray-300">Question types</span>
        <div className="flex flex-wrap gap-2">
          {kinds.map(kind => (
            <button
              key={kind}
              type="button"
              onClick={() => toggleKind(kind)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                config.kinds.includes(kind)
                  ? 'bg-accent-blue/15 text-accent-blue-light border-accent-blue/30'
                  : 'bg-white/4 text-gray-400 border-white/10 hover:text-gray-200'
              }`}
            >
              {KIND_LABELS[kind]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-2">
        <CheckRow label="Shuffle questions" checked={config.shuffle} onChange={value => setConfig({ ...config, shuffle: value })} />
        <CheckRow label="Instant feedback" checked={config.instantFeedback} onChange={value => setConfig({ ...config, instantFeedback: value })} />
        <CheckRow label="Starred cards only" checked={config.starredOnly} onChange={value => setConfig({ ...config, starredOnly: value })} />
        <CheckRow label="Still-learning cards only" checked={config.strugglingOnly} onChange={value => setConfig({ ...config, strugglingOnly: value })} />
      </div>

      <div className="flex items-center gap-2">
        <Button onClick={onStart} size="lg">Start test</Button>
        {onExit && <Button variant="ghost" onClick={onExit}>{exitLabel}</Button>}
      </div>
    </div>
  )
}

function CheckRow({
  label, checked, onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/4 border border-white/8 cursor-pointer hover:border-white/15 transition-colors">
      <input
        type="checkbox"
        checked={checked}
        onChange={event => onChange(event.target.checked)}
        className="w-4 h-4 accent-blue-500"
      />
      <span className="text-sm text-gray-300">{label}</span>
    </label>
  )
}
