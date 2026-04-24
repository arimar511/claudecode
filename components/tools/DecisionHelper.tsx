'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { ToolOutput } from './ToolOutput'
import { Sparkles } from 'lucide-react'

export function DecisionHelper() {
  const [form, setForm] = useState({
    decision: '',
    options: '',
    pros: '',
    cons: '',
    context: '',
    constraints: '',
    decisionType: 'strategic',
    urgency: 'normal',
  })
  const [output, setOutput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async () => {
    setStreaming(true)
    setOutput('')
    setSaved(false)

    const res = await fetch('/api/tools/decision-helper', {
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
      body: JSON.stringify({ toolName: 'decision-helper', input: form, output }),
    })
    setSaved(true)
  }

  return (
    <div className="space-y-6">
      <Input
        label="What decision are you trying to make?"
        value={form.decision}
        onChange={e => setForm(f => ({ ...f, decision: e.target.value }))}
        placeholder="e.g. 'Should I hire a full-time engineer or use contractors?'"
      />

      <Textarea
        label="Options you're considering"
        value={form.options}
        onChange={e => setForm(f => ({ ...f, options: e.target.value }))}
        placeholder="List the options on the table — Option A, Option B, Option C… or describe your choices"
        rows={3}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Textarea
          label="Pros / arguments for"
          value={form.pros}
          onChange={e => setForm(f => ({ ...f, pros: e.target.value }))}
          placeholder="What's in favor? Benefits, opportunities, upsides…"
          rows={4}
        />
        <Textarea
          label="Cons / concerns"
          value={form.cons}
          onChange={e => setForm(f => ({ ...f, cons: e.target.value }))}
          placeholder="What are the risks, costs, downsides, or concerns?"
          rows={4}
        />
      </div>

      <Textarea
        label="Context & background"
        value={form.context}
        onChange={e => setForm(f => ({ ...f, context: e.target.value }))}
        placeholder="What led to this decision? What's the broader situation? Any relevant history?"
        rows={3}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Select
          label="Decision type"
          value={form.decisionType}
          onChange={e => setForm(f => ({ ...f, decisionType: e.target.value }))}
          options={[
            { value: 'strategic', label: 'Strategic' },
            { value: 'hiring', label: 'Hiring / team' },
            { value: 'financial', label: 'Financial' },
            { value: 'product', label: 'Product / tech' },
            { value: 'partnership', label: 'Partnership / vendor' },
            { value: 'personal', label: 'Personal / career' },
          ]}
        />
        <Select
          label="Urgency"
          value={form.urgency}
          onChange={e => setForm(f => ({ ...f, urgency: e.target.value }))}
          options={[
            { value: 'immediate', label: 'Decide today' },
            { value: 'normal', label: 'This week' },
            { value: 'relaxed', label: 'No rush' },
          ]}
        />
        <Input
          label="Constraints (optional)"
          value={form.constraints}
          onChange={e => setForm(f => ({ ...f, constraints: e.target.value }))}
          placeholder="Budget, team, timeline…"
        />
      </div>

      <Button
        size="lg"
        onClick={handleSubmit}
        loading={streaming}
        disabled={!form.decision || !form.options}
        icon={<Sparkles className="w-4 h-4" />}
        className="w-full"
      >
        {streaming ? 'Analyzing…' : 'Get recommendation'}
      </Button>

      <ToolOutput output={output} streaming={streaming} onSave={handleSave} saved={saved} />
    </div>
  )
}
