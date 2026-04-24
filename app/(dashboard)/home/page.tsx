import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ToolCard } from '@/components/dashboard/ToolCard'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { TOOLS } from '@/lib/tools/definitions'
import { getRecentToolOutputs } from '@/lib/supabase/queries'
import { Zap, TrendingUp, Clock } from 'lucide-react'
import type { UserProfile, ToolOutput } from '@/types'

function getGreeting(name: string): string {
  const hour = new Date().getHours()
  const first = name.split(' ')[0]
  if (hour < 12) return `Good morning, ${first}`
  if (hour < 17) return `Good afternoon, ${first}`
  return `Good evening, ${first}`
}

export default async function HomePage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('*, preferences:user_preferences(*)')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/login')

  const userProfile: UserProfile = {
    ...profile,
    preferences: Array.isArray(profile.preferences) ? profile.preferences[0] : profile.preferences,
  }

  const recentOutputs = await getRecentToolOutputs(user.id, 8)

  const recommendedToolIds = userProfile.preferences?.recommended_tools?.length
    ? userProfile.preferences.recommended_tools
    : TOOLS.slice(0, 6).map(t => t.id)

  const recommendedTools = recommendedToolIds
    .map(id => TOOLS.find(t => t.id === id))
    .filter(Boolean) as typeof TOOLS

  const usageCounts = userProfile.preferences?.tool_usage_counts || {}
  const totalRuns = Object.values(usageCounts).reduce((a, b) => a + (b as number), 0)

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="space-y-1 animate-fade-in">
        <h1 className="text-3xl font-bold text-white font-display">
          {getGreeting(userProfile.name || 'there')}
        </h1>
        <p className="text-gray-400">
          {userProfile.job_title && userProfile.company
            ? `${userProfile.job_title} at ${userProfile.company}`
            : userProfile.industry || 'Your AI command center is ready'}
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 animate-slide-up">
        <div className="glass-panel rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-4 h-4 text-accent-blue" />
            <span className="text-xs text-gray-500 font-medium uppercase tracking-wide">Tools Available</span>
          </div>
          <p className="text-2xl font-bold text-white font-display">{TOOLS.length}</p>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs text-gray-500 font-medium uppercase tracking-wide">Total Runs</span>
          </div>
          <p className="text-2xl font-bold text-white font-display">{totalRuns}</p>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-green-400" />
            <span className="text-xs text-gray-500 font-medium uppercase tracking-wide">Time Saved</span>
          </div>
          <p className="text-2xl font-bold text-white font-display">
            {totalRuns > 0 ? `~${totalRuns * 30}m` : '0m'}
          </p>
        </div>
      </div>

      {/* AI Profile Summary */}
      {userProfile.preferences?.ai_profile_summary && (
        <div className="glass-panel rounded-xl p-5 border-l-2 border-accent-blue animate-slide-up">
          <div className="flex items-start gap-3">
            <Zap className="w-5 h-5 text-accent-blue flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-accent-blue font-semibold uppercase tracking-wide mb-1">Your AI Profile</p>
              <p className="text-sm text-gray-300 leading-relaxed">{userProfile.preferences.ai_profile_summary}</p>
            </div>
          </div>
        </div>
      )}

      {/* Recommended Tools */}
      <div className="space-y-4 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white font-display">Recommended for you</h2>
          <a href="/tools" className="text-sm text-accent-blue hover:text-accent-blue-light transition-colors">
            View all tools →
          </a>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendedTools.map(tool => (
            <ToolCard
              key={tool.id}
              tool={tool}
              canAccess={true}
            />
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="space-y-4 animate-slide-up">
        <h2 className="text-lg font-semibold text-white font-display">Recent activity</h2>
        <RecentActivity outputs={recentOutputs} />
      </div>
    </div>
  )
}
