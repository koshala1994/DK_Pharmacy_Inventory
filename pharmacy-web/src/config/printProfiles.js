const KEY = 'print_profile_v1'

// kind: 'roll' = POS roll (උස auto), 'page' = ස්ථාවර page size එකක්
export const BUILTIN = [
  { id: 'pos80', name: 'POS printer · 80mm (roll)', kind: 'roll', width: 80, contentWidth: 72, height: null, margin: 0, fontSize: 12 },
  { id: 'pos58', name: 'POS printer · 58mm (roll)', kind: 'roll', width: 58, contentWidth: 48, height: null, margin: 0, fontSize: 10 },
  { id: 'lq14', name: 'LQ-310 · 14cm × 14cm', kind: 'page', width: 140, height: 140, contentWidth: 128, margin: 6, fontSize: 11 },
  { id: 'a5', name: 'A5 (148 × 210 mm)', kind: 'page', width: 148, height: 210, contentWidth: 132, margin: 8, fontSize: 11 },
  { id: 'a4', name: 'A4 (210 × 297 mm)', kind: 'page', width: 210, height: 297, contentWidth: 190, margin: 10, fontSize: 12 },
]

const clamp = (n, lo, hi) => Math.min(Math.max(n, lo), hi)

export function loadSettings() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
}
export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage unavailable */ }
}

export function resolveProfile(s) {
  const id = s.id || 'pos80'
  if (id === 'custom') {
    const w = clamp(Number(s.width) || 140, 40, 300)
    const roll = !!s.roll
    const h = clamp(Number(s.height) || 140, 40, 420)
    const m = roll ? 0 : 5
    return {
      id: 'custom', name: 'Custom', kind: roll ? 'roll' : 'page', width: w,
      height: roll ? null : h, margin: m,
      contentWidth: roll ? Math.max(30, w - 8) : w - 2 * m,
      fontSize: w < 100 ? 10 : 11,
    }
  }
  return BUILTIN.find((p) => p.id === id) || BUILTIN[0]
}

// 110mm ට වැඩි paper වලට table layout, ඊට අඩු roll වලට ඉඩ පටු layout
export const isWide = (p) => p.width >= 110

// Print කරද්දී page size එක (page profiles වලට)
export function printCss(p) {
  const size = p.kind === 'page' ? `size: ${p.width}mm ${p.height}mm;` : ''
  return `@page { ${size} margin: ${p.margin}mm; } #receipt-print { width: ${p.contentWidth}mm; margin: 0 auto; }`
}