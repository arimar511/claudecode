'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { ToolOutput } from './ToolOutput'
import { Sparkles } from 'lucide-react'

export function FollowUpGenerator() {
  const [form, setForm] = useState({
    conversationType: 'meeting',
    recipient: '',
    conversationSummary: '',
    keyPoints: '',
    nextSteps: '',
    tone: 'professional',
  })
  const [output, setOutput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async () => {
    setStreaming(true)
    setOutput('')
    setSaved(false)

    const res = await fetch('/api/tools/follow-up-generator', {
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
      body: JSON.stringify({ toolName: 'follow-up-generator', input: form, output }),
    })
    setSaved(true)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Select
          label="Conversation type"
          value={form.conversationType}
          onChange={e => setForm(f => ({ ...f, conversationType: e.target.value }))}
          options={[
            { value: 'meeting', label: 'Meeting' },
            { value: 'call', label: 'Phone call' },
            { value: 'email-thread', label: 'Email thread' },
            { value: 'event', label: 'Networking event' },
            { value: 'interview', label: 'Interview' },
            { value: 'demo', label: 'Product demo' },
          ]}
        />
        <Input
          label="Recipient"
          value={form.recipient}
          onChange={e => setForm(f => ({ ...f, recipient: e.target.value }))}
          placeholder="Name and role…"
          className="md:col-span-2"
        />
      </div>

      <Textarea
        label="What happened in the conversation?"
        value={form.conversationSummary}
        onChange={e => setForm(f => ({ ...f, conversationSummary: e.target.value }))}
        placeholder="Describe what was discussed, key topics covered, any agreements or decisions made…"
        rows={4}
      />

      <Input
        label="Key points to reference"
        value={form.keyPoints}
        onChange={e => setForm(f => ({ ...f, keyPoints: e.target.value }))}
        placeholder="Specific items to mention in the follow-up (e.g. 'their expansion plans', 'budget concerns')"
      />

      <Input
        label="Next steps / call to action"
        value={form.nextSteps}
        onChange={e => setForm(f => ({ ...f, nextSteps: e.target.value }))}
        placeholder="What you want them to do next (schedule a call, send docs, review proposal…)"
      />

      <Select
        label="Tone"
        value={form.tone}
        onChange={e => setForm(f => ({ ...f, tone: e.target.value }))}
        options={[
          { value: 'professional', label: 'Professional' },
          { value: 'warm', label: 'Warm & friendly' },
          { value: 'concise', label: 'Brief & direct' },
          { value: 'formal', label: 'Formal' },
        ]}
      />

      <Button
        size="lg"
        onClick={handleSubmit}
        loading={streaming}
        disabled={!form.recipient || !form.conversationSummary}
        icon={<Sparkles className="w-4 h-4" />}
        className="w-full"
      >
        {streaming ? 'Writing…' : 'Generate follow-up'}
      </Button>

      <ToolOutput output={output} streaming={streaming} onSave={handleSave} saved={saved} />
    </div>
  )
}
