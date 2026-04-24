import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  text?: string
  fullScreen?: boolean
}

const sizeMap = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-10 h-10',
}

export function LoadingSpinner({ size = 'md', text, fullScreen }: LoadingSpinnerProps) {
  const content = (
    <div className="flex flex-col items-center gap-3">
      <Loader2 className={`${sizeMap[size]} text-accent-blue animate-spin`} />
      {text && <p className="text-sm text-gray-400">{text}</p>}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-navy-900/80 backdrop-blur-sm z-50">
        {content}
      </div>
    )
  }

  return content
}

export function SkeletonLine({ className = '' }: { className?: string }) {
  return (
    <div
      className={`
        h-4 rounded-md bg-gradient-to-r from-navy-700 via-navy-600 to-navy-700
        bg-[length:400%_100%] animate-shimmer
        ${className}
      `}
    />
  )
}

export function SkeletonCard() {
  return (
    <div className="bg-glass border border-white/8 rounded-xl p-6 space-y-4">
      <SkeletonLine className="w-3/4" />
      <SkeletonLine className="w-full" />
      <SkeletonLine className="w-2/3" />
    </div>
  )
}
