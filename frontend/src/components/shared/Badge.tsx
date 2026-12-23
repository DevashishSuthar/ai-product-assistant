import { Circle, Clock, AlertTriangle, X } from 'lucide-react'
import type { ReactNode } from 'react'

// Publishing state of a product or policy
export type PublishStatus = 'active' | 'draft'
// System status variants
export type Status = 'indexed' | 'not-indexed' | 'pending' | 'failed' | 'healthy' | 'degraded' | 'down'
export type BadgeVariant = PublishStatus | Status

interface BadgeConfig {
  icon?: ReactNode
  label: string
  className: string
}

const BADGE_MAP: Record<BadgeVariant, BadgeConfig> = {
  // Publishing state
  active: { label: 'Active', className: 'text-stamp-green border border-stamp-green/40' },
  draft: { label: 'Draft', className: 'text-ink-fade border border-line' },
  // System status
  indexed: { icon: <Circle size={7} className="fill-current" />, label: 'Indexed', className: 'text-stamp-green bg-stamp-green/10' },
  'not-indexed': { icon: <X size={9} />, label: 'Not indexed', className: 'text-stamp-red bg-stamp-red/10' },
  healthy: { icon: <Circle size={7} className="fill-current" />, label: 'Healthy', className: 'text-stamp-green bg-stamp-green/10' },
  pending: { icon: <Clock size={9} />, label: 'Pending', className: 'text-paper-kraft-darker bg-paper-kraft/10' },
  degraded: { icon: <AlertTriangle size={9} />, label: 'Degraded', className: 'text-paper-kraft-darker bg-paper-kraft/10' },
  failed: { icon: <X size={9} />, label: 'Failed', className: 'text-stamp-red bg-stamp-red/10' },
  down: { icon: <X size={9} />, label: 'Down', className: 'text-stamp-red bg-stamp-red/10' },
}

interface BadgeProps {
  variant: BadgeVariant
}

const Badge = ({ variant }: BadgeProps) => {
  const { icon, label, className } = BADGE_MAP[variant]
  return (
    <span
      className={`inline-flex items-center gap-1 text-2xs px-1.5 py-0.5 rounded-xs font-medium ${className}`}
    >
      {icon}
      {label}
    </span>
  )
}

export default Badge;