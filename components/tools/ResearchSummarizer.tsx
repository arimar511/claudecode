'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { ToolOutput } from './ToolOutput'
import { Sparkles } from 'lucide-react'

export function ResearchSummarizer() {
  const [form, setForm] = useState({
    content: '',
    source: '',
    outputFormat: 'executive',
    audience: '',
    focusArea: '',
  })
  const [output, setOutput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async () => {
    setStreaming(true)
    setOutput('')
    setSaved(false)

    const res = await fetch('/api/tools/research-summarizer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    if (!res.body) { setStreaming(false); return }
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      setOutput(prev => prev + decoder.decode(value, { stream: true }))
    }
    setStreaming(false)
  }

  const handleSave = async () => {
    await fetch('/api/tools/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolName: 'research-summarizer', input: form, output }),
    })
    setSaved(true)
  }

  return (
    <div className="space-y-6">
      <Textarea
        label="Content to summarize"
        value={form.content}
        onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
        placeholder="Paste the article, report, document, transcript, or any text you want summarized…"
        rows={8}
        hint="Paste raw text, article content, or research material"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Source (optional)"
          value={form.source}
          onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
          placeholder="Article title, report name, URL…"
        />
        <Select
          label="Summary format"
          value={form.outputFormat}
          onChange={e => setForm(f => ({ ...f, outputFormat: e.target.value }))}
          options={[
            { value: 'executive', label: 'Executive summary' },
            { value: 'bullets', label: 'Key bullet points' },
            { value: 'detailed', label: 'Detailed breakdown' },
            { value: 'action', label: 'Action items only' },
            { value: 'tldr', label: 'TL;DR (3 sentences)' },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Target audience (optional)"
          value={form.audience}
          onChange={e => setForm(f => ({ ...f, audience: e.target.value }))}
          placeholder="CEO, engineering team, clients…"
        />
        <Input
          label="Focus area (optional)"
          value={form.focusArea}
          onChange={e => setForm(f => ({ ...f, focusArea: e.target.value }))}
          placeholder="Risks, opportunities, financial impact…"
        />
      </div>

      <Button
        size="lg"
        onClick={handleSubmit}
        loading={streaming}
        disabled={!form.content || form.content.length < 50}
        icon={<Sparkles className="w-4 h-4" />}
        className="w-full"
      >
        {streaming ? 'Summarizing…' : 'Summarize content'}
      </Button>

      <ToolOutput output={output} streaming={streaming} onSave={handleSave} saved={saved} />
    </div>
  )
}
