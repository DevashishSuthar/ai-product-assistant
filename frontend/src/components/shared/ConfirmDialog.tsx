import type { ReactNode } from 'react'
import Button from './Button'
import Modal from './Modal'

interface ConfirmDialogProps {
  title: string
  children: ReactNode
  confirmLabel?: string
  busyLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** "Are you sure?" dialog for destructive actions (delete product, delete policy). */
const ConfirmDialog = ({
  title,
  children,
  confirmLabel = 'Delete',
  busyLabel = 'Deleting…',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => (
  <Modal role="alertdialog" labelledBy="confirm-title" onClose={() => !busy && onCancel()}>
    <h3 id="confirm-title" className="text-lg font-semibold text-ink mb-2">{title}</h3>
    <div className="text-xs text-ink-fade leading-relaxed">{children}</div>
    <div className="flex gap-2 mt-5 justify-end">
      <Button variant="ghost" size="md" onClick={onCancel} disabled={busy}>Cancel</Button>
      <Button variant="danger" size="md" onClick={onConfirm} disabled={busy}>
        {busy ? busyLabel : confirmLabel}
      </Button>
    </div>
  </Modal>
)

export default ConfirmDialog
