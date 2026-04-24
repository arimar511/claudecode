export type Plan = 'personal' | 'pro' | 'teams' | 'enterprise'

export interface LinkedInData {
  name?: string
  headline?: string
  industry?: string
  company?: string
  summary?: string
  skills?: string[]
  positions?: Array<{
    title: string
    company: string
    startDate?: string
    endDate?: string
  }>
  education?: Array<{
    school: string
    degree?: string
    field?: string
  }>
}

export interface UserProfile {
  id: string
  name: string
  email: string
  avatar_url?: string
  job_title?: string
  industry?: string
  company?: string
  plan: Plan
  linkedin_data?: LinkedInData
  onboarding_completed: boolean
  created_at: string
  preferences?: UserPreferences
}

export interface UserPreferences {
  user_id: string
  tone_preference: 'professional' | 'casual' | 'formal' | 'friendly'
  tool_usage_counts: Record<string, number>
  pinned_tools: string[]
  ai_profile_summary?: string
  recommended_tools?: string[]
}

export interface Conversation {
  id: string
  user_id: string
  messages: Message[]
  created_at: string
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  tool_suggestion?: string
}

export interface ToolOutput {
  id: string
  user_id: string
  tool_name: string
  input: Record<string, string>
  output: string
  created_at: string
}

export interface Workspace {
  id: string
  name: string
  plan: Plan
  company_context: string
  brand_voice: string
  admin_user_id: string
  created_at: string
}

export interface WorkspaceMember {
  workspace_id: string
  user_id: string
  role: 'admin' | 'member'
  joined_at: string
}

export type ToolName =
  | 'email-drafter'
  | 'meeting-prep'
  | 'follow-up-generator'
  | 'proposal-writer'
  | 'weekly-planner'
  | 'research-summarizer'
  | 'content-drafter'
  | 'decision-helper'

export interface ToolDefinition {
  id: ToolName
  name: string
  description: string
  estimatedTimeSaved: string
  icon: string
  requiredPlan: Plan
  category: 'communication' | 'planning' | 'writing' | 'analysis'
}

export interface StreamingChunk {
  type: 'text' | 'error' | 'done'
  content: string
}
