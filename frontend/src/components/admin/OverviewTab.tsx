import { useState, useEffect } from 'react'
import { ArrowRight } from 'lucide-react'

import type { AdminTab } from '../../types'
import StatCard from './StatCard'
import Badge from '../shared/Badge'
import Button from '../shared/Button'
import { adminApi, chatLogApi, type AdminStats, type ChatLogRecord } from '../../services/api'

const OverviewTab = ({ onNav }: { onNav: (tab: AdminTab) => void }) => {
  const [stats,       setStats]       = useState<AdminStats | null>(null)
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState<string | null>(null)
  const [recentLogs,  setRecentLogs]  = useState<ChatLogRecord[]>([])
  const [logsLoading, setLogsLoading] = useState(true)

  useEffect(() => {
    adminApi.getStats()
      .then(setStats)
      .catch(e => setError(e instanceof Error ? e.message : 'Failed to load stats'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    chatLogApi.list()
      .then(logs => setRecentLogs(logs.slice(0, 3)))
      .catch(() => {/* silently fail */})
      .finally(() => setLogsLoading(false))
  }, [])

  const healthRows = stats ? [
    { label: 'Indexed', count: stats.indexedProducts, total: stats.totalProducts, bgClass: 'bg-green-500' },
    { label: 'Pending', count: stats.pendingProducts, total: stats.totalProducts, bgClass: 'bg-amber-500' },
    { label: 'Failed',  count: stats.failedProducts,  total: stats.totalProducts, bgClass: 'bg-red-500'   },
  ] : []

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
      {/* AI System Status */}
      <div className="bg-surface-overlay border border-border-default rounded-xl px-5 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-text-dim mb-1.5">System Status</p>
            <div className="flex items-center gap-2">
              {loading && <span className="text-xs text-text-subtle">Loading…</span>}
              {error   && <Badge variant="down" />}
              {stats   && (
                <>
                  <Badge variant={stats.status} />
                  <span className="text-xs text-text-subtle">{stats.indexedPercent}% indexed</span>
                </>
              )}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onNav('embeddings')}>
            Re-index Products →
          </Button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-400">
          {error} — make sure the backend is running
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-surface-overlay border border-border-default rounded-xl px-5 py-4 animate-pulse">
              <div className="h-2 w-20 bg-surface-elevated rounded mb-3.5" />
              <div className="h-7 w-10 bg-surface-elevated rounded" />
            </div>
          ))
        ) : stats && (
          <>
            <StatCard label="Total Products"  value={stats.totalProducts} />
            <StatCard label="Indexed"         value={stats.indexedProducts} sub={`${stats.indexedPercent}% of catalog`} color="#86efac" />
            <StatCard label="Pending"         value={stats.pendingProducts} color="#fde68a" />
            <StatCard label="Failed"          value={stats.failedProducts}  color={stats.failedProducts > 0 ? '#fca5a5' : undefined} />
          </>
        )}
      </div>

      {/* Embedding health */}
      {stats && (
        <div className="bg-surface-overlay border border-border-default rounded-xl p-5">
          <h3 className="text-xs font-semibold text-text-secondary mb-3.5">Embedding Health</h3>
          <div className="flex flex-col gap-3">
            {healthRows.map(row => (
              <div key={row.label} className="flex items-center gap-3">
                <span className="text-xs text-text-muted w-14">{row.label}</span>
                <div className="flex-1 bg-surface-raised rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ease-in-out ${row.bgClass}`}
                    style={{ width: row.total > 0 ? `${(row.count / row.total) * 100}%` : '0%' }}
                  />
                </div>
                <span className="text-xs text-text-subtle w-5 text-right">{row.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent chat logs preview */}
      <div className="bg-surface-overlay border border-border-default rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-semibold text-text-secondary">Recent Queries</h3>
          <button
            onClick={() => onNav('logs')}
            className="flex items-center gap-1 text-xs text-accent-blue hover:text-accent-hover bg-transparent border-none cursor-pointer transition-colors"
          >
            View all <ArrowRight size={12} />
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {logsLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between px-2.5 py-2 bg-surface-sunken rounded-lg animate-pulse">
                <div className="h-2 w-48 bg-surface-elevated rounded" />
                <div className="h-2 w-10 bg-surface-elevated rounded" />
              </div>
            ))
          ) : recentLogs.length === 0 ? (
            <p className="text-xs text-text-subtle text-center py-2">No queries yet</p>
          ) : (
            recentLogs.map(log => (
              <div key={log.id} className="flex items-center justify-between px-2.5 py-2 bg-surface-sunken rounded-lg">
                <span className="text-xs text-text-secondary truncate">{log.userQuery}</span>
                <span className="text-2xs text-text-disabled shrink-0 ml-2">{new Date(log.createdAt).toLocaleTimeString()}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}


export default OverviewTab
