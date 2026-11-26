import { useState, useEffect } from 'react'
import { ArrowRight } from 'lucide-react'

import type { AdminTab } from '../../types'
import StatCard from './StatCard'
import Badge from '../shared/Badge'
import Button from '../shared/Button'
import { adminService } from '../../services/admin'
import { chatLogService } from '../../services/chatlog'
import { type AdminStats, type ChatLogRecord } from '../../types/api'

const OverviewTab = ({ onNav }: { onNav: (tab: AdminTab) => void }) => {
  const [stats,       setStats]       = useState<AdminStats | null>(null)
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState<string | null>(null)
  const [recentLogs,  setRecentLogs]  = useState<ChatLogRecord[]>([])
  const [logsLoading, setLogsLoading] = useState(true)

  useEffect(() => {
    adminService.getStats()
      .then(setStats)
      .catch(e => setError(e instanceof Error ? e.message : 'Failed to load stats'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    chatLogService.list()
      .then(logs => setRecentLogs(logs.slice(0, 3)))
      .catch(() => {/* silently fail */})
      .finally(() => setLogsLoading(false))
  }, [])

  const healthRows = stats ? [
    { label: 'Indexed', count: stats.indexedProducts, total: stats.totalProducts, bgClass: 'bg-stamp-green' },
    { label: 'Pending', count: stats.pendingProducts, total: stats.totalProducts, bgClass: 'bg-paper-kraft-darker' },
    { label: 'Failed', count: stats.failedProducts, total: stats.totalProducts, bgClass: 'bg-stamp-red' },
  ] : []

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
      {/* AI System Status */}
      <div className="bg-card border border-line rounded-md px-5 py-4 shadow-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-2xs text-ink-fade mb-1.5">System Status</p>
            <div className="flex items-center gap-2">
              {loading && <span className="text-xs text-ink-faint">Loading…</span>}
              {error   && <Badge variant="down" />}
              {stats   && (
                <>
                  <Badge variant={stats.status} />
                  <span className="text-xs text-ink-fade">{stats.indexedPercent}% indexed</span>
                </>
              )}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onNav('embeddings')}>
            Re-index products
          </Button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 bg-stamp-red/8 border border-stamp-red/40 rounded-md text-xs text-stamp-red">
          {error} — make sure the backend is running
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-card border border-line rounded-md px-4 py-3.5 skeleton">
              <div className="h-2 w-20 bg-paper-thermal-edge rounded-md mb-3.5" />
              <div className="h-7 w-10 bg-paper-thermal-edge rounded-md" />
            </div>
          ))
        ) : stats && (
          <>
            <StatCard label="Total Products"  value={stats.totalProducts} />
              <StatCard label="Indexed" value={stats.indexedProducts} sub={`${stats.indexedPercent}% of catalog`} color="#3F6B4A" />
              <StatCard label="Pending" value={stats.pendingProducts} color="#A9803F" />
              <StatCard label="Failed" value={stats.failedProducts} color={stats.failedProducts > 0 ? '#A23B2E' : undefined} />
          </>
        )}
      </div>

      {/* Embedding health */}
      {stats && (
        <div className="bg-card border border-line rounded-md p-5 shadow-card">
          <h3 className="text-2xs font-semibold text-ink-fade mb-3.5">Embedding Health</h3>
          <div className="flex flex-col gap-3">
            {healthRows.map(row => (
              <div key={row.label} className="flex items-center gap-3">
                <span className="text-xs text-ink-fade w-14">{row.label}</span>
                <div className="flex-1 bg-paper-thermal-edge rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ease-in-out ${row.bgClass}`}
                    style={{ width: row.total > 0 ? `${(row.count / row.total) * 100}%` : '0%' }}
                  />
                </div>
                <span className="text-xs text-ink-faint w-5 text-right">{row.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent chat logs preview */}
      <div className="bg-card border border-line rounded-md p-5 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-2xs font-semibold text-ink-fade">Recent Queries</h3>
          <button
            onClick={() => onNav('logs')}
            className="flex items-center gap-1 text-xs text-stamp-blue hover:text-ink bg-transparent border-none cursor-pointer transition-colors"
          >
            View all <ArrowRight size={12} />
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {logsLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between px-2.5 py-2 bg-paper-thermal rounded-md skeleton">
                <div className="h-2 w-48 bg-paper-thermal-edge rounded-md" />
                <div className="h-2 w-10 bg-paper-thermal-edge rounded-md" />
              </div>
            ))
          ) : recentLogs.length === 0 ? (
              <p className="text-xs text-ink-faint text-center py-2">No queries yet</p>
          ) : (
            recentLogs.map(log => (
              <div key={log.id} className="flex items-center justify-between px-2.5 py-2 bg-paper-thermal rounded-md">
                <span className="text-xs text-ink-fade truncate">{log.userQuery}</span>
                <span className="text-2xs text-ink-faint shrink-0 ml-2">{new Date(log.createdAt).toLocaleTimeString()}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}


export default OverviewTab;