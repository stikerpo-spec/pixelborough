import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { skins, isSkinId, loadSkin, saveSkin, addProgress, loadProgress, isSkinUnlocked } from '../src/skins.ts'
import { loadSeason, saveSeason, claimReward } from '../src/season.ts'

const models = new URL('../public/models/', import.meta.url)

function readGlb(name) {
  const bytes = readFileSync(new URL(name + '.glb', models))
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', name + ' magic')
  assert.equal(bytes.readUInt32LE(4), 2, name + ' version')
  assert.equal(bytes.readUInt32LE(8), bytes.length, name + ' total length')
  const jsonLength = bytes.readUInt32LE(12)
  assert.equal(jsonLength % 4, 0)
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON')
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength))
  assert.equal(gltf.asset.version, '2.0')
  assert.ok(gltf.scenes?.[gltf.scene ?? 0]?.nodes?.length, name + ' scene')
  assert.ok(gltf.meshes?.length, name + ' meshes')
  assert.ok(gltf.materials?.length, name + ' materials')
  const binaryOffset = 20 + jsonLength
  assert.ok(binaryOffset + 8 <= bytes.length, name + ' binary chunk')
  const binLength = bytes.readUInt32LE(binaryOffset)
  assert.equal(bytes.toString('ascii', binaryOffset + 4, binaryOffset + 8), 'BIN\0')
  assert.equal(binaryOffset + 8 + binLength, bytes.length)
  assert.ok(gltf.buffers[0].byteLength <= binLength)
  for (const mesh of gltf.meshes) {
    assert.ok(mesh.primitives.length)
    for (const primitive of mesh.primitives) {
      const position = gltf.accessors[primitive.attributes.POSITION]
      assert.ok(position?.count > 0, name + ' vertex positions')
      assert.equal(position.type, 'VEC3')
      if (primitive.material !== undefined) assert.ok(gltf.materials[primitive.material])
    }
  }
  return gltf
}

test('skin catalog has unique ids and model keys', () => {
  assert.equal(skins.length, 5)
  assert.equal(new Set(skins.map(s => s.id)).size, 5)
  assert.equal(new Set(skins.map(s => s.modelKey)).size, 5)
  assert.equal(skins[0].name, 'Stikerpo (Boss)')
  assert.equal(skins[1].name, 'Elipopeli 256 (General)')
  for (const skin of skins) {
    assert.ok(isSkinId(skin.id))
    assert.equal(skin.modelKey, 'skin-' + skin.id)
    assert.match(skin.primary, /^#[0-9a-f]{6}$/i)
    assert.match(skin.accent, /^#[0-9a-f]{6}$/i)
  }
  assert.equal(isSkinId('unknown'), false)
  assert.equal(isSkinId(null), false)
})

test('skin selection persists and falls back when storage is invalid or unavailable', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const values = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  } })
  try {
    assert.equal(loadSkin(), 'mossbyte')
    saveSkin('stikerpo')
    assert.equal(loadSkin(), 'mossbyte')
    assert.equal(addProgress(99), 99)
    assert.equal(isSkinUnlocked('stikerpo', loadProgress()), false)
    assert.equal(addProgress(101), 200)
    assert.equal(isSkinUnlocked('elipopeli', loadProgress()), false)
    saveSeason(claimReward('skin-elipopeli', loadProgress(), loadSeason()))
    saveSkin('elipopeli')
    assert.equal(loadSkin(), 'elipopeli')
    assert.equal(isSkinUnlocked('stikerpo', loadProgress()), false)
    assert.equal(addProgress(300), 500)
    saveSeason(claimReward('skin-stikerpo', loadProgress(), loadSeason()))
    saveSkin('stikerpo')
    assert.equal(loadSkin(), 'stikerpo')
    saveSkin('mossbyte')
    assert.equal(loadSkin(), 'mossbyte')
    saveSkin('not-a-skin')
    assert.equal(loadSkin(), 'mossbyte')
    values.set('prism-run.skin.v1', 'invalid')
    assert.equal(loadSkin(), 'mossbyte')
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('unavailable') } })
    assert.equal(loadSkin(), 'mossbyte')
    assert.doesNotThrow(() => saveSkin('novabloom'))
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('all skin GLBs contain the named animation pivots and geometry', () => {
  const pivots = ['arm_l', 'arm_r', 'body', 'head', 'leg_l', 'leg_r']
  for (const skin of skins) {
    const gltf = readGlb(skin.modelKey)
    const root = gltf.nodes.find(n => n.name === skin.id)
    assert.ok(root?.children?.length >= pivots.length, skin.id + ' root')
    for (const name of pivots) {
      const index = gltf.nodes.findIndex(n => n.name === name)
      assert.ok(index >= 0, skin.id + ' ' + name)
      assert.ok(root.children.includes(index), skin.id + ' pivot hierarchy ' + name)
      const pivot = gltf.nodes[index]
      assert.ok(pivot.translation?.length === 3, skin.id + ' pivot position ' + name)
      assert.ok(pivot.children?.some(i => Number.isInteger(gltf.nodes[i]?.mesh)), skin.id + ' pivot mesh ' + name)
    }
  }
})

test('arena environment assets are valid binary glTF scenes', () => {
  for (const name of ['arch', 'avatar', 'beacon', 'crystal', 'pillar', 'platform', 'environment-horizon', 'environment-trim', 'environment-facades']) {
    readGlb(name)
  }
})

test('skin portraits are 768px RGBA PNGs', () => {
  for (const skin of skins) {
    const bytes = readFileSync(new URL('../public/portraits/' + skin.id + '.png', import.meta.url))
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(bytes.readUInt32BE(16), 768)
    assert.equal(bytes.readUInt32BE(20), 768)
    assert.equal(bytes[25], 6)
  }
})
