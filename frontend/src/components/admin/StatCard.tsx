import type { ReactNode } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  color?: string
  icon?: ReactNode
  trend?: 'up' | 'down'
  trendValue?: number
}

const StatCard = ({ label, value, sub, color, icon, trend, trendValue }: StatCardProps) => (
  <div className="bg-card border border-line rounded-md px-4 py-3.5 shadow-card">
    <div className="flex items-start justify-between mb-2.5">
      <p className="text-2xs text-ink-fade font-semibold">{label}</p>
      {icon && <div className="text-stamp-blue">{icon}</div>}
    </div>

    <div className="flex items-baseline gap-2">
      <p className="font-display text-3xl font-semibold leading-none" style={{ color: color ?? 'var(--color-ink)' }}>
        {value}
      </p>
      {trend && trendValue !== undefined && (
        <div className={`flex items-center gap-0.5 text-2xs font-semibold ${trend === 'up' ? 'text-stamp-green' : 'text-stamp-red'}`}>
          {trend === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {trendValue > 0 ? '+' : ''}{trendValue}%
        </div>
      )}
    </div>

    {sub && <p className="text-2xs text-ink-fade mt-1.5">{sub}</p>}
  </div>
)

export default StatCard;