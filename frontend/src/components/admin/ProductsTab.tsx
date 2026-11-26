import { useState, useEffect, useRef } from 'react'
import { Plus, Pencil, Trash2, Package, Loader2 } from 'lucide-react'

import { productService } from '../../services/product'
import { type Product, type ProductInput } from '../../types/api'
import { AdminTable, Th, Tr, Td } from '../shared/AdminTable'

const EMPTY_FORM: ProductInput = { name: '', description: '', category: '', price: 0 }

const ProductsTab = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductInput>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    try {
      setLoading(true)
      setError(null)
      setProducts(await productService.list())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    if (modalMode) setTimeout(() => nameRef.current?.focus(), 50)
  }, [modalMode])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setModalMode('create')
  }

  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({ name: p.name, description: p.description, category: p.category, price: p.price })
    setFormError(null)
    setModalMode('edit')
  }

  const closeModal = () => { setModalMode(null); setEditing(null); setFormError(null) }

  const handleSave = async () => {
    if (!form.name.trim()) return setFormError('Name is required')
    if (form.price < 0) return setFormError('Price cannot be negative')
    try {
      setSaving(true)
      setFormError(null)
      if (modalMode === 'create') {
        const created = await productService.create(form)
        setProducts(prev => [created, ...prev])
      } else if (editing) {
        const updated = await productService.update(editing.id, form)
        setProducts(prev => prev.map(p => p.id === updated.id ? updated : p))
      }
      closeModal()
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      setDeleting(true)
      await productService.delete(deleteTarget.id)
      setProducts(prev => prev.filter(p => p.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-sm font-semibold text-ink">All products</h2>
          <p className="text-2xs text-ink-fade mt-0.5">
            {loading ? 'Loading…' : `${products.length} product${products.length !== 1 ? 's' : ''}`}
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
        {loading ? (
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
          <AdminTable>
            <thead>
                  <tr className="bg-card">
                <Th>Name</Th>
                <Th>Category</Th>
                <Th>Price</Th>
                <Th>Description</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <Tr key={p.id}>
                  <Td className="font-medium text-ink max-w-45 truncate">{p.name}</Td>
                  <Td>
                    <span className="inline-block px-2 py-0.5 bg-accent-blue-subtle text-stamp-blue text-2xs font-medium rounded-md border border-line">
                      {p.category || '—'}
                    </span>
                  </Td>
                  <Td className="text-stamp-blue font-medium">
                    {p.price != null ? `$${(p.price / 100).toFixed(2)}` : '—'}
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
        )}
      </div>

      {/* Create / Edit modal — index card */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={closeModal} />
          <div className="relative z-10 w-full max-w-md bg-card shadow-modal p-6">
            <span className="index-card-rule" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-ink mb-5">
              {modalMode === 'create' ? 'Product Entry' : 'Edit Entry'}
            </h3>

            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-2xs font-medium text-ink-fade">Name *</span>
                <input
                  ref={nameRef}
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Wireless Headphones"
                  className="px-0 py-1.5 bg-transparent border-0 border-b border-ink-faint focus:border-ink rounded-none text-sm text-ink placeholder-ink-faint outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-2xs font-medium text-ink-fade">Category</span>
                <input
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  placeholder="e.g. Electronics"
                  className="px-0 py-1.5 bg-transparent border-0 border-b border-ink-faint focus:border-ink rounded-none text-sm text-ink placeholder-ink-faint outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-2xs font-medium text-ink-fade">Price (cents)</span>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))}
                  placeholder="e.g. 9999 = $99.99"
                  className="px-0 py-1.5 bg-transparent border-0 border-b border-ink-faint focus:border-ink rounded-none text-sm text-ink placeholder-ink-faint outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-2xs font-medium text-ink-fade">Description</span>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={3}
                  placeholder="Brief product description…"
                  className="px-0 py-1.5 bg-transparent border-0 border-b border-ink-faint focus:border-ink rounded-none text-sm text-ink placeholder-ink-faint outline-none transition-colors resize-none"
                />
              </label>
            </div>

            {formError && (
              <p className="mt-3 text-xs text-stamp-red">{formError}</p>
            )}

            <div className="flex gap-2 mt-6 justify-end">
              <button
                onClick={closeModal}
                className="px-4 py-2 text-xs font-semibold font-display text-ink border border-smoke bg-transparent hover:bg-ink/5 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold font-display text-void bg-lime hover:bg-lime-hover disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
              >
                {saving ? 'Saving…' : modalMode === 'create' ? 'File It' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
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