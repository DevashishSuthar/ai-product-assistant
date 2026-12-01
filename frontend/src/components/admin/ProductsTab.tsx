import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Package, Loader2 } from 'lucide-react'

import { productService } from '../../services/product'
import { type Product, type ProductInput } from '../../types/api'
import { AdminTable, Th, Tr, Td } from '../shared/AdminTable'
import Pagination from '../shared/Pagination'
import ProductForm from './ProductForm'
import { useCatalog } from '../../context/catalog'
import { stockSummary } from '../../lib/stock'
import { formatPrice } from '../../lib/currency'

const ProductsTab = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Product | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)
  // Bumped to refetch the current page after create / delete
  const [reloadKey, setReloadKey] = useState(0)
  // Keeps the shopper catalog (chat suggestions, sidebar) in sync after admin changes
  const { refresh: refreshCatalog } = useCatalog()

  // Fetches whenever the page, page size or reloadKey changes. State is only set in promise
  // callbacks, and `cancelled` drops responses that arrive after a newer request was made
  // (e.g. when someone clicks through pages quickly).
  useEffect(() => {
    let cancelled = false
    productService.listPage({ page, limit: pageSize })
      .then(res => {
        if (cancelled) return
        setProducts(res.items)
        setTotal(res.total)
        setTotalPages(res.totalPages)
        // The server clamps a page past the end (e.g. after deleting the last row on it)
        if (res.page !== page) setPage(res.page)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load products')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [page, pageSize, reloadKey])

  const goToPage = (next: number) => {
    setLoading(true)
    setError(null)
    setPage(next)
  }

  const changePageSize = (size: number) => {
    setLoading(true)
    setError(null)
    setPageSize(size)
    setPage(1)
  }

  const reload = () => {
    setLoading(true)
    setError(null)
    setReloadKey(k => k + 1)
  }

  const openCreate = () => {
    setEditing(null)
    setModalMode('create')
  }

  const openEdit = (p: Product) => {
    setEditing(p)
    setModalMode('edit')
  }

  const closeModal = () => { setModalMode(null); setEditing(null) }

  // Errors are thrown on purpose: ProductForm shows them under the right field
  const handleSubmit = async (payload: ProductInput) => {
    if (modalMode === 'create') {
      await productService.create(payload)
      // New products sort first, so jump to page 1 (or just reload if already there)
      if (page === 1) reload()
      else goToPage(1)
    } else if (editing) {
      const updated = await productService.update(editing.id, payload)
      setProducts(prev => prev.map(p => p.id === updated.id ? updated : p))
    }
    void refreshCatalog()
    closeModal()
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      setDeleting(true)
      await productService.delete(deleteTarget.id)
      void refreshCatalog()
      setDeleteTarget(null)
      reload() // refills the page from the next row and updates the total
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex-1 h-full overflow-y-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-sm font-semibold text-ink">All products</h2>
          <p className="text-2xs text-ink-fade mt-0.5">
            {loading && total === 0 ? 'Loading…' : `${total} product${total !== 1 ? 's' : ''}`}
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-transparent border border-stamp-red text-stamp-red text-xs font-semibold font-display rounded-md -rotate-1 cursor-pointer hover:bg-stamp-red/5 transition-colors"
        >
          <Plus size={13} /> New Entry
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 px-4 py-3 bg-stamp-red/8 border border-stamp-red/40 rounded-md text-xs text-stamp-red flex items-center justify-between">
          {error}
          <button onClick={() => setError(null)} className="text-stamp-red/60 hover:text-stamp-red ml-4">✕</button>
        </div>
      )}

      {/* Table */}
      <div className="border border-line rounded-md overflow-x-auto bg-paper-thermal shadow-card">
        {loading && products.length === 0 ? (
          <div className="flex items-center justify-center py-16 gap-2 text-ink-fade text-sm">
            <Loader2 size={16} className="animate-spin text-stamp-blue" />
            Loading products…
          </div>
        ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-ink-fade">
              <Package size={30} className="mb-3 text-ink-faint" />
            <p className="text-sm">No products yet</p>
              <button onClick={openCreate} className="mt-3 text-xs text-stamp-blue hover:text-ink underline underline-offset-2">
              Add your first product
            </button>
          </div>
        ) : (
              <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'} aria-busy={loading}>
                <AdminTable>
                  <thead>
                    <tr className="bg-card">
                      <Th>Name</Th>
                      <Th>SKU</Th>
                      <Th>Category</Th>
                      <Th>Price</Th>
                      <Th>Stock</Th>
                      <Th>Status</Th>
                      <Th>Description</Th>
                      <Th className="text-right">Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <Tr key={p.id}>
                        <Td className="font-medium text-ink max-w-45 truncate">{p.name}</Td>
                    <Td className="num text-2xs text-ink-fade whitespace-nowrap">{p.sku || '—'}</Td>
                    <Td>
                      <span className="inline-block px-2 py-0.5 bg-accent-blue-subtle text-stamp-blue text-2xs font-medium rounded-md border border-line">
                        {p.category || '—'}
                      </span>
                    </Td>
                    <Td className="text-stamp-blue font-medium">
                      {p.price != null ? formatPrice(p.price) : '—'}
                    </Td>
                    <Td className={`text-xs ${stockSummary(p.sizeStock) === 'Sold out' ? 'text-stamp-red' : 'text-ink-fade'}`}>
                      {stockSummary(p.sizeStock)}
                    </Td>
                    <Td>
                      <span className={`inline-block px-2 py-0.5 text-2xs font-medium rounded-md border ${p.status === 'active' ? 'text-stamp-green border-stamp-green/40' : 'text-ink-fade border-line'
                        }`}>
                        {p.status === 'active' ? 'Active' : 'Draft'}
                      </span>
                    </Td>
                    <Td className="text-ink-fade max-w-65 truncate">{p.description || '—'}</Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEdit(p)}
                          className="flex items-center gap-1 px-2 py-1 text-2xs font-medium bg-paper-thermal hover:bg-paper-thermal-edge text-ink-fade hover:text-ink rounded-md border border-line transition-colors"
                        >
                          <Pencil size={11} /> Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="flex items-center gap-1 px-2 py-1 text-2xs font-medium bg-stamp-red/8 hover:bg-stamp-red/15 text-stamp-red rounded-md border border-stamp-red/25 transition-colors"
                        >
                          <Trash2 size={11} /> Delete
                        </button>
                      </div>
                    </Td>
                  </Tr>
                ))}
                  </tbody>
                </AdminTable>
          </div>
        )}

        {total > 0 && (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages}
            onPageChange={goToPage}
            onPageSizeChange={changePageSize}
            disabled={loading}
          />
        )}
      </div>

      {/* Create / Edit dialog (react-hook-form + zod) */}
      {modalMode && (
        <ProductForm
          key={editing?.id ?? 'new'}
          mode={modalMode}
          product={editing}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={() => setDeleteTarget(null)} />
          <div className="relative z-10 w-full max-w-sm bg-card shadow-modal p-6">
            <span className="index-card-rule" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-ink mb-2">Delete Product</h3>
            <p className="text-xs text-ink-fade leading-relaxed">
              Are you sure you want to delete <span className="text-ink font-medium">"{deleteTarget.name}"</span>? This action cannot be undone.
            </p>
            <div className="flex gap-2 mt-5 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold font-display text-ink border border-smoke bg-transparent hover:bg-ink/5 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold font-display text-void bg-stamp-red hover:bg-stamp-red/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProductsTab;