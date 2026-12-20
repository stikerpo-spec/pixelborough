/** World coordinates are metres, Y up. Actor positions mark the feet.
 * Yaw 0 faces -Z; positive yaw turns toward -X.
 * All geometry is axis-aligned and can be rendered directly from ARENA_BOXES.
 */
export type Vec3 = { x: number; y: number; z: number }
export type GameMode = 'collect' | 'rally'
export type Box = { id: string; center: Vec3; size: Vec3 }
export type Input = { forward: number; strafe: number; jump: boolean; yaw: number; sprint?: boolean; crouch?: boolean; tag?: boolean }
export type Actor = {
  id: string; position: Vec3; velocity: Vec3; grounded: boolean; score: number; yaw: number; crouched?: boolean
  taggedRemaining: number; tagCooldown: number
  sprintBoostRemaining: number; jumpBoostRemaining: number; rallyIndex: number
}
export type Orb = { id: string; position: Vec3; active: boolean; respawn: number }
export type PowerUp = { id: string; kind: 'sprint' | 'jump'; position: Vec3; active: boolean; respawn: number }
export type GameState = {
  player: Actor; bots: Actor[]; orbs: Orb[]; elapsed: number; remaining: number
  powerups: PowerUp[]; gameMode: GameMode
  phase: 'playing' | 'finished'; jumpHeld: boolean; coyoteRemaining: number; jumpBufferRemaining: number
  slideRemaining: number; crouchHeld: boolean
  tagHeld: boolean; tagEvent: number; tagMessage: string
  rallyEvent: number; rallyMessage: string; powerupEvent: number; powerupMessage: string
}
export const TAG_DISTANCE = 1.35
export const TAG_SECONDS = 2.5
export const TAG_COOLDOWN = 5
export function canTag(a: Vec3, b: Vec3): boolean {
  return Math.hypot(a.x - b.x, a.z - b.z) <= TAG_DISTANCE && Math.abs(a.y - b.y) < 1.4
}
export const ROUND_SECONDS = 120
export const ACTOR_RADIUS = .32
export const ACTOR_HEIGHT = 1.65
export const WALK_SPEED = 5.8
export const SPRINT_SPEED = 10.5
export const CROUCH_SPEED = 2.8
export const SLIDE_SECONDS = .85
export const COYOTE_SECONDS = .12
export const JUMP_BUFFER_SECONDS = .12
export const RALLY_SECONDS = 150
export const RALLY_REWARD = 5
export const POWERUP_SECONDS = 7
export const POWERUP_RESPAWN = 13
export const POWERUP_SPAWNS: Omit<PowerUp, 'active' | 'respawn'>[] = [
  { id: 'sprint-west', kind: 'sprint', position: { x: -7.5, y: .7, z: 11 } },
  { id: 'jump-north', kind: 'jump', position: { x: 7.5, y: .7, z: -11 } },
  { id: 'sprint-east', kind: 'sprint', position: { x: 16, y: .7, z: 0 } },
  { id: 'jump-west', kind: 'jump', position: { x: -16, y: .7, z: 0 } },
]
export const RALLY_ROUTE: Vec3[] = [
  { x: -16, y: .1, z: 8 }, { x: -9, y: .1, z: -18 }, { x: 1, y: .1, z: -17 },
  { x: 16, y: .1, z: -8 }, { x: 17, y: .1, z: 9 }, { x: 8, y: .1, z: 18 },
  { x: -1, y: .1, z: 17 }, { x: -17, y: .1, z: -5 },
]
const GRAVITY = 21
const JUMP_SPEED = 8.5
const box = (id: string, x: number, y: number, z: number, sx: number, sy: number, sz: number): Box =>
  ({ id, center: { x, y, z }, size: { x: sx, y: sy, z: sz } })

export const ARENA_BOXES: Box[] = [
  box('floor', 0, -.5, 0, 44, 1, 44),
  box('north-wall', 0, 1.2, -22, 45, 2.4, .6),
  box('south-wall', 0, 1.2, 22, 45, 2.4, .6),
  box('west-wall', -22, 1.2, 0, .6, 2.4, 44),
  box('east-wall', 22, 1.2, 0, .6, 2.4, 44),
  // Central terrace and three accessible steps on its south side.
  box('terrace', 0, 1.05, 0, 7, 2.1, 7),
  box('step-1', 0, .35, 7, 4, .7, 1.8),
  box('step-2', 0, .7, 5.7, 4, 1.4, 1.8),
  box('step-3', 0, 1.05, 4.4, 4, 2.1, 1.8),
  box('west-deck', -13, .65, -7, 5, 1.3, 5),
  box('west-step', -13, .325, -3.5, 3, .65, 2.3),
  box('east-deck', 13, .65, 7, 5, 1.3, 5),
  box('east-step', 13, .325, 10.5, 3, .65, 2.3),
  box('north-step', 9, .35, -13, 4, .7, 3),
  box('north-deck', 9, .7, -16, 5, 1.4, 3),
  box('south-step', -9, .35, 13, 4, .7, 3),
  box('south-deck', -9, .7, 16, 5, 1.4, 3),
  box('pillar-west', -6, .9, -10, 2, 1.8, 2),
  box('pillar-east', 6, .9, 10, 2, 1.8, 2),
  box('pillar-nw', -18, .8, -15, 2, 1.6, 2),
  box('pillar-se', 18, .8, 15, 2, 1.6, 2),
  // Northwest jump route. The open gaps separate these freestanding platforms.
  box('parkour-1', -15, .55, -12, 2.2, 1.1, 2.2),
  box('parkour-2', -12, .85, -13.5, 1.7, 1.7, 1.7),
  box('parkour-3', -9, 1.15, -15, 1.7, 2.3, 1.7),
  box('parkour-4', -6, 1.45, -17, 2.2, 2.9, 2.2),
  // Four walk-through art-deco portal pavilions on the raised deck gardens.
  box('portal-west-left', -14.13, 2.27, -7, .42, 1.9, .55),
  box('portal-west-right', -11.87, 2.27, -7, .42, 1.9, .55),
  box('portal-west-crown', -13, 3.29, -7, 2.3, .4, .55),
  box('portal-east-left', 11.87, 2.27, 7, .42, 1.9, .55),
  box('portal-east-right', 14.13, 2.27, 7, .42, 1.9, .55),
  box('portal-east-crown', 13, 3.29, 7, 2.3, .4, .55),
  box('portal-north-left', 7.87, 2.27, -16, .42, 1.9, .55),
  box('portal-north-right', 10.13, 2.27, -16, .42, 1.9, .55),
  box('portal-north-crown', 9, 3.29, -16, 2.3, .4, .55),
  box('portal-south-left', -10.13, 2.27, 16, .42, 1.9, .55),
  box('portal-south-right', -7.87, 2.27, 16, .42, 1.9, .55),
  box('portal-south-crown', -9, 3.29, 16, 2.3, .4, .55),
]
// Orb positions are visual centres, including the elevated terrace orbs.
export const ORB_SPAWNS: Vec3[] = [
  { x: 0, y: 3.05, z: 0 }, { x: -2.4, y: 3.05, z: -2.4 },
  { x: 2.4, y: 3.05, z: -2.4 }, { x: -13, y: 2.25, z: -7 },
  { x: 13, y: 2.25, z: 7 }, { x: 9, y: 2.35, z: -16 },
  { x: -9, y: 2.35, z: 16 }, { x: -17, y: .95, z: 2 },
  { x: 17, y: .95, z: -3 }, { x: -5, y: .95, z: 9 },
  { x: 5, y: .95, z: -8 }, { x: 0, y: .95, z: -16 },
  { x: 16, y: .95, z: -17 }, { x: -16, y: .95, z: 17 },
  { x: -12, y: 2.65, z: -13.5 }, { x: -9, y: 3.25, z: -15 },
  { x: -6, y: 3.85, z: -17 },
]
const actor = (id: string, x: number, z: number): Actor => ({
  id, position: { x, y: .001, z }, velocity: { x: 0, y: 0, z: 0 },
  grounded: false, score: 0, yaw: 0, crouched: false, taggedRemaining: 0, tagCooldown: 0,
  sprintBoostRemaining: 0, jumpBoostRemaining: 0, rallyIndex: 0,
})
export function createGame(botCount = 3, gameMode: GameMode = 'collect'): GameState {
  const starts = [[-16, 8], [16, -9], [-4, -16], [6, 17], [-18, -4], [18, 3]]
  return {
    player: actor('player', 0, 15),
    bots: starts.slice(0, Math.max(0, Math.min(6, Math.floor(botCount)))).map(([x, z], i) => actor('bot-' + i, x, z)),
    orbs: ORB_SPAWNS.map((p, i) => ({ id: 'orb-' + i, position: { ...p }, active: true, respawn: 0 })),
    elapsed: 0, remaining: gameMode === 'rally' ? RALLY_SECONDS : ROUND_SECONDS, phase: 'playing', jumpHeld: false,
    gameMode, powerups: POWERUP_SPAWNS.map(p => ({ ...p, position: { ...p.position }, active: true, respawn: 0 })),
    coyoteRemaining: 0, jumpBufferRemaining: 0, slideRemaining: 0, crouchHeld: false,
    tagHeld: false, tagEvent: 0, tagMessage: '',
    rallyEvent: 0, rallyMessage: '', powerupEvent: 0, powerupMessage: '',
  }
}
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const min = (b: Box, axis: keyof Vec3) => b.center[axis] - b.size[axis] / 2
const max = (b: Box, axis: keyof Vec3) => b.center[axis] + b.size[axis] / 2
const EPS = .00001
function overlaps(a: Actor, b: Box): boolean {
  const p = a.position, r = ACTOR_RADIUS
  return p.x + r > min(b, 'x') + EPS && p.x - r < max(b, 'x') - EPS &&
    p.z + r > min(b, 'z') + EPS && p.z - r < max(b, 'z') - EPS &&
    p.y + (a.crouched ? 1 : ACTOR_HEIGHT) > min(b, 'y') + EPS && p.y < max(b, 'y') - EPS
}
function moveAxis(a: Actor, axis: keyof Vec3, distance: number): boolean {
  if (!distance) return false
  a.position[axis] += distance
  let blocked = false
  for (const b of ARENA_BOXES) {
    if (!overlaps(a, b)) continue
    blocked = true
    if (axis === 'y') a.position.y = distance > 0 ? min(b, 'y') - (a.crouched ? 1 : ACTOR_HEIGHT) : max(b, 'y')
    else a.position[axis] = distance > 0 ? min(b, axis) - ACTOR_RADIUS : max(b, axis) + ACTOR_RADIUS
  }
  return blocked
}
function moveActor(a: Actor, forward: number, strafe: number, jump: boolean, yaw: number, dt: number, speed = WALK_SPEED, allowAirJump = false, responsive = false, sliding = false, jumpScale = 1): boolean {
  const length = Math.max(1, Math.hypot(forward, strafe))
  forward /= length; strafe /= length
  a.yaw = yaw
  const targetX = (-Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * speed
  const targetZ = (-Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * speed
  if (responsive) {
    const dx = targetX - a.velocity.x, dz = targetZ - a.velocity.z
    const distance = Math.hypot(dx, dz)
    const rate = sliding ? 5 : a.grounded ? (Math.hypot(targetX, targetZ) > .01 ? 48 : 38) : 14
    const blend = distance > 0 ? Math.min(1, rate * dt / distance) : 0
    a.velocity.x += dx * blend
    a.velocity.z += dz * blend
  } else {
    a.velocity.x = targetX
    a.velocity.z = targetZ
  }
  if (jump && (a.grounded || allowAirJump)) { a.velocity.y = JUMP_SPEED * jumpScale; a.grounded = false }
  const hitX = moveAxis(a, 'x', a.velocity.x * dt)
  const hitZ = moveAxis(a, 'z', a.velocity.z * dt)
  if (hitX) a.velocity.x = 0
  if (hitZ) a.velocity.z = 0
  a.velocity.y -= GRAVITY * dt
  const falling = a.velocity.y < 0
  const hitY = moveAxis(a, 'y', a.velocity.y * dt)
  a.grounded = hitY && falling
  if (hitY) a.velocity.y = 0
  return hitX || hitZ
}
function botInput(bot: Actor, state: GameState, index: number): Input {
  const p = bot.position
  const targets = state.gameMode === 'rally' ? [] : state.orbs.filter(o => o.active)
  // Prefer accessible nearby orbs. A small rotating patrol keeps idle bots moving.
  targets.sort((a, b) => {
    const cost = (o: Orb) => Math.hypot(o.position.x - p.x, o.position.z - p.z) + Math.max(0, o.position.y - p.y - 1) * 2
    return cost(a) - cost(b)
  })
  const routeTarget = state.gameMode === 'rally' ? RALLY_ROUTE[bot.rallyIndex] : undefined
  const target = routeTarget ?? targets[0]?.position ?? { x: Math.sin(state.elapsed * .3 + index) * 14, y: 0, z: Math.cos(state.elapsed * .3 + index) * 14 }
  let dx = target.x - p.x, dz = target.z - p.z
  if (Math.hypot(dx, dz) < .3) { dx = Math.sin(state.elapsed * 2 + index); dz = Math.cos(state.elapsed * 2 + index) }
  const yaw = Math.atan2(-dx, -dz)
  // Periodic hops let bots climb the terraces and clear low obstacles.
  const nearestPower = state.powerups.filter(power => power.active).sort((a, b) =>
    Math.hypot(a.position.x - p.x, a.position.z - p.z) - Math.hypot(b.position.x - p.x, b.position.z - p.z))[0]
  if (!routeTarget && nearestPower && Math.hypot(nearestPower.position.x - p.x, nearestPower.position.z - p.z) + 2
    < Math.hypot(dx, dz)) {
    dx = nearestPower.position.x - p.x; dz = nearestPower.position.z - p.z
  }
  const botTargetY = state.gameMode === 'rally' ? routeTarget?.y ?? target.y : target.y
  return {
    forward: .7, strafe: 0,
    jump: bot.grounded && (botTargetY > p.y + 1.1 || Math.sin(state.elapsed * 3 + index) > .88),
    yaw: Math.atan2(-dx, -dz), sprint: bot.sprintBoostRemaining > 0,
  }
}
/** Advances in small substeps to keep collision reliable. Mutates and returns state.
 * Inputs are sampled for the whole call. Jump triggers on the rising edge.
 */
export function stepGame(state: GameState, input: Input, dt: number): GameState {
  if (state.phase !== 'playing' || !Number.isFinite(dt) || dt <= 0) return state
  let left = Math.min(dt, .25, state.remaining)
  if (input.jump && !state.jumpHeld) state.jumpBufferRemaining = JUMP_BUFFER_SECONDS
  state.jumpHeld = input.jump
  let crouchPressed = !!input.crouch && !state.crouchHeld
  state.tagHeld = !!input.tag
  let tryTag = !!input.tag
  state.crouchHeld = !!input.crouch
  while (left > EPS) {
    const h = Math.min(.02, left)
    state.elapsed += h
    state.remaining = Math.max(0, (state.gameMode === 'rally' ? RALLY_SECONDS : ROUND_SECONDS) - state.elapsed)
    for (const a of [state.player, ...state.bots]) {
      a.sprintBoostRemaining = Math.max(0, a.sprintBoostRemaining - h)
      a.jumpBoostRemaining = Math.max(0, a.jumpBoostRemaining - h)
    }
    // Forgive a jump just after leaving a ledge or just before landing.
    if (state.player.grounded) state.coyoteRemaining = COYOTE_SECONDS
    const jump = state.jumpBufferRemaining > 0 && (state.player.grounded || state.coyoteRemaining > 0)
    if (jump) { state.jumpBufferRemaining = 0; state.coyoteRemaining = 0 }
    const player = state.player
    const horizontalSpeed = Math.hypot(player.velocity.x, player.velocity.z)
    if (crouchPressed && player.grounded && horizontalSpeed > 6) {
      state.slideRemaining = SLIDE_SECONDS
      player.velocity.x *= 13 / horizontalSpeed; player.velocity.z *= 13 / horizontalSpeed
    }
    crouchPressed = false
    if (jump || !player.grounded) state.slideRemaining = 0
    const sliding = state.slideRemaining > 0
    player.crouched = false
    if (input.crouch || sliding || ARENA_BOXES.some(b => overlaps(player, b))) player.crouched = true
    const speed = (sliding ? WALK_SPEED + (13 - WALK_SPEED) * (state.slideRemaining / SLIDE_SECONDS)
      : player.crouched ? CROUCH_SPEED : input.sprint ? SPRINT_SPEED : WALK_SPEED
    ) * (player.sprintBoostRemaining > 0 ? 1.55 : 1)
    moveActor(state.player, clamp(input.forward, -1, 1), clamp(input.strafe, -1, 1),
      jump, input.yaw, h, speed, jump, true, sliding, player.jumpBoostRemaining > 0 ? 1.45 : 1)
    state.slideRemaining = Math.max(0, state.slideRemaining - h)
    if (!state.player.grounded) state.coyoteRemaining = Math.max(0, state.coyoteRemaining - h)
    state.jumpBufferRemaining = Math.max(0, state.jumpBufferRemaining - h)
    state.bots.forEach((bot, i) => {
      const b = botInput(bot, state, i)
      moveActor(bot, b.forward, b.strafe, b.jump, b.yaw, h,
        (b.sprint ? SPRINT_SPEED : WALK_SPEED) * (bot.sprintBoostRemaining > 0 ? 1.55 : 1),
        false, false, false, bot.jumpBoostRemaining > 0 ? 1.45 : 1)
    })
    for (const a of [state.player, ...state.bots]) {
      a.taggedRemaining = Math.max(0, a.taggedRemaining - h)
      a.tagCooldown = Math.max(0, a.tagCooldown - h)
    }
    const tag = (source: Actor, target: Actor) => {
      if (source.tagCooldown > 0 || source.taggedRemaining > 0 || target.taggedRemaining > 0 || !canTag(source.position, target.position)) return false
      source.tagCooldown = TAG_COOLDOWN
      target.taggedRemaining = TAG_SECONDS
      if (source === state.player || target === state.player) {
        state.tagEvent++
        state.tagMessage = source === state.player ? 'Gegner abgeklatscht!' : 'Abgeklatscht! Kurz keine Prismen sammeln.'
      }
      return true
    }
    if (tryTag) {
      const nearest = state.bots.filter(b => canTag(state.player.position, b.position))
        .sort((a, b) => Math.hypot(a.position.x - state.player.position.x, a.position.z - state.player.position.z)
          - Math.hypot(b.position.x - state.player.position.x, b.position.z - state.player.position.z))
      if (nearest[0]) tag(state.player, nearest[0])
      tryTag = false
    }
    for (const bot of state.bots) tag(bot, state.player)
    if (state.gameMode === 'rally') {
      for (const a of [state.player, ...state.bots]) {
        const gate = RALLY_ROUTE[a.rallyIndex]
        if (!gate || Math.hypot(a.position.x - gate.x, a.position.z - gate.z) >= 1.5 || Math.abs(a.position.y - gate.y) >= 1.55) continue
        a.rallyIndex++
        a.score += RALLY_REWARD
        if (a === state.player) {
          state.rallyEvent++
          state.rallyMessage = a.rallyIndex === RALLY_ROUTE.length
            ? 'Rallye geschafft!' : 'Checkpoint ' + a.rallyIndex + ' / ' + RALLY_ROUTE.length
          if (a.rallyIndex === RALLY_ROUTE.length) state.phase = 'finished'
        }
      }
    }
    for (const powerup of state.powerups) {
      if (!powerup.active) {
        powerup.respawn = Math.max(0, powerup.respawn - h)
        if (powerup.respawn === 0) powerup.active = true
        continue
      }
      for (const a of [state.player, ...state.bots]) {
        if (Math.hypot(a.position.x - powerup.position.x, a.position.z - powerup.position.z) > 1
          || Math.abs(a.position.y - powerup.position.y) > 1.5) continue
        if (powerup.kind === 'sprint') a.sprintBoostRemaining = POWERUP_SECONDS
        else a.jumpBoostRemaining = POWERUP_SECONDS
        powerup.active = false
        powerup.respawn = POWERUP_RESPAWN
        if (a === state.player) {
          state.powerupEvent++
          state.powerupMessage = powerup.kind === 'sprint' ? 'Turbo aktiv · 7 Sekunden' : 'Sprungschub aktiv · 7 Sekunden'
        }
        break
      }
    }
    for (const orb of state.orbs) {
      if (!orb.active) {
        orb.respawn -= h
        if (orb.respawn <= 0) { orb.active = true; orb.respawn = 0 }
      }
      if (!orb.active) continue
      const collector = [state.player, ...state.bots].find(a => {
        if (a.taggedRemaining > 0) return false
        const p = a.position
        return Math.hypot(p.x - orb.position.x, p.z - orb.position.z) < .85 &&
          orb.position.y > p.y - .15 && orb.position.y < p.y + ACTOR_HEIGHT + .3
      })
      if (collector) { collector.score++; orb.active = false; orb.respawn = 8 }
    }
    left -= h
  }
  if (state.remaining <= EPS) { state.remaining = 0; state.phase = 'finished' }
  return state
}
