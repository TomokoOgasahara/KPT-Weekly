'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Pencil, Sparkles, CheckSquare, BarChart2 } from 'lucide-react'

const navItems = [
  { href: '/', label: 'ダッシュボード', icon: LayoutDashboard },
  { href: '/kpt', label: 'KPT入力', icon: Pencil },
  { href: '/ai', label: 'AIフィードバック', icon: Sparkles },
  { href: '/tasks', label: 'タスク管理', icon: CheckSquare },
  { href: '/review', label: '週末レビュー', icon: BarChart2 },
]

export default function Sidebar() {
  const pathname = usePathname()
  return (
    <nav className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-dot" />
        KPT Weekly
      </div>
      <div className="sidebar-section">メニュー</div>
      {navItems.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={`nav-item ${pathname === href ? 'active' : ''}`}
        >
          <Icon size={16} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  )
}
