import test from 'node:test'
import assert from 'node:assert/strict'
import { canClaim, claimReward, loadSeason, saveSeason, rewards, seasonXP, XP_PER_LEVEL } from '../src/season.ts'

test('season has distinct rewards and the boss is the final reward', () => {
  assert.equal(rewards.length, 20)
  assert.equal(new Set(rewards.map(r => r.id)).size, 20)
  assert.deepEqual(rewards.map(r => r.level), Array.from({ length: 20 }, (_, i) => i + 1))
  assert.equal(rewards.at(-1).id, 'skin-stikerpo')
  assert.equal(seasonXP(500), 20 * XP_PER_LEVEL)
})
test('rewards require XP and can be claimed once', () => {
  const values = new Map()
  globalThis.localStorage = { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
  try {
    let profile = loadSeason()
    assert.equal(canClaim('skin-elipopeli', 199, profile), false)
    assert.equal(canClaim('skin-elipopeli', 200, profile), true)
    assert.equal(canClaim('skin-stikerpo', 499, profile), false)
    assert.equal(canClaim('skin-stikerpo', 500, profile), true)
    profile = claimReward('mint', 25, profile)
    assert.equal(profile.trail, 'mint')
    assert.equal(claimReward('mint', 25, profile), profile)
    saveSeason(profile)
    assert.deepEqual(loadSeason(), profile)
    values.set('prism-run.skin.v1', 'elipopeli')
    assert.equal(loadSeason().skin, 'elipopeli')
  } finally { delete globalThis.localStorage }
})
