// Suggestions for the product form. Category and fit are free text in the DB;
// these only feed the <datalist> so entries stay consistent.
export const CATEGORIES = ['T-Shirts', 'Hoodies & Sweatshirts', 'Jackets', 'Bottoms', 'Accessories']

export const FITS = ['Oversized', 'Boxy', 'Relaxed', 'Regular', 'Straight', 'Baggy', 'Loose', 'One Size']

// One-click size sets for the stock editor
export const SIZE_PRESETS: { label: string; sizes: string[] }[] = [
  { label: 'S – XXL', sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
  { label: 'Waist 28 – 36', sizes: ['28', '30', '32', '34', '36'] },
  { label: 'One size', sizes: ['One Size'] },
]
