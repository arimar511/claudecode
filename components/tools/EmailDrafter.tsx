'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { ToolOutput } from './ToolOutput'
import { Sparkles } from 'lucide-react'

export function EmailDrafter() {
  const [form, setForm] = useState({
    recipient: '',
    context: '',
    goal: '',
    tone: 'professional',
    additionalContext: '',
  })
  const [output, setOutput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async () => {
    setStreaming(true)
    setOutput('')
    setSaved(false)

    const res = await fetch('/api/tools/email-drafter', {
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
      body: JSON.stringify({ toolName: 'email-drafter', input: form, output }),
    })
    setSaved(true)
  }

  const isValid = form.recipient && form.context && form.goal

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Recipient"
          value={form.recipient}
          onChange={e => setForm(f => ({ ...f, recipient: e.target.value }))}
          placeholder="Client name, colleague, vendor…"
        />
        <Select
          label="Tone"
          value={form.tone}
          onChange={e => setForm(f => ({ ...f, tone: e.target.value }))}
          options={[
            { value: 'professional', label: 'Professional' },
            { value: 'friendly', label: 'Friendly & warm' },
            { value: 'formal', label: 'Formal' },
            { value: 'concise', label: 'Brief & direct' },
            { value: 'persuasive', label: 'Persuasive' },
          ]}
        />
      </div>

      <Textarea
        label="Situation / context"
        value={form.context}
        onChange={e => setForm(f => ({ ...f, context: e.target.value }))}
        placeholder="Describe the situation — who is this person, what's the background, any relevant details…"
        rows={3}
      />

      <Input
        label="What do you want to achieve?"
        value={form.goal}
        onChange={e => setForm(f => ({ ...f, goal: e.target.value }))}
        placeholder="e.g. Schedule a demo, follow up on a proposal, apologize for a delay…"
      />

      <Textarea
        label="Additional context (optional)"
        value={form.additionalContext}
        onChange={e => setForm(f => ({ ...f, additionalContext: e.target.value }))}
        placeholder="Any specific points to mention, things to avoid, or previous conversations…"
        rows={2}
      />

      <Button
        size="lg"
        onClick={handleSubmit}
        loading={streaming}
        disabled={!isValid}
        icon={<Sparkles className="w-4 h-4" />}
        className="w-full"
      >
        {streaming ? 'Writing…' : 'Draft email'}
      </Button>

      <ToolOutput
        output={output}
        streaming={streaming}
        onSave={handleSave}
        saved={saved}
      />
    </div>
  )
}
