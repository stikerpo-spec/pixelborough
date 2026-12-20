import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, stepGame, ARENA_BOXES, ORB_SPAWNS, ROUND_SECONDS, ACTOR_RADIUS, WALK_SPEED, SPRINT_SPEED } from '../src/simulation.ts'

const idle = { forward: 0, strafe: 0, jump: false, yaw: 0 }
function advance(game, input, seconds) {
  for (let t = 0; t < Math.round(seconds * 100); t++) stepGame(game, input, .01)
}
test('arena starts with independent actor and orb state', () => {
  const a = createGame(2), b = createGame(0)
  assert.equal(a.bots.length, 2)
  assert.equal(b.bots.length, 0)
  assert.equal(a.orbs.length, ORB_SPAWNS.length)
  assert.ok(ARENA_BOXES.every(box => Object.values(box.size).every(n => n > 0)))
  a.orbs[0].active = false
  assert.equal(b.orbs[0].active, true)
})
test('gravity, jumping, and landing', () => {
  const game = createGame(0)
  advance(game, idle, .1)
  assert.equal(game.player.grounded, true)
  assert.equal(game.player.position.y, 0)
  advance(game, { ...idle, jump: true }, .2)
  assert.ok(game.player.position.y > 1)
  advance(game, { ...idle, jump: true }, 1)
  assert.equal(game.player.grounded, true)
  assert.equal(game.player.position.y, 0)
})
test('movement respects the perimeter wall', () => {
  const game = createGame(0)
  advance(game, { ...idle, forward: 1, yaw: Math.PI }, 5)
  assert.ok(game.player.position.z <= 21.7 - ACTOR_RADIUS + .0001)
  assert.ok(game.player.position.z > 21)
})
test('collectibles score once and respawn', () => {
  const game = createGame(0)
  const orb = game.orbs[0]
  orb.position = { x: 0, y: .95, z: 15 }
  advance(game, idle, .1)
  assert.equal(game.player.score, 1)
  assert.equal(orb.active, false)
  advance(game, idle, 8.1)
  assert.equal(game.player.score, 2)
})
test('bots move and the round ends at the time limit', () => {
  const game = createGame(1)
  const initial = { ...game.bots[0].position }
  advance(game, idle, .5)
  assert.notDeepEqual(game.bots[0].position, initial)
  for (let i = 0; i < ROUND_SECONDS * 4 + 2; i++) stepGame(game, idle, .25)
  assert.equal(game.phase, 'finished')
  assert.equal(game.remaining, 0)
  const elapsed = game.elapsed
  stepGame(game, idle, 1)
  assert.equal(game.elapsed, elapsed)
})
test('northwest parkour platforms have reachable gaps and elevated prizes', () => {
  const route = [1, 2, 3, 4].map(n => ARENA_BOXES.find(b => b.id === 'parkour-' + n))
  assert.ok(route.every(Boolean))
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i]
    const rise = (b.center.y + b.size.y / 2) - (a.center.y + a.size.y / 2)
    const distance = Math.hypot(b.center.x - a.center.x, b.center.z - a.center.z)
    const flightTime = (8.5 + Math.sqrt(8.5 ** 2 - 2 * 21 * rise)) / 21
    assert.ok(rise > 0 && rise < 8.5 ** 2 / 42)
    assert.ok(distance < 6.3 * flightTime)
    assert.ok(Math.abs(b.center.x - a.center.x) > (a.size.x + b.size.x) / 2)
  }
  for (const platform of route.slice(1)) {
    const top = platform.center.y + platform.size.y / 2
    assert.ok(ORB_SPAWNS.some(p => p.x === platform.center.x && p.z === platform.center.z && p.y > top))
  }
})
test('sprint accelerates to a higher speed without diagonal acceleration', () => {
  const walk = createGame(0), sprint = createGame(0)
  advance(walk, { ...idle, strafe: 1 }, .5)
  advance(sprint, { ...idle, strafe: 1, sprint: true }, .5)
  assert.ok(walk.player.position.x > WALK_SPEED * .35)
  assert.ok(sprint.player.position.x > walk.player.position.x * 1.5)
  assert.ok(Math.abs(walk.player.velocity.x - WALK_SPEED) < .001)
  assert.ok(Math.abs(sprint.player.velocity.x - SPRINT_SPEED) < .001)
  const diagonal = createGame(0)
  advance(diagonal, { ...idle, strafe: 1, forward: 1, sprint: true }, .3)
  assert.ok(Math.abs(Math.hypot(diagonal.player.velocity.x, diagonal.player.velocity.z) - SPRINT_SPEED) < .001)
})

test('crouch slows movement and sprinting into a crouch slides', () => {
  const game = createGame(0)
  advance(game, { ...idle, forward: 1, sprint: true }, .5)
  advance(game, { ...idle, forward: 1, sprint: true, crouch: true }, .05)
  assert.equal(game.player.crouched, true)
  assert.ok(game.slideRemaining > 0)
  assert.ok(Math.hypot(game.player.velocity.x, game.player.velocity.z) > SPRINT_SPEED)
  advance(game, { ...idle, crouch: true }, 2)
  assert.equal(game.slideRemaining, 0)
  assert.equal(game.player.crouched, true)
  advance(game, idle, .1)
  assert.equal(game.player.crouched, false)
})

test('ground movement brakes and air steering has limited acceleration', () => {
  const game = createGame(0)
  advance(game, { ...idle, strafe: 1 }, .4)
  advance(game, idle, .3)
  assert.ok(Math.hypot(game.player.velocity.x, game.player.velocity.z) < .01)
  advance(game, { ...idle, jump: true, strafe: 1 }, .05)
  assert.ok(game.player.velocity.x < WALK_SPEED)
})
test('coyote time allows a jump shortly after leaving a ledge', () => {
  const game = createGame(0)
  game.player.position.y = 2
  game.player.grounded = false
  game.coyoteRemaining = .08
  stepGame(game, { ...idle, jump: true }, .01)
  assert.ok(game.player.velocity.y > 0)
  assert.equal(game.coyoteRemaining, 0)
  const tooLate = createGame(0)
  tooLate.player.position.y = 2
  stepGame(tooLate, { ...idle, jump: true }, .01)
  assert.ok(tooLate.player.velocity.y < 0)
})
test('jump buffer triggers on landing and holding does not repeat', () => {
  const game = createGame(0)
  game.player.position.y = .1
  game.player.velocity.y = -2
  stepGame(game, { ...idle, jump: true }, .01)
  advance(game, { ...idle, jump: true }, .1)
  assert.ok(game.player.velocity.y > 0)
  advance(game, { ...idle, jump: true }, 1.5)
  assert.equal(game.player.grounded, true)
  assert.equal(game.player.position.y, 0)
})
