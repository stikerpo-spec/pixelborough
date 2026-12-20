import test from 'node:test'
import assert from 'node:assert/strict'
import { loadLeaderboard, recordScore } from '../src/multiplayer.ts'

test('local leaderboard sorts, persists, and limits entries', () => {
  const data = new Map()
  globalThis.localStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  }
  assert.deepEqual(loadLeaderboard(), [])
  for (let i = 0; i < 12; i++) recordScore('Runner ' + i, i)
  const board = loadLeaderboard()
  assert.equal(board.length, 10)
  assert.equal(board[0].score, 11)
  assert.equal(board[9].score, 2)
  delete globalThis.localStorage
})

test('leaderboard handles unavailable storage', () => {
  globalThis.localStorage = { getItem() { throw new Error('unavailable') }, setItem() { throw new Error('unavailable') } }
  assert.deepEqual(loadLeaderboard(), [])
  assert.equal(recordScore('  ', -5)[0].score, 0)
  assert.equal(recordScore('  ', -5)[0].name, 'Runner')
  delete globalThis.localStorage
})
