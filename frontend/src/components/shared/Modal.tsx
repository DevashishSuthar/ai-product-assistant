import type { ReactNode } from 'react'
import { useDialog } from '../../hooks/useDialog'

interface ModalProps {
  /** Called for Escape and for a click on the backdrop. Return early inside it to block closing (e.g. while saving). */
  onClose: () => void
  /** Accessible name; use `labelledBy` instead when the dialog shows a visible heading. */
  label?: string
  labelledBy?: string
  role?: 'dialog' | 'alertdialog'
  /** Tailwind classes for the panel, e.g. "max-w-lg p-6". */
  className?: string
  children: ReactNode
}

/** Backdrop + centered panel with focus handling. Every dialog in the app is built on this. */
const Modal = ({ onClose, label, labelledBy, role = 'dialog', className = 'max-w-sm p-6', children }: ModalProps) => {
  const dialogRef = useDialog(onClose)

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role={role}
        aria-modal="true"
        aria-label={label}
        aria-labelledby={labelledBy}
        className={`scale-in relative z-10 w-full max-h-[90vh] overflow-y-auto rounded-xl bg-carbon shadow-modal ${className}`}
      >
        {children}
      </div>
    </div>
  )
}

export default Modal
