'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { ToolOutput } from './ToolOutput'
import { Sparkles } from 'lucide-react'

export function MeetingPrepBrief() {
  const [form, setForm] = useState({
    meetingTitle: '',
    attendees: '',
    duration: '60',
    objective: '',
    context: '',
    myRole: '',
  })
  const [output, setOutput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async () => {
    setStreaming(true)
    setOutput('')
    setSaved(false)

    const res = await fetch('/api/tools/meeting-prep', {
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
      body: JSON.stringify({ toolName: 'meeting-prep', input: form, output }),
    })
    setSaved(true)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Meeting title"
          value={form.meetingTitle}
          onChange={e => setForm(f => ({ ...f, meetingTitle: e.target.value }))}
          placeholder="Q4 Strategy Review, Client Discovery Call…"
        />
        <div className="flex gap-3">
          <Input
            label="Duration (minutes)"
            type="number"
            value={form.duration}
            onChange={e => setForm(f => ({ ...f, duration: e.target.value }))}
            placeholder="60"
            className="w-28"
          />
          <Input
            label="My role in this meeting"
            value={form.myRole}
            onChange={e => setForm(f => ({ ...f, myRole: e.target.value }))}
            placeholder="Presenter, participant, facilitator…"
            className="flex-1"
          />
        </div>
      </div>

      <Textarea
        label="Attendees"
        value={form.attendees}
        onChange={e => setForm(f => ({ ...f, attendees: e.target.value }))}
        placeholder="List attendees and their roles — e.g. 'Sarah (VP Sales, our main champion), Mark (CFO, decision maker), Lisa (IT, evaluating feasibility)'"
        rows={3}
      />

      <Input
        label="Meeting objective"
        value={form.objective}
        onChange={e => setForm(f => ({ ...f, objective: e.target.value }))}
        placeholder="What does success look like after this meeting?"
      />

      <Textarea
        label="Context & background"
        value={form.context}
        onChange={e => setForm(f => ({ ...f, context: e.target.value }))}
        placeholder="Relevant history, past conversations, current challenges, what you know about the attendees…"
        rows={3}
      />

      <Button
        size="lg"
        onClick={handleSubmit}
        loading={streaming}
        disabled={!form.meetingTitle || !form.attendees}
        icon={<Sparkles className="w-4 h-4" />}
        className="w-full"
      >
        {streaming ? 'Preparing…' : 'Generate prep brief'}
      </Button>

      <ToolOutput output={output} streaming={streaming} onSave={handleSave} saved={saved} />
    </div>
  )
}
