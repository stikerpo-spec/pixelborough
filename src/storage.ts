export function getPlayerValue(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.prismDesktop) {
      const value = window.prismDesktop.storageGet(key)
      if (value !== null) return value
      const previous = localStorage.getItem(key)
      if (previous !== null) window.prismDesktop.storageSet(key, previous)
      return previous
    }
    return localStorage.getItem(key)
  } catch { return null }
}
export function setPlayerValue(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.prismDesktop) window.prismDesktop.storageSet(key, value)
    else localStorage.setItem(key, value)
  } catch { /* Storage is optional. */ }
}
