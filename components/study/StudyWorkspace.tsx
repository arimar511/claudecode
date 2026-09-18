'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, BookOpen, ClipboardList, Layers, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { FlashcardPlayer } from './FlashcardPlayer'
import { TestPlayer } from './TestPlayer'
import { BothMode } from './BothMode'
import { SetEditor } from './SetEditor'
import {
  deleteSet, getProgress, loadState, saveState, upsertSet, withProgress,
} from '@/lib/study/storage'
import { masteryPercent, recordAnswer, recordTest } from '@/lib/study/progress'
import type { SetProgress, StudySet, StudyState, TestResult } from '@/types/study'

type Tab = 'flashcards' | 'test' | 'both' | 'edit'

const TABS: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
  { id: 'flashcards', label: 'Flashcards', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'test', label: 'Test', icon: <ClipboardList className="w-4 h-4" /> },
  { id: 'both', label: 'Both', icon: <Layers className="w-4 h-4" /> },
  { id: 'edit', label: 'Cards', icon: <Pencil className="w-4 h-4" /> },
]

export function StudyWorkspace({ userId, setId }: { userId: string; setId: string }) {
  const [state, setState] = useState<StudyState | null>(null)
  const [tab, setTab] = useState<Tab>('flashcards')

  useEffect(() => {
    const loaded = loadState(userId)
    setState(loaded)
    const set = loaded.sets.find(entry => entry.id === setId)
    if (set && set.cards.length === 0) setTab('edit')
  }, [userId, setId])

  const commit = useCallback(
    (next: StudyState) => {
      setState(next)
      saveState(userId, next)
    },
    [userId]
  )

  const set = state?.sets.find(entry => entry.id === setId)
  const progress: SetProgress = useMemo(
    () => (state ? getProgress(state, setId) : { setId, cardStats: {}, testHistory: [], knownCardIds: [] }),
    [state, setId]
  )

  const handleAnswer = useCallback(
    (cardId: string, correct: boolean) => {
      setState(current => {
        if (!current) return current
        const next = withProgress(current, recordAnswer(getProgress(current, setId), cardId, correct))
        saveState(userId, next)
        return next
      })
    },
    [setId, userId]
  )

  const handleToggleStar = useCallback(
    (cardId: string) => {
      setState(current => {
        if (!current) return current
        const target = current.sets.find(entry => entry.id === setId)
        if (!target) return current
        const updated: StudySet = {
          ...target,
          cards: target.cards.map(card =>
            card.id === cardId ? { ...card, starred: !card.starred } : card
          ),
          updatedAt: new Date().toISOString(),
        }
        const next = upsertSet(current, updated)
        saveState(userId, next)
        return next
      })
    },
    [setId, userId]
  )

  const handleTestComplete = useCallback(
    (result: { score: number; total: number; percent: number; missedCardIds: string[]; durationMs: number }) => {
      setState(current => {
        if (!current) return current
        const entry: TestResult = {
          id: `${Date.now()}`,
          setId,
          takenAt: new Date().toISOString(),
          ...result,
        }
        const next = withProgress(current, recordTest(getProgress(current, setId), entry))
        saveState(userId, next)
        return next
      })
    },
    [setId, userId]
  )

  if (!state) {
    return <div className="p-8 text-sm text-gray-500">Loading…</div>
  }

  if (!set) {
    return (
      <div className="p-8 space-y-4">
        <p className="text-gray-400">That study set no longer exists.</p>
        <Link href="/study"><Button variant="secondary">Back to sets</Button></Link>
      </div>
    )
  }

  const mastery = masteryPercent(progress, set.cards.map(card => card.id))
  const best = progress.testHistory[0]

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Link href="/study" className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> All sets
          </Link>
          <h1 className="text-2xl font-bold text-white font-display mt-2 truncate">
            {set.title || 'Untitled set'}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {set.cards.length} card{set.cards.length === 1 ? '' : 's'} · {mastery}% mastered
            {best ? ` · last test ${best.percent}%` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!window.confirm(`Delete "${set.title || 'this set'}" and its progress?`)) return
            const next = deleteSet(state, setId)
            commit(next)
            window.location.href = '/study'
          }}
          className="p-2 rounded-lg text-gray-600 hover:text-red-400 transition-colors flex-shrink-0"
          title="Delete set"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-xl bg-white/4 border border-white/8 w-fit">
        {TABS.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === item.id ? 'bg-accent-blue text-white shadow-glow' : 'text-gray-400 hover:text-white'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {set.cards.length === 0 && tab !== 'edit' ? (
        <div className="glass-panel rounded-xl p-10 text-center space-y-3">
          <p className="text-gray-400">This set has no cards yet.</p>
          <Button onClick={() => setTab('edit')}>Add cards</Button>
        </div>
      ) : (
        <>
          {tab === 'flashcards' && (
            <FlashcardPlayer
              cards={set.cards}
              progress={progress}
              onAnswer={handleAnswer}
              onToggleStar={handleToggleStar}
            />
          )}
          {tab === 'test' && (
            <TestPlayer
              cards={set.cards}
              progress={progress}
              onAnswer={handleAnswer}
              onComplete={handleTestComplete}
            />
          )}
          {tab === 'both' && (
            <BothMode
              cards={set.cards}
              progress={progress}
              onAnswer={handleAnswer}
              onToggleStar={handleToggleStar}
              onTestComplete={handleTestComplete}
            />
          )}
          {tab === 'edit' && (
            <SetEditor set={set} onChange={updated => commit(upsertSet(state, updated))} />
          )}
        </>
      )}

      {progress.testHistory.length > 0 && tab !== 'edit' && (
        <div className="glass-panel rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Test history</h3>
          <div className="space-y-1.5">
            {progress.testHistory.slice(0, 6).map(result => (
              <div key={result.id} className="flex items-center justify-between text-xs">
                <span className="text-gray-500">
                  {new Date(result.takenAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </span>
                <span className={result.percent >= 80 ? 'text-green-400' : result.percent >= 60 ? 'text-yellow-400' : 'text-red-400'}>
                  {result.percent}% · {result.score}/{result.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
