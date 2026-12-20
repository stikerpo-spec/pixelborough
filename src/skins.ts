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
  unlockAt?: number
}

export const skins: readonly Skin[] = [
  { id: 'stikerpo', name: 'Stikerpo (Boss)', modelKey: 'skin-stikerpo', series: 'Boss',
    description: 'Ein königlicher Arena-Look mit markanten Akzenten.',
    primary: '#7048c8', accent: '#f7c65c', symbol: 'crown', unlockAt: 500 },
  { id: 'elipopeli', name: 'Elipopeli 256 (General)', modelKey: 'skin-elipopeli', series: 'General',
    description: 'Ein klarer, technischer Look für schnelle Runden.',
    primary: '#087f8c', accent: '#42e8d0', symbol: 'shield', unlockAt: 200 },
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
const progressKey = 'prism-run.progress.v1'
export function loadProgress(): number {
  try {
    const value = Number(getPlayerValue(progressKey) || 0)
    return Number.isSafeInteger(value) && value >= 0 ? value : 0
  } catch { return 0 }
}
export function addProgress(score: number): number {
  const total = Math.min(Number.MAX_SAFE_INTEGER, loadProgress() + (Number.isSafeInteger(score) && score > 0 ? score : 0))
  setPlayerValue(progressKey, String(total))
  return total
}
export function isSkinUnlocked(id: SkinId, progress: number): boolean {
  const skin = skins.find(item => item.id === id)
  return !!skin && (!skin.unlockAt || progress >= skin.unlockAt && loadSeason().claimed.includes('skin-' + id))
}
export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && skins.some(skin => skin.id === value)
}
export function loadSkin(): SkinId {
  try {
    const stored = loadSeason().skin
    return isSkinId(stored) && isSkinUnlocked(stored, loadProgress()) ? stored : 'mossbyte'
  } catch { return 'mossbyte' }
}
export function saveSkin(id: SkinId): void {
  if (!isSkinId(id) || !isSkinUnlocked(id, loadProgress())) return
  saveSeason({ ...loadSeason(), skin: id })
}
import { getPlayerValue, setPlayerValue } from './storage.ts'
import { loadSeason, saveSeason } from './season.ts'

