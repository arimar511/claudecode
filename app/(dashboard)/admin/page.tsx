'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Shield, Users, BarChart2, Settings2, Send, CheckCircle2 } from 'lucide-react'
import { redirect } from 'next/navigation'

export default function AdminPage() {
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [workspace, setWorkspace] = useState<any>(null)
  const [members, setMembers] = useState<any[]>([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [activeTab, setActiveTab] = useState<'context' | 'members' | 'stats'>('context')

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

      if (!p || (p.plan !== 'teams' && p.plan !== 'enterprise')) return

      const { data: wm } = await supabase
        .from('workspace_members')
        .select('workspace_id, workspaces(*)')
        .eq('user_id', user.id)
        .single()

      if (wm) {
        const ws = (wm as any).workspaces
        setWorkspace(ws)

        const { data: m } = await supabase
          .from('workspace_members')
          .select('*, users(id, name, email, job_title)')
          .eq('workspace_id', ws.id)

        setMembers(m || [])
      }
    }
    load()
  }, [])

  const handleSaveWorkspace = async () => {
    if (!workspace) return
    setSaving(true)
    await supabase.from('workspaces').update({
      company_context: workspace.company_context,
      brand_voice: workspace.brand_voice,
    }).eq('id', workspace.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleInvite = async () => {
    if (!inviteEmail || !workspace) return
    setInviting(true)
    await fetch('/api/workspace/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inviteEmail, workspaceId: workspace.id }),
    })
    setInviteEmail('')
    setInviting(false)
    alert(`Invite sent to ${inviteEmail}`)
  }

  if (!profile) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-accent-blue border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (profile.plan !== 'teams' && profile.plan !== 'enterprise') {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <Shield className="w-12 h-12 text-gray-600 mx-auto" />
          <h2 className="text-xl font-semibold text-white font-display">Teams plan required</h2>
          <p className="text-gray-400 text-sm">
            The admin panel is available on Teams and Enterprise plans. Upgrade to unlock shared workspace context, member management, and usage analytics.
          </p>
          <Button onClick={() => window.location.href = '/settings#billing'}>
            View plans
          </Button>
        </div>
      </div>
    )
  }

  const usageCounts = members.reduce((acc: Record<string, number>, m) => {
    const count = (m.users as any)?.tool_usage_counts || {}
    Object.entries(count).forEach(([tool, n]) => {
      acc[tool] = (acc[tool] || 0) + (n as number)
    })
    return acc
  }, {})

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-2.5">
        <Shield className="w-5 h-5 text-accent-blue" />
        <h1 className="text-2xl font-bold text-white font-display">Admin Panel</h1>
        <Badge variant="blue">{profile.plan}</Badge>
      </div>

      {workspace && (
        <div className="glass-panel rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-blue/20 flex items-center justify-center text-lg">
            🏢
          </div>
          <div>
            <p className="font-semibold text-white">{workspace.name}</p>
            <p className="text-xs text-gray-400">{members.length} members · Teams workspace</p>
          </div>
        </div>
      )}

      {/* Tab nav */}
      <div className="flex gap-1 bg-navy-800 rounded-xl p-1 w-fit">
        {[
          { id: 'context', label: 'Workspace Context', icon: Settings2 },
          { id: 'members', label: 'Members', icon: Users },
          { id: 'stats', label: 'Usage', icon: BarChart2 },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
              ${activeTab === tab.id
                ? 'bg-accent-blue text-white shadow-glow'
                : 'text-gray-400 hover:text-gray-200'
              }
            `}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'context' && workspace && (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/6">
            <h2 className="font-semibold text-white">Workspace Context</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              This context is injected into every team member's AI system prompt
            </p>
          </div>
          <div className="p-6 space-y-4">
            <Textarea
              label="Company description"
              value={workspace.company_context || ''}
              onChange={e => setWorkspace((w: any) => ({ ...w, company_context: e.target.value }))}
              placeholder="Describe your company — what you do, your target market, key differentiators, current stage, strategic priorities…"
              rows={5}
              hint="This helps every team member's AI understand the full company context"
            />
            <Textarea
              label="Brand voice & communication guidelines"
              value={workspace.brand_voice || ''}
              onChange={e => setWorkspace((w: any) => ({ ...w, brand_voice: e.target.value }))}
              placeholder="Describe your brand voice — e.g. 'Professional but approachable, avoid jargon, use active voice, Oxford comma, never use all-caps…'"
              rows={4}
              hint="Applied to all emails, proposals, and content generated by team members"
            />
            <Button
              onClick={handleSaveWorkspace}
              loading={saving}
              icon={saved ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : undefined}
            >
              {saved ? 'Saved!' : 'Save workspace context'}
            </Button>
          </div>
        </div>
      )}

      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/6">
              <h2 className="font-semibold text-white">Invite member</h2>
            </div>
            <div className="p-6 flex gap-3">
              <Input
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                placeholder="colleague@company.com"
                type="email"
                className="flex-1"
              />
              <Button
                onClick={handleInvite}
                loading={inviting}
                icon={<Send className="w-4 h-4" />}
              >
                Send invite
              </Button>
            </div>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/6 flex items-center justify-between">
              <h2 className="font-semibold text-white">Team members</h2>
              <span className="text-sm text-gray-400">{members.length} members</span>
            </div>
            <div className="divide-y divide-white/4">
              {members.map((member, i) => {
                const u = (member as any).users
                return (
                  <div key={i} className="flex items-center gap-3 px-6 py-4">
                    <div className="w-8 h-8 rounded-full bg-accent-blue/20 flex items-center justify-center text-sm font-semibold text-accent-blue flex-shrink-0">
                      {u?.name?.charAt(0) || '?'}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">{u?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{u?.email || ''} · {u?.job_title || ''}</p>
                    </div>
                    <Badge variant={member.role === 'admin' ? 'blue' : 'gray'}>
                      {member.role}
                    </Badge>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/6">
            <h2 className="font-semibold text-white">Team Usage</h2>
          </div>
          <div className="p-6">
            {Object.keys(usageCounts).length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">
                No usage data yet — team members need to run tools first
              </p>
            ) : (
              <div className="space-y-3">
                {Object.entries(usageCounts)
                  .sort(([, a], [, b]) => b - a)
                  .map(([tool, count]) => (
                    <div key={tool} className="flex items-center gap-3">
                      <p className="text-sm text-gray-300 flex-1 capitalize">
                        {tool.replace(/-/g, ' ')}
                      </p>
                      <div className="flex-1 bg-white/5 rounded-full h-2 max-w-32">
                        <div
                          className="bg-accent-blue rounded-full h-2"
                          style={{ width: `${Math.min(100, (count / Math.max(...Object.values(usageCounts))) * 100)}%` }}
                        />
                      </div>
                      <span className="text-sm font-mono text-accent-blue w-8 text-right">{count}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
