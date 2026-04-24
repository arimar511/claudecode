'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, Trash2, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useRouter } from 'next/navigation'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export default function AssistantPage() {
  const router = useRouter()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingText])

  const handleSend = async () => {
    if (!input.trim() || loading) return

    const userMessage = input.trim()
    const newMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, newMsg])
    setInput('')
    setLoading(true)
    setStreamingText('')

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
        }),
      })

      if (!res.body) throw new Error('No stream')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        accumulated += chunk
        setStreamingText(accumulated)
      }

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: accumulated,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, assistantMsg])
      setStreamingText('')
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Something went wrong. Please try again.',
        timestamp: new Date(),
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const extractToolLink = (content: string): string | null => {
    const match = content.match(/\[Launch: ([^\]]+)\]/)
    return match ? match[1] : null
  }

  const renderContent = (content: string) => {
    const toolLink = extractToolLink(content)
    const clean = content.replace(/\[Launch: [^\]]+\]/g, '').trim()

    return (
      <>
        <p className="whitespace-pre-wrap leading-relaxed text-sm">{clean}</p>
        {toolLink && (
          <button
            onClick={() => router.push(`/tools/${toolLink}`)}
            className="mt-3 flex items-center gap-1.5 text-sm text-accent-blue hover:text-accent-blue-light transition-colors font-medium"
          >
            <ExternalLink className="w-4 h-4" />
            Launch {toolLink.replace(/-/g, ' ')} →
          </button>
        )}
      </>
    )
  }

  const SUGGESTIONS = [
    'Help me prepare for a difficult client conversation',
    'Draft an email declining a vendor request professionally',
    'What should I prioritize this week?',
    'Help me think through a hiring decision',
  ]

  return (
    <div className="flex flex-col h-screen max-h-[calc(100vh-0px)] pb-0">
      {/* Header */}
      <div className="px-6 py-5 border-b border-white/6 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-accent-blue/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-accent-blue" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white font-display">Personal Assistant</h1>
            <p className="text-xs text-gray-500">Personalized to your role — full context, always</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full space-y-8 text-center max-w-md mx-auto">
            <div className="space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-accent-blue/15 flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7 text-accent-blue" />
              </div>
              <h2 className="text-xl font-semibold text-white font-display">How can I help?</h2>
              <p className="text-gray-400 text-sm">
                I know your role, industry, and context. Ask me anything — I'll give you a direct, relevant answer.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 w-full">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => { setInput(s); inputRef.current?.focus() }}
                  className="text-left px-4 py-3 rounded-xl bg-white/4 border border-white/8 hover:border-accent-blue/30 hover:bg-accent-blue/5 transition-all text-sm text-gray-300 hover:text-white"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex gap-3 animate-slide-up ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-xl bg-accent-blue/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-accent-blue" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-accent-blue/20 text-blue-100'
                  : 'bg-white/5 text-gray-100 border border-white/6'
              }`}
            >
              {renderContent(msg.content)}
            </div>
          </div>
        ))}

        {streamingText && (
          <div className="flex gap-3 animate-slide-up">
            <div className="w-8 h-8 rounded-xl bg-accent-blue/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-accent-blue" />
            </div>
            <div className="max-w-[80%] bg-white/5 border border-white/6 rounded-2xl px-4 py-3">
              <p className="whitespace-pre-wrap leading-relaxed text-sm text-gray-100 streaming-cursor">
                {streamingText}
              </p>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 px-6 pb-6 pt-3 border-t border-white/6">
        <div className="flex gap-3 glass-panel rounded-2xl px-4 py-3 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask your assistant anything…"
            rows={1}
            className="flex-1 bg-transparent text-sm text-white placeholder:text-gray-500 outline-none resize-none leading-relaxed max-h-32"
            style={{ height: 'auto' }}
            onInput={e => {
              const target = e.target as HTMLTextAreaElement
              target.style.height = 'auto'
              target.style.height = Math.min(target.scrollHeight, 128) + 'px'
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="p-2 rounded-xl bg-accent-blue hover:bg-accent-blue-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
        <p className="text-xs text-gray-600 text-center mt-2">
          Shift+Enter for new line · Enter to send
        </p>
      </div>
    </div>
  )
}
