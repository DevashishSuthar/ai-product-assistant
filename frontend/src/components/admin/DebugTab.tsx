import { useState } from 'react'
import { Search, Loader2 } from 'lucide-react'

import { debugApi, type DebugResult } from '../../services/api'

const EXAMPLE_QUERIES = [
  'Best running shoes under ₹10,000',
  'Top headphones under ₹3000',
  'Lightweight laptop for students',
  'Wireless earbuds with noise cancellation',
]

const scoreColor = (score: number): string => {
  if (score >= 0.75) return '#00E5A0'
  if (score >= 0.50) return '#FFB830'
  return '#FF4D6A'
}

const DebugTab = () => {
  const [query,    setQuery]    = useState('')
  const [results,  setResults]  = useState<DebugResult[] | null>(null)
  const [searched, setSearched] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState<string | null>(null)

  const runSearch = async (q: string) => {
    const text = q.trim()
    if (!text) return
    setLoading(true)
    setError(null)
    setResults(null)
    setSearched(text)
    try {
      const data = await debugApi.retrieval(text)
      setResults(data.results)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Search failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    runSearch(query)
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
      {/* Header */}
      <div className="bg-surface-overlay border border-border-default rounded-xl px-5 py-4">
        <p className="text-xl font-bold text-text-primary">Retrieval Debug View</p>
        <p className="text-sm text-text-secondary mt-0.5">
          Test vector similarity search live — see which product chunks are retrieved for any query
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Type any query to test retrieval…"
          className="flex-1 px-3.5 py-2.5 bg-surface-overlay border border-border-default rounded-lg text-sm text-text-primary placeholder-text-disabled outline-none transition-[border-color,box-shadow] duration-150 focus:border-accent-border focus:shadow-[0_0_0_3px_rgba(127,0,255,0.1)]"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-accent-blue border-none cursor-pointer transition-[background,box-shadow] duration-150 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-accent-hover hover:shadow-glow"
        >
          {loading
            ? <Loader2 size={16} className="animate-spin" />
            : <><Search size={14} /> Search</>}
        </button>
      </form>

      {/* Example query chips */}
      <div className="flex flex-wrap gap-2">
        {EXAMPLE_QUERIES.map(q => (
          <button
            key={q}
            onClick={() => { setQuery(q); runSearch(q) }}
            className="text-sm text-text-secondary px-3.5 py-1 rounded-chip border border-accent-border bg-accent-blue-subtle cursor-pointer transition-[border-color,color] duration-150 hover:border-accent-blue hover:text-text-primary"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-3 bg-accent-red/10 border border-accent-red/30 rounded-lg text-sm text-accent-red">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-16 gap-2 text-sm text-text-secondary">
          <Loader2 size={16} className="animate-spin text-accent-blue" />
          Searching…
        </div>
      )}

      {/* Empty state */}
      {!loading && results?.length === 0 && (
        <div className="py-16 text-center text-sm text-text-subtle">
          No chunks retrieved for this query
        </div>
      )}

      {/* Results */}
      {results && results.length > 0 && (
        <div className="flex flex-col gap-4">
          {/* Results header */}
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-text-primary">
              Retrieved Chunks —{' '}
              <span className="font-normal text-text-secondary">"{searched}"</span>
            </p>
            <span className="text-sm text-text-secondary">{results.length} results</span>
          </div>

          {/* Cards */}
          {results.map(chunk => {
            const color = scoreColor(chunk.similarity)
            return (
              <div
                key={chunk.rank}
                className="bg-surface-overlay border border-border-default rounded-panel p-4 transition-[border-color,box-shadow] duration-150 hover:border-accent-border hover:shadow-[0_0_12px_rgba(127,0,255,0.1)]"
              >
                <div className="flex items-start gap-4">
                  {/* Rank */}
                  <div
                    className="text-[28px] font-bold leading-none shrink-0 w-10 text-center select-none text-text-faint"
                  >
                    {String(chunk.rank).padStart(2, '0')}
                  </div>

                  {/* Main content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[15px] font-bold text-text-primary leading-snug">{chunk.productName}</span>
                      <span
                        className="text-2xs px-2 py-0.5 rounded-md border border-border-default text-text-subtle"
                      >
                        {chunk.category}
                      </span>
                    </div>
                    {/* Monospace description block */}
                    <div className="text-xs leading-relaxed font-mono text-text-muted bg-surface-base rounded-md p-2">
                      {chunk.description}
                    </div>
                  </div>

                  <div className="shrink-0 text-right flex flex-col items-end gap-1.5">
                    <p className="text-[22px] font-bold leading-none" style={{ color }}>
                      {(chunk.similarity * 100).toFixed(1)}%
                    </p>
                    <p className="text-2xs text-text-subtle">similarity</p>
                    <div className="w-20 h-1 rounded-full mt-0.5 bg-surface-elevated">
                      <div
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{
                          width:      `${Math.max(chunk.similarity * 100, 2)}%`,
                          background: color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default DebugTab