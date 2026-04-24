interface BadgeProps {
  children: React.ReactNode
  variant?: 'blue' | 'cyan' | 'green' | 'yellow' | 'red' | 'gray'
  size?: 'sm' | 'md'
  className?: string
}

const variantClasses = {
  blue: 'bg-accent-blue/15 text-accent-blue-light border-accent-blue/20',
  cyan: 'bg-accent-cyan/15 text-accent-cyan-light border-accent-cyan/20',
  green: 'bg-green-500/15 text-green-400 border-green-500/20',
  yellow: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20',
  red: 'bg-red-500/15 text-red-400 border-red-500/20',
  gray: 'bg-white/8 text-gray-400 border-white/10',
}

const sizeClasses = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-2.5 py-1',
}

export function Badge({ children, variant = 'blue', size = 'sm', className = '' }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center font-medium rounded-full border
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${className}
      `}
    >
      {children}
    </span>
  )
}
