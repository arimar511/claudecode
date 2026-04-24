import { Clock, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { ToolOutput } from '@/types'

const TOOL_ICONS: Record<string, string> = {
  'email-drafter': '✉️',
  'meeting-prep': '📋',
  'follow-up-generator': '🔄',
  'proposal-writer': '📄',
  'weekly-planner': '📅',
  'research-summarizer': '🔍',
  'content-drafter': '✍️',
  'decision-helper': '⚖️',
}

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

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

interface RecentActivityProps {
  outputs: ToolOutput[]
}

export function RecentActivity({ outputs }: RecentActivityProps) {
  if (outputs.length === 0) {
    return (
      <div className="glass-panel rounded-xl p-8 text-center">
        <Clock className="w-8 h-8 text-gray-600 mx-auto mb-3" />
        <p className="text-sm text-gray-500">No activity yet — launch a tool to get started</p>
      </div>
    )
  }

  return (
    <div className="glass-panel rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-white/6 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-200">Recent activity</h3>
        <span className="text-xs text-gray-500">{outputs.length} runs</span>
      </div>
      <div className="divide-y divide-white/4">
        {outputs.slice(0, 8).map(output => (
          <Link
            key={output.id}
            href={`/tools/${output.tool_name}`}
            className="flex items-start gap-3 px-4 py-3 hover:bg-white/3 transition-colors group"
          >
            <span className="text-lg flex-shrink-0 mt-0.5">{TOOL_ICONS[output.tool_name] || '🛠️'}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-300 group-hover:text-white transition-colors">
                {TOOL_NAMES[output.tool_name] || output.tool_name}
              </p>
              <p className="text-xs text-gray-500 truncate mt-0.5">
                {output.output.slice(0, 80)}…
              </p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <span className="text-xs text-gray-600">{timeAgo(output.created_at)}</span>
              <ArrowRight className="w-3 h-3 text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
