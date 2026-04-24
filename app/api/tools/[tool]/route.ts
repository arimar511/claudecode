import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { anthropic, MODEL } from '@/lib/claude/client'
import { buildToolSystemPrompt } from '@/lib/claude/buildSystemPrompt'
import { getUserProfile, getUserWorkspace } from '@/lib/supabase/queries'

export const runtime = 'nodejs'

const TOOL_PROMPTS: Record<string, (data: Record<string, string>) => string> = {
  'email-drafter': (d) => `Write a ${d.tone} email to ${d.recipient}.

Situation: ${d.context}
Goal: ${d.goal}
${d.additionalContext ? `Additional context: ${d.additionalContext}` : ''}

Write the complete email with subject line, greeting, body, and professional sign-off. No explanatory text — just the email.`,

  'meeting-prep': (d) => `Create a meeting preparation brief for: "${d.meetingTitle}"

Duration: ${d.duration} minutes
My role: ${d.myRole || 'Participant'}
Attendees:
${d.attendees}

Meeting objective: ${d.objective}
${d.context ? `Background: ${d.context}` : ''}

Provide a structured brief with: objective, key talking points, questions to ask, attendee insights, desired outcomes, and what success looks like.`,

  'follow-up-generator': (d) => `Write a follow-up ${d.conversationType === 'email-thread' ? 'email' : 'message'} after a ${d.conversationType}.

Recipient: ${d.recipient}
What happened: ${d.conversationSummary}
${d.keyPoints ? `Key points to reference: ${d.keyPoints}` : ''}
${d.nextSteps ? `Next steps / CTA: ${d.nextSteps}` : ''}
Tone: ${d.tone}

Write the complete follow-up. Subject line if email. No commentary — just the message.`,

  'proposal-writer': (d) => `Write a professional ${d.proposalStyle} proposal.

Client: ${d.clientName}
Project: ${d.projectName}
Client's problem: ${d.clientProblem}
Solution/approach: ${d.yourSolution}
Deliverables: ${d.deliverables}
Timeline: ${d.timeline}
Investment: ${d.budgetRange}

Write a complete, compelling proposal with sections: Executive Summary, The Challenge, Our Solution, Scope & Deliverables, Timeline, Investment, and Next Steps.`,

  'weekly-planner': (d) => `Create a prioritized weekly plan.

Goals for this week:
${d.weekGoals}

Tasks to complete:
${d.tasks}

Scheduled meetings/commitments:
${d.meetings}

Work style: ${d.workStyle}
Deep work hours available per day: ${d.deepWorkHours}
${d.constraints ? `Constraints: ${d.constraints}` : ''}

Create a structured day-by-day plan with time blocks, prioritized tasks, and realistic expectations. Include buffer time and energy management.`,

  'research-summarizer': (d) => `Summarize the following content in ${d.outputFormat} format.

${d.source ? `Source: ${d.source}` : ''}
${d.audience ? `Target audience: ${d.audience}` : ''}
${d.focusArea ? `Focus on: ${d.focusArea}` : ''}

Content to summarize:
---
${d.content}
---

Provide a clear, structured summary with key findings, main arguments, important data, and actionable takeaways.`,

  'content-drafter': (d) => `Write a ${d.contentType.replace(/-/g, ' ')} with a ${d.tone} tone.

Topic: ${d.topic}
Key message: ${d.keyMessage}
Target audience: ${d.audience}
${d.callToAction ? `Call to action: ${d.callToAction}` : ''}
${d.additionalContext ? `Additional context/points: ${d.additionalContext}` : ''}

Write the complete content. For LinkedIn posts, use appropriate formatting, line breaks, and hashtags. For emails, include subject line. Just the content — no meta-commentary.`,

  'decision-helper': (d) => `Help me make a ${d.decisionType} decision.

Decision: ${d.decision}
Options: ${d.options}
Pros/arguments for: ${d.pros}
Cons/concerns: ${d.cons}
Context: ${d.context}
${d.constraints ? `Constraints: ${d.constraints}` : ''}
Urgency: ${d.urgency}

Analyze this decision systematically. Give me: a clear recommendation, your reasoning, key risks to watch, and what I should do first. Be direct — don't hedge.`,
}

interface PageParams {
  params: { tool: string }
}

export async function POST(req: NextRequest, { params }: PageParams) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const toolName = params.tool
  const body = await req.json()

  const promptBuilder = TOOL_PROMPTS[toolName]
  if (!promptBuilder) {
    return new Response('Tool not found', { status: 404 })
  }

  const [userProfile, workspace] = await Promise.all([
    getUserProfile(user.id),
    getUserWorkspace(user.id),
  ])

  if (!userProfile) {
    return new Response('User not found', { status: 404 })
  }

  const systemPrompt = buildToolSystemPrompt(toolName, userProfile, workspace)
  const userPrompt = promptBuilder(body)

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const claudeStream = await anthropic.messages.stream({
          model: MODEL,
          max_tokens: 2048,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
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
