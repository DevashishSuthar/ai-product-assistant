import { useState, useEffect } from 'react'
import { LayoutDashboard, Package, Cpu, MessageSquare, Bug, Activity, Shield } from 'lucide-react'

import { adminApi, type AdminStats } from '../../services/api'
import type { AdminTab } from '../../types'
import OverviewTab from './OverviewTab'
import ProductsTab from './ProductsTab'
import EmbeddingsTab from './EmbeddingsTab'
import ChatLogsTab from './ChatLogsTab'
import DebugTab from './DebugTab'

const TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview',   label: 'AI Overview',      icon: LayoutDashboard },
  { id: 'products',   label: 'Products',          icon: Package         },
  { id: 'embeddings', label: 'Embeddings',        icon: Cpu             },
  { id: 'logs',       label: 'Chat Logs',         icon: MessageSquare   },
  { id: 'debug',      label: 'Debug / Retrieval', icon: Bug             },
]

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [statusLabel, setStatusLabel] = useState('System Healthy')

  useEffect(() => {
    adminApi.getStats()
      .then(data => {
        setStats(data)
        setStatusLabel(data.status === 'healthy' ? 'System Healthy' : 'System Degraded')
      })
      .catch(() => {
        setStatusLabel('Status unavailable')
      })
  }, [])

  return (
    <div className="flex flex-1 bg-surface-base overflow-hidden">
      {/* Sidebar */}
      <nav className="w-55 bg-surface-raised border-r border-border-subtle px-3 py-5 shrink-0 flex flex-col gap-0.5">
        <div className="px-3 pt-1 pb-4 mb-1 border-b border-border-subtle">
          <div className="flex items-center gap-2 mb-0.5">
            <Shield size={13} className="text-accent-blue" />
            <p className="text-xs font-bold text-text-secondary tracking-[-0.01em]">Admin Panel</p>
          </div>
          <p className="text-[11px] text-text-disabled mt-px pl-[21px]">ai-product-assistant</p>
        </div>

        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`flex items-center gap-2.5 w-full px-3 py-[9px] rounded-lg text-sm font-medium cursor-pointer transition-[background,color,box-shadow] duration-[0.12s] select-none ${
              activeTab === id
                ? 'bg-surface-elevated text-text-primary [box-shadow:inset_2px_0_0_#7F00FF]'
                : 'text-text-muted hover:bg-surface-hover hover:text-text-secondary'
            }`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}

        <div className="mt-auto pt-4 border-t border-border-subtle">
          <div className="px-3 py-2 rounded-lg bg-green-500/6 border border-green-500/15">
            <div className="flex items-center gap-2 mb-1">
              <Activity size={11} className="text-green-400 shrink-0" />
              <span className="text-[11px] text-green-300 font-semibold">{statusLabel}</span>
            </div>
            <p className="text-[10px] text-text-disabled">
              Last sync: {stats ? 'just now' : 'Loading...'}
            </p>
          </div>
        </div>
      </nav>

      {/* Content */}
      <div className="flex-1 overflow-hidden flex">
        {activeTab === 'overview'   && <OverviewTab onNav={setActiveTab} />}
        {activeTab === 'products'   && <ProductsTab />}
        {activeTab === 'embeddings' && <EmbeddingsTab />}
        {activeTab === 'logs'       && <ChatLogsTab />}
        {activeTab === 'debug'      && <DebugTab />}
      </div>
    </div>
  )
}

export default AdminDashboard