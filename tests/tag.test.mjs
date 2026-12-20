import test from 'node:test'
import assert from 'node:assert/strict'
import { canTag, createGame, stepGame, TAG_SECONDS, TAG_COOLDOWN } from '../src/simulation.ts'
import { ArenaRoom } from '../src/multiplayer.ts'

const idle = { forward: 0, strafe: 0, jump: false, yaw: 0 }
test('tagging requires proximity and similar height', () => {
  assert.equal(canTag({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), true)
  assert.equal(canTag({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }), false)
  assert.equal(canTag({ x: 0, y: 0, z: 0 }, { x: 0, y: 3, z: 0 }), false)
})
test('a tag pauses collection and has a cooldown', () => {
  const game = createGame(1)
  game.player.position = { x: 8, y: .01, z: 8 }
  game.bots[0].position = { x: 8.8, y: .01, z: 8 }
  stepGame(game, { ...idle, tag: true }, .02)
  assert.ok(game.bots[0].taggedRemaining > 0)
  assert.ok(game.player.tagCooldown > 0)
  assert.equal(game.tagMessage, 'Gegner abgeklatscht!')
  const score = game.bots[0].score
  game.orbs = [{ id: 'test', position: { ...game.bots[0].position, y: 1 }, active: true, respawn: 0 }]
  game.player.position = { x: -18, y: .01, z: 18 }
  stepGame(game, idle, .02)
  assert.equal(game.bots[0].score, score)
  for (let t = 0; t < TAG_COOLDOWN + TAG_SECONDS; t += .1) stepGame(game, idle, .1)
  assert.equal(game.player.tagCooldown, 0)
})
test('bots can tag the player', () => {
  const game = createGame(1)
  game.player.position = { x: 8, y: .01, z: 8 }
  game.bots[0].position = { x: 8.7, y: .01, z: 8 }
  stepGame(game, idle, .02)
  assert.ok(game.player.taggedRemaining > 0)
  assert.match(game.tagMessage, /Abgeklatscht/)
})
test('room relays a nearby tag once and respects cooldown', () => {
  const notices = []
  const room = new ArenaRoom({ onPlayers() {}, onStatus() {}, onTagged() { notices.push('tagged') },
    onTagNotice(message) { notices.push(message) } })
  room.hosting = true
  room.local.id = 'host'
  room.players.set('host', { id: 'host', x: 0, y: 0, z: 0 })
  room.players.set('guest', { id: 'guest', x: 1, y: 0, z: 0 })
  room.processTag('guest', 'host')
  room.processTag('guest', 'host')
  assert.deepEqual(notices, ['tagged'])
})
