'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { ToolOutput } from './ToolOutput'
import { Sparkles } from 'lucide-react'

export function WeeklyPlanner() {
  const [form, setForm] = useState({
    weekGoals: '',
    tasks: '',
    meetings: '',
    deepWorkHours: '4',
    workStyle: 'balanced',
    constraints: '',
  })
  const [output, setOutput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async () => {
    setStreaming(true)
    setOutput('')
    setSaved(false)

    const res = await fetch('/api/tools/weekly-planner', {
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
      body: JSON.stringify({ toolName: 'weekly-planner', input: form, output }),
    })
    setSaved(true)
  }

  return (
    <div className="space-y-6">
      <Textarea
        label="This week's goals (1–3 outcomes you must achieve)"
        value={form.weekGoals}
        onChange={e => setForm(f => ({ ...f, weekGoals: e.target.value }))}
        placeholder="e.g. 'Close the Acme deal', 'Ship v2 feature', 'Complete Q4 budget review'"
        rows={3}
      />

      <Textarea
        label="Tasks & to-dos"
        value={form.tasks}
        onChange={e => setForm(f => ({ ...f, tasks: e.target.value }))}
        placeholder="List everything on your plate this week — one per line or comma-separated"
        rows={5}
      />

      <Textarea
        label="Meetings & commitments"
        value={form.meetings}
        onChange={e => setForm(f => ({ ...f, meetings: e.target.value }))}
        placeholder="Scheduled meetings, calls, deadlines — include days/times if known"
        rows={3}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Select
          label="Work style preference"
          value={form.workStyle}
          onChange={e => setForm(f => ({ ...f, workStyle: e.target.value }))}
          options={[
            { value: 'balanced', label: 'Balanced (mix of tasks)' },
            { value: 'deep-work-first', label: 'Deep work mornings' },
            { value: 'meetings-morning', label: 'Meetings in morning' },
            { value: 'sprint', label: 'Sprint mode (intense)' },
            { value: 'async', label: 'Async-first' },
          ]}
        />
        <Input
          label="Available deep work hours/day"
          type="number"
          value={form.deepWorkHours}
          onChange={e => setForm(f => ({ ...f, deepWorkHours: e.target.value }))}
          placeholder="4"
          hint="Uninterrupted focused work hours"
        />
      </div>

      <Input
        label="Constraints or blockers (optional)"
        value={form.constraints}
        onChange={e => setForm(f => ({ ...f, constraints: e.target.value }))}
        placeholder="Travel, half days, dependencies on others, hard deadlines…"
      />

      <Button
        size="lg"
        onClick={handleSubmit}
        loading={streaming}
        disabled={!form.weekGoals || !form.tasks}
        icon={<Sparkles className="w-4 h-4" />}
        className="w-full"
      >
        {streaming ? 'Planning…' : 'Build my week'}
      </Button>

      <ToolOutput output={output} streaming={streaming} onSave={handleSave} saved={saved} />
    </div>
  )
}
