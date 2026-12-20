import { getPlayerValue, setPlayerValue } from './storage.ts'

export type Reward = { level: number; id: string; name: string; kind: 'trail' | 'badge' | 'skin'; color?: string }
export const XP_PER_LEVEL = 250
export const XP_PER_PRISM = 10
export const rewards: readonly Reward[] = [
  { level: 1, id: 'mint', name: 'Mintspur', kind: 'trail', color: '#67f5d0' },
  { level: 2, id: 'scout', name: 'Prismen-Scout', kind: 'badge' },
  { level: 3, id: 'sky', name: 'Himmelsspur', kind: 'trail', color: '#70baff' },
  { level: 4, id: 'runner', name: 'Arena-Runner', kind: 'badge' },
  { level: 5, id: 'sun', name: 'Sonnenspur', kind: 'trail', color: '#ffcb64' },
  { level: 6, id: 'spark', name: 'Funkenjäger', kind: 'badge' },
  { level: 7, id: 'rose', name: 'Rosaspur', kind: 'trail', color: '#ff83ba' },
  { level: 8, id: 'skin-elipopeli', name: 'Elipopeli 256 (General)', kind: 'skin' },
  { level: 9, id: 'navigator', name: 'Navigator', kind: 'badge' },
  { level: 10, id: 'violet', name: 'Violettspur', kind: 'trail', color: '#b28aff' },
  { level: 11, id: 'ace', name: 'Arena-Ass', kind: 'badge' },
  { level: 12, id: 'ice', name: 'Eisspur', kind: 'trail', color: '#a3f4ff' },
  { level: 13, id: 'voyager', name: 'Weitläufer', kind: 'badge' },
  { level: 14, id: 'lime', name: 'Limettenspur', kind: 'trail', color: '#c4f36c' },
  { level: 15, id: 'comet', name: 'Kometenläufer', kind: 'badge' },
  { level: 16, id: 'ember', name: 'Glutspur', kind: 'trail', color: '#ff8858' },
  { level: 17, id: 'star', name: 'Prismen-Star', kind: 'badge' },
  { level: 18, id: 'aurora', name: 'Auroraspur', kind: 'trail', color: '#66e9e3' },
  { level: 19, id: 'legend', name: 'Arena-Legende', kind: 'badge' },
  { level: 20, id: 'skin-stikerpo', name: 'Stikerpo (Boss)', kind: 'skin' },
]
export type SeasonProfile = { skin: string; claimed: string[]; trail: string; badge: string }
const profileKey = 'prism-run.skin.v1'
export function loadSeason(): SeasonProfile {
  const raw = getPlayerValue(profileKey)
  const empty = { skin: 'mossbyte', claimed: [], trail: '', badge: '' }
  if (!raw) return empty
  if (!raw.startsWith('{')) return { ...empty, skin: raw }
  try {
    const data = JSON.parse(raw)
    const claimed = Array.isArray(data.claimed) ? data.claimed.filter((id: unknown) => rewards.some(r => r.id === id)) : []
    return { skin: typeof data.skin === 'string' ? data.skin : 'mossbyte', claimed,
      trail: claimed.includes(data.trail) && rewards.some(r => r.id === data.trail && r.kind === 'trail') ? data.trail : '',
      badge: claimed.includes(data.badge) && rewards.some(r => r.id === data.badge && r.kind === 'badge') ? data.badge : '' }
  } catch { return empty }
}
export function saveSeason(profile: SeasonProfile) { setPlayerValue(profileKey, JSON.stringify(profile)) }
export function seasonXP(prisms: number) { return Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(prisms)) * XP_PER_PRISM) }
export function canClaim(id: string, prisms: number, profile: SeasonProfile) {
  const reward = rewards.find(r => r.id === id)
  return !!reward && !profile.claimed.includes(id) && seasonXP(prisms) >= reward.level * XP_PER_LEVEL
}
export function claimReward(id: string, prisms: number, profile: SeasonProfile): SeasonProfile {
  if (!canClaim(id, prisms, profile)) return profile
  const reward = rewards.find(r => r.id === id)!
  return { ...profile, claimed: [...profile.claimed, id],
    ...(reward.kind === 'trail' && !profile.trail ? { trail: id } : {}),
    ...(reward.kind === 'badge' && !profile.badge ? { badge: id } : {}) }
}
export function equippedReward(id: string, kind: 'trail' | 'badge') {
  return rewards.find(r => r.id === id && r.kind === kind)
}
