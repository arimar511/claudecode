'use client'

import { useCallback, useMemo, useState } from 'react'
import { ArrowRight, Layers, RotateCcw, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { FlashcardPlayer } from './FlashcardPlayer'
import { TestPlayer } from './TestPlayer'
import type { SetProgressLike } from '@/lib/study/progress'
import { orderCards } from '@/lib/study/test'
import type { StudyCard } from '@/types/study'

const ROUND_SIZE = 8

interface BothModeProps {
  cards: StudyCard[]
  progress: SetProgressLike
  onAnswer: (cardId: string, correct: boolean) => void
  onToggleStar: (cardId: string) => void
  onTestComplete: (result: { score: number; total: number; percent: number; missedCardIds: string[]; durationMs: number }) => void
}

type Phase = 'cards' | 'test' | 'summary'

/**
 * Rounds of flashcards followed immediately by a test on the same cards.
 * Cards you miss stay in the queue and come back, reshuffled, in a later round.
 */
export function BothMode({ cards, progress, onAnswer, onToggleStar, onTestComplete }: BothModeProps) {
  const initialQueue = useMemo(
    () => orderCards(cards, progress, true).map(card => card.id),
    // Built once per session start; reshuffles happen through `restart`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cards]
  )

  const [queue, setQueue] = useState<string[]>(initialQueue)
  const [round, setRound] = useState(1)
  const [phase, setPhase] = useState<Phase>('cards')
  const [lastPercent, setLastPercent] = useState<number | null>(null)
  const [lastMissed, setLastMissed] = useState<string[]>([])

  const byId = useMemo(() => new Map(cards.map(card => [card.id, card])), [cards])
  const roundIds = useMemo(() => queue.slice(0, ROUND_SIZE), [queue])
  const roundCards = useMemo(
    () => roundIds.map(id => byId.get(id)).filter((card): card is StudyCard => Boolean(card)),
    [roundIds, byId]
  )

  const restart = useCallback(() => {
    setQueue(orderCards(cards, progress, true).map(card => card.id))
    setRound(1)
    setPhase('cards')
    setLastPercent(null)
    setLastMissed([])
  }, [cards, progress])

  const nextRound = useCallback(() => {
    const solved = roundIds.filter(id => !lastMissed.includes(id))
    const remaining = [...queue.filter(id => !solved.includes(id) && !lastMissed.includes(id)), ...lastMissed]
    setQueue(remaining)
    setRound(current => current + 1)
    setLastPercent(null)
    setLastMissed([])
    setPhase(remaining.length ? 'cards' : 'summary')
  }, [queue, roundIds, lastMissed])

  if (!cards.length) {
    return <div className="glass-panel rounded-xl p-10 text-center text-gray-400">Add cards first.</div>
  }

  if (!queue.length) {
    return (
      <div className="glass-panel rounded-xl p-10 text-center space-y-4 animate-fade-in">
        <Trophy className="w-10 h-10 text-yellow-400 mx-auto" />
        <div>
          <p className="text-xl font-semibold text-white font-display">Round complete — set cleared</p>
          <p className="text-sm text-gray-400 mt-1">You answered every card correctly in a test round.</p>
        </div>
        <Button onClick={restart} icon={<RotateCcw className="w-4 h-4" />}>Run it again, reshuffled</Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <Layers className="w-4 h-4 text-accent-blue-light" />
          <span className="text-white font-medium">Round {round}</span>
          <span className="text-gray-500">
            · {roundCards.length} card{roundCards.length === 1 ? '' : 's'} · {queue.length} left in queue
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <StepPill active={phase === 'cards'} done={phase !== 'cards'}>Flashcards</StepPill>
          <ArrowRight className="w-3 h-3 text-gray-600" />
          <StepPill active={phase === 'test'} done={phase === 'summary'}>Test</StepPill>
          <ArrowRight className="w-3 h-3 text-gray-600" />
          <StepPill active={phase === 'summary'} done={false}>Results</StepPill>
        </div>
      </div>

      {phase === 'cards' && (
        <FlashcardPlayer
          key={`round-${round}`}
          cards={roundCards}
          progress={progress}
          onAnswer={onAnswer}
          onToggleStar={onToggleStar}
          onFinish={() => setPhase('test')}
          showFilters={false}
          finishLabel="Take the test on these"
        />
      )}

      {phase === 'test' && (
        <TestPlayer
          key={`test-${round}`}
          cards={roundCards}
          progress={progress}
          onAnswer={onAnswer}
          autoStart
          presetConfig={{ questionCount: roundCards.length, instantFeedback: true, shuffle: true }}
          onComplete={result => {
            setLastPercent(result.percent)
            setLastMissed(result.missedCardIds)
            onTestComplete(result)
            setPhase('summary')
          }}
          onExit={() => setPhase('summary')}
          exitLabel="Skip to results"
        />
      )}

      {phase === 'summary' && (
        <div className="glass-panel rounded-xl p-8 text-center space-y-4 animate-fade-in">
          <p className="text-sm text-gray-400">Round {round} result</p>
          <p className="text-4xl font-bold text-white font-display">{lastPercent ?? 0}%</p>
          <p className="text-sm text-gray-400">
            {lastMissed.length
              ? `${lastMissed.length} card${lastMissed.length === 1 ? '' : 's'} coming back next round`
              : 'Clean sweep — those cards are done'}
          </p>
          <div className="flex items-center justify-center gap-2">
            <Button onClick={nextRound} icon={<ArrowRight className="w-4 h-4" />}>Next round</Button>
            <Button variant="ghost" onClick={restart} icon={<RotateCcw className="w-4 h-4" />}>Start over</Button>
          </div>
        </div>
      )}
    </div>
  )
}

function StepPill({ active, done, children }: { active: boolean; done: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`px-2.5 py-1 rounded-full border ${
        active
          ? 'bg-accent-blue/15 text-accent-blue-light border-accent-blue/30'
          : done
            ? 'bg-green-500/10 text-green-400 border-green-500/20'
            : 'bg-white/4 text-gray-500 border-white/10'
      }`}
    >
      {children}
    </span>
  )
}
