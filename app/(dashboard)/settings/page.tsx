'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Settings, CreditCard, User, Sparkles, CheckCircle2 } from 'lucide-react'
import { PLANS } from '@/lib/stripe/client'

export default function SettingsPage() {
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [preferences, setPreferences] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUser(user)

      const { data: p } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()
      setProfile(p)

      const { data: prefs } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single()
      setPreferences(prefs)
    }
    load()
  }, [])

  const handleSaveProfile = async () => {
    setSaving(true)
    await supabase.from('users').update({
      name: profile.name,
      job_title: profile.job_title,
      industry: profile.industry,
      company: profile.company,
    }).eq('id', user.id)

    if (preferences) {
      await supabase.from('user_preferences').upsert({
        user_id: user.id,
        tone_preference: preferences.tone_preference,
      }, { onConflict: 'user_id' })
    }

    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleUpgrade = async (plan: string) => {
    setUpgradingPlan(plan)
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })
      const { url } = await res.json()
      if (url) window.location.href = url
    } finally {
      setUpgradingPlan(null)
    }
  }

  const handleTeamsDemo = async () => {
    await fetch('/api/stripe/teams-demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user?.email, name: profile?.name }),
    })
    alert('Request sent! Our team will reach out within 24 hours.')
  }

  if (!profile) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-accent-blue border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const planOrder = { personal: 0, pro: 1, teams: 2, enterprise: 3 }
  const currentPlanRank = planOrder[profile.plan as keyof typeof planOrder] || 0

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-8">
      <div className="flex items-center gap-2.5">
        <Settings className="w-5 h-5 text-accent-blue" />
        <h1 className="text-2xl font-bold text-white font-display">Settings</h1>
      </div>

      {/* Profile section */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/6 flex items-center gap-2">
          <User className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-white">Profile</h2>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Full name"
              value={profile.name || ''}
              onChange={e => setProfile((p: any) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="Job title"
              value={profile.job_title || ''}
              onChange={e => setProfile((p: any) => ({ ...p, job_title: e.target.value }))}
            />
            <Input
              label="Company"
              value={profile.company || ''}
              onChange={e => setProfile((p: any) => ({ ...p, company: e.target.value }))}
            />
            <Select
              label="Industry"
              value={profile.industry || 'technology'}
              onChange={e => setProfile((p: any) => ({ ...p, industry: e.target.value }))}
              options={[
                { value: 'technology', label: 'Technology' },
                { value: 'finance', label: 'Finance' },
                { value: 'healthcare', label: 'Healthcare' },
                { value: 'marketing', label: 'Marketing' },
                { value: 'consulting', label: 'Consulting' },
                { value: 'legal', label: 'Legal' },
                { value: 'other', label: 'Other' },
              ]}
            />
          </div>

          {preferences && (
            <Select
              label="AI tone preference"
              value={preferences.tone_preference || 'professional'}
              onChange={e => setPreferences((p: any) => ({ ...p, tone_preference: e.target.value }))}
              options={[
                { value: 'professional', label: 'Professional' },
                { value: 'casual', label: 'Casual & conversational' },
                { value: 'formal', label: 'Formal' },
                { value: 'friendly', label: 'Friendly & warm' },
              ]}
              hint="Sets the default tone for all AI-generated content"
            />
          )}

          <Button
            onClick={handleSaveProfile}
            loading={saving}
            icon={saved ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : undefined}
          >
            {saved ? 'Saved!' : 'Save changes'}
          </Button>
        </div>
      </div>

      {/* Billing section */}
      <div id="billing" className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/6 flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-white">Plan & Billing</h2>
          <Badge variant="blue" className="ml-auto">{profile.plan}</Badge>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Personal */}
            <div className={`rounded-xl border p-5 space-y-4 ${profile.plan === 'personal' ? 'border-accent-blue/40 bg-accent-blue/5' : 'border-white/8 bg-white/2'}`}>
              <div>
                <p className="font-semibold text-white">Personal</p>
                <p className="text-2xl font-bold text-white mt-1">$19<span className="text-sm font-normal text-gray-400">/mo</span></p>
              </div>
              <ul className="space-y-1.5">
                {PLANS.personal.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-xs text-gray-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-accent-blue flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              {profile.plan === 'personal' ? (
                <Badge variant="blue">Current plan</Badge>
              ) : currentPlanRank > 0 ? (
                <Badge variant="gray">Included</Badge>
              ) : (
                <Button size="sm" variant="outline" onClick={() => handleUpgrade('personal')}>
                  Select
                </Button>
              )}
            </div>

            {/* Pro */}
            <div className={`rounded-xl border p-5 space-y-4 relative ${profile.plan === 'pro' ? 'border-accent-blue/40 bg-accent-blue/5' : 'border-white/8 bg-white/2'}`}>
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                <Badge variant="cyan">Most popular</Badge>
              </div>
              <div>
                <p className="font-semibold text-white">Pro</p>
                <p className="text-2xl font-bold text-white mt-1">$35<span className="text-sm font-normal text-gray-400">/mo</span></p>
              </div>
              <ul className="space-y-1.5">
                {PLANS.pro.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-xs text-gray-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-accent-cyan flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              {profile.plan === 'pro' ? (
                <Badge variant="cyan">Current plan</Badge>
              ) : currentPlanRank < 1 ? (
                <Button
                  size="sm"
                  onClick={() => handleUpgrade('pro')}
                  loading={upgradingPlan === 'pro'}
                >
                  Upgrade to Pro
                </Button>
              ) : (
                <Badge variant="gray">Included</Badge>
              )}
            </div>

            {/* Teams */}
            <div className={`rounded-xl border p-5 space-y-4 ${profile.plan === 'teams' ? 'border-accent-blue/40 bg-accent-blue/5' : 'border-white/8 bg-white/2'}`}>
              <div>
                <p className="font-semibold text-white">Teams</p>
                <p className="text-2xl font-bold text-white mt-1">$45<span className="text-sm font-normal text-gray-400">/user/mo</span></p>
              </div>
              <ul className="space-y-1.5">
                {PLANS.teams.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-xs text-gray-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-400 flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              {profile.plan === 'teams' ? (
                <Badge variant="green">Current plan</Badge>
              ) : (
                <Button size="sm" variant="secondary" onClick={handleTeamsDemo}>
                  Request demo
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* AI Profile section */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/6 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-white">AI Profile</h2>
        </div>
        <div className="p-6">
          <p className="text-sm text-gray-300 leading-relaxed">
            {preferences?.ai_profile_summary || 'Complete onboarding to generate your AI profile summary.'}
          </p>
          <p className="text-xs text-gray-500 mt-3">
            This summary is used to personalize every tool and assistant response to your role.
          </p>
        </div>
      </div>
    </div>
  )
}
