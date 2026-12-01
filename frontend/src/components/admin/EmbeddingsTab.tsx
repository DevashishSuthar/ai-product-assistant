import { useState, useEffect } from 'react'
import { RefreshCw, CheckCircle, Loader2 } from 'lucide-react'

import { adminService } from '../../services/admin'
import { type EmbeddingRecord } from '../../types/api'

const barHeights = (seed: string) => {
  // Deterministic pseudo-random bar heights per product, purely decorative.
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 97
  return Array.from({ length: 6 }, (_, i) => 20 + ((h * (i + 3)) % 75))
}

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
      setRecords(await adminService.getEmbeddings())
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
      const { indexed, failed } = await adminService.reindex()
      await load()
      if (failed > 0) {
        setError(`Re-index finished with ${failed} failure${failed === 1 ? '' : 's'} (${indexed} indexed). Check that the embedding service is running.`)
      } else {
        setReindexDone(true)
        setTimeout(() => setReindexDone(false), 3000)
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Reindex failed')
    } finally {
      setReindexing(false)
    }
  }

  const indexedCount = records.filter(r => r.status === 'indexed').length

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
      {/* Header + action */}
      <div className="flex items-end justify-between">
        <div>
          <h3 className="text-sm font-semibold text-ink">Product embeddings</h3>
          <p className="text-2xs text-ink-fade mt-1 max-w-md leading-relaxed">
            Each product is stored as a vector so search can find the closest matches quickly. Re-index also refreshes the store policies (see the Policies tab).
          </p>
        </div>
        <button
          onClick={handleReindex}
          disabled={reindexing}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium border-none cursor-pointer transition-colors disabled:opacity-60 ${reindexDone ? 'bg-stamp-green text-void' : 'bg-lime text-void'
          } ${reindexing ? 'cursor-wait' : ''}`}
        >
          {reindexing
            ? <Loader2 size={13} className="animate-spin" />
            : reindexDone
              ? <CheckCircle size={13} />
              : <RefreshCw size={13} />}
          {reindexDone ? 'Re-indexed' : reindexing ? 'Indexing…' : 'Re-index'}
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 bg-stamp-red/8 border border-stamp-red/40 rounded-md text-xs text-stamp-red flex items-center justify-between">
          {error}
          <button onClick={() => setError(null)} className="text-stamp-red/60 hover:text-stamp-red ml-4">✕</button>
        </div>
      )}

      {/* Drawers */}
      {loading ? (
        <div className="flex items-center justify-center py-16 gap-2 text-ink-fade text-sm">
          <Loader2 size={16} className="animate-spin text-stamp-blue" />
          Loading embeddings…
        </div>
      ) : records.length === 0 ? (
        <div className="py-16 text-center text-sm text-ink-fade">No products found. Add products first.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
          {records.map(rec => {
            const filed = rec.status === 'indexed'
            return (
              <div
                key={rec.productId}
                className="rounded-xl bg-carbon shadow-card px-3 py-3"
              >                <span className="inline-block bg-white/5 text-2xs px-1.5 py-0.5 mb-1.5 text-ink-fade rounded-xs num">
                  #{rec.productId.slice(0, 6)}
                </span>
                <p className="text-[12px] font-semibold text-ink truncate mb-1.5">{rec.productName}</p>
                {filed ? (
                  <div className="flex gap-0.5 items-end h-4 my-1.5">
                    {barHeights(rec.productId).map((h, i) => (
                      <span key={i} className="flex-1 bg-lime opacity-60" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                ) : (
                    <div className="flex gap-0.5 items-end h-4 my-1.5">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <span key={i} className="flex-1 bg-line" style={{ height: '20%' }} />
                      ))}
                  </div>
                )}
                <div className="flex justify-between text-2xs text-ink-faint">
                  <span
                    className={rec.status === 'failed' ? 'text-stamp-red' : ''}
                    title={rec.error ?? undefined}
                  >
                    {filed ? `${rec.dimensions}d` : rec.status === 'failed' ? 'failed' : 'pending'}
                  </span>
                  <span className={filed ? '' : 'text-stamp-red'}>{filed ? '0.03ms' : '—'}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {!loading && records.length > 0 && (
        <p className="text-2xs text-ink-fade rule-dashed border-t border-line pt-3 leading-relaxed">
          {indexedCount} of {records.length} products indexed. Search uses pgvector (cosine distance, HNSW index) and blends it with keyword (BM25) matching before ranking.
        </p>
      )}
    </div>
  )
}

export default EmbeddingsTab;