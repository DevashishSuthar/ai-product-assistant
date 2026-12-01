import { useState, useEffect } from 'react'
import { LayoutDashboard, Package, Database, MessageSquare, Zap, Activity, FileText } from 'lucide-react'

import { adminService } from '../../services/admin'
import type { AdminTab, AdminStats } from '../../types'
import OverviewTab from './OverviewTab'
import ProductsTab from './ProductsTab'
import PoliciesTab from './PoliciesTab'
import EmbeddingsTab from './EmbeddingsTab'
import ChatLogsTab from './ChatLogsTab'
import DebugTab from './DebugTab'

const TABS: { id: AdminTab; label: string; description: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard', description: 'System overview and metrics', icon: LayoutDashboard },
  { id: 'products', label: 'Products', description: 'Manage product catalog', icon: Package },
  { id: 'policies', label: 'Policies', description: 'Store policies the assistant can quote', icon: FileText },
  { id: 'embeddings', label: 'AI Index', description: 'Vector embeddings status', icon: Database },
  { id: 'logs', label: 'Chat logs', description: 'User conversations', icon: MessageSquare },
  { id: 'debug', label: 'System Health', description: 'Retrieval & debugging', icon: Zap },
]

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [statusLabel, setStatusLabel] = useState('Checking...')

  useEffect(() => {
    adminService.getStats()
      .then(data => {
        setStats(data)
        setStatusLabel(data.status === 'healthy' ? 'All Systems Operational' : 'Degraded Performance')
      })
      .catch(() => {
        setStatusLabel('Status Unavailable')
      })
  }, [])

  const currentTab = TABS.find(t => t.id === activeTab)

  const healthy = stats?.status === 'healthy'

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0 bg-void overflow-hidden">
      <nav
        aria-label="Back office"
        className="md:w-56 shrink-0 md:border-r border-b md:border-b-0 border-graphite px-3 py-2 md:py-4 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible [scrollbar-width:none]"
      >
        <div className="hidden md:block px-2 pb-3 mb-1">
          <p className="text-sm font-semibold text-ink">Back office</p>
          <p className="text-xs text-ink-fade mt-0.5">Catalog, index and logs</p>
        </div>

        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-current={activeTab === id ? 'page' : undefined}
            className={`flex items-center gap-2.5 shrink-0 md:w-full px-3 py-2 rounded-md text-left cursor-pointer border-none whitespace-nowrap ${activeTab === id ? 'bg-white/10 text-ink' : 'bg-transparent text-ink-fade hover:bg-white/5 hover:text-mist'
            }`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={14} className="shrink-0" aria-hidden="true" />
            <span className="text-[13px] font-medium">{label}</span>
          </button>
        ))}

        <div className="hidden md:block mt-auto pt-4">
          <div className="px-3 py-2.5 rounded-lg bg-carbon shadow-card">
            <div className="flex items-center gap-2 mb-1">
              <Activity size={12} className={healthy ? 'text-stamp-green' : 'text-paper-kraft-darker'} aria-hidden="true" />
              <span className={`text-xs font-medium ${healthy ? 'text-stamp-green' : 'text-paper-kraft-darker'}`}>
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-ink-faint">Updated: {stats ? 'just now' : 'loading…'}</p>
          </div>
        </div>
      </nav>

      <div className="flex-1 min-w-0 min-h-0 overflow-hidden flex flex-col">
        <div className="px-4 sm:px-6 py-4 border-b border-graphite">
          <h2 className="text-base font-semibold text-ink tracking-[-0.02em]">{currentTab?.label}</h2>
          <p className="text-xs text-ink-fade mt-0.5">{currentTab?.description}</p>
        </div>

        <div className="flex-1 overflow-hidden">
          {activeTab === 'overview' && <OverviewTab onNav={setActiveTab} />}
          {activeTab === 'products' && <ProductsTab />}
          {activeTab === 'policies' && <PoliciesTab />}
          {activeTab === 'embeddings' && <EmbeddingsTab />}
          {activeTab === 'logs' && <ChatLogsTab />}
          {activeTab === 'debug' && <DebugTab />}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard;