'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { ToolOutput } from './ToolOutput'
import { Sparkles } from 'lucide-react'

export function ContentDrafter() {
  const [form, setForm] = useState({
    contentType: 'linkedin-post',
    topic: '',
    keyMessage: '',
    audience: '',
    tone: 'professional',
    callToAction: '',
    additionalContext: '',
  })
  const [output, setOutput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSubmit = async () => {
    setStreaming(true)
    setOutput('')
    setSaved(false)

    const res = await fetch('/api/tools/content-drafter', {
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
      body: JSON.stringify({ toolName: 'content-drafter', input: form, output }),
    })
    setSaved(true)
  }

  const contentTypeLabels: Record<string, string> = {
    'linkedin-post': 'LinkedIn post',
    'cold-outreach': 'Cold outreach email',
    'announcement': 'Announcement',
    'newsletter': 'Newsletter section',
    'bio': 'Professional bio',
    'case-study': 'Case study snippet',
    'thought-leadership': 'Thought leadership article',
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Select
          label="Content type"
          value={form.contentType}
          onChange={e => setForm(f => ({ ...f, contentType: e.target.value }))}
          options={[
            { value: 'linkedin-post', label: 'LinkedIn post' },
            { value: 'cold-outreach', label: 'Cold outreach email' },
            { value: 'announcement', label: 'Announcement' },
            { value: 'newsletter', label: 'Newsletter section' },
            { value: 'bio', label: 'Professional bio' },
            { value: 'case-study', label: 'Case study snippet' },
            { value: 'thought-leadership', label: 'Thought leadership article' },
          ]}
        />
        <Select
          label="Tone"
          value={form.tone}
          onChange={e => setForm(f => ({ ...f, tone: e.target.value }))}
          options={[
            { value: 'professional', label: 'Professional' },
            { value: 'conversational', label: 'Conversational' },
            { value: 'authoritative', label: 'Authoritative' },
            { value: 'inspirational', label: 'Inspirational' },
            { value: 'educational', label: 'Educational' },
          ]}
        />
      </div>

      <Input
        label="Topic / subject"
        value={form.topic}
        onChange={e => setForm(f => ({ ...f, topic: e.target.value }))}
        placeholder="What is this content about?"
      />

      <Textarea
        label="Key message"
        value={form.keyMessage}
        onChange={e => setForm(f => ({ ...f, keyMessage: e.target.value }))}
        placeholder="What's the main point you want to make? What should readers take away?"
        rows={3}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Target audience"
          value={form.audience}
          onChange={e => setForm(f => ({ ...f, audience: e.target.value }))}
          placeholder="CTOs, marketing managers, startup founders…"
        />
        <Input
          label="Call to action (optional)"
          value={form.callToAction}
          onChange={e => setForm(f => ({ ...f, callToAction: e.target.value }))}
          placeholder="Reply, DM me, visit link, comment…"
        />
      </div>

      <Textarea
        label="Additional context (optional)"
        value={form.additionalContext}
        onChange={e => setForm(f => ({ ...f, additionalContext: e.target.value }))}
        placeholder="Stats, stories, examples, or specific points to include…"
        rows={2}
      />

      <Button
        size="lg"
        onClick={handleSubmit}
        loading={streaming}
        disabled={!form.topic || !form.keyMessage}
        icon={<Sparkles className="w-4 h-4" />}
        className="w-full"
      >
        {streaming ? 'Drafting…' : `Draft ${contentTypeLabels[form.contentType] || 'content'}`}
      </Button>

      <ToolOutput output={output} streaming={streaming} onSave={handleSave} saved={saved} />
    </div>
  )
}
