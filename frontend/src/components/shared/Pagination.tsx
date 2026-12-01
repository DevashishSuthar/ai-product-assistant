import { ChevronLeft, ChevronRight } from 'lucide-react'

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const

/** 1 … 4 5 [6] 7 8 … 20 — always first, last and the neighbours of the current page. */
const pageItems = (page: number, totalPages: number): (number | 'gap-l' | 'gap-r')[] => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
  const items: (number | 'gap-l' | 'gap-r')[] = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(totalPages - 1, page + 1)
  if (start > 2) items.push('gap-l')
  for (let i = start; i <= end; i++) items.push(i)
  if (end < totalPages - 1) items.push('gap-r')
  items.push(totalPages)
  return items
}

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  totalPages: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  disabled?: boolean
}

const Pagination = ({ page, pageSize, total, totalPages, onPageChange, onPageSizeChange, disabled }: PaginationProps) => {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  const navBtn =
    'flex items-center justify-center h-7 min-w-7 px-1.5 rounded-md border border-line text-2xs font-medium cursor-pointer bg-transparent transition-colors disabled:opacity-40 disabled:cursor-not-allowed'

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-3 py-2.5 border-t border-line bg-card">
      <div className="flex items-center gap-3 text-2xs text-ink-fade">
        <span className="num" aria-live="polite">
          {from}–{to} of {total}
        </span>
        <label className="flex items-center gap-1.5">
          Rows
          <select
            value={pageSize}
            disabled={disabled}
            onChange={e => onPageSizeChange(Number(e.target.value))}
            className="bg-transparent border border-line rounded-md px-1.5 py-1 text-2xs text-ink outline-none cursor-pointer"
          >
            {PAGE_SIZE_OPTIONS.map(n => <option key={n} value={n} className="bg-card">{n}</option>)}
          </select>
        </label>
      </div>

      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button
          className={`${navBtn} text-mist hover:bg-white/5`}
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={13} aria-hidden="true" />
        </button>

        {pageItems(page, totalPages).map(item =>
          typeof item === 'number' ? (
            <button
              key={item}
              onClick={() => onPageChange(item)}
              disabled={disabled}
              aria-label={`Page ${item}`}
              aria-current={item === page ? 'page' : undefined}
              className={`${navBtn} num ${item === page ? 'bg-white/10 text-ink border-transparent' : 'text-ink-fade hover:bg-white/5 hover:text-mist'}`}
            >
              {item}
            </button>
          ) : (
            <span key={item} className="px-1 text-2xs text-ink-faint select-none" aria-hidden="true">…</span>
          )
        )}

        <button
          className={`${navBtn} text-mist hover:bg-white/5`}
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight size={13} aria-hidden="true" />
        </button>
      </nav>
    </div>
  )
}

export default Pagination
