type UpdateRelease = { version: string; name: string; url: string; notes: string }
type DownloadProgress = { state: 'progress' | 'completed' | 'cancelled' | 'failed'; received?: number; total?: number; path?: string }
interface Window {
  prismDesktop?: {
    checkUpdate: () => Promise<{ version: string; release: UpdateRelease | null; error?: string }>
    downloadUpdate: () => Promise<boolean>
    toggleFullscreen: () => Promise<boolean>
    onDownload: (callback: (progress: DownloadProgress) => void) => () => void
  }
}
