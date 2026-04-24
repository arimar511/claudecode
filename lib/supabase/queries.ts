import { createClient } from './server'
import type { UserProfile, UserPreferences, Workspace, WorkspaceMember, ToolOutput } from '@/types'

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('users')
    .select('*, preferences:user_preferences(*)')
    .eq('id', userId)
    .single()

  if (error || !data) return null
  return data as UserProfile
}

export async function upsertUserProfile(profile: Partial<UserProfile> & { id: string }) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('users')
    .upsert(profile, { onConflict: 'id' })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function getUserPreferences(userId: string): Promise<UserPreferences | null> {
  const supabase = createClient()
  const { data } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .single()

  return data as UserPreferences | null
}

export async function upsertUserPreferences(prefs: Partial<UserPreferences> & { user_id: string }) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('user_preferences')
    .upsert(prefs, { onConflict: 'user_id' })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function saveToolOutput(output: Omit<ToolOutput, 'id' | 'created_at'>) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('tool_outputs')
    .insert(output)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function getRecentToolOutputs(userId: string, limit = 10): Promise<ToolOutput[]> {
  const supabase = createClient()
  const { data } = await supabase
    .from('tool_outputs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  return (data as ToolOutput[]) || []
}

export async function incrementToolUsage(userId: string, toolName: string) {
  const supabase = createClient()
  const { data: existing } = await supabase
    .from('user_preferences')
    .select('tool_usage_counts')
    .eq('user_id', userId)
    .single()

  const counts = (existing?.tool_usage_counts as Record<string, number>) || {}
  counts[toolName] = (counts[toolName] || 0) + 1

  await supabase
    .from('user_preferences')
    .upsert({ user_id: userId, tool_usage_counts: counts }, { onConflict: 'user_id' })
}

export async function getWorkspace(workspaceId: string): Promise<Workspace | null> {
  const supabase = createClient()
  const { data } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', workspaceId)
    .single()

  return data as Workspace | null
}

export async function getUserWorkspace(userId: string): Promise<Workspace | null> {
  const supabase = createClient()
  const { data } = await supabase
    .from('workspace_members')
    .select('workspace_id, workspaces(*)')
    .eq('user_id', userId)
    .single()

  if (!data) return null
  return (data as any).workspaces as Workspace | null
}

export async function getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
  const supabase = createClient()
  const { data } = await supabase
    .from('workspace_members')
    .select('*, user:users(id, name, email, job_title)')
    .eq('workspace_id', workspaceId)

  return (data as WorkspaceMember[]) || []
}
