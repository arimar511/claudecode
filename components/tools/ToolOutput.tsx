'use client'

import { useState } from 'react'
import { Copy, Check, Save, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface ToolOutputProps {
  output: string
  streaming?: boolean
  onSave?: () => Promise<void>
  saved?: boolean
}

export function ToolOutput({ output, streaming, onSave, saved }: ToolOutputProps) {
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSave = async () => {
    if (!onSave) return
    setSaving(true)
    await onSave()
    setSaving(false)
  }

  if (!output && !streaming) return null

  return (
    <div className="space-y-3 animate-slide-up">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-300">Output</h3>
        <div className="flex items-center gap-2">
          {onSave && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSave}
              loading={saving}
              disabled={saved}
              icon={saved ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Save className="w-3.5 h-3.5" />}
            >
              {saved ? 'Saved' : 'Save'}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            disabled={!output}
            icon={copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
      </div>
      <div className="glass-panel rounded-xl p-5 relative min-h-32">
        {streaming && !output && (
          <div className="flex items-center gap-2 text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Generating…</span>
          </div>
        )}
        {output && (
          <div className={`prose-axis text-sm ${streaming ? 'streaming-cursor' : ''}`}>
            <pre className="whitespace-pre-wrap font-body text-sm leading-relaxed">{output}</pre>
          </div>
        )}
      </div>
    </div>
  )
}
