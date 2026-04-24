import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Plug, Lock, CheckCircle2, ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

const INTEGRATIONS = [
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Draft and send emails directly from Axis tools. Auto-populate recipients and send with one click.',
    icon: '📧',
    status: 'available',
    requiredPlan: 'pro',
    category: 'Email',
  },
  {
    id: 'google-calendar',
    name: 'Google Calendar',
    description: 'Pull upcoming meetings into your prep brief automatically. See your week in the planner.',
    icon: '📅',
    status: 'available',
    requiredPlan: 'pro',
    category: 'Calendar',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    description: 'Profile connected — your AI assistant uses your LinkedIn background for personalization.',
    icon: '💼',
    status: 'connected',
    requiredPlan: 'personal',
    category: 'Profile',
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Send Axis outputs directly to Slack channels or DMs. Surface assistant responses in your workspace.',
    icon: '💬',
    status: 'coming-soon',
    requiredPlan: 'pro',
    category: 'Communication',
  },
  {
    id: 'notion',
    name: 'Notion',
    description: 'Save any Axis output directly to a Notion database or page. Build your knowledge base automatically.',
    icon: '📓',
    status: 'coming-soon',
    requiredPlan: 'pro',
    category: 'Productivity',
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    description: 'Pull CRM context into proposals and emails. Auto-log AI interactions as CRM activities.',
    icon: '🔶',
    status: 'coming-soon',
    requiredPlan: 'teams',
    category: 'CRM',
  },
]

export default async function IntegrationsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('plan')
    .eq('id', user.id)
    .single()

  const userPlan = profile?.plan || 'personal'
  const planOrder = { personal: 0, pro: 1, teams: 2, enterprise: 3 }

  const canAccess = (requiredPlan: string) =>
    (planOrder[userPlan as keyof typeof planOrder] || 0) >=
    (planOrder[requiredPlan as keyof typeof planOrder] || 0)

  const categories = [...new Set(INTEGRATIONS.map(i => i.category))]

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <Plug className="w-5 h-5 text-accent-blue" />
          <h1 className="text-2xl font-bold text-white font-display">Integrations</h1>
        </div>
        <p className="text-gray-400 text-sm">Connect your tools to unlock the full power of Axis</p>
      </div>

      {userPlan === 'personal' && (
        <div className="glass-panel rounded-xl p-5 border border-accent-blue/20 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-accent-blue/15 flex items-center justify-center flex-shrink-0">
            <Lock className="w-5 h-5 text-accent-blue" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-white mb-1">Upgrade to Pro to unlock integrations</p>
            <p className="text-sm text-gray-400">Gmail, Google Calendar, and more — available on Pro at $35/month</p>
          </div>
          <Link href="/settings#billing">
            <Button size="sm">Upgrade to Pro</Button>
          </Link>
        </div>
      )}

      {categories.map(category => (
        <div key={category} className="space-y-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{category}</h2>
            <div className="flex-1 h-px bg-white/6" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {INTEGRATIONS.filter(i => i.category === category).map(integration => {
              const accessible = canAccess(integration.requiredPlan)
              const isConnected = integration.status === 'connected'
              const isComingSoon = integration.status === 'coming-soon'

              return (
                <div
                  key={integration.id}
                  className={`glass-panel rounded-xl p-5 space-y-3 ${!accessible ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{integration.icon}</span>
                      <div>
                        <p className="font-semibold text-white text-sm">{integration.name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {isConnected && (
                            <Badge variant="green" size="sm">Connected</Badge>
                          )}
                          {isComingSoon && (
                            <Badge variant="gray" size="sm">Coming soon</Badge>
                          )}
                          {integration.requiredPlan !== 'personal' && (
                            <Badge variant="blue" size="sm">{integration.requiredPlan}</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">{integration.description}</p>
                  {accessible && !isComingSoon && !isConnected && (
                    <Button size="sm" variant="secondary" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                      Connect
                    </Button>
                  )}
                  {isConnected && (
                    <div className="flex items-center gap-1.5 text-xs text-green-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Active
                    </div>
                  )}
                  {!accessible && (
                    <Link href="/settings#billing">
                      <Button size="sm" variant="outline" icon={<Lock className="w-3.5 h-3.5" />}>
                        Upgrade to {integration.requiredPlan}
                      </Button>
                    </Link>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
