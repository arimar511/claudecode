import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { anthropic, MODEL } from '@/lib/claude/client'
import { TOOLS } from '@/lib/tools/definitions'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { userId, profile } = await req.json()

  const profileContext = `
Name: ${profile.name}
Job Title: ${profile.jobTitle}
Industry: ${profile.industry}
Company: ${profile.company}
Main responsibilities: ${profile.responsibilities?.join(', ') || 'Not specified'}
Biggest time drains: ${profile.timeDrains?.join(', ') || 'Not specified'}
${profile.linkedinData ? `LinkedIn headline: ${profile.linkedinData.headline || ''}
LinkedIn summary: ${(profile.linkedinData.summary || '').slice(0, 300)}
Skills: ${(profile.linkedinData.skills || []).slice(0, 10).join(', ')}` : ''}
`.trim()

  const systemPrompt = `You are an AI assistant analyzing a professional's profile to personalize their productivity tools.
Be specific, insightful, and direct. Base your analysis on their actual role and industry.`

  const userPrompt = `Analyze this professional profile and return a JSON object:

${profileContext}

Return ONLY valid JSON in this exact format:
{
  "profileSummary": "2-3 sentence personalized summary of what Axis knows about this person and how it will help them. Reference their specific role and industry. Should feel like a smart assistant that truly gets them.",
  "recommendedTools": ["tool-id-1", "tool-id-2", "tool-id-3", "tool-id-4", "tool-id-5"],
  "welcomeMessage": "One sentence personalized welcome that references their specific role and biggest opportunity"
}

Available tool IDs (pick 5-8 most relevant for their role):
${TOOLS.map(t => `- ${t.id}: ${t.name} — ${t.description}`).join('\n')}

Choose tools that will genuinely save the most time for someone in their specific role.`

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const content = response.content[0]
    if (content.type !== 'text') throw new Error('Invalid response type')

    const jsonMatch = content.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON found in response')

    const data = JSON.parse(jsonMatch[0])

    // Update user profile with LinkedIn data
    if (profile.linkedinData) {
      await supabase.from('users').update({
        linkedin_data: profile.linkedinData,
        job_title: profile.jobTitle || profile.linkedinData.headline,
        industry: profile.industry || profile.linkedinData.industry,
        company: profile.company || profile.linkedinData.company,
      }).eq('id', userId)
    }

    return NextResponse.json({
      profileSummary: data.profileSummary,
      recommendedTools: data.recommendedTools,
      welcomeMessage: data.welcomeMessage,
    })
  } catch (err) {
    console.error('LinkedIn processing error:', err)
    // Fallback
    return NextResponse.json({
      profileSummary: `Axis is set up for ${profile.name}, ${profile.jobTitle} at ${profile.company}. Your AI assistant is personalized to your role in ${profile.industry}. Launch any tool to get started — each one adapts to your specific context.`,
      recommendedTools: ['email-drafter', 'meeting-prep', 'weekly-planner', 'follow-up-generator', 'decision-helper'],
      welcomeMessage: `Welcome to Axis, ${profile.name.split(' ')[0]} — your personalized AI command center is ready.`,
    })
  }
}
