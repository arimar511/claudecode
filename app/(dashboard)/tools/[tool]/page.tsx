import { notFound } from 'next/navigation'
import { getToolById } from '@/lib/tools/definitions'
import { EmailDrafter } from '@/components/tools/EmailDrafter'
import { MeetingPrepBrief } from '@/components/tools/MeetingPrepBrief'
import { FollowUpGenerator } from '@/components/tools/FollowUpGenerator'
import { ProposalWriter } from '@/components/tools/ProposalWriter'
import { WeeklyPlanner } from '@/components/tools/WeeklyPlanner'
import { ResearchSummarizer } from '@/components/tools/ResearchSummarizer'
import { ContentDrafter } from '@/components/tools/ContentDrafter'
import { DecisionHelper } from '@/components/tools/DecisionHelper'
import { ArrowLeft, Clock } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'

const TOOL_COMPONENTS: Record<string, React.ComponentType> = {
  'email-drafter': EmailDrafter,
  'meeting-prep': MeetingPrepBrief,
  'follow-up-generator': FollowUpGenerator,
  'proposal-writer': ProposalWriter,
  'weekly-planner': WeeklyPlanner,
  'research-summarizer': ResearchSummarizer,
  'content-drafter': ContentDrafter,
  'decision-helper': DecisionHelper,
}

const categoryColors: Record<string, 'blue' | 'cyan' | 'green' | 'yellow'> = {
  communication: 'blue',
  planning: 'cyan',
  writing: 'green',
  analysis: 'yellow',
}

interface PageProps {
  params: { tool: string }
}

export default function ToolPage({ params }: PageProps) {
  const tool = getToolById(params.tool)
  if (!tool) notFound()

  const ToolComponent = TOOL_COMPONENTS[params.tool]
  if (!ToolComponent) notFound()

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Back nav */}
      <Link
        href="/tools"
        className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-200 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        All tools
      </Link>

      {/* Tool header */}
      <div className="glass-panel rounded-2xl p-6 space-y-3 animate-fade-in">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl" role="img" aria-label={tool.name}>
              {tool.icon}
            </span>
            <div>
              <h1 className="text-2xl font-bold text-white font-display">{tool.name}</h1>
              <Badge variant={categoryColors[tool.category]}>{tool.category}</Badge>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-gray-400">
            <Clock className="w-4 h-4" />
            <span>Saves ~{tool.estimatedTimeSaved}</span>
          </div>
        </div>
        <p className="text-gray-400 text-sm leading-relaxed">{tool.description}</p>
      </div>

      {/* Tool form */}
      <div className="glass-panel rounded-2xl p-6 animate-slide-up">
        <ToolComponent />
      </div>
    </div>
  )
}

export function generateStaticParams() {
  return [
    { tool: 'email-drafter' },
    { tool: 'meeting-prep' },
    { tool: 'follow-up-generator' },
    { tool: 'proposal-writer' },
    { tool: 'weekly-planner' },
    { tool: 'research-summarizer' },
    { tool: 'content-drafter' },
    { tool: 'decision-helper' },
  ]
}
