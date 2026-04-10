import { useState, useEffect } from 'react'
import { RefreshCw, CheckCircle, Loader2 } from 'lucide-react'

import Badge from '../shared/Badge'
import { adminApi, type EmbeddingRecord } from '../../services/api'
import { AdminTable, Th, Tr, Td } from '../shared/AdminTable'

const EmbeddingsTab = () => {
  const [records, setRecords]       = useState<EmbeddingRecord[]>([])
  const [loading, setLoading]       = useState(true)
  const [error,   setError]         = useState<string | null>(null)
  const [reindexing, setReindexing] = useState(false)
  const [reindexDone, setReindexDone] = useState(false)

  const load = async () => {
    try {
      setLoading(true)
      setError(null)
      setRecords(await adminApi.getEmbeddings())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load embeddings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleReindex = async () => {
    setReindexing(true)
    setReindexDone(false)
    try {
      await adminApi.reindex()
      setReindexDone(true)
      await load()
      setTimeout(() => setReindexDone(false), 3000)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Reindex failed')
    } finally {
      setReindexing(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
      {/* Action bar */}
      <div className="flex items-center justify-between bg-surface-overlay border border-border-default rounded-xl px-4.5 py-3.5">
        <div>
          <p className="text-sm font-semibold text-text-bright">Embedding Management</p>
          <p className="text-xs text-text-subtle mt-0.5">Manage vector embeddings for product catalog indexing</p>
        </div>
        <button
          onClick={handleReindex}
          disabled={reindexing}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 border cursor-pointer transition-colors disabled:opacity-50 ${
            reindexDone
              ? 'bg-green-500/10 border-green-500/25 text-green-300'
              : 'bg-accent-blue-subtle border-accent-border text-accent-blue-light'
          } ${reindexing ? 'cursor-wait' : ''}`}
        >
          {reindexing
            ? <Loader2 size={13} className="animate-spin" />
            : reindexDone
              ? <CheckCircle size={13} />
              : <RefreshCw size={13} />}
          {reindexDone ? 'Re-indexed' : reindexing ? 'Indexing…' : 'Re-index Products'}
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-400 flex items-center justify-between">
          {error}
          <button onClick={() => setError(null)} className="text-red-400/60 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Table */}
      <div className="bg-surface-overlay border border-border-default rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-text-subtle text-sm">
            <Loader2 size={16} className="animate-spin inline-block" />
            Loading embeddings…
          </div>
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <Th>Product Name</Th>
                <Th>Category</Th>
                <Th>Status</Th>
                <Th>Dimensions</Th>
                <Th>Content Length</Th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm text-text-subtle">
                    No products found. Add products first.
                  </td>
                </tr>
              ) : records.map(rec => (
                <Tr key={rec.productId}>
                  <Td className="font-medium text-text-bright">{rec.productName}</Td>
                  <Td className="text-text-muted">{rec.category}</Td>
                  <Td><Badge variant={rec.status} /></Td>
                  <Td className={rec.dimensions ? 'text-text-dim' : 'text-text-disabled'}>
                    {rec.dimensions ?? '—'}
                  </Td>
                  <Td className={rec.contentLength ? 'text-text-dim' : 'text-text-disabled'}>
                    {rec.contentLength ? `${rec.contentLength} chars` : '—'}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </div>
    </div>
  )
}

export default EmbeddingsTab

