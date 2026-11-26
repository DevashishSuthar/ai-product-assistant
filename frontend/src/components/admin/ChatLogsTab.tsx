import { useState, useEffect, Fragment } from 'react'
import { ChevronRight, MessageCircle, Loader2 } from 'lucide-react'

import { chatLogService } from '../../services/chatlog'
import { type ChatLogRecord } from '../../types/api'
import { AdminTable, Th, Tr, Td } from '../shared/AdminTable'

const preview = (text: string, max = 110): string =>
  text.length <= max ? text : text.slice(0, max).trimEnd() + '…'

const ChatLogsTab = () => {
  const [logs,     setLogs]     = useState<ChatLogRecord[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    chatLogService.list()
      .then(setLogs)
      .catch(e => setError(e instanceof Error ? e.message : 'Failed to load chat logs'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
      {/* Header */}
      <div>
        <h3 className="text-sm font-semibold text-ink">All conversations</h3>
        <p className="text-2xs text-ink-fade mt-0.5">
          {loading ? 'Loading…' : `${logs.length} conversations recorded`}
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-3 bg-stamp-red/8 border border-stamp-red/40 rounded-md text-xs text-stamp-red">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="bg-card border border-line rounded-md p-6 flex items-center justify-center gap-2 text-sm text-ink-fade shadow-card">
          <Loader2 size={16} className="animate-spin text-stamp-blue" />
          Loading chat logs…
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && logs.length === 0 && (
        <div className="bg-card border border-line rounded-md py-16 flex flex-col items-center justify-center gap-2 shadow-card">
          <MessageCircle size={26} className="text-ink-faint" />
          <p className="text-sm text-ink-fade">No chat logs yet.</p>
        </div>
      )}

      {/* Table */}
      {!loading && logs.length > 0 && (
        <div className="bg-paper-thermal border border-line rounded-md overflow-x-auto shadow-card">
          <AdminTable>
            <thead>
              <tr className="bg-card">
                <Th>Session</Th>
                <Th>First message</Th>
                <Th>Turns</Th>
                <Th>Timestamp</Th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log: ChatLogRecord) => (
                <Fragment key={log.id}>
                  <Tr onClick={() => setExpanded(expanded === log.id ? null : log.id)}>
                    <Td className="font-medium text-ink max-w-50">
                      <div className="flex items-center gap-2">
                        <ChevronRight
                          size={12}
                          className={`transition-transform duration-150 shrink-0 text-ink-faint ${expanded === log.id ? 'rotate-90' : ''}`}
                        />
                        <span className="overflow-hidden text-ellipsis whitespace-nowrap">"{log.userQuery}"</span>
                      </div>
                    </Td>
                    <Td className="text-ink-fade max-w-70">
                      <span className="overflow-hidden text-ellipsis whitespace-nowrap block">
                        {preview(log.aiResponse)}
                      </span>
                    </Td>
                    <Td className="text-ink-fade text-center">{log.messageCount}</Td>
                    <Td className="text-ink-faint whitespace-nowrap text-2xs">
                      {new Date(log.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </Td>
                  </Tr>
                  {expanded === log.id && (
                    <tr key={`${log.id}-exp`}>
                      <td colSpan={4} className="p-0 border-b border-line">
                        <div className="px-6 py-4 bg-paper-thermal-edge border-l-2 border-stamp-blue">
                          <p className="text-2xs font-semibold text-ink-fade mb-2">
                            Full AI Response
                          </p>
                          <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">
                            {log.aiResponse}
                          </p>
                          <div className="flex gap-2 mt-3 flex-wrap">
                            <span className="text-2xs text-ink-fade bg-card border border-line px-2 py-1 rounded-md">
                              {log.messageCount} messages
                            </span>
                            <span className="text-2xs text-ink-fade bg-card border border-line px-2 py-1 rounded-md">
                              Session: {log.sessionId}
                            </span>
                            <span className="text-2xs text-ink-faint bg-card border border-line px-2 py-1 rounded-md">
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

export default ChatLogsTab;