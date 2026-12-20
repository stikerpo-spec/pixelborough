const RELEASE_API = 'https://api.github.com/repos/stikerpo-spec/pixelborough/releases/latest'

function versionParts(value) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(value || ''))
  return match ? match.slice(1).map(Number) : null
}

function isNewer(candidate, current) {
  const a = versionParts(candidate), b = versionParts(current)
  if (!a || !b) return false
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i]
  }
  return false
}

function readRelease(release, current) {
  if (!release || release.draft || release.prerelease || !isNewer(release.tag_name, current)) return null
  const asset = Array.isArray(release.assets) && release.assets.find(a =>
    /^Prism-Run-Arena-[\d.]+-win-x64\.exe$/.test(a.name) && typeof a.browser_download_url === 'string')
  if (!asset) return null
  const expected = 'https://github.com/stikerpo-spec/pixelborough/releases/download/'
  if (!asset.browser_download_url.startsWith(expected)) return null
  return { version: release.tag_name.replace(/^v/, ''), name: asset.name, url: asset.browser_download_url,
    notes: typeof release.body === 'string' ? release.body.slice(0, 3000) : '' }
}

async function checkRelease(current, fetcher = fetch) {
  const response = await fetcher(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(12000) })
  if (response.status === 404) return null
  if (!response.ok) throw new Error('Update-Dienst nicht erreichbar.')
  return readRelease(await response.json(), current)
}

module.exports = { isNewer, readRelease, checkRelease }
