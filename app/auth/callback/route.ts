import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/home'

  if (code) {
    const supabase = createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      const userId = data.user.id
      const email = data.user.email || ''
      const name = data.user.user_metadata?.full_name || data.user.user_metadata?.name || email.split('@')[0]
      const avatarUrl = data.user.user_metadata?.avatar_url || ''

      // Check if user exists
      const { data: existing } = await supabase
        .from('users')
        .select('id, onboarding_completed')
        .eq('id', userId)
        .single()

      if (!existing) {
        // Create user record
        await supabase.from('users').insert({
          id: userId,
          email,
          name,
          avatar_url: avatarUrl,
          plan: 'personal',
          onboarding_completed: false,
          linkedin_data: data.user.app_metadata?.provider === 'linkedin_oidc'
            ? data.user.user_metadata
            : null,
        })

        // Create default preferences
        await supabase.from('user_preferences').insert({
          user_id: userId,
          tone_preference: 'professional',
          tool_usage_counts: {},
          pinned_tools: [],
        })

        return NextResponse.redirect(`${origin}/onboarding`)
      }

      if (!existing.onboarding_completed) {
        return NextResponse.redirect(`${origin}/onboarding`)
      }

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}
