import type { ToolDefinition } from '@/types'

export const TOOLS: ToolDefinition[] = [
  {
    id: 'email-drafter',
    name: 'Email Drafter',
    description: 'Describe a situation and get a polished, professional email written in your tone',
    estimatedTimeSaved: '20 min',
    icon: '✉️',
    requiredPlan: 'personal',
    category: 'communication',
  },
  {
    id: 'meeting-prep',
    name: 'Meeting Prep Brief',
    description: 'Paste meeting details and get a complete prep brief with agenda and talking points',
    estimatedTimeSaved: '30 min',
    icon: '📋',
    requiredPlan: 'personal',
    category: 'planning',
  },
  {
    id: 'follow-up-generator',
    name: 'Follow-Up Generator',
    description: 'Describe a conversation and get a perfect follow-up email or message',
    estimatedTimeSaved: '15 min',
    icon: '🔄',
    requiredPlan: 'personal',
    category: 'communication',
  },
  {
    id: 'proposal-writer',
    name: 'Proposal Writer',
    description: 'Fill in client and project details to get a complete proposal draft',
    estimatedTimeSaved: '2 hours',
    icon: '📄',
    requiredPlan: 'personal',
    category: 'writing',
  },
  {
    id: 'weekly-planner',
    name: 'Weekly Planner',
    description: 'Input your goals and tasks to get an AI-prioritized weekly plan',
    estimatedTimeSaved: '45 min',
    icon: '📅',
    requiredPlan: 'personal',
    category: 'planning',
  },
  {
    id: 'research-summarizer',
    name: 'Research Summarizer',
    description: 'Paste any text or content and get an executive summary with key takeaways',
    estimatedTimeSaved: '1 hour',
    icon: '🔍',
    requiredPlan: 'personal',
    category: 'analysis',
  },
  {
    id: 'content-drafter',
    name: 'Content Drafter',
    description: 'Create LinkedIn posts, cold outreach, or announcements with guided fields',
    estimatedTimeSaved: '40 min',
    icon: '✍️',
    requiredPlan: 'personal',
    category: 'writing',
  },
  {
    id: 'decision-helper',
    name: 'Decision Helper',
    description: 'Describe a decision with context and get a clear AI recommendation with reasoning',
    estimatedTimeSaved: '1 hour',
    icon: '⚖️',
    requiredPlan: 'personal',
    category: 'analysis',
  },
]

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find(t => t.id === id)
}

export function getToolsByCategory(category: ToolDefinition['category']): ToolDefinition[] {
  return TOOLS.filter(t => t.category === category)
}
