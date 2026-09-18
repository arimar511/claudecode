'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BookOpen, Plus, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { deleteSet, getProgress, loadState, saveState, upsertSet } from '@/lib/study/storage'
import { masteryPercent } from '@/lib/study/progress'
import { newId, parseCards, toCards } from '@/lib/study/parse'
import type { StudySet, StudyState } from '@/types/study'

export function StudyLibrary({ userId }: { userId: string }) {
  const router = useRouter()
  const [state, setState] = useState<StudyState | null>(null)

  useEffect(() => {
    setState(loadState(userId))
  }, [userId])

  const commit = useCallback(
    (next: StudyState) => {
      setState(next)
      saveState(userId, next)
    },
    [userId]
  )

  const createSet = (cards = [] as StudySet['cards'], title = 'Untitled set') => {
    if (!state) return
    const now = new Date().toISOString()
    const set: StudySet = { id: newId(), title, cards, createdAt: now, updatedAt: now }
    commit(upsertSet(state, set))
    router.push(`/study/${set.id}`)
  }

  const importFile = async (file: File) => {
    const text = await file.text()
    const parsed = parseCards(text)
    if (!parsed.length) return
    createSet(toCards(parsed), file.name.replace(/\.[^.]+$/, ''))
  }

  if (!state) return <div className="p-8 text-sm text-gray-500">Loading…</div>

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Study</h1>
          <p className="text-sm text-gray-400 mt-1">
            Paste any number of questions, then drill them as flashcards, as a test, or both.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex">
            <input
              type="file"
              accept=".txt,.csv,.tsv,.json,.md"
              className="hidden"
              onChange={event => {
                const file = event.target.files?.[0]
                if (file) void importFile(file)
                event.target.value = ''
              }}
            />
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-navy-700 hover:bg-navy-600 text-white border border-white/10 cursor-pointer transition-colors">
              <Upload className="w-4 h-4" /> Import file
            </span>
          </label>
          <Button onClick={() => createSet()} icon={<Plus className="w-4 h-4" />}>New set</Button>
        </div>
      </div>

      {state.sets.length === 0 ? (
        <div className="glass-panel rounded-xl p-12 text-center space-y-4">
          <BookOpen className="w-10 h-10 text-gray-600 mx-auto" />
          <div>
            <p className="text-white font-medium">No study sets yet</p>
            <p className="text-sm text-gray-500 mt-1">
              Start one and paste your questions — one per line, any separator.
            </p>
          </div>
          <Button onClick={() => createSet()} icon={<Plus className="w-4 h-4" />}>Create your first set</Button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.sets.map(set => {
            const progress = getProgress(state, set.id)
            const mastery = masteryPercent(progress, set.cards.map(card => card.id))
            const last = progress.testHistory[0]
            return (
              <div key={set.id} className="tool-card p-5 flex flex-col gap-3 group">
                <Link href={`/study/${set.id}`} className="flex-1 min-w-0">
                  <h3 className="text-white font-semibold font-display truncate">
                    {set.title || 'Untitled set'}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {set.cards.length} card{set.cards.length === 1 ? '' : 's'}
                    {last ? ` · last test ${last.percent}%` : ''}
                  </p>
                  <div className="mt-4 h-1.5 bg-white/8 rounded-full overflow-hidden">
                    <div className="h-full bg-accent-gradient" style={{ width: `${mastery}%` }} />
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5">{mastery}% mastered</p>
                </Link>
                <div className="flex items-center justify-between">
                  <Link href={`/study/${set.id}`} className="text-xs text-accent-blue-light hover:text-white transition-colors">
                    Study →
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete "${set.title || 'this set'}"?`)) return
                      commit(deleteSet(state, set.id))
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded text-gray-600 hover:text-red-400 transition-all"
                    title="Delete set"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
