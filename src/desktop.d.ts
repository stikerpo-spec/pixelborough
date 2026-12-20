type UpdateRelease = { version: string; file: string; sha256: string; notes: string[] }
type DownloadProgress = { state: 'progress' | 'failed'; received?: number; total?: number }
type UpdateStatus = { version: string; notes: string[]; unseen: boolean; release: UpdateRelease | null; error?: string }
interface Window {
  prismDesktop?: {
    checkUpdate: () => Promise<UpdateStatus>
    getUpdateState: () => UpdateStatus | null
    downloadUpdate: () => Promise<boolean>
    markUpdatesSeen: () => Promise<void>
    storageGet: (key: string) => string | null
    storageSet: (key: string, value: string) => boolean
    toggleFullscreen: () => Promise<boolean>
    onDownload: (callback: (progress: DownloadProgress) => void) => () => void
  }
}
