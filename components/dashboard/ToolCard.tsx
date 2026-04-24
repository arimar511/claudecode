'use client'

import Link from 'next/link'
import { Clock, ArrowRight, Lock } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import type { ToolDefinition } from '@/types'

interface ToolCardProps {
  tool: ToolDefinition
  canAccess?: boolean
  compact?: boolean
}

const categoryColors: Record<string, 'blue' | 'cyan' | 'green' | 'yellow'> = {
  communication: 'blue',
  planning: 'cyan',
  writing: 'green',
  analysis: 'yellow',
}

export function ToolCard({ tool, canAccess = true, compact = false }: ToolCardProps) {
  const content = (
    <div
      className={`
        tool-card group relative
        ${compact ? 'p-4' : 'p-5'}
        ${canAccess ? '' : 'opacity-60'}
      `}
    >
      {!canAccess && (
        <div className="absolute top-3 right-3">
          <Lock className="w-3.5 h-3.5 text-gray-500" />
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl" role="img" aria-label={tool.name}>
              {tool.icon}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-white group-hover:text-accent-blue-light transition-colors">
                {tool.name}
              </h3>
              <Badge variant={categoryColors[tool.category]} size="sm">
                {tool.category}
              </Badge>
            </div>
          </div>
        </div>

        {!compact && (
          <p className="text-xs text-gray-400 leading-relaxed">
            {tool.description}
          </p>
        )}

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Clock className="w-3 h-3" />
            <span>Saves ~{tool.estimatedTimeSaved}</span>
          </div>
          {canAccess && (
            <span className="text-xs text-accent-blue opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
              Launch <ArrowRight className="w-3 h-3" />
            </span>
          )}
        </div>
      </div>
    </div>
  )

  if (!canAccess) {
    return (
      <Link href="/settings#billing" className="block">
        {content}
      </Link>
    )
  }

  return (
    <Link href={`/tools/${tool.id}`} className="block">
      {content}
    </Link>
  )
}
