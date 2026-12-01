import { Circle, Clock, AlertTriangle, X, Trophy, Star, Sparkles, Tag } from 'lucide-react'
import type { ReactNode } from 'react'

// Product label variants
export type ProductLabel = 'bestseller' | 'top-rated' | 'new' | 'sale'
// System status variants
export type Status = 'indexed' | 'not-indexed' | 'pending' | 'failed' | 'healthy' | 'degraded' | 'down'
export type BadgeVariant = ProductLabel | Status

interface BadgeConfig {
  icon?: ReactNode
  label: string
  className: string
}

const BADGE_MAP: Record<BadgeVariant, BadgeConfig> = {
  // Product labels
  bestseller: { icon: <Trophy size={9} />, label: 'Bestseller', className: 'text-paper-kraft-darker bg-paper-kraft/10' },
  'top-rated': { icon: <Star size={9} />, label: 'Top Rated', className: 'text-stamp-green bg-stamp-green/10' },
  new: { icon: <Sparkles size={9} />, label: 'New', className: 'text-stamp-blue bg-stamp-blue/10' },
  sale: { icon: <Tag size={9} />, label: 'Sale', className: 'text-stamp-red bg-stamp-red/10' },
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