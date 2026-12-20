import test from 'node:test'
import assert from 'node:assert/strict'
import updates from '../desktop/updates.cjs'

const release = {
  tag_name: 'v1.1.12', draft: false, prerelease: false, body: 'Neue Version',
  assets: [{ name: 'Prism-Run-Arena-1.1.12-win-x64.exe', browser_download_url: 'https://github.com/stikerpo-spec/pixelborough/releases/download/v1.1.12/Prism-Run-Arena-1.1.12-win-x64.exe' }],
}
test('updates compare numeric versions and select the Windows download', () => {
  assert.equal(updates.isNewer('v1.1.12', '1.1.9'), true)
  assert.equal(updates.isNewer('1.1.9', '1.1.12'), false)
  assert.equal(updates.isNewer('invalid', '1.1.0'), false)
  assert.equal(updates.readRelease(release, '1.1.0').version, '1.1.12')
  assert.equal(updates.readRelease(release, '1.1.12'), null)
  assert.equal(updates.readRelease({ ...release, prerelease: true }, '1.1.0'), null)
  assert.equal(updates.readRelease({ ...release, assets: [] }, '1.1.0'), null)
})
test('release checks handle missing releases and service errors', async () => {
  assert.equal(await updates.checkRelease('1.1.0', async () => ({ status: 404 })), null)
  await assert.rejects(() => updates.checkRelease('1.1.0', async () => ({ status: 503, ok: false })))
  assert.equal((await updates.checkRelease('1.1.0', async () => ({ status: 200, ok: true, json: async () => release }))).version, '1.1.12')
})
