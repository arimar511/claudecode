import { TOOLS } from '@/lib/tools/definitions'
import { ToolCard } from '@/components/dashboard/ToolCard'
import { Wrench } from 'lucide-react'

const CATEGORIES = ['communication', 'planning', 'writing', 'analysis'] as const

export default function ToolsPage() {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-8">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <Wrench className="w-5 h-5 text-accent-blue" />
          <h1 className="text-2xl font-bold text-white font-display">AI Tool Library</h1>
        </div>
        <p className="text-gray-400 text-sm">
          {TOOLS.length} professional workflow tools — all personalized to your role
        </p>
      </div>

      {CATEGORIES.map(category => {
        const categoryTools = TOOLS.filter(t => t.category === category)
        const label = category.charAt(0).toUpperCase() + category.slice(1)

        return (
          <div key={category} className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{label}</h2>
              <div className="flex-1 h-px bg-white/6" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categoryTools.map(tool => (
                <ToolCard key={tool.id} tool={tool} canAccess={true} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
