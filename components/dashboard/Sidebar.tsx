'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home, Wrench, MessageSquare, GraduationCap, Plug, Settings, Shield, Zap, LogOut, ChevronDown,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { UserProfile } from '@/types'

interface NavItem {
  href: string
  icon: React.ReactNode
  label: string
  adminOnly?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { href: '/home', icon: <Home className="w-4 h-4" />, label: 'Home' },
  { href: '/tools', icon: <Wrench className="w-4 h-4" />, label: 'My Tools' },
  { href: '/assistant', icon: <MessageSquare className="w-4 h-4" />, label: 'Assistant' },
  { href: '/study', icon: <GraduationCap className="w-4 h-4" />, label: 'Study' },
  { href: '/integrations', icon: <Plug className="w-4 h-4" />, label: 'Integrations' },
  { href: '/settings', icon: <Settings className="w-4 h-4" />, label: 'Settings' },
  { href: '/admin', icon: <Shield className="w-4 h-4" />, label: 'Admin', adminOnly: true },
]

interface SidebarProps {
  user: UserProfile
}

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const isAdmin = user.plan === 'teams' || user.plan === 'enterprise'

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const visibleItems = NAV_ITEMS.filter(item => !item.adminOnly || isAdmin)

  return (
    <aside className="w-56 flex-shrink-0 h-screen sticky top-0 flex flex-col bg-navy-900 border-r border-white/6">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-white/6">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-accent-blue rounded-lg flex items-center justify-center shadow-glow flex-shrink-0">
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-lg font-bold text-white font-display tracking-tight">Axis</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {visibleItems.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-item ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Plan badge */}
      <div className="px-3 py-2 mx-3 mb-2 rounded-lg bg-accent-blue/8 border border-accent-blue/15">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-accent-blue uppercase tracking-wide">
            {user.plan}
          </span>
          {user.plan === 'personal' && (
            <Link href="/settings#billing" className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
              Upgrade
            </Link>
          )}
        </div>
      </div>

      {/* User */}
      <div className="px-3 pb-4 border-t border-white/6 pt-3">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group">
          <div className="w-7 h-7 rounded-full bg-accent-blue/30 flex items-center justify-center text-xs font-semibold text-accent-blue-light flex-shrink-0">
            {user.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-200 truncate">{user.name}</p>
            <p className="text-xs text-gray-500 truncate">{user.job_title || user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:text-gray-300"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  )
}
