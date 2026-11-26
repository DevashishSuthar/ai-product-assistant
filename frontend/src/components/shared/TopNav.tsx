import { MessageCircle, Settings2 } from 'lucide-react'

export type View = 'chat' | 'admin'

const NAV_TABS: { id: View; label: string; icon: typeof MessageCircle }[] = [
  { id: 'chat', label: 'Storefront', icon: MessageCircle },
  { id: 'admin', label: 'Back office', icon: Settings2 },
]

interface TopNavProps {
  view: View
  setView: (v: View) => void
}

const TopNav = ({ view, setView }: TopNavProps) => {
  return (
    <header className="h-14 px-4 sm:px-6 flex items-center justify-between shrink-0 z-10 border-b border-graphite bg-void">
      <div className="flex items-center gap-2.5">
        <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="8" fill="#e4f222" />
          <path d="M9 23V9l14 14V9" fill="none" stroke="#08090a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-[15px] font-semibold text-ink tracking-[-0.02em]">NexCart</span>
      </div>

      <nav aria-label="Primary" className="flex items-center gap-1 rounded-full bg-white/5 p-1">
        {NAV_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setView(id)}
            aria-current={view === id ? 'page' : undefined}
            className={`flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 text-[13px] font-medium cursor-pointer border-none ${
              view === id ? 'bg-white text-void' : 'bg-transparent text-mist hover:text-ink'
            }`}
          >
            <Icon size={13} aria-hidden="true" />
            <span className="max-[380px]:sr-only">{label}</span>
          </button>
        ))}
      </nav>

      <span className="hidden sm:inline-flex w-[88px] justify-end text-xs text-ink-faint">Demo build</span>
    </header>
  )
}

export default TopNav
