'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, X, ChevronDown, ExternalLink } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { UserProfile } from '@/types'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface MasterChatBarProps {
  user: UserProfile
}

export function MasterChatBar({ user }: MasterChatBarProps) {
  const router = useRouter()
  const [isExpanded, setIsExpanded] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isExpanded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      inputRef.current?.focus()
    }
  }, [messages, isExpanded])

  const handleSend = async () => {
    if (!input.trim() || loading) return

    const userMessage = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setLoading(true)
    setStreamingText('')
    setIsExpanded(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          history: messages.slice(-8),
        }),
      })

      if (!res.body) throw new Error('No response body')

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

      setMessages(prev => [...prev, { role: 'assistant', content: accumulated }])
      setStreamingText('')
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Something went wrong. Please try again.' }])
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

  const renderMessage = (msg: Message) => {
    const toolLink = msg.role === 'assistant' ? extractToolLink(msg.content) : null
    const cleanContent = msg.content.replace(/\[Launch: [^\]]+\]/g, '').trim()

    return (
      <div className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
        {msg.role === 'assistant' && (
          <div className="w-6 h-6 rounded-md bg-accent-blue/20 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Sparkles className="w-3 h-3 text-accent-blue" />
          </div>
        )}
        <div
          className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
            msg.role === 'user'
              ? 'bg-accent-blue/20 text-blue-100 ml-auto'
              : 'bg-white/6 text-gray-200'
          }`}
        >
          <p className="whitespace-pre-wrap leading-relaxed">{cleanContent}</p>
          {toolLink && (
            <button
              onClick={() => router.push(`/tools/${toolLink}`)}
              className="mt-2 flex items-center gap-1.5 text-xs text-accent-blue hover:text-accent-blue-light transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              Launch {toolLink.replace(/-/g, ' ')}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="fixed bottom-0 left-56 right-0 z-40">
      <div className="mx-4 mb-4">
        <div className="glass-panel rounded-2xl border border-white/10 shadow-card overflow-hidden">
          {/* Expanded messages area */}
          {isExpanded && (
            <div className="max-h-72 overflow-y-auto px-4 py-3 space-y-3 border-b border-white/6">
              {messages.length === 0 && (
                <div className="text-center py-4">
                  <p className="text-xs text-gray-500">Ask anything — Axis knows your role and context</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i}>{renderMessage(msg)}</div>
              ))}
              {streamingText && (
                <div className="flex gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-accent-blue/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Sparkles className="w-3 h-3 text-accent-blue" />
                  </div>
                  <div className="max-w-[85%] bg-white/6 rounded-xl px-3 py-2 text-sm text-gray-200">
                    <p className="whitespace-pre-wrap leading-relaxed streaming-cursor">{streamingText}</p>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Input bar */}
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="w-6 h-6 rounded-md bg-accent-blue/20 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-3 h-3 text-accent-blue" />
            </div>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsExpanded(true)}
              placeholder={`Ask Axis anything, ${user.name?.split(' ')[0] || 'you'}…`}
              className="flex-1 bg-transparent text-sm text-white placeholder:text-gray-500 outline-none"
            />
            <div className="flex items-center gap-1">
              {isExpanded && (
                <button
                  onClick={() => setIsExpanded(false)}
                  className="p-1.5 rounded-lg hover:bg-white/8 text-gray-500 hover:text-gray-300 transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
              {messages.length > 0 && (
                <button
                  onClick={() => {
                    setMessages([])
                    setStreamingText('')
                    setIsExpanded(false)
                  }}
                  className="p-1.5 rounded-lg hover:bg-white/8 text-gray-500 hover:text-gray-300 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={handleSend}
                disabled={!input.trim() || loading}
                className="p-1.5 rounded-lg bg-accent-blue hover:bg-accent-blue-light disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
