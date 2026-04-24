'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Zap, Linkedin, User, CheckCircle2, Sparkles, ChevronRight } from 'lucide-react'

const INDUSTRIES = [
  { value: 'technology', label: 'Technology & Software' },
  { value: 'finance', label: 'Finance & Banking' },
  { value: 'healthcare', label: 'Healthcare & Life Sciences' },
  { value: 'marketing', label: 'Marketing & Advertising' },
  { value: 'consulting', label: 'Consulting & Professional Services' },
  { value: 'legal', label: 'Legal' },
  { value: 'real-estate', label: 'Real Estate' },
  { value: 'education', label: 'Education' },
  { value: 'retail', label: 'Retail & E-commerce' },
  { value: 'media', label: 'Media & Entertainment' },
  { value: 'manufacturing', label: 'Manufacturing & Industrial' },
  { value: 'other', label: 'Other' },
]

const RESPONSIBILITIES = [
  'Writing & communication', 'Client management', 'Team leadership',
  'Strategic planning', 'Sales & business development', 'Data analysis',
  'Product development', 'Financial management', 'Operations', 'Research',
  'Marketing & content', 'Legal & compliance',
]

const TIME_DRAINS = [
  'Email & inbox management', 'Writing proposals & reports', 'Meeting prep',
  'Follow-ups & outreach', 'Research & summarizing info', 'Planning & scheduling',
  'Presentations', 'Status updates', 'Administrative tasks', 'Content creation',
]

type Step = 'profile' | 'role' | 'generating' | 'welcome'

export default function OnboardingPage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState<Step>('profile')
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [aiProfile, setAiProfile] = useState('')
  const [recommendations, setRecommendations] = useState<string[]>([])

  const [form, setForm] = useState({
    name: '',
    jobTitle: '',
    industry: 'technology',
    company: '',
    companySize: '11-50',
    responsibilities: [] as string[],
    timeDrains: [] as string[],
  })

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUser(user)
      setForm(f => ({
        ...f,
        name: user.user_metadata?.full_name || user.user_metadata?.name || '',
      }))
    }
    load()
  }, [])

  const hasLinkedIn = user?.app_metadata?.provider === 'linkedin_oidc'

  const toggleMultiSelect = (arr: string[], val: string): string[] =>
    arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val]

  const handleGenerate = async () => {
    setStep('generating')
    setLoading(true)

    try {
      // Save profile to Supabase
      await supabase.from('users').upsert({
        id: user.id,
        name: form.name,
        job_title: form.jobTitle,
        industry: form.industry,
        company: form.company,
      })

      // Call LinkedIn processing / AI generation
      const res = await fetch('/api/linkedin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          profile: {
            name: form.name,
            jobTitle: form.jobTitle,
            industry: form.industry,
            company: form.company,
            responsibilities: form.responsibilities,
            timeDrains: form.timeDrains,
            linkedinData: hasLinkedIn ? user.user_metadata : null,
          },
        }),
      })

      const data = await res.json()
      setAiProfile(data.profileSummary)
      setRecommendations(data.recommendedTools)

      // Save preferences
      await supabase.from('user_preferences').upsert({
        user_id: user.id,
        tone_preference: 'professional',
        tool_usage_counts: {},
        pinned_tools: data.recommendedTools.slice(0, 3),
        ai_profile_summary: data.profileSummary,
        recommended_tools: data.recommendedTools,
      }, { onConflict: 'user_id' })

      // Mark onboarding complete
      await supabase.from('users').update({ onboarding_completed: true }).eq('id', user.id)

      setStep('welcome')
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (step === 'generating') {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-6 max-w-sm">
          <div className="w-16 h-16 bg-accent-blue/10 rounded-2xl flex items-center justify-center mx-auto animate-pulse-glow">
            <Sparkles className="w-8 h-8 text-accent-blue" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white font-display">Building your profile</h2>
            <p className="text-gray-400 text-sm">
              Axis is analyzing your background and selecting the best tools for your role…
            </p>
          </div>
          <LoadingSpinner size="md" />
        </div>
      </div>
    )
  }

  if (step === 'welcome') {
    const TOOL_NAMES: Record<string, string> = {
      'email-drafter': 'Email Drafter',
      'meeting-prep': 'Meeting Prep Brief',
      'follow-up-generator': 'Follow-Up Generator',
      'proposal-writer': 'Proposal Writer',
      'weekly-planner': 'Weekly Planner',
      'research-summarizer': 'Research Summarizer',
      'content-drafter': 'Content Drafter',
      'decision-helper': 'Decision Helper',
    }

    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-2xl w-full space-y-8 animate-slide-up">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 bg-accent-blue rounded-2xl flex items-center justify-center mx-auto shadow-glow">
              <Zap className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white font-display">
              Welcome to Axis, {form.name.split(' ')[0]}
            </h1>
            <p className="text-gray-400">Your personal AI command center is ready.</p>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent-blue" />
              <h3 className="font-semibold text-white">Your AI profile</h3>
            </div>
            <p className="text-gray-300 text-sm leading-relaxed">{aiProfile}</p>
          </div>

          {recommendations.length > 0 && (
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <h3 className="font-semibold text-white">Recommended tools for you</h3>
              <div className="grid grid-cols-2 gap-2">
                {recommendations.map(tool => (
                  <div key={tool} className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-accent-blue flex-shrink-0" />
                    <span className="text-sm text-gray-300">{TOOL_NAMES[tool] || tool}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button
            size="lg"
            className="w-full"
            onClick={() => router.push('/home')}
            icon={<ChevronRight className="w-5 h-5" />}
          >
            Enter your dashboard
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="max-w-xl w-full space-y-8 animate-slide-up">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-accent-blue rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white font-display">Axis</span>
          </div>

          {step === 'profile' && (
            <>
              <h1 className="text-3xl font-bold text-white font-display">
                {hasLinkedIn ? 'Review your profile' : 'Tell us about yourself'}
              </h1>
              <p className="text-gray-400">
                {hasLinkedIn
                  ? 'We pulled your LinkedIn data — confirm the details below'
                  : 'This helps Axis personalize your tools and assistant'
                }
              </p>
            </>
          )}

          {step === 'role' && (
            <>
              <h1 className="text-3xl font-bold text-white font-display">Your work context</h1>
              <p className="text-gray-400">Help Axis understand your day-to-day — this trains your personal assistant</p>
            </>
          )}
        </div>

        {hasLinkedIn && step === 'profile' && (
          <div className="flex items-center gap-3 bg-accent-blue/10 border border-accent-blue/20 rounded-xl px-4 py-3">
            <Linkedin className="w-5 h-5 text-accent-blue flex-shrink-0" />
            <p className="text-sm text-blue-300">LinkedIn profile connected — your tools will be personalized to your role</p>
          </div>
        )}

        {step === 'profile' && (
          <div className="space-y-4">
            <Input
              label="Full name"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Alex Johnson"
            />
            <Input
              label="Job title"
              value={form.jobTitle}
              onChange={e => setForm(f => ({ ...f, jobTitle: e.target.value }))}
              placeholder="Head of Product"
            />
            <Select
              label="Industry"
              value={form.industry}
              onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}
              options={INDUSTRIES}
            />
            <Input
              label="Company"
              value={form.company}
              onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
              placeholder="Acme Corp"
            />
            <Select
              label="Company size"
              value={form.companySize}
              onChange={e => setForm(f => ({ ...f, companySize: e.target.value }))}
              options={[
                { value: '1', label: 'Just me (freelancer/founder)' },
                { value: '2-10', label: '2–10 employees' },
                { value: '11-50', label: '11–50 employees' },
                { value: '51-200', label: '51–200 employees' },
                { value: '201-1000', label: '201–1,000 employees' },
                { value: '1000+', label: '1,000+ employees' },
              ]}
            />
            <Button
              size="lg"
              className="w-full"
              onClick={() => setStep('role')}
              disabled={!form.name || !form.jobTitle}
              icon={<ChevronRight className="w-5 h-5" />}
            >
              Continue
            </Button>
          </div>
        )}

        {step === 'role' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-300">
                Main responsibilities <span className="text-gray-500">(select all that apply)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {RESPONSIBILITIES.map(r => (
                  <button
                    key={r}
                    onClick={() => setForm(f => ({ ...f, responsibilities: toggleMultiSelect(f.responsibilities, r) }))}
                    className={`
                      px-3 py-1.5 rounded-lg text-sm font-medium border transition-all
                      ${form.responsibilities.includes(r)
                        ? 'bg-accent-blue/20 border-accent-blue/50 text-blue-300'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20 hover:text-gray-300'
                      }
                    `}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-300">
                Biggest time drains <span className="text-gray-500">(select all that apply)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {TIME_DRAINS.map(t => (
                  <button
                    key={t}
                    onClick={() => setForm(f => ({ ...f, timeDrains: toggleMultiSelect(f.timeDrains, t) }))}
                    className={`
                      px-3 py-1.5 rounded-lg text-sm font-medium border transition-all
                      ${form.timeDrains.includes(t)
                        ? 'bg-accent-cyan/20 border-accent-cyan/50 text-cyan-300'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20 hover:text-gray-300'
                      }
                    `}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => setStep('profile')}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                size="lg"
                onClick={handleGenerate}
                loading={loading}
                className="flex-2"
                icon={<Sparkles className="w-5 h-5" />}
              >
                Build my profile
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
