import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import updates from '../desktop/updates.cjs'

test('versions and feed are compared numerically', async () => {
  assert.equal(updates.isNewer('1.2.10', '1.2.9'), true)
  assert.equal(updates.isNewer('invalid', '1.2.0'), false)
  const manifest = { version: '1.2.1', file: 'prism-content-1.2.1.json.gz', sha256: 'a'.repeat(64), notes: ['Neu'] }
  assert.deepEqual(await updates.checkUpdate('1.2.0', async () => ({ ok: true, json: async () => manifest })), manifest)
  assert.equal(await updates.checkUpdate('1.2.1', async () => ({ ok: true, json: async () => manifest })), null)
  await assert.rejects(() => updates.checkUpdate('1.2.0', async () => ({ ok: false })))
})

test('content installs, persists and is marked seen', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prism-update-'))
  try {
    const pack = gzipSync(JSON.stringify({ version: '1.2.1', files: [
      { name: 'index.html', data: Buffer.from('<html>Game</html>').toString('base64') },
      { name: 'assets/game.js', data: Buffer.from('game').toString('base64') },
    ] }))
    const manifest = { version: '1.2.1', file: 'prism-content-1.2.1.json.gz',
      sha256: createHash('sha256').update(pack).digest('hex'), notes: ['Neu'] }
    await updates.installUpdate(root, manifest, async () => new Response(pack))
    const state = await updates.readState(root, '1.2.0')
    assert.equal(state.version, '1.2.1')
    assert.equal(state.unseen, true)
    assert.equal(await fs.readFile(state.index, 'utf8'), '<html>Game</html>')
    await updates.markSeen(root, state.version)
    assert.equal((await updates.readState(root, '1.2.0')).unseen, false)
    await assert.rejects(() => updates.installUpdate(root, { ...manifest, sha256: '0'.repeat(64) }, async () => new Response(pack)))
  } finally { await fs.rm(root, { recursive: true, force: true }) }
})
