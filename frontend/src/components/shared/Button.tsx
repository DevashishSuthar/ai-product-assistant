import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'ghost' | 'secondary' | 'danger' | 'danger-ghost'
export type ButtonSize = 'xs' | 'sm' | 'md'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:        'bg-accent-blue hover:bg-accent-hover text-white border-transparent',
  ghost:          'bg-accent-blue-subtle hover:bg-accent-blue-subtle border-accent-border text-accent-blue-light',
  secondary:      'bg-surface-overlay hover:bg-surface-elevated border-border-muted text-text-secondary hover:border-accent-border hover:text-accent-blue-light',
  danger:         'bg-red-600 hover:bg-red-500 text-white border-transparent',
  'danger-ghost': 'bg-red-500/10 hover:bg-red-500/20 border-red-500/25 text-red-400',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'text-2xs px-2.5 py-1',
  sm: 'text-xs  px-3.5 py-1.5',
  md: 'text-xs  px-4   py-2',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  children: ReactNode
}

const Button = ({
  variant = 'secondary',
  size = 'sm',
  className = '',
  children,
  ...props
}: ButtonProps) => {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border font-medium cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {children}
    </button>
  )
}

export default Button
