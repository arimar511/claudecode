'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { ToolOutput } from './ToolOutput'
import { Sparkles } from 'lucide-react'

export function ProposalWriter() {
  const [form, setForm] = useState({
    clientName: '',
    projectName: '',
    projectScope: '',
    deliverables: '',
    timeline: '',
    budgetRange: '',
    clientProblem: '',
    yourSolution: '',
    proposalStyle: 'consulting',
  })
  const [output, setOutput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async () => {
    setStreaming(true)
    setOutput('')
    setSaved(false)

    const res = await fetch('/api/tools/proposal-writer', {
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
      body: JSON.stringify({ toolName: 'proposal-writer', input: form, output }),
    })
    setSaved(true)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Client name / company"
          value={form.clientName}
          onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))}
          placeholder="Acme Corp"
        />
        <Input
          label="Project name"
          value={form.projectName}
          onChange={e => setForm(f => ({ ...f, projectName: e.target.value }))}
          placeholder="Brand Redesign, Website Development…"
        />
      </div>

      <Select
        label="Proposal style"
        value={form.proposalStyle}
        onChange={e => setForm(f => ({ ...f, proposalStyle: e.target.value }))}
        options={[
          { value: 'consulting', label: 'Consulting / services' },
          { value: 'agency', label: 'Agency / creative' },
          { value: 'software', label: 'Software / tech' },
          { value: 'freelance', label: 'Freelance' },
          { value: 'partnership', label: 'Partnership / JV' },
        ]}
      />

      <Textarea
        label="Client's problem / pain points"
        value={form.clientProblem}
        onChange={e => setForm(f => ({ ...f, clientProblem: e.target.value }))}
        placeholder="What challenges is the client facing? What are they trying to solve?"
        rows={3}
      />

      <Textarea
        label="Your solution / approach"
        value={form.yourSolution}
        onChange={e => setForm(f => ({ ...f, yourSolution: e.target.value }))}
        placeholder="How will you solve it? Your methodology, unique approach, or capabilities…"
        rows={3}
      />

      <Textarea
        label="Project scope & deliverables"
        value={form.deliverables}
        onChange={e => setForm(f => ({ ...f, deliverables: e.target.value }))}
        placeholder="List what's included — e.g. '5 page website, 3 rounds of revisions, SEO setup, 1 month support'"
        rows={3}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Timeline"
          value={form.timeline}
          onChange={e => setForm(f => ({ ...f, timeline: e.target.value }))}
          placeholder="6 weeks, 3 months…"
        />
        <Input
          label="Budget range"
          value={form.budgetRange}
          onChange={e => setForm(f => ({ ...f, budgetRange: e.target.value }))}
          placeholder="$15,000–$25,000, $5K/month…"
        />
      </div>

      <Button
        size="lg"
        onClick={handleSubmit}
        loading={streaming}
        disabled={!form.clientName || !form.deliverables}
        icon={<Sparkles className="w-4 h-4" />}
        className="w-full"
      >
        {streaming ? 'Writing proposal…' : 'Generate proposal'}
      </Button>

      <ToolOutput output={output} streaming={streaming} onSave={handleSave} saved={saved} />
    </div>
  )
}
