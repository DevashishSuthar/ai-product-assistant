import { useState, useEffect, Fragment } from 'react'
import { ChevronRight, MessageCircle, Loader2 } from 'lucide-react'

import { chatLogApi, type ChatLogRecord } from '../../services/api'
import { AdminTable, Th, Tr, Td } from '../shared/AdminTable'

const preview = (text: string, max = 110): string =>
  text.length <= max ? text : text.slice(0, max).trimEnd() + '…'

const ChatLogsTab = () => {
  const [logs,     setLogs]     = useState<ChatLogRecord[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    chatLogApi.list()
      .then(setLogs)
      .catch(e => setError(e instanceof Error ? e.message : 'Failed to load chat logs'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
      {/* Header */}
      <div className="bg-surface-overlay border border-border-default rounded-xl px-5 py-4">
        <p className="text-xl font-bold text-text-primary">Chat Logs</p>
        <p className="text-sm text-text-secondary mt-0.5">
          {loading ? 'Loading…' : `${logs.length} conversations recorded`}
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-3 bg-accent-red/10 border border-accent-red/30 rounded-lg text-sm text-accent-red">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="bg-surface-overlay border border-border-default rounded-xl p-6 flex items-center justify-center gap-2 text-sm text-text-secondary">
          <Loader2 size={16} className="animate-spin text-accent-blue" />
          Loading chat logs…
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && logs.length === 0 && (
        <div className="bg-surface-overlay border border-border-default rounded-xl py-16 flex flex-col items-center justify-center gap-2">
          <MessageCircle size={28} className="text-text-faint" />
          <p className="text-sm text-text-subtle">No chat logs yet.</p>
        </div>
      )}

      {/* Table */}
      {!loading && logs.length > 0 && (
        <div className="bg-surface-overlay border border-border-default rounded-xl overflow-hidden">
          <AdminTable>
            <thead>
              <tr>
                <Th>User Query</Th>
                <Th>AI Response Preview</Th>
                <Th>Msgs</Th>
                <Th>Timestamp</Th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log: ChatLogRecord) => (
                <Fragment key={log.id}>
                  <Tr onClick={() => setExpanded(expanded === log.id ? null : log.id)}>
                    <Td className="font-medium text-text-primary max-w-50">
                      <div className="flex items-center gap-2">
                        <ChevronRight
                          size={12}
                          className={`transition-transform duration-150 shrink-0 text-text-subtle ${expanded === log.id ? 'rotate-90' : ''}`}
                        />
                        <span className="overflow-hidden text-ellipsis whitespace-nowrap">{log.userQuery}</span>
                      </div>
                    </Td>
                    <Td className="text-text-secondary max-w-70">
                      <span className="overflow-hidden text-ellipsis whitespace-nowrap block">
                        {preview(log.aiResponse)}
                      </span>
                    </Td>
                    <Td className="text-text-secondary text-center">{log.messageCount}</Td>
                    <Td className="text-text-subtle whitespace-nowrap text-xs">
                      {new Date(log.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </Td>
                  </Tr>
                  {expanded === log.id && (
                    <tr key={`${log.id}-exp`}>
                      <td colSpan={4} className="p-0 border-b border-border-default">
                        <div
                          className="px-6 py-4 bg-surface-hover border-l-2 border-accent-blue"
                        >
                          <p className="text-2xs font-semibold text-text-subtle mb-2 uppercase tracking-[0.05em]">
                            Full AI Response
                          </p>
                          <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
                            {log.aiResponse}
                          </p>
                          <div className="flex gap-2 mt-3 flex-wrap">
                            <span className="text-xs text-text-secondary bg-surface-raised border border-border-default px-2.5 py-1 rounded-md">
                              {log.messageCount} messages
                            </span>
                            <span className="text-xs text-text-secondary bg-surface-raised border border-border-default px-2.5 py-1 rounded-md">
                              Session: {log.sessionId}
                            </span>
                            <span className="text-xs text-text-subtle bg-surface-raised border border-border-default px-2.5 py-1 rounded-md font-mono">
                              {log.id}
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </AdminTable>
        </div>
      )}
    </div>
  )
}

export default ChatLogsTab