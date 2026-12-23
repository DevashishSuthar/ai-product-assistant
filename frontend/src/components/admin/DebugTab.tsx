import { useState, useMemo } from 'react'
import { Search, Loader2 } from 'lucide-react'

import { debugService } from '../../services/debug'
import { useCatalog } from '../../context/catalog'
import { buildDebugQueries } from '../../lib/suggestions'
import { getErrorMessage } from '../../lib/utils'
import { type DebugResult } from '../../types'
import Alert from '../shared/Alert'
import { LoadingState } from '../shared/States'

// Theme variables (not hex), so the colours follow the palette in index.css
const scoreColor = (score: number): string => {
  if (score >= 0.75) return 'var(--color-stamp-green)'
  if (score >= 0.5) return 'var(--color-paper-kraft-darker)'
  return 'var(--color-stamp-red)'
}

const DebugTab = () => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<DebugResult[] | null>(null)
  const [searched, setSearched] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { products } = useCatalog()

  const runSearch = async (q: string) => {
    const text = q.trim()
    if (!text) return
    setLoading(true)
    setError(null)
    setResults(null)
    setSearched(text)
    try {
      const data = await debugService.retrieval(text)
      setResults(data.results)
    } catch (e: unknown) {
      setError(getErrorMessage(e, 'Search failed'))
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    runSearch(query)
  }

  const suggestedQueries = useMemo(() => buildDebugQueries(products), [products])

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
      {/* Header */}
      <div>
        <h3 className="text-sm font-semibold text-ink">Test a search query</h3>
        <p className="text-2xs text-ink-fade mt-0.5">
          Test vector similarity search live — see which product chunks are retrieved for any query
        </p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Type any query to test retrieval…"
          className="flex-1 px-3.5 py-2.5 bg-white/[0.03] border border-line rounded-md text-sm text-ink placeholder-ink-faint outline-none transition-colors focus:border-stamp-blue"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-md text-sm font-medium text-void bg-lime border-none cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed hover:bg-lime-hover"
        >
          {loading
            ? <Loader2 size={16} className="animate-spin" />
            : <><Search size={14} /> Search</>}
        </button>
      </form>

      {/* Example query chips */}
      <div className="flex flex-wrap gap-2">
        {suggestedQueries.map(q => (
          <button
            key={q}
            onClick={() => { setQuery(q); runSearch(q) }}
            className="text-xs text-ink-fade px-3 py-1 rounded-md border border-line bg-card cursor-pointer transition-colors hover:border-stamp-blue hover:text-stamp-blue"
          >
            {q}
          </button>
        ))}
      </div>

      {error && <Alert>{error}</Alert>}

      {loading && <LoadingState label="Searching…" />}

      {/* Empty state */}
      {!loading && results?.length === 0 && (
        <div className="py-16 text-center text-sm text-ink-fade">
          No chunks retrieved for this query
        </div>
      )}

      {/* Results */}
      {results && results.length > 0 && (
        <div className="flex flex-col gap-3">
          {/* Results header */}
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">
              Retrieved Chunks —{' '}
              <span className="font-normal text-ink-fade">"{searched}"</span>
            </p>
            <span className="text-sm text-ink-fade">{results.length} results</span>
          </div>

          {/* Cards */}
          {results.map(chunk => {
            const color = scoreColor(chunk.similarity)
            return (
              <div
                key={chunk.rank}
                className="bg-card border border-line rounded-md p-4 shadow-card transition-colors hover:border-stamp-blue"
              >
                <div className="flex items-start gap-4">
                  {/* Rank */}
                  <div className="text-[26px] font-semibold leading-none shrink-0 w-10 text-center select-none text-ink-faint">
                    {String(chunk.rank).padStart(2, '0')}
                  </div>

                  {/* Main content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[15px] font-semibold text-ink leading-snug">{chunk.productName}</span>
                      <span className="text-2xs px-2 py-0.5 rounded-md border border-line text-ink-fade">
                        {chunk.category}
                      </span>
                    </div>
                    {/* Monospace description block */}
                    <div className="text-xs leading-relaxed text-ink-fade bg-paper-thermal rounded-md p-2">
                      {chunk.description}
                    </div>
                  </div>

                  <div className="shrink-0 text-right flex flex-col items-end gap-1.5">
                    <p className="text-xl font-semibold leading-none" style={{ color }}>
                      {(chunk.similarity * 100).toFixed(1)}%
                    </p>
                    <p className="text-2xs text-ink-fade">similarity</p>
                    <div className="w-20 h-1 rounded-full mt-0.5 bg-paper-thermal-edge">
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

export default DebugTab;