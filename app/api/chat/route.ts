import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { anthropic, MODEL } from '@/lib/claude/client'
import { buildSystemPrompt } from '@/lib/claude/buildSystemPrompt'
import { getUserProfile, getUserWorkspace } from '@/lib/supabase/queries'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { message, history = [] } = await req.json()

  const [userProfile, workspace] = await Promise.all([
    getUserProfile(user.id),
    getUserWorkspace(user.id),
  ])

  if (!userProfile) {
    return new Response('User not found', { status: 404 })
  }

  const systemPrompt = buildSystemPrompt(userProfile, workspace)

  const messages = [
    ...history.slice(-8).map((m: any) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content as string,
    })),
    { role: 'user' as const, content: message },
  ]

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const claudeStream = await anthropic.messages.stream({
          model: MODEL,
          max_tokens: 1024,
          system: systemPrompt,
          messages,
        })

        for await (const event of claudeStream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            controller.enqueue(new TextEncoder().encode(event.delta.text))
          }
        }
        controller.close()
      } catch (err) {
        controller.error(err)
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Transfer-Encoding': 'chunked',
    },
  })
}
