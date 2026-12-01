import { Fragment, useState, useEffect } from 'react'
import { ChevronRight, FileText, Loader2, Pencil, Plus, RefreshCw, RotateCw, Trash2 } from 'lucide-react'

import { adminService } from '../../services/admin'
import type { PolicyInput, PolicyRecord } from '../../types/api'
import { AdminTable, Th, Tr, Td } from '../shared/AdminTable'
import Badge from '../shared/Badge'
import PolicyForm from './PolicyForm'

// The chat retrieves a policy when it is Active AND has a vector (searchPolicies in the API)
const isLive = (p: PolicyRecord) => p.status === 'active' && p.hasEmbedding

const chatState = (p: PolicyRecord): { label: string; className: string } => {
  if (p.status === 'draft') return { label: 'Hidden (draft)', className: 'text-ink-fade' }
  if (!p.hasEmbedding) return { label: 'Not retrievable', className: 'text-stamp-red' }
  // A vector from before the last edit is still used until the new one is stored
  if (p.embeddingStatus !== 'indexed') return { label: 'Live, index outdated', className: 'text-paper-kraft-darker' }
  return { label: 'Live in chat', className: 'text-stamp-green' }
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback)

const PoliciesTab = () => {
  const [policies, setPolicies] = useState<PolicyRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<PolicyRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PolicyRecord | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [reindexingId, setReindexingId] = useState<string | null>(null)
  const [reindexingAll, setReindexingAll] = useState(false)

  // Initial load: state is only set in promise callbacks, never synchronously in the effect body
  useEffect(() => {
    let cancelled = false
    adminService.getPolicies()
      .then(data => { if (!cancelled) setPolicies(data) })
      .catch((e: unknown) => { if (!cancelled) setError(message(e, 'Failed to load policies')) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const refresh = async () => {
    try {
      setLoading(true)
      setError(null)
      setPolicies(await adminService.getPolicies())
    } catch (e: unknown) {
      setError(message(e, 'Failed to load policies'))
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => { setEditing(null); setModalMode('create') }
  const openEdit = (p: PolicyRecord) => { setEditing(p); setModalMode('edit') }
  const closeModal = () => { setModalMode(null); setEditing(null) }

  // Errors are thrown on purpose: PolicyForm shows them under the right field
  const handleSubmit = async (payload: PolicyInput) => {
    setNotice(null)
    if (modalMode === 'create') {
      const created = await adminService.createPolicy(payload)
      // Keep the server's type/title ordering by refetching rather than appending
      setPolicies(await adminService.getPolicies())
      setExpanded(created.id)
      if (created.embeddingStatus === 'failed') {
        setNotice(`"${created.title}" was saved but could not be indexed. Start Ollama and use Re-index on its row.`)
      }
    } else if (editing) {
      const updated = await adminService.updatePolicy(editing.id, payload)
      setPolicies(prev => prev.map(p => (p.id === updated.id ? updated : p)))
      if (updated.embeddingStatus === 'failed') {
        setNotice(`"${updated.title}" was saved but could not be re-indexed, so the assistant still uses the old version's index.`)
      }
    }
    closeModal()
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      setDeleting(true)
      await adminService.deletePolicy(deleteTarget.id)
      setPolicies(prev => prev.filter(p => p.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (e: unknown) {
      setError(message(e, 'Failed to delete'))
    } finally {
      setDeleting(false)
    }
  }

  const reindexOne = async (p: PolicyRecord) => {
    setReindexingId(p.id)
    setError(null)
    setNotice(null)
    try {
      const updated = await adminService.reindexPolicy(p.id)
      setPolicies(prev => prev.map(x => (x.id === updated.id ? updated : x)))
    } catch (e: unknown) {
      setError(message(e, 'Re-index failed'))
      // The API records the failure on the row, so pull the new status/error
      void adminService.getPolicies().then(setPolicies).catch(() => { })
    } finally {
      setReindexingId(null)
    }
  }

  const reindexEverything = async () => {
    setReindexingAll(true)
    setError(null)
    setNotice(null)
    try {
      const result = await adminService.reindex()
      setPolicies(await adminService.getPolicies())
      const pol = result.policies
      if (result.failed > 0) {
        setError(`Re-index finished with ${result.failed} failure${result.failed === 1 ? '' : 's'}. Check that the embedding service is running.`)
      } else {
        setNotice(`Re-indexed ${pol ? `${pol.indexed} policies` : 'policies'} and ${result.products?.indexed ?? 0} products.`)
      }
    } catch (e: unknown) {
      setError(message(e, 'Re-index failed'))
    } finally {
      setReindexingAll(false)
    }
  }

  const liveCount = policies.filter(isLive).length
  const draftCount = policies.filter(p => p.status === 'draft').length
  const failedCount = policies.filter(p => p.embeddingStatus === 'failed').length
  const needAttention = policies.filter(p => p.status === 'active' && p.embeddingStatus !== 'indexed').length
  const existingTypes = Array.from(new Set(policies.map(p => p.type)))

  return (
    <div className="flex-1 h-full overflow-y-auto p-6 flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h3 className="text-sm font-semibold text-ink">Store policies</h3>
          <p className="text-2xs text-ink-fade mt-1 max-w-lg leading-relaxed">
            Returns, shipping, sizing and other policies the assistant can quote. A policy is only used in
            chat when it is active and indexed. Saving a change re-indexes it automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            disabled={loading || reindexingAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-line bg-transparent text-xs font-medium text-mist hover:bg-white/5 cursor-pointer disabled:opacity-50 disabled:cursor-wait"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
          <button
            onClick={reindexEverything}
            disabled={reindexingAll || loading}
            title="Re-embeds every policy and every product"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-line bg-transparent text-xs font-medium text-mist hover:bg-white/5 cursor-pointer disabled:opacity-50 disabled:cursor-wait"
          >
            <RotateCw size={12} className={reindexingAll ? 'animate-spin' : ''} aria-hidden="true" />
            {reindexingAll ? 'Re-indexing…' : 'Re-index all'}
          </button>
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border-none bg-lime text-void text-xs font-semibold cursor-pointer hover:bg-lime-hover transition-colors"
          >
            <Plus size={13} aria-hidden="true" /> New policy
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="px-4 py-3 bg-stamp-red/8 border border-stamp-red/40 rounded-md text-xs text-stamp-red flex items-center justify-between">
          {error}
          <button onClick={() => setError(null)} aria-label="Dismiss" className="text-stamp-red/60 hover:text-stamp-red ml-4 bg-transparent border-none cursor-pointer">✕</button>
        </div>
      )}

      {notice && (
        <div role="status" className="px-4 py-3 bg-paper-kraft/10 border border-paper-kraft/40 rounded-md text-xs text-paper-kraft-darker flex items-center justify-between">
          {notice}
          <button onClick={() => setNotice(null)} aria-label="Dismiss" className="ml-4 bg-transparent border-none cursor-pointer text-paper-kraft-darker/70 hover:text-paper-kraft-darker">✕</button>
        </div>
      )}

      {!loading && policies.length > 0 && (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Policies', value: policies.length },
            { label: 'Live in chat', value: liveCount },
            { label: 'Drafts', value: draftCount },
            { label: 'Failed to index', value: failedCount },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl bg-carbon shadow-card px-3 py-2.5">
              <dt className="text-2xs text-ink-fade">{label}</dt>
              <dd className={`text-lg font-semibold num mt-0.5 ${label === 'Failed to index' && value > 0 ? 'text-stamp-red' : 'text-ink'}`}>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="border border-line rounded-md overflow-x-auto bg-paper-thermal shadow-card">
        {loading && policies.length === 0 ? (
          <div className="flex items-center justify-center py-16 gap-2 text-ink-fade text-sm">
            <Loader2 size={16} className="animate-spin text-stamp-blue" />
            Loading policies…
          </div>
        ) : policies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-ink-fade">
            <FileText size={30} className="mb-3 text-ink-faint" />
              <p className="text-sm">No policies yet</p>
              <button onClick={openCreate} className="mt-3 text-xs text-stamp-blue hover:text-ink underline underline-offset-2 bg-transparent border-none cursor-pointer">
                Add your first policy
              </button>
              <p className="text-2xs mt-2">or run <code>pnpm seed:policies</code> on the API to load the starter set.</p>
          </div>
        ) : (
          <AdminTable>
            <thead>
              <tr className="bg-card">
                <Th>Policy</Th>
                <Th>Type</Th>
                <Th>Status</Th>
                <Th>Index</Th>
                <Th>Chat</Th>
                <Th>Updated</Th>
                    <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {policies.map(p => {
                const open = expanded === p.id
                const chat = chatState(p)
                const busy = reindexingId === p.id
                return (
                  <Fragment key={p.id}>
                    <Tr>
                      <Td className="max-w-72">
                        <button
                          onClick={() => setExpanded(open ? null : p.id)}
                          aria-expanded={open}
                          aria-controls={`policy-${p.id}`}
                          className="flex items-start gap-1.5 text-left bg-transparent border-none p-0 cursor-pointer w-full"
                        >
                          <ChevronRight
                            size={13}
                            aria-hidden="true"
                            className={`mt-0.5 shrink-0 text-ink-faint transition-transform ${open ? 'rotate-90' : ''}`}
                          />
                          <span className="min-w-0">
                            <span className="block font-medium text-ink truncate">{p.title}</span>
                            <span className="block text-2xs text-ink-faint truncate">{p.slug}</span>
                          </span>
                        </button>
                      </Td>
                      <Td>
                        <span className="inline-block px-2 py-0.5 bg-accent-blue-subtle text-stamp-blue text-2xs font-medium rounded-md border border-line capitalize">
                          {p.type}
                        </span>
                      </Td>
                      <Td>
                        <span className={`inline-block px-2 py-0.5 text-2xs font-medium rounded-md border ${p.status === 'active' ? 'text-stamp-green border-stamp-green/40' : 'text-ink-fade border-line'}`}>
                          {p.status === 'active' ? 'Active' : 'Draft'}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-2" title={p.embeddingError ?? undefined}>
                          <Badge variant={p.embeddingStatus} />
                          {p.embeddingStatus === 'indexed' && p.dimensions != null && (
                            <span className="text-2xs text-ink-faint num">{p.dimensions}d</span>
                          )}
                        </div>
                      </Td>
                      <Td className={`text-2xs font-medium whitespace-nowrap ${chat.className}`}>{chat.label}</Td>
                      <Td className="whitespace-nowrap">{formatDate(p.updatedAt)}</Td>
                      <Td>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEdit(p)}
                            className="flex items-center gap-1 px-2 py-1 text-2xs font-medium bg-paper-thermal hover:bg-paper-thermal-edge text-ink-fade hover:text-ink rounded-md border border-line transition-colors cursor-pointer"
                          >
                            <Pencil size={11} aria-hidden="true" /> Edit
                          </button>
                          <button
                            onClick={() => reindexOne(p)}
                            disabled={busy || reindexingAll}
                            aria-label={`Re-index ${p.title}`}
                            className="flex items-center gap-1 px-2 py-1 text-2xs font-medium bg-paper-thermal hover:bg-paper-thermal-edge text-ink-fade hover:text-ink rounded-md border border-line transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                          >
                            <RotateCw size={11} className={busy ? 'animate-spin' : ''} aria-hidden="true" /> Re-index
                          </button>
                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="flex items-center gap-1 px-2 py-1 text-2xs font-medium bg-stamp-red/8 hover:bg-stamp-red/15 text-stamp-red rounded-md border border-stamp-red/25 transition-colors cursor-pointer"
                          >
                            <Trash2 size={11} aria-hidden="true" /> Delete
                          </button>
                        </div>
                      </Td>
                    </Tr>
                    {open && (
                      <tr id={`policy-${p.id}`} className="bg-card">
                        <Td colSpan={7} className="px-4 py-4 align-top">
                          <p className="text-xs font-medium text-ink mb-1.5">{p.summary}</p>
                          <p className="text-xs text-ink-fade leading-relaxed whitespace-pre-line max-w-3xl">{p.content}</p>
                          <p className="text-2xs text-ink-faint mt-3 num">{p.content.length.toLocaleString('en-IN')} characters</p>
                          {p.embeddingStatus === 'failed' && p.embeddingError && (
                            <p className="text-2xs text-stamp-red mt-2">Indexing failed: {p.embeddingError}</p>
                          )}
                        </Td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </AdminTable>
        )}
      </div>

      {!loading && needAttention > 0 && (
        <p className="text-2xs text-stamp-red leading-relaxed">
          {needAttention} active {needAttention === 1 ? 'policy is' : 'policies are'} not fully indexed, so the assistant may
          miss or misquote {needAttention === 1 ? 'it' : 'them'}. Use Re-index on the row (needs Ollama running).
        </p>
      )}

      {/* Create / Edit dialog (react-hook-form + zod) */}
      {modalMode && (
        <PolicyForm
          key={editing?.id ?? 'new'}
          mode={modalMode}
          policy={editing}
          existingTypes={existingTypes}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={() => !deleting && setDeleteTarget(null)} />
          <div role="alertdialog" aria-modal="true" aria-labelledby="pol-del-title" className="relative z-10 w-full max-w-sm bg-card shadow-modal p-6">
            <span className="index-card-rule" aria-hidden="true" />
            <h3 id="pol-del-title" className="font-display text-lg font-semibold text-ink mb-2">Delete policy</h3>
            <p className="text-xs text-ink-fade leading-relaxed">
              Delete <span className="text-ink font-medium">"{deleteTarget.title}"</span>? The assistant will stop quoting it
              immediately. This cannot be undone{deleteTarget.status === 'active' ? '; set it to Draft instead to just hide it' : ''}.
            </p>
            <div className="flex gap-2 mt-5 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold font-display text-ink border border-smoke bg-transparent hover:bg-ink/5 rounded-md transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold font-display text-void bg-stamp-red hover:bg-stamp-red/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer"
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

export default PoliciesTab;