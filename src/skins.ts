export type SkinId = 'stikerpo' | 'elipopeli' | 'mossbyte' | 'novabloom' | 'citrusglide'

export type Skin = {
  id: SkinId
  name: string
  modelKey: string
  series: string
  description: string
  primary: string
  accent: string
  symbol: 'crown' | 'shield' | 'leaf' | 'spark' | 'sun'
}

export const skins: readonly Skin[] = [
  { id: 'stikerpo', name: 'Stikerpo (Boss)', modelKey: 'skin-stikerpo', series: 'Boss',
    description: 'Ein königlicher Arena-Look mit markanten Akzenten.',
    primary: '#7048c8', accent: '#f7c65c', symbol: 'crown' },
  { id: 'elipopeli', name: 'Elipopeli 256 (General)', modelKey: 'skin-elipopeli', series: 'General',
    description: 'Ein klarer, technischer Look für schnelle Runden.',
    primary: '#087f8c', accent: '#42e8d0', symbol: 'shield' },
  { id: 'mossbyte', name: 'Mossbyte', modelKey: 'skin-mossbyte', series: 'Natur',
    description: 'Grüne Flächen und frische, leuchtende Details.',
    primary: '#23684a', accent: '#b7e85b', symbol: 'leaf' },
  { id: 'novabloom', name: 'Novabloom', modelKey: 'skin-novabloom', series: 'Nova',
    description: 'Ein farbenfroher Look mit futuristischen Konturen.',
    primary: '#572c72', accent: '#f26db0', symbol: 'spark' },
  { id: 'citrusglide', name: 'Citrusglide', modelKey: 'skin-citrusglide', series: 'Solar',
    description: 'Warme Sonnenfarben mit leuchtenden Highlights.',
    primary: '#f58c2f', accent: '#ffe5a6', symbol: 'sun' },
]

const key = 'prism-run.skin.v1'
export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && skins.some(skin => skin.id === value)
}
export function loadSkin(): SkinId {
  try {
    const stored = localStorage.getItem(key)
    return isSkinId(stored) ? stored : 'stikerpo'
  } catch { return 'stikerpo' }
}
export function saveSkin(id: SkinId): void {
  if (!isSkinId(id)) return
  try { localStorage.setItem(key, id) } catch { /* Storage is optional. */ }
}
