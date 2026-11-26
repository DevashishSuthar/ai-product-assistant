import { Circle, Clock, AlertTriangle, X, Trophy, Star, Sparkles, Tag } from 'lucide-react'
import type { ReactNode } from 'react'

// Product label variants
export type ProductLabel = 'bestseller' | 'top-rated' | 'new' | 'sale'
// System status variants
export type Status = 'indexed' | 'pending' | 'failed' | 'healthy' | 'degraded' | 'down'
export type BadgeVariant = ProductLabel | Status

interface BadgeConfig {
  icon?: ReactNode
  label: string
  className: string
}

const BADGE_MAP: Record<BadgeVariant, BadgeConfig> = {
  // Product labels
  bestseller:  { icon: <Trophy size={10} />,   label: 'Bestseller', className: 'bg-amber-500/12 text-amber-500 border-amber-500/25' },
  'top-rated': { icon: <Star size={10} />,      label: 'Top Rated',  className: 'bg-green-500/12 text-green-500 border-green-500/25' },
  new:         { icon: <Sparkles size={10} />,  label: 'New',        className: 'bg-accent-blue-subtle text-accent-blue-light border-accent-border' },
  sale:        { icon: <Tag size={10} />,        label: 'Sale',       className: 'bg-red-500/12   text-red-500   border-red-500/25'   },
  // System status
  indexed:  { icon: <Circle size={8} className="fill-current" />, label: 'Indexed',  className: 'bg-green-500/10 text-green-300 border-green-500/20' },
  healthy:  { icon: <Circle size={8} className="fill-current" />, label: 'Healthy',  className: 'bg-green-500/10 text-green-300 border-green-500/20' },
  pending:  { icon: <Clock size={10} />,                          label: 'Pending',  className: 'bg-amber-500/10 text-amber-300 border-amber-500/20' },
  degraded: { icon: <AlertTriangle size={10} />,                  label: 'Degraded', className: 'bg-amber-500/10 text-amber-300 border-amber-500/20' },
  failed:   { icon: <X size={10} />,                              label: 'Failed',   className: 'bg-red-500/10   text-red-300   border-red-500/20'   },
  down:     { icon: <X size={10} />,                              label: 'Down',     className: 'bg-red-500/10   text-red-300   border-red-500/20'   },
}

interface BadgeProps {
  variant: BadgeVariant
}

const Badge = ({ variant }: BadgeProps) => {
  const { icon, label, className } = BADGE_MAP[variant]
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-chip border font-semibold tracking-[0.04em] ${className}`}
    >
      {icon}
      {label}
    </span>
  )
}

export default Badge
