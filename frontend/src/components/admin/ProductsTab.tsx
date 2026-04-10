import { useState, useEffect, useRef } from 'react'
import { Plus, Pencil, Trash2, Package, Loader2 } from 'lucide-react'

import { productApi, type Product, type ProductInput } from '../../services/api'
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
      setProducts(await productApi.list())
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
        const created = await productApi.create(form)
        setProducts(prev => [created, ...prev])
      } else if (editing) {
        const updated = await productApi.update(editing.id, form)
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
      await productApi.delete(deleteTarget.id)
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Products</h2>
          <p className="text-[11px] text-text-subtle mt-0.5">
            {loading ? 'Loading…' : `${products.length} product${products.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-accent-blue hover:bg-accent-hover text-white text-xs font-medium rounded-lg transition-colors"
        >
          <Plus size={13} /> Add Product
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-400 flex items-center justify-between">
          {error}
          <button onClick={() => setError(null)} className="text-red-400/60 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Table */}
      <div className="border border-border-subtle rounded-xl overflow-hidden bg-surface-raised">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-text-subtle text-sm">
            <Loader2 size={16} className="animate-spin text-accent-blue" />
            Loading products…
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-text-subtle">
            <Package size={32} className="mb-3 text-text-faint" />
            <p className="text-sm">No products yet</p>
            <button onClick={openCreate} className="mt-3 text-xs text-accent-blue hover:text-accent-hover underline underline-offset-2">
              Add your first product
            </button>
          </div>
        ) : (
          <AdminTable>
            <thead>
              <tr className="bg-surface-base">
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
                  <Td className="font-medium text-text-bright max-w-45 truncate">{p.name}</Td>
                  <Td>
                    <span className="inline-block px-2 py-0.5 bg-accent-blue-subtle text-accent-blue-light text-[11px] font-medium rounded-md border border-accent-border">
                      {p.category || '—'}
                    </span>
                  </Td>
                  <Td className="text-accent-blue-light font-medium">
                    {p.price != null ? `$${(p.price / 100).toFixed(2)}` : '—'}
                  </Td>
                  <Td className="text-text-muted max-w-65 truncate">{p.description || '—'}</Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEdit(p)}
                        className="flex items-center gap-1 px-2.5 py-1 text-2xs font-medium bg-surface-hover hover:bg-surface-elevated text-text-secondary hover:text-text-primary rounded-lg border border-border-muted transition-colors"
                      >
                        <Pencil size={11} /> Edit
                      </button>
                      <button
                        onClick={() => setDeleteTarget(p)}
                        className="flex items-center gap-1 px-2.5 py-1 text-2xs font-medium bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 transition-colors"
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

      {/* Create / Edit modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative z-10 w-full max-w-md bg-surface-raised border border-border-muted rounded-2xl shadow-modal p-6">
            <h3 className="text-sm font-semibold text-text-primary mb-5">
              {modalMode === 'create' ? 'Add Product' : 'Edit Product'}
            </h3>

            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-text-muted uppercase tracking-wide">Name *</span>
                <input
                  ref={nameRef}
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Wireless Headphones"
                  className="px-3 py-2 bg-surface-overlay border border-border-default focus:border-accent-border rounded-lg text-sm text-text-primary placeholder-text-disabled outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-text-muted uppercase tracking-wide">Category</span>
                <input
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  placeholder="e.g. Electronics"
                  className="px-3 py-2 bg-surface-overlay border border-border-default focus:border-accent-border rounded-lg text-sm text-text-primary placeholder-text-disabled outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-text-muted uppercase tracking-wide">Price (cents)</span>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))}
                  placeholder="e.g. 9999 = $99.99"
                  className="px-3 py-2 bg-surface-overlay border border-border-default focus:border-accent-border rounded-lg text-sm text-text-primary placeholder-text-disabled outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-text-muted uppercase tracking-wide">Description</span>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={3}
                  placeholder="Brief product description…"
                  className="px-3 py-2 bg-surface-overlay border border-border-default focus:border-accent-border rounded-lg text-sm text-text-primary placeholder-text-disabled outline-none transition-colors resize-none"
                />
              </label>
            </div>

            {formError && (
              <p className="mt-3 text-xs text-red-400">{formError}</p>
            )}

            <div className="flex gap-2 mt-6 justify-end">
              <button
                onClick={closeModal}
                className="px-4 py-2 text-xs font-medium text-text-dim hover:text-text-secondary bg-surface-overlay hover:bg-surface-elevated border border-border-default rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-accent-blue hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                {saving ? 'Saving…' : modalMode === 'create' ? 'Create' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
          <div className="relative z-10 w-full max-w-sm bg-surface-raised border border-border-muted rounded-2xl shadow-modal p-6">
            <h3 className="text-sm font-semibold text-text-primary mb-2">Delete Product</h3>
            <p className="text-xs text-text-dim leading-relaxed">
              Are you sure you want to delete <span className="text-text-secondary font-medium">"{deleteTarget.name}"</span>? This action cannot be undone.
            </p>
            <div className="flex gap-2 mt-5 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium text-text-dim hover:text-text-secondary bg-surface-overlay hover:bg-surface-elevated border border-border-default rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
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

export default ProductsTab
