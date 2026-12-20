/** World coordinates are metres, Y up. Actor positions mark the feet.
 * Yaw 0 faces -Z; positive yaw turns toward -X.
 * All geometry is axis-aligned and can be rendered directly from ARENA_BOXES.
 */
export type Vec3 = { x: number; y: number; z: number }
export type MapId = 'sky-gardens' | 'emerald-bay'
export type GameMode = 'collect' | 'rally' | 'shooter'
export type WeaponId = 'pulse' | 'scatter' | 'arc'
export type WeaponSpec = { id: WeaponId; name: string; damage: number; range: number; cooldown: number; reload: number; capacity: number; pellets: number; spread: number }
export const WEAPONS: WeaponSpec[] = [
  { id: 'pulse', name: 'Puls-Blaster', damage: 25, range: 42, cooldown: .22, reload: 1.35, capacity: 24, pellets: 1, spread: .006 },
  { id: 'scatter', name: 'Nova-Streuer', damage: 9, range: 17, cooldown: .72, reload: 1.8, capacity: 8, pellets: 6, spread: .075 },
  { id: 'arc', name: 'Arc-Lanze', damage: 38, range: 50, cooldown: .58, reload: 1.65, capacity: 12, pellets: 1, spread: .003 },
]
export type Box = { id: string; center: Vec3; size: Vec3 }
export type Input = { forward: number; strafe: number; jump: boolean; yaw: number; pitch?: number; sprint?: boolean; crouch?: boolean; tag?: boolean; fire?: boolean; reload?: boolean; weaponSlot?: number }
export type Actor = {
  id: string; position: Vec3; spawnPosition: Vec3; velocity: Vec3; grounded: boolean; score: number; yaw: number; crouched?: boolean
  health: number; maxHealth: number; isBoss: boolean; respawnRemaining: number; botFireRemaining: number; kills: number
  taggedRemaining: number; tagCooldown: number
  sprintBoostRemaining: number; jumpBoostRemaining: number; rallyIndex: number
}
export type Orb = { id: string; position: Vec3; active: boolean; respawn: number }
export type PowerUp = { id: string; kind: 'sprint' | 'jump'; position: Vec3; active: boolean; respawn: number }
export type GameState = {
  player: Actor; bots: Actor[]; orbs: Orb[]; elapsed: number; remaining: number
  powerups: PowerUp[]; gameMode: GameMode; mapId: MapId; missionGoal: number | null
  phase: 'playing' | 'finished'; jumpHeld: boolean; coyoteRemaining: number; jumpBufferRemaining: number
  slideRemaining: number; crouchHeld: boolean
  tagHeld: boolean; tagEvent: number; tagMessage: string
  rallyEvent: number; rallyMessage: string; powerupEvent: number; powerupMessage: string
  weaponSlot: number; weaponAmmo: number[]; reloadRemaining: number; fireCooldown: number; reloadHeld: boolean
  shotEvent: number; shotFrom: Vec3; shotTo: Vec3; shotHit: boolean; hitEvent: number; damageEvent: number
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
export const EMERALD_BOXES: Box[] = [
  box('floor', 0, -.5, 0, 80, 1, 80),
  box('north-wall', 0, 1.2, -40, 81, 2.4, .6), box('south-wall', 0, 1.2, 40, 81, 2.4, .6),
  box('west-wall', -40, 1.2, 0, .6, 2.4, 80), box('east-wall', 40, 1.2, 0, .6, 2.4, 80),
  // Four walkable districts leave broad streets around the central bay.
  box('building-harbor-hall', -27, 5.5, -26, 13, 11, 12),
  box('building-harbor-warehouse', -12, 3.5, -30, 11, 7, 9),
  box('building-beacon-tower', 0, 10, -27, 9, 20, 9),
  box('building-sky-hotel', 25, 7, -27, 12, 14, 11),
  box('building-market-north', 22, 4, -12, 11, 8, 8),
  box('building-market-south', 29, 5, 5, 12, 10, 10),
  box('building-greenhouse', 27, 4, 26, 12, 8, 13),
  box('building-garden-pavilion', 11, 3.5, 29, 11, 7, 9),
  box('building-observatory', -7, 6, 30, 12, 12, 11),
  box('building-old-town', -27, 4, 27, 12, 8, 12),
  box('building-arcade-west', -29, 3.5, 8, 12, 7, 9),
  box('building-station', -25, 4, -8, 12, 8, 10),
  box('garden-deck-north', 9, .8, -14, 10, 1.6, 7),
  box('garden-step-north', 9, .4, -8.5, 6, .8, 3),
  box('garden-deck-south', 7, .8, 15, 10, 1.6, 7),
  box('garden-step-south', 7, .4, 9.5, 6, .8, 3),
]
export const EMERALD_ROUTE: Vec3[] = [
  { x: -34, y: .1, z: 0 }, { x: -24, y: .1, z: -16 }, { x: -8, y: .1, z: -35 },
  { x: 10, y: .1, z: -34 }, { x: 34, y: .1, z: -18 }, { x: 34, y: .1, z: 12 },
  { x: 16, y: .1, z: 35 }, { x: -16, y: .1, z: 34 }, { x: -35, y: .1, z: 20 },
  { x: -34, y: .1, z: -2 },
]
export function boxesForMap(mapId: MapId): Box[] { return mapId === 'emerald-bay' ? EMERALD_BOXES : ARENA_BOXES }
export function routeForMap(mapId: MapId): Vec3[] { return mapId === 'emerald-bay' ? EMERALD_ROUTE : RALLY_ROUTE }

function emeraldOrbSpawns(): Vec3[] {
  const positions: Vec3[] = []
  for (let candidate = 0; positions.length < 28 && candidate < 1000; candidate++) {
    const angle = candidate * 2.399963, radius = 8 + (candidate % 5) * 5.5
    const position = { x: Math.cos(angle) * radius, y: candidate % 4 === 0 ? 2.1 : .95, z: Math.sin(angle) * radius }
    // Keep pickups outside buildings, walls, and raised decks so every prism is reachable.
    const blocked = EMERALD_BOXES.some(b => b.id !== 'floor'
      && Math.abs(position.x - b.center.x) < b.size.x / 2 + .55
      && Math.abs(position.z - b.center.z) < b.size.z / 2 + .55
      && position.y + .55 > b.center.y - b.size.y / 2
      && position.y - .55 < b.center.y + b.size.y / 2)
    if (!blocked) positions.push(position)
  }
  return positions
}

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
  id, position: { x, y: .001, z }, spawnPosition: { x, y: .001, z }, velocity: { x: 0, y: 0, z: 0 },
  grounded: false, score: 0, yaw: 0, crouched: false, taggedRemaining: 0, tagCooldown: 0,
  health: 100, maxHealth: 100, isBoss: false, respawnRemaining: 0,
  botFireRemaining: 1.1 + (id.charCodeAt(id.length - 1) % 4) * .24, kills: 0,
  sprintBoostRemaining: 0, jumpBoostRemaining: 0, rallyIndex: 0,
})
export function createGame(botCount = 3, gameMode: GameMode = 'collect', mapId: MapId = 'sky-gardens', missionGoal: number | null = null): GameState {
  const mapOrbs = mapId === 'emerald-bay'
    ? emeraldOrbSpawns()
    : ORB_SPAWNS
  const mapPowerups = mapId === 'emerald-bay' ? [
    { id: 'emerald-turbo-north', kind: 'sprint' as const, position: { x: -5, y: .7, z: -34 } },
    { id: 'emerald-jump-east', kind: 'jump' as const, position: { x: 37, y: .7, z: 1 } },
    { id: 'emerald-turbo-south', kind: 'sprint' as const, position: { x: 14, y: .7, z: 20 } },
    { id: 'emerald-jump-west', kind: 'jump' as const, position: { x: -34, y: .7, z: -1 } },
  ] : POWERUP_SPAWNS
  const starts = mapId === 'emerald-bay'
    ? [[-34, 3], [34, -3], [-4, -34], [4, 34], [-34, 18], [34, -18]]
    : [[-16, 8], [16, -9], [-4, -16], [6, 17], [-18, -4], [18, 3]]
  const bossMission = gameMode === 'shooter' && missionGoal === 1
  const bots = (bossMission ? [[4, 20]] : starts.slice(0, Math.max(0, Math.min(6, Math.floor(botCount)))))
    .map(([x, z], i) => actor('bot-' + i, x, z))
  if (bossMission && bots[0]) { bots[0].isBoss = true; bots[0].maxHealth = 200; bots[0].health = 200; bots[0].botFireRemaining = .9 }
  return {
    player: actor('player', mapId === 'emerald-bay' ? 2 : 0, mapId === 'emerald-bay' ? 35 : 15),
    bots,
    orbs: mapOrbs.map((p, i) => ({ id: 'orb-' + i, position: { ...p }, active: true, respawn: 0 })),
    elapsed: 0, remaining: gameMode === 'rally' ? RALLY_SECONDS : gameMode === 'shooter' ? 180 : ROUND_SECONDS, phase: 'playing', jumpHeld: false,
    gameMode, mapId, missionGoal, powerups: mapPowerups.map(p => ({ ...p, position: { ...p.position }, active: true, respawn: 0 })),
    coyoteRemaining: 0, jumpBufferRemaining: 0, slideRemaining: 0, crouchHeld: false,
    tagHeld: false, tagEvent: 0, tagMessage: '',
    rallyEvent: 0, rallyMessage: '', powerupEvent: 0, powerupMessage: '',
    weaponSlot: 0, weaponAmmo: WEAPONS.map(weapon => weapon.capacity), reloadRemaining: 0, fireCooldown: 0, reloadHeld: false,
    shotEvent: 0, shotFrom: { x: 0, y: 0, z: 0 }, shotTo: { x: 0, y: 0, z: 0 }, shotHit: false, hitEvent: 0, damageEvent: 0,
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
function moveAxis(a: Actor, axis: keyof Vec3, distance: number, boxes: Box[]): boolean {
  if (!distance) return false
  a.position[axis] += distance
  let blocked = false
  for (const b of boxes) {
    if (!overlaps(a, b)) continue
    blocked = true
    if (axis === 'y') a.position.y = distance > 0 ? min(b, 'y') - (a.crouched ? 1 : ACTOR_HEIGHT) : max(b, 'y')
    else a.position[axis] = distance > 0 ? min(b, axis) - ACTOR_RADIUS : max(b, axis) + ACTOR_RADIUS
  }
  return blocked
}
function moveActor(a: Actor, forward: number, strafe: number, jump: boolean, yaw: number, dt: number, boxes: Box[], speed = WALK_SPEED, allowAirJump = false, responsive = false, sliding = false, jumpScale = 1): boolean {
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
  const hitX = moveAxis(a, 'x', a.velocity.x * dt, boxes)
  const hitZ = moveAxis(a, 'z', a.velocity.z * dt, boxes)
  if (hitX) a.velocity.x = 0
  if (hitZ) a.velocity.z = 0
  a.velocity.y -= GRAVITY * dt
  const falling = a.velocity.y < 0
  const hitY = moveAxis(a, 'y', a.velocity.y * dt, boxes)
  a.grounded = hitY && falling
  if (hitY) a.velocity.y = 0
  return hitX || hitZ
}
function botInput(bot: Actor, state: GameState, index: number): Input {
  const p = bot.position
  if (state.gameMode === 'shooter') {
    const dx = state.player.position.x - p.x, dz = state.player.position.z - p.z
    const distance = Math.hypot(dx, dz)
    return {
      forward: distance > 12 ? (bot.isBoss ? .42 : .62) : distance < 6 ? -.35 : .08,
      strafe: Math.sin(state.elapsed * .7 + index * 2.4) * (bot.isBoss ? .08 : distance < 7 ? .8 : .24),
      jump: bot.grounded && Math.sin(state.elapsed * 2.2 + index) > .94,
      yaw: Math.atan2(-dx, -dz), sprint: bot.sprintBoostRemaining > 0,
    }
  }
  const targets = state.gameMode === 'rally' ? [] : state.orbs.filter(o => o.active)
  // Prefer accessible nearby orbs. A small rotating patrol keeps idle bots moving.
  targets.sort((a, b) => {
    const cost = (o: Orb) => Math.hypot(o.position.x - p.x, o.position.z - p.z) + Math.max(0, o.position.y - p.y - 1) * 2
    return cost(a) - cost(b)
  })
  const routeTarget = state.gameMode === 'rally' ? routeForMap(state.mapId)[bot.rallyIndex] : undefined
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
function rayActorDistance(origin: Vec3, target: Actor, yaw: number, pitch: number, range: number, boxes: Box[]): number | null {
  if (target.health <= 0) return null
  const cp = Math.cos(pitch)
  const direction = { x: -Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp }
  const center = { x: target.position.x, y: target.position.y + .9, z: target.position.z }
  const dx = center.x - origin.x, dy = center.y - origin.y, dz = center.z - origin.z
  const along = dx * direction.x + dy * direction.y + dz * direction.z
  if (along < .4 || along > range) return null
  const ox = dx - direction.x * along, oy = dy - direction.y * along, oz = dz - direction.z * along
  if (ox * ox + oy * oy + oz * oz > .72 * .72) return null
  const steps = Math.max(2, Math.ceil(along / .4))
  for (let i = 1; i < steps; i++) {
    const t = along * i / steps
    const x = origin.x + direction.x * t, y = origin.y + direction.y * t, z = origin.z + direction.z * t
    if (boxes.some(b => b.id !== 'floor' && x > min(b, 'x') && x < max(b, 'x')
      && y > min(b, 'y') && y < max(b, 'y') && z > min(b, 'z') && z < max(b, 'z'))) return null
  }
  return along
}
function firePlayerWeapon(state: GameState, yaw: number, pitch: number) {
  const weapon = WEAPONS[state.weaponSlot]
  state.weaponAmmo[state.weaponSlot] = Math.max(0, state.weaponAmmo[state.weaponSlot] - 1)
  state.fireCooldown = weapon.cooldown
  state.shotEvent++
  state.shotHit = false
  const player = state.player
  const origin = { x: player.position.x, y: player.position.y + 1.2, z: player.position.z }
  const mapBoxes = boxesForMap(state.mapId)
  let visibleDistance = weapon.range
  let bestTarget: Actor | null = null
  for (let pellet = 0; pellet < weapon.pellets; pellet++) {
    const spread = weapon.pellets > 1 ? pellet - (weapon.pellets - 1) / 2 : 0
    const shotYaw = yaw + spread * weapon.spread
    const shotPitch = pitch + Math.sin(pellet * 13.7 + state.elapsed * 2) * weapon.spread * .35
    let nearest: Actor | null = null, nearestDistance = weapon.range
    for (const bot of state.bots) {
      const distance = rayActorDistance(origin, bot, shotYaw, shotPitch, weapon.range, mapBoxes)
      if (distance !== null && distance < nearestDistance) { nearest = bot; nearestDistance = distance }
    }
    if (nearest) {
      const wasAlive = nearest.health > 0
      nearest.health = Math.max(0, nearest.health - weapon.damage)
      state.shotHit = true; state.hitEvent++
      if (nearestDistance < visibleDistance) { visibleDistance = nearestDistance; bestTarget = nearest }
      if (wasAlive && nearest.health === 0) {
        nearest.respawnRemaining = 2.5
        nearest.velocity.x = 0; nearest.velocity.y = 0; nearest.velocity.z = 0
        player.kills++; player.score += 100
      }
    }
  }
  const cp = Math.cos(pitch)
  state.shotFrom = origin
  state.shotTo = bestTarget
    ? { x: bestTarget.position.x, y: bestTarget.position.y + .9, z: bestTarget.position.z }
    : { x: origin.x - Math.sin(yaw) * cp * weapon.range,
      y: origin.y + Math.sin(pitch) * weapon.range,
      z: origin.z - Math.cos(yaw) * cp * weapon.range }
  if (state.weaponAmmo[state.weaponSlot] === 0) state.reloadRemaining = weapon.reload
}
/** Advances in small substeps to keep collision reliable. Mutates and returns state.
 * Inputs are sampled for the whole call. Jump triggers on the rising edge.
 */
export function stepGame(state: GameState, input: Input, dt: number): GameState {
  if (state.phase !== 'playing' || !Number.isFinite(dt) || dt <= 0) return state
  let left = Math.min(dt, .25, state.remaining)
  if (state.gameMode === 'shooter' && Number.isFinite(input.weaponSlot)) {
    const next = clamp(Math.floor(input.weaponSlot!), 0, WEAPONS.length - 1)
    if (next !== state.weaponSlot) { state.weaponSlot = next; state.reloadRemaining = 0 }
  }
  if (input.jump && !state.jumpHeld) state.jumpBufferRemaining = JUMP_BUFFER_SECONDS
  state.jumpHeld = input.jump
  let crouchPressed = !!input.crouch && !state.crouchHeld
  state.tagHeld = state.gameMode !== 'shooter' && !!input.tag
  let tryTag = state.gameMode !== 'shooter' && !!input.tag
  const reloadPressed = state.gameMode === 'shooter' && !!input.reload && !state.reloadHeld
  if (state.gameMode === 'shooter' && input.reload !== undefined) state.reloadHeld = !!input.reload
  if (reloadPressed && state.weaponAmmo[state.weaponSlot] < WEAPONS[state.weaponSlot].capacity && state.reloadRemaining <= 0) {
    state.reloadRemaining = WEAPONS[state.weaponSlot].reload
  }
  state.crouchHeld = !!input.crouch
  while (left > EPS) {
    const h = Math.min(.02, left)
    state.elapsed += h
    const roundLength = state.gameMode === 'rally' ? RALLY_SECONDS : state.gameMode === 'shooter' ? 180 : ROUND_SECONDS
    state.remaining = Math.max(0, roundLength - state.elapsed)
    state.fireCooldown = Math.max(0, state.fireCooldown - h)
    if (state.reloadRemaining > 0) {
      state.reloadRemaining = Math.max(0, state.reloadRemaining - h)
      if (state.reloadRemaining === 0 && state.gameMode === 'shooter') state.weaponAmmo[state.weaponSlot] = WEAPONS[state.weaponSlot].capacity
    }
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
    const boxes = boxesForMap(state.mapId)
    if (input.crouch || sliding || boxes.some(b => overlaps(player, b))) player.crouched = true
    const speed = (sliding ? WALK_SPEED + (13 - WALK_SPEED) * (state.slideRemaining / SLIDE_SECONDS)
      : player.crouched ? CROUCH_SPEED : input.sprint ? SPRINT_SPEED : WALK_SPEED
    ) * (player.sprintBoostRemaining > 0 ? 1.55 : 1)
    const playerAlive = player.health > 0
    moveActor(state.player, playerAlive ? clamp(input.forward, -1, 1) : 0, playerAlive ? clamp(input.strafe, -1, 1) : 0,
      playerAlive && jump, input.yaw, h, boxes, speed, jump && playerAlive, true, sliding, player.jumpBoostRemaining > 0 ? 1.45 : 1)
    state.slideRemaining = Math.max(0, state.slideRemaining - h)
    if (!state.player.grounded) state.coyoteRemaining = Math.max(0, state.coyoteRemaining - h)
    state.jumpBufferRemaining = Math.max(0, state.jumpBufferRemaining - h)
    state.bots.forEach((bot, i) => {
      if (bot.health <= 0) {
        bot.respawnRemaining = Math.max(0, bot.respawnRemaining - h)
        if (bot.respawnRemaining === 0) {
          bot.health = bot.maxHealth; bot.position = { ...bot.spawnPosition }; bot.velocity = { x: 0, y: 0, z: 0 }
          bot.grounded = false
        }
        return
      }
      const b = botInput(bot, state, i)
      moveActor(bot, b.forward, b.strafe, b.jump, b.yaw, h, boxes,
        (b.sprint ? SPRINT_SPEED : WALK_SPEED) * (bot.sprintBoostRemaining > 0 ? 1.55 : 1),
        false, false, false, bot.jumpBoostRemaining > 0 ? 1.45 : 1)
    })
    if (state.gameMode === 'shooter') {
      if (player.health <= 0) {
        player.respawnRemaining = Math.max(0, player.respawnRemaining - h)
        if (player.respawnRemaining === 0) {
          player.health = 100; player.position = { ...player.spawnPosition }; player.velocity = { x: 0, y: 0, z: 0 }; player.grounded = false
        }
      } else if (input.fire && state.fireCooldown <= 0 && state.reloadRemaining <= 0) {
        if (state.weaponAmmo[state.weaponSlot] > 0) firePlayerWeapon(state, input.yaw, input.pitch || 0)
        else state.reloadRemaining = WEAPONS[state.weaponSlot].reload
      }
      for (const bot of state.bots) {
        if (bot.health <= 0) continue
        bot.botFireRemaining = Math.max(0, bot.botFireRemaining - h)
        if (bot.botFireRemaining > 0) continue
        bot.botFireRemaining = bot.isBoss ? .72 : 1.05 + (bot.id.charCodeAt(bot.id.length - 1) % 4) * .25
        const origin = { x: bot.position.x, y: bot.position.y + 1.15, z: bot.position.z }
        const distance = rayActorDistance(origin, player, bot.yaw, 0, 27, boxes)
        if (distance !== null) {
          player.health = Math.max(0, player.health - (bot.isBoss ? 14 : 8))
          state.damageEvent++
          if (player.health === 0) player.respawnRemaining = 2.2
        }
      }
      if (player.kills >= (state.missionGoal ?? 15)) state.phase = 'finished'
    }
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
    if (state.gameMode !== 'shooter') for (const bot of state.bots) tag(bot, state.player)
    if (state.gameMode === 'rally') {
      for (const a of [state.player, ...state.bots]) {
        const gate = routeForMap(state.mapId)[a.rallyIndex]
        if (!gate || Math.hypot(a.position.x - gate.x, a.position.z - gate.z) >= 1.5 || Math.abs(a.position.y - gate.y) >= 1.55) continue
        a.rallyIndex++
        a.score += RALLY_REWARD
        if (a === state.player) {
          state.rallyEvent++
          state.rallyMessage = a.rallyIndex === RALLY_ROUTE.length
            ? 'Rallye geschafft!' : 'Checkpoint ' + a.rallyIndex + ' / ' + RALLY_ROUTE.length
          if (a.rallyIndex >= (state.missionGoal ?? routeForMap(state.mapId).length)) state.phase = 'finished'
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
      if (state.gameMode === 'shooter') break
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
    if (state.gameMode === 'collect' && state.missionGoal !== null && state.player.score >= state.missionGoal) state.phase = 'finished'
    left -= h
  }
  if (state.remaining <= EPS) { state.remaining = 0; state.phase = 'finished' }
  return state
}
