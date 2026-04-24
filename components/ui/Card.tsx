interface CardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
  glow?: boolean
  onClick?: () => void
}

export function Card({ children, className = '', hover, glow, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`
        bg-glass border border-white/8 rounded-xl shadow-card
        backdrop-blur-sm
        ${hover ? 'hover:border-accent-blue/30 hover:shadow-glow transition-all duration-200 cursor-pointer' : ''}
        ${glow ? 'border-accent-blue/20 shadow-glow' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  )
}

export function CardHeader({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`px-6 py-4 border-b border-white/6 ${className}`}>
      {children}
    </div>
  )
}

export function CardBody({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`px-6 py-4 ${className}`}>
      {children}
    </div>
  )
}

export function CardFooter({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`px-6 py-4 border-t border-white/6 ${className}`}>
      {children}
    </div>
  )
}
