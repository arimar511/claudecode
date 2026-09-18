import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { anthropic, MODEL } from '@/lib/claude/client'

export const runtime = 'nodejs'

const SYSTEM = `You turn study material into flashcards.

Rules:
- Output ONLY a JSON array. No prose, no markdown fences.
- Each element: {"term": string, "definition": string}
- "term" is the prompt side (a term, question, or cue). Keep it under 100 characters.
- "definition" is the answer side. Keep it tight — one or two sentences, no filler.
- Cover the material evenly. No duplicates, no cards that answer themselves.`

interface GenerateBody {
  content?: string
  count?: number
  title?: string
}

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new NextResponse('Unauthorized', { status: 401 })

  if (!process.env.ANTHROPIC_API_KEY) {
    return new NextResponse('Card generation needs ANTHROPIC_API_KEY set.', { status: 503 })
  }

  const body = (await req.json()) as GenerateBody
  const content = (body.content ?? '').trim()
  if (content.length < 40) {
    return new NextResponse('Paste a bit more material to generate from.', { status: 400 })
  }

  const count = Math.max(3, Math.min(body.count ?? 15, 60))

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: `Create up to ${count} flashcards${body.title ? ` for a set called "${body.title}"` : ''} from this material:\n\n---\n${content.slice(0, 40000)}\n---`,
        },
        // Prefill the opening bracket so the reply is a bare JSON array.
        { role: 'assistant', content: '[' },
      ],
    })

    const block = response.content[0]
    const text = block.type === 'text' ? `[${block.text}` : '[]'
    const match = text.match(/\[[\s\S]*\]/)

    const parsed: unknown = JSON.parse(match ? match[0] : '[]')
    const cards = (Array.isArray(parsed) ? parsed : [])
      .map(entry => {
        const item = entry as Record<string, unknown>
        return { term: String(item.term ?? '').trim(), definition: String(item.definition ?? '').trim() }
      })
      .filter(card => card.term && card.definition)
      .slice(0, count)

    return NextResponse.json({ cards })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Generation failed'
    return new NextResponse(message, { status: 500 })
  }
}
