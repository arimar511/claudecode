import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/dashboard/Sidebar'
import { MasterChatBar } from '@/components/dashboard/MasterChatBar'
import type { UserProfile } from '@/types'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('*, preferences:user_preferences(*)')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/login')

  if (!profile.onboarding_completed) redirect('/onboarding')

  const userProfile: UserProfile = {
    ...profile,
    preferences: Array.isArray(profile.preferences) ? profile.preferences[0] : profile.preferences,
  }

  return (
    <div className="flex min-h-screen bg-navy-900">
      <Sidebar user={userProfile} />
      <main className="flex-1 overflow-auto pb-24">
        {children}
      </main>
      <MasterChatBar user={userProfile} />
    </div>
  )
}
