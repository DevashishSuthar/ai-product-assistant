import { useState, useEffect, Fragment } from 'react'
import { ChevronRight, MessageCircle, Loader2 } from 'lucide-react'

import { chatLogService } from '../../services/chatlog'
import { type ChatLogRecord } from '../../types/api'
import { formatDateTime, getErrorMessage, truncate } from '../../lib/utils'
import { AdminTable, Th, Tr, Td } from '../shared/AdminTable'
import Alert from '../shared/Alert'
import { LoadingState } from '../shared/States'

const PAGE_SIZE = 50

const ChatLogsTab = () => {
  const [logs,     setLogs]     = useState<ChatLogRecord[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)

  const load = (offset: number) =>
    chatLogService.list(PAGE_SIZE, offset)
      .then(page => {
        setLogs(prev => (offset === 0 ? page : [...prev, ...page]))
        setHasMore(page.length === PAGE_SIZE)
      })
      .catch(e => setError(getErrorMessage(e, 'Failed to load chat logs')))

  useEffect(() => {
    load(0).finally(() => setLoading(false))
  }, [])

  const loadMore = () => {
    setLoadingMore(true)
    load(logs.length).finally(() => setLoadingMore(false))
  }

  return (
    <div className="h-full overflow-y-auto p-6 flex flex-col gap-5">
      {/* Header */}
      <div>
        <h3 className="text-sm font-semibold text-ink">All conversations</h3>
        <p className="text-2xs text-ink-fade mt-0.5">
          {loading ? 'Loading...' : `${logs.length}${hasMore ? '+' : ''} conversations recorded`}
        </p>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading && <LoadingState label="Loading chat logs…" />}

      {/* Empty state */}
      {!loading && !error && logs.length === 0 && (
        <div className="bg-card border border-line rounded-md py-16 flex flex-col items-center justify-center gap-2 shadow-card">
          <MessageCircle size={26} className="text-ink-faint" />
          <p className="text-sm text-ink-fade">No chat logs yet.</p>
        </div>
      )}

      {/* Table */}
      {!loading && logs.length > 0 && (
        <div className="bg-paper-thermal border border-line rounded-md overflow-auto max-h-[65vh] shadow-card">
          <AdminTable>
            <thead>
              <tr className="bg-card">
                <Th className="sticky top-0 z-10 bg-card">Session</Th>
                <Th className="sticky top-0 z-10 bg-card">First message</Th>
                <Th className="sticky top-0 z-10 bg-card">Turns</Th>
                <Th className="sticky top-0 z-10 bg-card">Timestamp</Th>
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
                        {truncate(log.aiResponse, 110)}
                      </span>
                    </Td>
                    <Td className="text-ink-fade text-center">{log.messageCount}</Td>
                    <Td className="text-ink-faint whitespace-nowrap text-2xs">
                      {formatDateTime(log.createdAt)}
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

      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className="self-center px-4 py-2 text-xs font-medium text-ink bg-card border border-line rounded-md hover:bg-paper-thermal disabled:opacity-60 flex items-center gap-2"
        >
          {loadingMore && <Loader2 size={12} className="animate-spin" />}
          Load more
        </button>
      )}
    </div>
  )
}

export default ChatLogsTab;