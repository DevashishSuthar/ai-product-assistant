const TONES = {
  green: 'text-stamp-green',
  amber: 'text-paper-kraft-darker',
  red: 'text-stamp-red',
} as const

interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  /** Colours the number. Leave out for the default text colour. */
  tone?: keyof typeof TONES
}

const StatCard = ({ label, value, sub, tone }: StatCardProps) => (
  <div className="bg-card border border-line rounded-md px-4 py-3.5 shadow-card">
    <p className="text-2xs text-ink-fade font-semibold mb-2.5">{label}</p>
    <p className={`text-3xl font-semibold leading-none ${tone ? TONES[tone] : 'text-ink'}`}>{value}</p>
    {sub && <p className="text-2xs text-ink-fade mt-1.5">{sub}</p>}
  </div>
)

export default StatCard;