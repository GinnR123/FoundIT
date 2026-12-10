export const CATEGORIES = [
  { value: 'Wallet / Bag', label: 'Wallets & bags' },
  { value: 'ID / Document', label: 'IDs & documents' },
  { value: 'Gadget', label: 'Electronics' },
  { value: 'Keys', label: 'Keys' },
  { value: 'Pet', label: 'Pets' },
  { value: 'Clothing / Accessory', label: 'Clothing & accessories' },
  { value: 'Other', label: 'Other' },
]

const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map(({ value, label }) => [value, label]))

export function getCategoryLabel(value) {
  return CATEGORY_LABELS[value] || value
}
