'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, Pause, Play, RotateCcw, Shuffle, Star, Volume2, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { getStat, type SetProgressLike } from '@/lib/study/progress'
import { orderCards, poolFor } from '@/lib/study/test'
import { randomSeed } from '@/lib/study/shuffle'
import type { Direction, StudyCard } from '@/types/study'

interface FlashcardPlayerProps {
  cards: StudyCard[]
  progress: SetProgressLike
  onAnswer: (cardId: string, correct: boolean) => void
  onToggleStar?: (cardId: string) => void
  /** Called when the deck is finished — Both mode uses this to start the test. */
  onFinish?: (summary: { knownIds: string[]; missedIds: string[] }) => void
  /** Hide deck filters when an outer mode already picked the deck. */
  showFilters?: boolean
  finishLabel?: string
}

export function FlashcardPlayer({
  cards,
  progress,
  onAnswer,
  onToggleStar,
  onFinish,
  showFilters = true,
  finishLabel = 'Finish round',
}: FlashcardPlayerProps) {
  const [shuffled, setShuffled] = useState(true)
  const [starredOnly, setStarredOnly] = useState(false)
  const [strugglingOnly, setStrugglingOnly] = useState(false)
  const [direction, setDirection] = useState<Direction>('term-first')
  const [seed, setSeed] = useState(() => randomSeed())
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState<string[]>([])
  const [missed, setMissed] = useState<string[]>([])
  const [autoplay, setAutoplay] = useState(false)
  const [done, setDone] = useState(false)

  const deck = useMemo(() => {
    const pool = poolFor(cards, progress, { starredOnly, strugglingOnly })
    return orderCards(pool, progress, shuffled, seed)
    // progress intentionally read once per reshuffle — re-ordering mid-round is disorienting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, starredOnly, strugglingOnly, shuffled, seed])

  const card = deck[index]
  const total = deck.length

  const restart = useCallback((reshuffle = true) => {
    if (reshuffle) setSeed(randomSeed())
    setIndex(0)
    setFlipped(false)
    setKnown([])
    setMissed([])
    setDone(false)
  }, [])

  useEffect(() => {
    restart(false)
  }, [cards, starredOnly, strugglingOnly, restart])

  const advance = useCallback(() => {
    setFlipped(false)
    setIndex(current => {
      if (current + 1 >= total) {
        setDone(true)
        return current
      }
      return current + 1
    })
  }, [total])

  const mark = useCallback(
    (correct: boolean) => {
      if (!card) return
      onAnswer(card.id, correct)
      if (correct) setKnown(ids => [...new Set([...ids, card.id])])
      else setMissed(ids => [...new Set([...ids, card.id])])
      advance()
    },
    [card, onAnswer, advance]
  )

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !window.speechSynthesis) return
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text))
    },
    []
  )

  useEffect(() => {
    if (!autoplay || done) return
    const timer = setTimeout(() => {
      if (flipped) advance()
      else setFlipped(true)
    }, flipped ? 2600 : 2200)
    return () => clearTimeout(timer)
  }, [autoplay, flipped, index, done, advance])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (done) return
      switch (event.key) {
        case ' ':
        case 'Enter':
          event.preventDefault()
          setFlipped(value => !value)
          break
        case 'ArrowRight':
          event.preventDefault()
          advance()
          break
        case 'ArrowLeft':
          event.preventDefault()
          setFlipped(false)
          setIndex(current => Math.max(0, current - 1))
          break
        case '1':
          mark(false)
          break
        case '2':
          mark(true)
          break
        case 's':
          if (card && onToggleStar) onToggleStar(card.id)
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [advance, mark, card, onToggleStar, done])

  if (!total) {
    return (
      <div className="glass-panel rounded-xl p-10 text-center text-gray-400">
        No cards match this filter yet.
      </div>
    )
  }

  if (done) {
    const missedCards = deck.filter(entry => missed.includes(entry.id))
    return (
      <div className="glass-panel rounded-xl p-8 text-center space-y-5 animate-fade-in">
        <div>
          <p className="text-sm text-gray-400">Round complete</p>
          <p className="text-4xl font-bold text-white font-display mt-1">
            {known.length}<span className="text-gray-500 text-2xl"> / {total}</span>
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {missed.length ? `${missed.length} still learning` : 'Everything marked as known'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button onClick={() => restart(true)} icon={<Shuffle className="w-4 h-4" />}>
            Shuffle & go again
          </Button>
          {missedCards.length > 0 && (
            <Button
              variant="secondary"
              onClick={() => {
                setSeed(randomSeed())
                setIndex(0)
                setFlipped(false)
                setDone(false)
                setKnown([])
                setStrugglingOnly(true)
              }}
              icon={<RotateCcw className="w-4 h-4" />}
            >
              Drill the {missedCards.length} I missed
            </Button>
          )}
          {onFinish && (
            <Button
              variant="outline"
              onClick={() => onFinish({ knownIds: known, missedIds: missed })}
            >
              {finishLabel}
            </Button>
          )}
        </div>
      </div>
    )
  }

  const termFirst =
    direction === 'term-first'
      ? true
      : direction === 'definition-first'
        ? false
        : index % 2 === 0
  const front = termFirst ? card.term : card.definition
  const back = termFirst ? card.definition : card.term
  const stat = getStat(progress, card.id)

  return (
    <div className="space-y-4">
      {showFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <ToggleChip active={shuffled} onClick={() => { setShuffled(v => !v); restart(true) }} icon={<Shuffle className="w-3.5 h-3.5" />}>
            Shuffle
          </ToggleChip>
          <ToggleChip active={starredOnly} onClick={() => setStarredOnly(v => !v)} icon={<Star className="w-3.5 h-3.5" />}>
            Starred only
          </ToggleChip>
          <ToggleChip active={strugglingOnly} onClick={() => setStrugglingOnly(v => !v)}>
            Still learning
          </ToggleChip>
          <ToggleChip active={autoplay} onClick={() => setAutoplay(v => !v)} icon={autoplay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}>
            Autoplay
          </ToggleChip>
          <select
            value={direction}
            onChange={event => setDirection(event.target.value as Direction)}
            className="bg-navy-800 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-gray-300 outline-none focus:border-accent-blue/60"
          >
            <option value="term-first">Term → Definition</option>
            <option value="definition-first">Definition → Term</option>
            <option value="mixed">Mixed sides</option>
          </select>
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-white/8 rounded-full overflow-hidden">
          <div
            className="h-full bg-accent-gradient transition-all duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
        <span className="text-xs text-gray-400 font-mono">{index + 1} / {total}</span>
      </div>

      <button
        type="button"
        onClick={() => setFlipped(value => !value)}
        className="w-full glass-panel rounded-2xl min-h-[300px] md:min-h-[360px] px-8 py-10 flex flex-col items-center justify-center text-center transition-all duration-200 hover:border-accent-blue/30 cursor-pointer relative"
      >
        <span className="absolute top-4 left-5 text-xs uppercase tracking-wide text-gray-500">
          {flipped ? (termFirst ? 'Definition' : 'Term') : (termFirst ? 'Term' : 'Definition')}
        </span>
        <div className="absolute top-3 right-4 flex items-center gap-1">
          <span
            role="button"
            tabIndex={0}
            onClick={event => { event.stopPropagation(); speak(flipped ? back : front) }}
            onKeyDown={event => { if (event.key === 'Enter') { event.stopPropagation(); speak(flipped ? back : front) } }}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-200 hover:bg-white/5 transition-colors"
            title="Read aloud"
          >
            <Volume2 className="w-4 h-4" />
          </span>
          {onToggleStar && (
            <span
              role="button"
              tabIndex={0}
              onClick={event => { event.stopPropagation(); onToggleStar(card.id) }}
              onKeyDown={event => { if (event.key === 'Enter') { event.stopPropagation(); onToggleStar(card.id) } }}
              className={`p-2 rounded-lg transition-colors hover:bg-white/5 ${card.starred ? 'text-yellow-400' : 'text-gray-500 hover:text-gray-200'}`}
              title="Star this card (s)"
            >
              <Star className={`w-4 h-4 ${card.starred ? 'fill-yellow-400' : ''}`} />
            </span>
          )}
        </div>

        <p className={`font-display text-white ${(flipped ? back : front).length > 120 ? 'text-lg' : 'text-2xl md:text-3xl'} leading-snug max-w-2xl`}>
          {flipped ? back : front}
        </p>
        {!flipped && card.hint && (
          <p className="mt-4 text-xs text-gray-500">Hint: {card.hint}</p>
        )}
        <p className="mt-6 text-xs text-gray-500">
          {flipped ? 'Click or press space to flip back' : 'Click or press space to reveal'}
        </p>
        {stat.seen > 0 && (
          <p className="absolute bottom-4 left-5 text-xs text-gray-600 font-mono">
            {stat.correct}/{stat.seen} correct · streak {stat.streak}
          </p>
        )}
      </button>

      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          onClick={() => { setFlipped(false); setIndex(current => Math.max(0, current - 1)) }}
          disabled={index === 0}
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          Back
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => mark(false)} icon={<X className="w-4 h-4" />}>
            Still learning
          </Button>
          <Button onClick={() => mark(true)} icon={<Check className="w-4 h-4" />}>
            Got it
          </Button>
        </div>
        <Button variant="ghost" onClick={advance} icon={<ArrowRight className="w-4 h-4" />}>
          Skip
        </Button>
      </div>

      <p className="text-center text-xs text-gray-600">
        Space flips · ← → moves · 1 still learning · 2 got it · s stars
      </p>
    </div>
  )
}

function ToggleChip({
  active, onClick, icon, children,
}: {
  active: boolean
  onClick: () => void
  icon?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
        active
          ? 'bg-accent-blue/15 text-accent-blue-light border-accent-blue/30'
          : 'bg-white/4 text-gray-400 border-white/10 hover:text-gray-200'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}
