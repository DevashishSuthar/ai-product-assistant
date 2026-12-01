import type { SizeStock } from '../../types/api'
import { SIZE_PRESETS } from '../../constants/catalog'

interface Props {
  value: SizeStock
  onChange: (next: SizeStock) => void
}

const SizeStockEditor = ({ value, onChange }: Props) => {
  const sizes = Object.keys(value)

  // Switching preset keeps quantities for sizes that exist in both sets
  const applyPreset = (preset: string[]) => {
    const next: SizeStock = {}
    for (const size of preset) next[size] = value[size] ?? 0
    onChange(next)
  }

  const setQty = (size: string, raw: string) => {
    const qty = Math.max(0, Math.floor(Number(raw)) || 0)
    onChange({ ...value, [size]: qty })
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {SIZE_PRESETS.map(p => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p.sizes)}
            className="px-2 py-1 text-2xs rounded-md border border-line bg-transparent text-ink-fade hover:text-ink hover:border-ink-faint cursor-pointer transition-colors"
          >
            {p.label}
          </button>
        ))}
        {sizes.length > 0 && (
          <button
            type="button"
            onClick={() => onChange({})}
            className="px-2 py-1 text-2xs rounded-md border-none bg-transparent text-ink-faint hover:text-stamp-red cursor-pointer transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {sizes.length === 0 ? (
        <p className="text-2xs text-ink-faint">Pick a size set to track stock. Leave empty if you don't track sizes.</p>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {sizes.map(size => (
            <label key={size} className="flex flex-col gap-0.5">
              <span className={`text-2xs ${value[size] === 0 ? 'text-stamp-red' : 'text-ink-fade'}`}>{size}</span>
              <input
                type="number"
                min="0"
                step="1"
                value={value[size]}
                onChange={e => setQty(size, e.target.value)}
                aria-label={`Stock for size ${size}`}
                className="w-full px-0 py-1 bg-transparent border-0 border-b border-ink-faint focus:border-ink rounded-none text-sm text-ink outline-none transition-colors"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

export default SizeStockEditor
