interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  color?: string
}

const StatCard = ({ label, value, sub, color }: StatCardProps) => (
  <div className="bg-surface-overlay border border-border-default rounded-xl px-5 py-4">
    <p className="text-[11px] text-text-subtle font-semibold uppercase tracking-[0.05em] mb-1.5">{label}</p>
    <p className="text-[26px] font-bold leading-none" style={{ color: color ?? 'var(--color-text-primary)' }}>{value}</p>
    {sub && <p className="text-xs text-text-subtle mt-1">{sub}</p>}
  </div>
)

export default StatCard