import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'ghost' | 'secondary' | 'danger' | 'danger-ghost'
export type ButtonSize = 'xs' | 'sm' | 'md'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-lime hover:bg-lime-hover text-void border-transparent',
  ghost: 'bg-transparent hover:bg-white/5 border-graphite text-mist',
  secondary: 'bg-white/5 hover:bg-white/10 border-transparent text-mist hover:text-ink',
  danger: 'bg-stamp-red hover:bg-stamp-red/90 text-void border-transparent',
  'danger-ghost': 'bg-transparent hover:bg-stamp-red/10 border-stamp-red/50 text-stamp-red',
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
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border font-medium cursor-pointer active:scale-[0.98] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {children}
    </button>
  )
}

export default Button
