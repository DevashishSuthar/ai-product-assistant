import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Package } from 'lucide-react'

import { productService } from '../../services/product'
import type { Product, ProductInput } from '../../types/api'
import { useCatalog } from '../../context/catalog'
import { formatPrice, getErrorMessage, isSoldOut, stockSummary } from '../../lib/utils'
import { AdminTable, Th, Tr, Td } from '../shared/AdminTable'
import Alert from '../shared/Alert'
import Badge from '../shared/Badge'
import Button from '../shared/Button'
import ConfirmDialog from '../shared/ConfirmDialog'
import Pagination from '../shared/Pagination'
import { EmptyState, LoadingState } from '../shared/States'
import ProductImage from '../product/ProductImage'
import ProductForm from './ProductForm'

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
  // Shown in the dialog when a new product was saved but some of its images could not be uploaded
  const [formNotice, setFormNotice] = useState<string | null>(null)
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
        if (!cancelled) setError(getErrorMessage(e, 'Failed to load products'))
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
    setFormNotice(null)
    setModalMode('create')
  }

  const openEdit = (p: Product) => {
    setEditing(p)
    setFormNotice(null)
    setModalMode('edit')
  }

  const closeModal = () => { setModalMode(null); setEditing(null); setFormNotice(null) }

  /** Image changes in the dialog are saved immediately, so keep the table and the catalog in step. */
  const replaceProduct = (updated: Product) => {
    setProducts(prev => prev.map(p => (p.id === updated.id ? updated : p)))
    void refreshCatalog()
  }

  // Errors are thrown on purpose: ProductForm shows them under the right field
  const handleSubmit = async (payload: ProductInput, newImages: File[]) => {
    if (modalMode === 'create') {
      let created = await productService.create(payload)

      // The product exists now, so the images picked in the dialog can be uploaded to it
      const failed: string[] = []
      for (const file of newImages) {
        try {
          created = await productService.uploadImage(created.id, file)
        } catch (e) {
          failed.push(`${file.name} (${getErrorMessage(e, 'upload failed')})`)
        }
      }

      // New products sort first, so jump to page 1 (or just reload if already there)
      if (page === 1) reload()
      else goToPage(1)

      if (failed.length > 0) {
        void refreshCatalog()
        // Keep the dialog open, now editing the saved product, so the missing images can be added again.
        // Returning (not throwing) matters: the product IS saved, and saving again would duplicate its SKU.
        setFormNotice(`Product saved, but ${failed.length} image(s) could not be uploaded: ${failed.join('; ')}. Add them again below.`)
        setEditing(created)
        setModalMode('edit')
        return
      }
    } else if (editing) {
      const updated = await productService.update(editing.id, payload)
      setProducts(prev => prev.map(p => (p.id === updated.id ? updated : p)))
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
      setError(getErrorMessage(e, 'Failed to delete'))
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex-1 h-full overflow-y-auto p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-sm font-semibold text-ink">All products</h2>
          <p className="text-2xs text-ink-fade mt-0.5">
            {loading && total === 0 ? 'Loading…' : `${total} product${total !== 1 ? 's' : ''}`}
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus size={13} aria-hidden="true" /> New product
        </Button>
      </div>

      {error && <Alert onDismiss={() => setError(null)} className="mb-4">{error}</Alert>}

      <div className="border border-line rounded-md overflow-x-auto bg-paper-thermal shadow-card">
        {loading && products.length === 0 ? (
          <LoadingState label="Loading products…" />
        ) : products.length === 0 ? (
            <EmptyState icon={Package} title="No products yet">
              <button onClick={openCreate} className="mt-1 text-xs text-stamp-blue hover:text-ink underline underline-offset-2 bg-transparent border-none cursor-pointer">
              Add your first product
            </button>
            </EmptyState>
        ) : (
              <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'} aria-busy={loading}>
                <AdminTable>
                  <thead>
                    <tr className="bg-card">
                      <Th className="w-14">Image</Th>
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
                    <Td>
                      <ProductImage
                        src={p.images[0]?.thumbUrl}
                        alt=""
                        iconSize={14}
                        className="h-12 w-10 rounded-md border border-line"
                      />
                    </Td>
                    <Td className="font-medium text-ink max-w-45 truncate">{p.name}</Td>
                    <Td className="num text-2xs text-ink-fade whitespace-nowrap">{p.sku || '—'}</Td>
                    <Td>
                      <span className="inline-block px-2 py-0.5 bg-accent-blue-subtle text-stamp-blue text-2xs font-medium rounded-md border border-line">
                        {p.category || '—'}
                      </span>
                    </Td>
                    <Td className="text-stamp-blue font-medium">{formatPrice(p.price)}</Td>
                    <Td className={isSoldOut(p.sizeStock) ? 'text-stamp-red' : 'text-ink-fade'}>{stockSummary(p.sizeStock)}</Td>
                    <Td><Badge variant={p.status} /></Td>
                    <Td className="text-ink-fade max-w-65 truncate">{p.description || '—'}</Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
                        <Button variant="ghost" size="xs" onClick={() => openEdit(p)}>
                          <Pencil size={11} aria-hidden="true" /> Edit
                        </Button>
                        <Button variant="danger-ghost" size="xs" onClick={() => setDeleteTarget(p)}>
                          <Trash2 size={11} aria-hidden="true" /> Delete
                        </Button>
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

      {modalMode && (
        <ProductForm
          key={editing?.id ?? 'new'}
          mode={modalMode}
          product={editing}
          notice={formNotice}
          onProductChanged={replaceProduct}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog title="Delete product" busy={deleting} onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)}>
          Are you sure you want to delete <span className="text-ink font-medium">"{deleteTarget.name}"</span>? This action cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  )
}

export default ProductsTab;