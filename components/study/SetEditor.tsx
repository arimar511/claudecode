'use client'

import { useMemo, useRef, useState } from 'react'
import { Download, Plus, Sparkles, Star, Trash2, Upload, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import {
  newId, parseCards, toCards, toCsv,
  type CardDelimiter, type TermDelimiter,
} from '@/lib/study/parse'
import type { StudyCard, StudySet } from '@/types/study'

interface SetEditorProps {
  set: StudySet
  onChange: (set: StudySet) => void
}

const SAMPLE = `Mitochondria - Powerhouse of the cell
Osmosis - Movement of water across a semipermeable membrane
Photosynthesis - Conversion of light energy into chemical energy`

export function SetEditor({ set, onChange }: SetEditorProps) {
  const [raw, setRaw] = useState('')
  const [termDelimiter, setTermDelimiter] = useState<TermDelimiter>('auto')
  const [cardDelimiter, setCardDelimiter] = useState<CardDelimiter>('auto')
  const [customTerm, setCustomTerm] = useState('')
  const [customCard, setCustomCard] = useState('')
  const [notes, setNotes] = useState('')
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const preview = useMemo(
    () => parseCards(raw, { termDelimiter, cardDelimiter, customTerm, customCard }),
    [raw, termDelimiter, cardDelimiter, customTerm, customCard]
  )

  const update = (patch: Partial<StudySet>) =>
    onChange({ ...set, ...patch, updatedAt: new Date().toISOString() })

  const addParsed = (replace: boolean) => {
    if (!preview.length) return
    const imported = toCards(preview)
    update({ cards: replace ? imported : [...set.cards, ...imported] })
    setRaw('')
  }

  const updateCard = (id: string, patch: Partial<StudyCard>) =>
    update({ cards: set.cards.map(card => (card.id === id ? { ...card, ...patch } : card)) })

  const removeCard = (id: string) =>
    update({ cards: set.cards.filter(card => card.id !== id) })

  const addBlankCard = () =>
    update({ cards: [...set.cards, { id: newId(), term: '', definition: '' }] })

  const download = (filename: string, content: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleFile = async (file: File) => {
    const text = await file.text()
    const parsed = parseCards(text)
    if (parsed.length) update({ cards: [...set.cards, ...toCards(parsed)] })
  }

  const generate = async () => {
    if (!notes.trim()) return
    setGenerating(true)
    setGenError('')
    try {
      const response = await fetch('/api/study/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: notes, count: 15, title: set.title }),
      })
      if (!response.ok) throw new Error(await response.text())
      const data = (await response.json()) as { cards?: Array<{ term: string; definition: string }> }
      if (!data.cards?.length) throw new Error('No cards came back — try longer notes.')
      update({ cards: [...set.cards, ...toCards(data.cards)] })
      setNotes('')
    } catch (error) {
      setGenError(error instanceof Error ? error.message : 'Generation failed')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-xl p-6 space-y-4">
        <Input
          label="Title"
          value={set.title}
          onChange={event => update({ title: event.target.value })}
          placeholder="Biology — Unit 3"
        />
        <Input
          label="Description"
          value={set.description ?? ''}
          onChange={event => update({ description: event.target.value })}
          placeholder="Optional"
        />
      </div>

      <div className="glass-panel rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Paste questions in bulk</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              One card per line. Handles tabs, dashes, colons, commas, Q:/A: blocks, CSV and JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRaw(SAMPLE)}
            className="text-xs text-accent-blue-light hover:text-white transition-colors"
          >
            Use an example
          </button>
        </div>

        <Textarea
          rows={8}
          value={raw}
          onChange={event => setRaw(event.target.value)}
          placeholder={'Term - Definition\nTerm - Definition'}
          className="font-mono text-xs"
        />

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-gray-400">Between term and definition</span>
            <select
              value={termDelimiter}
              onChange={event => setTermDelimiter(event.target.value as TermDelimiter)}
              className="w-full bg-navy-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-blue/60"
            >
              <option value="auto">Auto-detect</option>
              <option value="tab">Tab</option>
              <option value="dash">Dash ( - )</option>
              <option value="colon">Colon ( : )</option>
              <option value="comma">Comma</option>
              <option value="custom">Custom…</option>
            </select>
            {termDelimiter === 'custom' && (
              <input
                value={customTerm}
                onChange={event => setCustomTerm(event.target.value)}
                placeholder="e.g. =>"
                className="w-full bg-navy-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-blue/60"
              />
            )}
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-gray-400">Between cards</span>
            <select
              value={cardDelimiter}
              onChange={event => setCardDelimiter(event.target.value as CardDelimiter)}
              className="w-full bg-navy-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-blue/60"
            >
              <option value="auto">Auto-detect</option>
              <option value="newline">New line</option>
              <option value="blank-line">Blank line</option>
              <option value="semicolon">Semicolon</option>
              <option value="custom">Custom…</option>
            </select>
            {cardDelimiter === 'custom' && (
              <input
                value={customCard}
                onChange={event => setCustomCard(event.target.value)}
                placeholder="e.g. ##"
                className="w-full bg-navy-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-blue/60"
              />
            )}
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => addParsed(false)} disabled={!preview.length} icon={<Plus className="w-4 h-4" />}>
            Add {preview.length || ''} card{preview.length === 1 ? '' : 's'}
          </Button>
          <Button variant="secondary" onClick={() => addParsed(true)} disabled={!preview.length}>
            Replace all
          </Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()} icon={<Upload className="w-4 h-4" />}>
            Import file
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.csv,.tsv,.json,.md"
            className="hidden"
            onChange={event => {
              const file = event.target.files?.[0]
              if (file) void handleFile(file)
              event.target.value = ''
            }}
          />
          {set.cards.length > 0 && (
            <>
              <Button
                variant="ghost"
                onClick={() => download(`${set.title || 'study-set'}.csv`, toCsv(set.cards), 'text/csv')}
                icon={<Download className="w-4 h-4" />}
              >
                CSV
              </Button>
              <Button
                variant="ghost"
                onClick={() => download(`${set.title || 'study-set'}.json`, JSON.stringify(set, null, 2), 'application/json')}
              >
                JSON
              </Button>
            </>
          )}
        </div>

        {preview.length > 0 && (
          <div className="rounded-lg border border-white/8 divide-y divide-white/6 max-h-56 overflow-y-auto">
            {preview.slice(0, 50).map((card, index) => (
              <div key={index} className="px-3 py-2 text-xs flex gap-3">
                <span className="text-gray-500 font-mono w-6 flex-shrink-0">{index + 1}</span>
                <span className="text-white flex-1 min-w-0 truncate">{card.term}</span>
                <span className="text-gray-400 flex-1 min-w-0 truncate">{card.definition}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass-panel rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent-cyan" />
          <h3 className="text-sm font-semibold text-white">Generate cards from notes</h3>
        </div>
        <p className="text-xs text-gray-500">
          Paste lecture notes, a chapter, or a transcript — Claude turns it into question/answer pairs.
        </p>
        <Textarea
          rows={5}
          value={notes}
          onChange={event => setNotes(event.target.value)}
          placeholder="Paste your notes here…"
        />
        {genError && <p className="text-xs text-red-400">{genError}</p>}
        <Button onClick={generate} loading={generating} disabled={!notes.trim()} icon={<Wand2 className="w-4 h-4" />}>
          Generate cards
        </Button>
      </div>

      <div className="glass-panel rounded-xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Cards <span className="text-gray-500 font-normal">({set.cards.length})</span>
          </h3>
          <Button variant="ghost" size="sm" onClick={addBlankCard} icon={<Plus className="w-3.5 h-3.5" />}>
            Add card
          </Button>
        </div>

        {set.cards.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">
            No cards yet. Paste a list above or add them one at a time.
          </p>
        ) : (
          <div className="space-y-2">
            {set.cards.map((card, index) => (
              <div key={card.id} className="flex items-start gap-2 p-2 rounded-lg bg-white/3 border border-white/8">
                <span className="text-xs text-gray-600 font-mono w-6 pt-2.5 text-right flex-shrink-0">{index + 1}</span>
                <input
                  value={card.term}
                  onChange={event => updateCard(card.id, { term: event.target.value })}
                  placeholder="Term / question"
                  className="flex-1 min-w-0 bg-navy-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-blue/60"
                />
                <input
                  value={card.definition}
                  onChange={event => updateCard(card.id, { definition: event.target.value })}
                  placeholder="Definition / answer"
                  className="flex-1 min-w-0 bg-navy-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-blue/60"
                />
                <button
                  type="button"
                  onClick={() => updateCard(card.id, { starred: !card.starred })}
                  className={`p-2 rounded-lg transition-colors ${card.starred ? 'text-yellow-400' : 'text-gray-600 hover:text-gray-300'}`}
                  title="Star"
                >
                  <Star className={`w-4 h-4 ${card.starred ? 'fill-yellow-400' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => removeCard(card.id)}
                  className="p-2 rounded-lg text-gray-600 hover:text-red-400 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
