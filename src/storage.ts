const compatibilityKey = 'prism-run.skin.v1'
const extrasKey = '__prismExtras'

function parseObject(raw: string | null): Record<string, unknown> {
  if (!raw) return {}
  try {
    const value = JSON.parse(raw)
    if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>
    if (typeof value === 'string') return { skin: value }
  } catch { /* Older versions stored the selected skin as plain text. */ }
  return {}
}

function readCompatExtra(key: string): string | null {
  if (typeof window === 'undefined' || key === compatibilityKey) return null
  try {
    const raw = window.prismDesktop?.storageGet(compatibilityKey) ?? localStorage.getItem(compatibilityKey)
    const value = parseObject(raw)[extrasKey]
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null
    const stored = (value as Record<string, unknown>)[key]
    return typeof stored === 'string' ? stored : null
  } catch { return null }
}

function saveCompatExtra(key: string, value: string): void {
  const raw = window.prismDesktop?.storageGet(compatibilityKey) ?? localStorage.getItem(compatibilityKey)
  const previous = parseObject(raw)
  const extra = previous[extrasKey] && typeof previous[extrasKey] === 'object' && !Array.isArray(previous[extrasKey])
    ? previous[extrasKey] as Record<string, unknown> : {}
  const merged = JSON.stringify({ ...previous, [extrasKey]: { ...extra, [key]: value } })
  if (window.prismDesktop?.storageSet(compatibilityKey, merged)) return
  localStorage.setItem(compatibilityKey, merged)
}

export function getPlayerValue(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.prismDesktop) {
      const value = window.prismDesktop.storageGet(key)
      if (value !== null) return value
      const previous = localStorage.getItem(key)
      if (previous !== null) window.prismDesktop.storageSet(key, previous)
      return previous ?? readCompatExtra(key)
    }
    return localStorage.getItem(key)
  } catch { return null }
}
export function setPlayerValue(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.prismDesktop) {
      if (key === compatibilityKey) {
        const previous = parseObject(window.prismDesktop.storageGet(compatibilityKey) ?? localStorage.getItem(compatibilityKey))
        const incoming = parseObject(value)
        const oldExtras = previous[extrasKey]
        const newExtras = incoming[extrasKey]
        const merged = oldExtras && typeof oldExtras === 'object' && !Array.isArray(oldExtras) && !(newExtras && typeof newExtras === 'object')
          ? JSON.stringify({ ...previous, ...incoming, [extrasKey]: oldExtras }) : value
        if (window.prismDesktop.storageSet(key, merged)) return
        localStorage.setItem(key, merged)
        return
      }
      if (window.prismDesktop.storageSet(key, value)) return
      saveCompatExtra(key, value)
    }
    else localStorage.setItem(key, value)
  } catch { /* Storage is optional. */ }
}
