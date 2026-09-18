'use client'

import type { SetProgress, StudySet, StudyState } from '@/types/study'
import { emptyProgress } from './progress'

const VERSION = 'v1'

/** Progress is per-user so a shared browser doesn't mix study history. */
function storageKey(userId: string): string {
  return `axis.study.${VERSION}.${userId || 'local'}`
}

const EMPTY: StudyState = { sets: [], progress: {} }

export function loadState(userId: string): StudyState {
  if (typeof window === 'undefined') return EMPTY
  try {
    const raw = window.localStorage.getItem(storageKey(userId))
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as StudyState
    return {
      sets: Array.isArray(parsed.sets) ? parsed.sets : [],
      progress: parsed.progress ?? {},
    }
  } catch {
    return EMPTY
  }
}

export function saveState(userId: string, state: StudyState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(state))
  } catch {
    // Quota or private mode — studying still works for the current session.
  }
}

export function getProgress(state: StudyState, setId: string): SetProgress {
  return state.progress[setId] ?? emptyProgress(setId)
}

export function upsertSet(state: StudyState, set: StudySet): StudyState {
  const exists = state.sets.some(entry => entry.id === set.id)
  return {
    ...state,
    sets: exists
      ? state.sets.map(entry => (entry.id === set.id ? set : entry))
      : [set, ...state.sets],
  }
}

export function deleteSet(state: StudyState, setId: string): StudyState {
  const progress = { ...state.progress }
  delete progress[setId]
  return { sets: state.sets.filter(entry => entry.id !== setId), progress }
}

export function withProgress(state: StudyState, progress: SetProgress): StudyState {
  return { ...state, progress: { ...state.progress, [progress.setId]: progress } }
}
