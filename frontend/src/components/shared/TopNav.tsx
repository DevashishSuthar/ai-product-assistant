import { MessageCircle, Settings2, Sparkles } from 'lucide-react'

export type View = 'chat' | 'admin'

const NAV_TABS: { id: View; label: string; icon: typeof MessageCircle }[] = [
  { id: 'chat',  label: 'Chat',  icon: MessageCircle },
  { id: 'admin', label: 'Admin', icon: Settings2     },
]

interface TopNavProps {
  view: View
  setView: (v: View) => void
}

const TopNav = ({ view, setView }: TopNavProps) => {
  return (
    <header className="bg-surface-raised border-b border-border-subtle px-6 h-13 flex items-center justify-between shrink-0 z-10">
      {/* Logo */}
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 bg-accent-blue rounded-[7px] flex items-center justify-center">
          <Sparkles size={14} className="text-white" />
        </div>
        <span className="text-sm font-bold text-text-primary tracking-[-0.02em]">
          product<span className="text-accent-blue-light">sense</span>
          <span className="text-text-disabled font-normal">.ai</span>
        </span>
      </div>

      {/* Nav tabs */}
      <nav className="flex items-center gap-1">
        {NAV_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setView(id)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[13px] font-medium cursor-pointer border-none transition-[background,color] duration-120 ${
              view === id ? 'bg-surface-elevated text-text-primary' : 'bg-transparent text-text-subtle hover:text-text-secondary'
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </nav>

      {/* Right side badge */}
      <div className="flex items-center gap-1.5">
        <div className="text-[11px] text-text-subtle bg-surface-overlay border border-border-default px-2.5 py-1 rounded-full">
          Demo · v0.1
        </div>
      </div>
    </header>
  )
}

export default TopNav
