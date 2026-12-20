import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { ARENA_BOXES, boxesForMap, canTag, createGame, POWERUP_SECONDS, routeForMap, stepGame, TAG_COOLDOWN, TAG_SECONDS, type GameMode, type GameState, type Input, type MapId } from './simulation'
import type { RemotePlayer } from './multiplayer'
import { type SkinId, skins } from './skins'
import modelUrls from 'virtual:prism-models'

export type Mode = 'preview' | 'playing' | 'finished'
export type SceneSnapshot = {
  score: number; remaining: number; standings: { name: string; score: number }[]
  taggedRemaining?: number; tagCooldown?: number; rallyIndex?: number
  sprintBoostRemaining?: number; jumpBoostRemaining?: number; powerupEvent?: number; powerupMessage?: string
  health?: number; kills?: number; bossHealth?: number; bossMaxHealth?: number
  weaponSlot?: number; weaponAmmo?: number[]; reloadRemaining?: number; damageEvent?: number
}
type Props = {
  mode: Mode
  runId: number
  multiplayer: boolean
  remotes: RemotePlayer[]
  onSnapshot: (snapshot: SceneSnapshot) => void
  onPosition: (p: { x: number; y: number; z: number; score: number }) => void
  onFinish: (score: number, kills?: number, rallyIndex?: number) => void
  onTag: (id: string) => void
  onTagNotice: (message: string) => void
  onPowerupNotice: (message: string) => void
  taggedAt: number
  trailColor?: string
  touch: { forward: number; strafe: number; jump: boolean; turn: number; sprint: boolean; crouch: boolean; tag: boolean; fire: boolean }
  paused: boolean
  skin: SkinId
  gameMode: GameMode
  mapId: MapId
  missionGoal?: number
  onPointerUnlock: () => void
}
const botNames = ['Nova', 'Echo', 'Luma', 'Flux', 'Sol', 'Orbit']
const material = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: .72, ...extra })
const palette = {
  edge: material('#253354'), dark: material('#30365e'), wall: material('#595894'),
  trim: material('#f7ac69', { emissive: '#6e3215', emissiveIntensity: .23 }),
  mint: material('#58ead5', { emissive: '#1b7369', emissiveIntensity: .5 }),
  violet: material('#9e83ee'), deck: material('#6b94a6'), stone: material('#667b9c'),
}
function mesh(geometry: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, shadow = true) {
  const m = new THREE.Mesh(geometry, mat)
  m.position.set(x, y, z)
  m.castShadow = shadow; m.receiveShadow = true
  return m
}
function block(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, bevel = .08) {
  return mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(bevel, w / 3, h / 3, d / 3)), mat, x, y, z)
}
function floorTexture() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  const s = 2048 / 44
  c.fillStyle = '#24374f'; c.fillRect(0, 0, 2048, 2048)
  let seed = 8472
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  const shades = ['#425d75', '#48647c', '#456078', '#49667c', '#405a73']
  const tile = 2048 / 22
  for (let x = 0; x < 22; x++) for (let y = 0; y < 22; y++) {
    const a = x * tile, b = y * tile
    c.fillStyle = shades[Math.floor(random() * shades.length)]
    c.fillRect(a + 1.7, b + 1.7, tile - 3.4, tile - 3.4)
    c.strokeStyle = '#7890a0'; c.globalAlpha = .48; c.lineWidth = 1
    c.beginPath(); c.moveTo(a + 4, b + tile - 4); c.lineTo(a + 4, b + 4); c.lineTo(a + tile - 4, b + 4); c.stroke()
    c.globalAlpha = 1
    for (const [dx, dy] of [[9, 9], [tile - 9, tile - 9]]) {
      c.fillStyle = '#263d55'; c.beginPath(); c.arc(a + dx, b + dy, 2.5, 0, Math.PI * 2); c.fill()
      c.fillStyle = '#8294a0'; c.fillRect(a + dx - 1, b + dy - 1, 2, 1)
    }
  }
  // Fine grain keeps broad surfaces from looking perfectly flat.
  for (let i = 0; i < 115000; i++) {
    c.fillStyle = i % 2 ? '#a7b9c5' : '#152b42'; c.globalAlpha = .075
    c.fillRect(random() * 2048, random() * 2048, 1 + random() * 2, 1)
  }
  c.globalAlpha = 1
  c.save(); c.translate(1024, 1024); c.scale(s, s)
  for (const [x, y, tint] of [[-13, -7, '143,105,222'], [13, 7, '233,153,75'], [9, -16, '71,204,190'], [-9, 16, '141,118,219']] as const) {
    const glow = c.createRadialGradient(x, y, 0, x, y, 8)
    glow.addColorStop(0, 'rgba(' + tint + ',.22)')
    glow.addColorStop(1, 'rgba(' + tint + ',0)')
    c.fillStyle = glow; c.fillRect(x - 8, y - 8, 16, 16)
  }
  const hex = (r: number) => {
    c.beginPath()
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI / 3 * i + Math.PI / 6
      const x = Math.cos(a) * r, y = Math.sin(a) * r
      if (!i) c.moveTo(x, y); else c.lineTo(x, y)
    }
    c.closePath()
  }
  for (const [r, width, color] of [[5.5, .12, '#7bc9c5'], [5.8, .035, '#b8ddd2'], [7.6, .055, '#7896a4']] as const) {
    hex(r); c.strokeStyle = color; c.lineWidth = width; c.stroke()
  }
  c.strokeStyle = '#b2c5bd'; c.globalAlpha = .65; c.lineWidth = .075; c.setLineDash([.3, .45])
  hex(8.05); c.stroke(); c.setLineDash([]); c.globalAlpha = 1
  for (let i = 0; i < 6; i++) {
    c.save(); c.rotate(i * Math.PI / 3)
    c.fillStyle = '#6faaa9'; c.globalAlpha = .66
    for (let j = 0; j < 5; j++) {
      c.beginPath(); c.moveTo(-.38, 9 + j * .7); c.lineTo(0, 9.35 + j * .7)
      c.lineTo(.38, 9 + j * .7); c.lineTo(.38, 9.18 + j * .7)
      c.lineTo(0, 9.55 + j * .7); c.lineTo(-.38, 9.18 + j * .7); c.fill()
    }
    c.restore()
  }
  c.globalAlpha = 1
  for (const [x, y, label, color] of [
    [-14, -14, '01  /  AURORA', '#82d9ce'], [14, -14, '02  /  SOLAR', '#f1bb79'],
    [-14, 14, '03  /  DUSK', '#bd9cf2'], [14, 14, '04  /  SKY', '#82d9ce'],
  ] as const) {
    c.save(); c.translate(x, y); c.fillStyle = '#293f58'; c.globalAlpha = .8
    c.fillRect(-2.2, -.65, 4.4, 1.3); c.globalAlpha = 1
    c.fillStyle = color; c.fillRect(-2.2, -.65, .12, 1.3)
    c.font = 'bold .45px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(label, .1, 0, 3.9); c.restore()
  }
  c.restore()
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
function skyTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 32; canvas.height = 512
  const c = canvas.getContext('2d')!, g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#5767b1'); g.addColorStop(.38, '#91aee2'); g.addColorStop(.7, '#c7dce9'); g.addColorStop(1, '#e8cad4')
  c.fillStyle = g; c.fillRect(0, 0, 32, 512)
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t
}
function signTexture(text: string, sub: string) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256
  const c = canvas.getContext('2d')!
  c.fillStyle = '#344f67'; c.fillRect(0, 0, 512, 256)
  c.strokeStyle = '#82e3d3'; c.lineWidth = 8; c.strokeRect(12, 12, 488, 232)
  c.fillStyle = '#b7f5df'; c.font = 'bold 100px system-ui'; c.textAlign = 'center'; c.fillText(text, 256, 132)
  c.fillStyle = '#f8c989'; c.font = 'bold 27px system-ui'; c.fillText(sub, 256, 190)
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t
}
function buildSkyGardens(scene: THREE.Scene) {
  const arena = new THREE.Group(); scene.add(arena)
  const floorMat = material('#ffffff', { map: floorTexture() })
  arena.add(block(47, 1.4, 47, palette.edge, 0, -1.05, 0, .35))
  arena.add(block(47.5, .2, 47.5, palette.trim, 0, -1.7, 0))
  arena.add(block(46.4, .75, 46.4, palette.wall, 0, -2.13, 0, .22))
  const underside = mesh(new THREE.CylinderGeometry(33, 23, 5, 4), palette.dark, 0, -4.7, 0)
  underside.rotation.y = Math.PI / 4; arena.add(underside)
  const floor = mesh(new THREE.PlaneGeometry(44, 44), floorMat, 0, .006, 0, false)
  floor.rotation.x = -Math.PI / 2; arena.add(floor)
  for (const b of ARENA_BOXES) {
    if (b.id === 'floor') continue
    if (b.id.startsWith('portal-')) continue
    const { x, y, z } = b.center, { x: w, y: h, z: d } = b.size
    const wall = b.id.includes('wall'), pillar = b.id.includes('pillar')
    arena.add(block(w, h, d, wall ? palette.wall : pillar ? palette.stone : palette.deck, x, y, z))
    arena.add(block(w + .035, .12, d + .035, wall ? palette.trim : palette.mint, x, y + h / 2 - .18, z, .035))
    if (!wall && !pillar) {
      arena.add(block(w - .16, .055, d - .16, palette.deck, x, y + h / 2 + .003, z, .025))
      const top = y + h / 2 + .036
      const accent = b.id.includes('west') || b.id.includes('north') ? palette.violet : palette.trim
      for (const side of [-1, 1]) {
        arena.add(block(w - .38, .018, .055, accent, x, top, z + side * (d / 2 - .24), .008))
        arena.add(block(.055, .018, d - .38, accent, x + side * (w / 2 - .24), top, z, .008))
      }
      if (w >= 4 && d >= 3) {
        const inlay = mesh(new THREE.RingGeometry(.65, .71, 6), palette.mint, x, top + .012, z, false)
        inlay.rotation.x = -Math.PI / 2; arena.add(inlay)
      }
    }
    if (wall) {
      const alongX = w > d
      arena.add(block(w + .1, .17, d + .1, palette.trim, x, y + h / 2, z))
      for (let i = -20; i <= 20; i += 4) {
        arena.add(block(alongX ? .12 : .73, 1.7, alongX ? .73 : .12, palette.dark,
          alongX ? i : x, .95, alongX ? z : i, .035))
      }
    }
  }
  // Floor markings guide the eye toward the central terrace.
  const stripe = material('#e9c183', { emissive: '#68401b', emissiveIntensity: .12 })
  const line = new THREE.PlaneGeometry(.09, 8)
  for (const x of [-3.1, 3.1]) for (const z of [-14, 14]) {
    const m = mesh(line, stripe, x, .018, z, false); m.rotation.x = -Math.PI / 2; arena.add(m)
  }
  const ring = mesh(new THREE.RingGeometry(1.7, 1.76, 48), palette.mint, 0, 2.141, 0, false)
  ring.rotation.x = -Math.PI / 2; arena.add(ring)
  for (const [text, x, z, rot] of [['01', 0, 10, 0], ['02', -10, -5, Math.PI / 2], ['03', 12, 3, -Math.PI / 2]] as const) {
    const mat = material('#ffffff', { map: signTexture(text, 'PRISM PLAZA') })
    const m = mesh(new THREE.PlaneGeometry(2.5, 1.25), mat, x, .025, z, false)
    m.rotation.set(-Math.PI / 2, 0, rot); arena.add(m)
  }
  // Inlaid route markers and colored deck edges give the plaza a readable layout.
  const markings = [palette.mint, palette.trim, palette.violet]
  for (const [cx, cz, angle, color] of [
    [-10, -2, 0, 0], [10, 3, Math.PI, 1], [4, -11, Math.PI / 2, 2],
    [-5, 12, -Math.PI / 2, 0], [-16, 5, 0, 1], [16, -6, Math.PI, 2],
  ]) {
    const lane = new THREE.Group(); lane.position.set(cx, .028, cz); lane.rotation.y = angle
    for (let i = 0; i < 3; i++) {
      for (const side of [-1, 1]) {
        const dash = mesh(new THREE.PlaneGeometry(.12, .85), markings[color], side * .24, 0, i * .72, false)
        dash.rotation.set(-Math.PI / 2, 0, side * .65); lane.add(dash)
      }
    }
    arena.add(lane)
  }
  for (const x of [-18, -9, 0, 9, 18]) {
    for (const z of [-21.64, 21.64]) {
      arena.add(block(2.7, .12, .08, palette.mint, x, 1.9, z, .03))
      arena.add(block(1.7, .07, .09, palette.trim, x, 1.61, z, .025))
    }
  }
  return arena
}
function buildEmeraldBay(scene: THREE.Scene) {
  const arena = new THREE.Group(); scene.add(arena)
  arena.add(block(83, 1.4, 83, palette.edge, 0, -1.05, 0, .45))
  arena.add(block(83.5, .2, 83.5, palette.trim, 0, -1.7, 0))
  arena.add(block(82.4, .75, 82.4, palette.wall, 0, -2.13, 0, .22))
  const underside = mesh(new THREE.CylinderGeometry(56, 38, 7, 6), palette.dark, 0, -5.2, 0)
  underside.rotation.y = Math.PI / 6; arena.add(underside)
  const floor = mesh(new THREE.PlaneGeometry(80, 80), material('#ffffff', { map: floorTexture() }), 0, .008, 0, false)
  floor.rotation.x = -Math.PI / 2; arena.add(floor)
  const asphalt = material('#263b4a', { roughness: .96 })
  const roadLine = material('#f0d093', { emissive: '#6b4a19', emissiveIntensity: .16, roughness: .8 })
  const pavement = material('#8297a2', { roughness: .88 })
  const tiledSurface = (
    xEdges: number[], zEdges: number[], y: number, mat: THREE.Material,
    contains: (x: number, z: number) => boolean,
  ) => {
    const positions: number[] = [], indices: number[] = []
    for (let xi = 0; xi < xEdges.length - 1; xi++) for (let zi = 0; zi < zEdges.length - 1; zi++) {
      const x0 = xEdges[xi], x1 = xEdges[xi + 1], z0 = zEdges[zi], z1 = zEdges[zi + 1]
      if (!contains((x0 + x1) / 2, (z0 + z1) / 2)) continue
      const start = positions.length / 3
      // Build one shared, non-overlapping surface so intersecting city roads cannot z-fight.
      positions.push(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0)
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices); geometry.computeVertexNormals()
    arena.add(mesh(geometry, mat, 0, 0, 0, false))
  }
  // Four districts meet around a central plaza. Cell boundaries partition every surface,
  // so asphalt, plaza, and paint never compete at the same depth.
  const roadEdges = [-40, -22, -18, -12.5, -5, 5, 12.5, 18, 22, 40]
  tiledSurface(roadEdges, roadEdges, .08, asphalt, (x, z) => {
    const mainRoad = Math.abs(x) < 5 || Math.abs(z) < 5
    const sideRoad = (Math.abs(x) > 18 && Math.abs(x) < 22) || (Math.abs(z) > 18 && Math.abs(z) < 22)
    const plaza = Math.abs(x) < 12.5 && Math.abs(z) < 12.5
    return (mainRoad || sideRoad) && !plaza
  })
  tiledSurface([-12.5, 12.5], [-12.5, 12.5], .08,
    material('#3e877c', { roughness: .7, emissive: '#0e352d', emissiveIntensity: .15 }), () => true)
  const lineEdges = [-40, -5.25, -5.15, 5.15, 5.25, 40]
  tiledSurface(lineEdges, lineEdges, .12, roadLine, (x, z) =>
    Math.abs(Math.abs(x) - 5.2) < .05 || Math.abs(Math.abs(z) - 5.2) < .05)
  for (const [x, z] of [[-34, -34], [34, -34], [-34, 34], [34, 34]] as const) {
    arena.add(block(9, .18, 9, pavement, x, .1, z, .24))
  }
  const windows = [
    material('#84eedb', { emissive: '#1aa995', emissiveIntensity: .62, metalness: .18, roughness: .24 }),
    material('#ffc987', { emissive: '#a65b21', emissiveIntensity: .48, metalness: .12, roughness: .28 }),
    material('#b4a0ff', { emissive: '#6942c3', emissiveIntensity: .5, metalness: .16, roughness: .25 }),
  ]
  const facades = [
    material('#486778', { color: '#496b7c', metalness: .18, roughness: .35 }),
    material('#756989', { color: '#736c94', metalness: .12, roughness: .38 }),
    material('#4f827d', { color: '#4f827d', metalness: .12, roughness: .38 }),
    material('#9b765b', { color: '#9b765b', metalness: .1, roughness: .43 }),
  ]
  for (const [index, building] of boxesForMap('emerald-bay').entries()) {
    if (!building.id.startsWith('building-')) continue
    const { x, y, z } = building.center, { x: w, y: h, z: d } = building.size
    const base = facades[index % facades.length], glass = windows[index % windows.length]
    arena.add(block(w + .55, .4, d + .55, palette.dark, x, .28, z, .12))
    arena.add(block(w, h, d, base, x, y, z, .12))
    arena.add(block(w + .22, .2, d + .22, index % 2 ? palette.trim : palette.mint, x, h + .1, z, .06))
    const windowOffsets = (span: number) => {
      const count = Math.max(2, Math.floor((span - 1.8) / 2.1) + 1)
      return Array.from({ length: count }, (_, column) => -span / 2 + .9 + (span - 1.8) * column / (count - 1))
    }
    const frontWindows = windowOffsets(w), sideWindows = windowOffsets(d)
    for (const face of [-1, 1]) {
      for (let floorIndex = 0; floorIndex < Math.max(1, Math.floor(h / 2.4) - 1); floorIndex++) {
        const wy = .9 + floorIndex * 2.25
        for (const offset of frontWindows) {
          const wx = x + offset
          arena.add(block(.82, .9, .055, glass, wx, wy, z + face * (d / 2 + .03), .035))
        }
        for (const offset of sideWindows) {
          const wz = z + offset
          arena.add(block(.055, .9, .82, glass, x + face * (w / 2 + .03), wy, wz, .035))
        }
      }
    }
    // Crown silhouettes make each city block read clearly from the third-person camera.
    if (h > 10) {
      const crown = mesh(new THREE.ConeGeometry(Math.max(w, d) * .28, Math.min(5, h * .22), 6), palette.trim, x, h + 1.6, z)
      crown.rotation.y = Math.PI / 6; arena.add(crown)
      const light = new THREE.PointLight(index % 2 ? '#f5ae70' : '#63efdc', 2, 12)
      light.position.set(x, h + 2.5, z); arena.add(light)
    }
  }
  // Central fountain, elevated crosswalks, street lamps, and garden trees give the bay a skyline.
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, .24, 8), material('#46a9aa', { metalness: .28, roughness: .2, emissive: '#164e59', emissiveIntensity: .45 }))
  pool.position.set(0, .17, 0); pool.receiveShadow = true; arena.add(pool)
  const fountain = mesh(new THREE.OctahedronGeometry(1.7, 0), material('#91f4e3', { metalness: .24, roughness: .2, emissive: '#178c7e', emissiveIntensity: .8 }), 0, 2.2, 0)
  fountain.scale.y = 1.6; arena.add(fountain)
  const treeMat = material('#3caa81', { roughness: .8 })
  const trunkMat = material('#88674d', { roughness: .92 })
  for (const [x, z] of [[-14, -14], [-14, 14], [14, -14], [14, 14], [-32, 0], [32, 0], [0, -35], [16, 35]] as const) {
    const trunk = mesh(new THREE.CylinderGeometry(.28, .42, 2.3, 7), trunkMat, x, 1.15, z)
    const crown = mesh(new THREE.IcosahedronGeometry(1.55, 1), treeMat, x, 2.95, z)
    crown.scale.set(1, 1.15, 1); arena.add(trunk, crown)
    const lamp = mesh(new THREE.CylinderGeometry(.07, .09, 2.7, 8), palette.trim, x + 2, 1.35, z + 2)
    const head = mesh(new THREE.SphereGeometry(.22, 12, 8), windows[0], x + 2, 2.73, z + 2, false)
    const glow = new THREE.PointLight('#73e6d2', 1.2, 5); glow.position.set(x + 2, 2.8, z + 2)
    arena.add(lamp, head, glow)
  }
  for (const b of boxesForMap('emerald-bay')) {
    if (!b.id.includes('deck') && !b.id.includes('step')) continue
    arena.add(block(b.size.x, b.size.y, b.size.z, palette.deck, b.center.x, b.center.y, b.center.z, .08))
    arena.add(block(b.size.x + .08, .11, b.size.z + .08, palette.mint, b.center.x, b.center.y + b.size.y / 2, b.center.z, .025))
  }
  return arena
}
function buildArena(scene: THREE.Scene, mapId: MapId) {
  return mapId === 'emerald-bay' ? buildEmeraldBay(scene) : buildSkyGardens(scene)
}
function createBeacon(scene: THREE.Scene) {
  const beacon = new THREE.Group(); beacon.position.y = 7.5; scene.add(beacon)
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#62e8db', emissive: '#167e79', emissiveIntensity: .35, metalness: .12,
    roughness: .18, transparent: true, opacity: .76, side: THREE.DoubleSide, flatShading: true,
  })
  const crystal = mesh(new THREE.OctahedronGeometry(1, 0), glass, 0, 0, 0)
  crystal.scale.set(1.45, 2.65, 1.45); beacon.add(crystal)
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1, 0)),
    new THREE.LineBasicMaterial({ color: '#bbfff0', transparent: true, opacity: .78 }),
  )
  edges.scale.copy(crystal.scale); beacon.add(edges)
  for (const y of [-2.7, -2.35, 2.7]) {
    const ring = mesh(new THREE.TorusGeometry(y > 0 ? .43 : 1.15, .045, 6, 48), y > 0 ? palette.trim : palette.mint, 0, y, 0, false)
    ring.rotation.x = Math.PI / 2; beacon.add(ring)
  }
  const halo = new THREE.Group(); halo.position.y = 4.65; scene.add(halo)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    const part = block(.19, .12, .58, i % 3 === 0 ? palette.trim : palette.mint,
      Math.cos(a) * 1.85, 0, Math.sin(a) * 1.85, .045)
    part.rotation.y = -a; halo.add(part)
  }
  return { beacon, halo }
}
function fallbackAvatar() {
  const g = new THREE.Group(), suit = material('#ffb96c'), boots = material('#353758'), visor = material('#65eddf', { metalness: .35 })
  g.add(block(.28, .58, .34, boots, -.19, .3, 0), block(.28, .58, .34, boots, .19, .3, 0))
  g.add(block(.68, .68, .42, suit, 0, .95, 0), block(.62, .5, .5, suit, 0, 1.52, 0))
  g.add(block(.5, .22, .08, visor, 0, 1.57, -.26))
  g.add(block(.23, .62, .3, suit, -.48, .98, 0), block(.23, .62, .3, suit, .48, .98, 0))
  return g
}
function blaster(slot: number) {
  const body = material('#303950', { metalness: .62, roughness: .28 })
  const trim = material(slot === 0 ? '#5ee4d2' : slot === 1 ? '#ffb66d' : '#b798ff', {
    metalness: .45, roughness: .22, emissive: slot === 0 ? '#168778' : slot === 1 ? '#874313' : '#6241aa', emissiveIntensity: 1.15,
  })
  const dark = material('#171d31', { metalness: .38, roughness: .42 })
  const gun = new THREE.Group()
  gun.add(block(slot === 1 ? .28 : .2, .2, slot === 2 ? .82 : .64, body, 0, 0, -.2, .045))
  const barrel = mesh(new THREE.CylinderGeometry(slot === 1 ? .075 : .052, .07, slot === 2 ? .75 : .48, 12), dark, 0, .015, -.62, false)
  barrel.rotation.x = -Math.PI / 2; gun.add(barrel)
  gun.add(block(slot === 1 ? .32 : .22, .075, .34, trim, 0, .115, -.18, .025))
  gun.add(block(.12, .23, .16, dark, 0, -.17, .08, .03))
  gun.add(block(.25, .075, .24, trim, 0, -.12, -.46, .025))
  const crystal = mesh(new THREE.OctahedronGeometry(slot === 1 ? .13 : .1, 0), trim, 0, .18, -.18, false)
  crystal.rotation.x = .18; gun.add(crystal)
  const sight = mesh(new THREE.BoxGeometry(.06, .08, .12), trim, 0, .15, -.5, false); gun.add(sight)
  gun.scale.setScalar(slot === 2 ? .85 : 1)
  return gun
}
function environment(scene: THREE.Scene) {
  let seed = 42
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  const cloudMat = material('#e5e9f5', { roughness: 1 })
  const cloudGeo = new THREE.IcosahedronGeometry(1, 1)
  for (let i = 0; i < 13; i++) {
    const angle = i / 13 * Math.PI * 2, distance = 65 + rand() * 24
    const group = new THREE.Group()
    group.position.set(Math.sin(angle) * distance, -7 + rand() * 11, Math.cos(angle) * distance)
    for (let j = 0; j < 3; j++) {
      const c = mesh(cloudGeo, cloudMat, j * 2.2, rand() * .8, rand() * 2, false)
      c.scale.set(2.5 + rand() * 3, .7 + rand() * 1.3, 2 + rand() * 2); group.add(c)
    }
    scene.add(group)
  }
}
function nameTag(name: string) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 64
  const c = canvas.getContext('2d')!
  c.fillStyle = '#172640e8'; c.beginPath(); c.roundRect(2, 2, 252, 60, 18); c.fill()
  c.strokeStyle = '#91e8d2'; c.lineWidth = 3; c.stroke()
  c.fillStyle = '#e8fff6'; c.font = 'bold 28px system-ui'; c.textAlign = 'center'
  c.textBaseline = 'middle'; c.fillText(name.slice(0, 15), 128, 32, 235)
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }))
  tag.scale.set(2, .5, 1)
  return tag
}
export function ArenaScene(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const live = useRef(props); live.current = props
  const game = useRef<GameState>(createGame(3, props.gameMode, props.mapId, props.missionGoal ?? null))
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    game.current = createGame(props.multiplayer ? 0 : 3, props.gameMode, props.mapId, props.missionGoal ?? null)
  }, [props.runId, props.multiplayer, props.gameMode, props.mapId, props.missionGoal])
  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }) }
    catch { setUnavailable(true); return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7))
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene(); scene.background = skyTexture()
    scene.fog = new THREE.Fog('#b9cce9', 85, 145)
    const camera = new THREE.PerspectiveCamera(43, 1, .1, 220)
    scene.add(new THREE.HemisphereLight('#e7efff', '#a990c9', 1.65))
    const sun = new THREE.DirectionalLight('#fff0d4', 2.7)
    sun.position.set(13, 28, 12); sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 85 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = -.00025; sun.shadow.normalBias = .035; scene.add(sun)
    const fill = new THREE.DirectionalLight('#a3b9ff', .85); fill.position.set(-15, 8, -16); scene.add(fill)
    buildArena(scene, props.mapId); environment(scene)
    const { beacon, halo } = createBeacon(scene)
    let loadedBeacon: THREE.Object3D | null = null
    const loader = new GLTFLoader()
    const actors: THREE.Object3D[] = Array.from({ length: 10 }, () => fallbackAvatar())
    actors.forEach(a => scene.add(a))
    const weaponHand = new THREE.Group(); scene.add(weaponHand)
    const weaponModels = [blaster(0), blaster(1), blaster(2)]
    weaponModels.forEach(model => weaponHand.add(model))
    const tracerMaterial = new THREE.LineBasicMaterial({ color: '#78ffed', transparent: true, opacity: .9 })
    const tracerGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])
    const tracer = new THREE.Line(tracerGeometry, tracerMaterial); tracer.visible = false; scene.add(tracer)
    let lastShotEvent = 0, tracerUntil = 0
    const requested: (SkinId | null)[] = actors.map(() => null)
    const skinModels = new Map<SkinId, Promise<THREE.Object3D>>()
    const joints: Record<string, THREE.Object3D>[] = actors.map(() => ({}))
    const tags = actors.map(() => {
      const tag = nameTag(''); scene.add(tag); tag.visible = false
      return { tag, name: '' }
    })
    const powerupGroups = game.current.powerups.map(power => {
      const group = new THREE.Group()
      group.position.set(power.position.x, 0, power.position.z)
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.25, .055, 10, 48),
        new THREE.MeshStandardMaterial({ color: power.kind === 'sprint' ? '#58eada' : '#c09aff',
          emissive: power.kind === 'sprint' ? '#1ca9a5' : '#7144cc', emissiveIntensity: 1.5, metalness: .34, roughness: .22 }),
      )
      halo.rotation.x = Math.PI / 2; halo.position.y = .055; group.add(halo)
      const light = new THREE.PointLight(power.kind === 'sprint' ? '#49e8dc' : '#a66cff', 3.2, 8)
      light.position.y = 2.25; group.add(light)
      scene.add(group)
      return { group, halo, light }
    })
    const activeRoute = routeForMap(props.mapId)
    const routeGates = activeRoute.map((point, index) => {
      const group = new THREE.Group()
      group.position.set(point.x, .035, point.z)
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.83, .052, 10, 48),
        new THREE.MeshStandardMaterial({ color: '#78f0e2', emissive: '#35cdb9', emissiveIntensity: .8,
          metalness: .35, roughness: .22, transparent: true, opacity: .56 }),
      )
      halo.rotation.x = Math.PI / 2; halo.position.y = .08; group.add(halo)
      const marker = nameTag(String(index + 1).padStart(2, '0'))
      marker.scale.set(1.25, .36, 1); marker.position.y = 2.67; group.add(marker)
      const light = new THREE.PointLight('#73e8e2', 3.5, 9); light.position.y = 2.5; group.add(light)
      scene.add(group)
      return { group, halo, light, marker }
    })
    const portalPavilions = new THREE.Group()
    scene.add(portalPavilions)
    const avatarAura = new THREE.Mesh(
      new THREE.TorusGeometry(.61, .032, 10, 64),
      new THREE.MeshStandardMaterial({ color: '#87f0d7', emissive: '#56cbb8', emissiveIntensity: 1.35,
        metalness: .36, roughness: .2, transparent: true, opacity: .8 }),
    )
    avatarAura.rotation.x = Math.PI / 2
    scene.add(avatarAura)
    const crystals = game.current.orbs.map(() => {
      const g = new THREE.Group()
      g.add(mesh(new THREE.OctahedronGeometry(.43), material('#4ef0d6', { metalness: .22, roughness: .22, emissive: '#168875', emissiveIntensity: .7 }), 0, 0, 0))
      scene.add(g); return g
    })
    const trailGeometry = new THREE.OctahedronGeometry(.13)
    const trail = Array.from({ length: 18 }, () => {
      const particle = new THREE.Mesh(trailGeometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }))
      particle.visible = false; scene.add(particle)
      return { particle, life: 0 }
    })
    let trailIndex = 0, trailTimer = 0
    const decorations = new THREE.Group(); scene.add(decorations)
    let disposed = false
    const addModel = (name: string, place: (model: THREE.Object3D) => void) => {
      loader.load(modelUrls[name], gltf => {
        if (disposed) return
        place(gltf.scene)
      }, undefined, () => { /* Keep procedural fallbacks if a model cannot be loaded. */ })
    }
    addModel('powerup-sprint', model => powerupGroups.filter((_, i) => game.current.powerups[i].kind === 'sprint')
      .forEach(({ group }) => { const object = clone(model); object.scale.setScalar(.72); group.add(object) }))
    addModel('powerup-jump', model => powerupGroups.filter((_, i) => game.current.powerups[i].kind === 'jump')
      .forEach(({ group }) => { const object = clone(model); object.scale.setScalar(.72); group.add(object) }))
    addModel('rally-gate', model => routeGates.forEach(({ group }) => {
      const object = clone(model); object.scale.setScalar(.62); group.add(object)
    }))
    addModel('arch', model => {
      for (const [x, y, z] of [[-13, 1.32, -7], [13, 1.32, 7], [9, 1.42, -16], [-9, 1.42, 16]]) {
        const object = clone(model)
        object.scale.setScalar(.7)
        object.position.set(x, y, z)
        portalPavilions.add(object)
      }
    })
    const useSkin = (index: number, id: SkinId) => {
      if (requested[index] === id) return
      requested[index] = id
      let model = skinModels.get(id)
      if (!model) {
        model = new Promise((resolve, reject) => {
          const url = modelUrls['skin-' + id]
          if (!url) { reject(new Error('Skin fehlt')); return }
          loader.load(url, gltf => resolve(gltf.scene), undefined, reject)
        })
        skinModels.set(id, model)
      }
      void model.then(template => {
        if (disposed || requested[index] !== id) return
        const old = actors[index], next = clone(template)
        next.traverse(o => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true } })
        next.position.copy(old.position); next.rotation.copy(old.rotation); next.visible = old.visible
        const parts: Record<string, THREE.Object3D> = {}
        for (const name of ['head', 'arm_l', 'arm_r', 'leg_l', 'leg_r', 'cape']) {
          const part = next.getObjectByName(name)
          if (part) parts[name] = part
        }
        joints[index] = parts
        scene.remove(old); actors[index] = next; scene.add(next)
      }).catch(() => { /* The fallback remains visible if loading fails. */ })
    }
    if (props.mapId === 'sky-gardens') {
      addModel('environment-horizon', model => decorations.add(model))
      addModel('environment-trim', model => decorations.add(model))
      addModel('environment-facades', model => decorations.add(model))
    }
    addModel('crystal', model => {
      crystals.forEach(g => { g.clear(); const m = clone(model); m.position.y = -.55; g.add(m) })
    })
    addModel('pillar', model => {
      for (const [x, z] of [[-23.4, -23.4], [23.4, -23.4], [-23.4, 23.4], [23.4, 23.4]]) {
        const m = clone(model); m.position.set(x, -.1, z); m.scale.setScalar(1.3); decorations.add(m)
      }
    })
    addModel('beacon', model => {
      scene.remove(beacon, halo)
      loadedBeacon = model
      model.position.set(0, props.mapId === 'emerald-bay' ? 22 : 4.9, props.mapId === 'emerald-bay' ? -27 : 0)
      decorations.add(model)
    })
    const keys = new Set<string>()
    let yaw = 0, pitch = 0, drag = false, fireHeld = false, pointerX = 0, pointerY = 0, last = 0, snapshotAt = 0, frame = 0, currentRun = -1, finished = false
    let hadPointerLock = false
    let lastTagEvent = 0, lastTaggedAt = live.current.taggedAt, lastPowerupEvent = 0, lastRallyEvent = 0
    const input = (): Input => ({
      forward: Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) + live.current.touch.forward,
      strafe: Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + live.current.touch.strafe,
      jump: keys.has('Space') || live.current.touch.jump,
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') || live.current.touch.sprint,
      crouch: keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyC') || live.current.touch.crouch, yaw,
      pitch, tag: keys.has('KeyF') || live.current.touch.tag, fire: fireHeld || live.current.touch.fire,
      reload: keys.has('KeyR'), weaponSlot: keys.has('Digit1') ? 0 : keys.has('Digit2') ? 1 : keys.has('Digit3') ? 2 : undefined,
    })
    const keyDown = (e: KeyboardEvent) => {
      if (live.current.mode !== 'playing' || live.current.paused || (e.target instanceof HTMLElement && ['INPUT', 'BUTTON', 'TEXTAREA'].includes(e.target.tagName))) return
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyC', 'KeyF', 'KeyR', 'Digit1', 'Digit2', 'Digit3', 'ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        e.preventDefault(); keys.add(e.code)
      }
    }
    const keyUp = (e: KeyboardEvent) => keys.delete(e.code)
    const blur = () => { keys.clear(); drag = false }
    const down = (e: PointerEvent) => {
      if (live.current.mode !== 'playing' || live.current.paused) return
      if (e.button === 0) fireHeld = true
      if (e.pointerType === 'mouse' && document.pointerLockElement !== renderer.domElement) {
        try { const result = renderer.domElement.requestPointerLock(); if (result) void result.catch(() => {}) } catch { /* Drag remains available. */ }
      }
      drag = true; pointerX = e.clientX; pointerY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId)
    }
    const turn = (dx: number, dy: number) => {
      yaw -= dx * .0028; pitch = THREE.MathUtils.clamp(pitch - dy * .0028, -.8, .65)
    }
    const move = (e: PointerEvent) => {
      if (drag && document.pointerLockElement !== renderer.domElement) {
        turn(e.clientX - pointerX, e.clientY - pointerY); pointerX = e.clientX; pointerY = e.clientY
      }
    }
    const mouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement === renderer.domElement && live.current.mode === 'playing' && !live.current.paused) turn(e.movementX, e.movementY)
    }
    const lockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement
      if (hadPointerLock && !locked) {
        keys.clear(); drag = false
        if (live.current.mode === 'playing' && !live.current.paused) live.current.onPointerUnlock()
      }
      hadPointerLock = locked
    }
    const up = () => { drag = false; fireHeld = false }
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', blur)
    document.addEventListener('mousemove', mouseMove); document.addEventListener('pointerlockchange', lockChange)
    renderer.domElement.addEventListener('pointerdown', down); renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up); renderer.domElement.addEventListener('pointercancel', up)
    const resize = () => {
      const w = Math.max(el.clientWidth, 1), h = Math.max(el.clientHeight, 1)
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize); observer.observe(el); resize()
    const animate = (time: number) => {
      frame = requestAnimationFrame(animate)
      const dt = last ? Math.min((time - last) / 1000, .08) : 0; last = time
      const p = live.current, state = game.current
      beacon.rotation.y = time * .00035
      beacon.position.y = 7.5 + Math.sin(time * .0014) * .16
      halo.rotation.y = time * .0002
      if (loadedBeacon) {
        loadedBeacon.rotation.y = time * .00018
        loadedBeacon.position.y = (props.mapId === 'emerald-bay' ? 22 : 4.9) + Math.sin(time * .0014) * .13
      }
      if (currentRun !== p.runId) {
        currentRun = p.runId; yaw = 0; pitch = 0; finished = false; keys.clear()
        lastTagEvent = 0; lastTaggedAt = p.taggedAt; lastPowerupEvent = 0; lastRallyEvent = 0
      }
      if (p.mode === 'playing' && !p.paused && state.phase === 'playing') {
        if (p.taggedAt !== lastTaggedAt) {
          lastTaggedAt = p.taggedAt
          state.player.taggedRemaining = TAG_SECONDS
          p.onTagNotice('Abgeklatscht! Kurz keine Prismen sammeln.')
        }
        yaw += (Number(keys.has('KeyQ')) - Number(keys.has('KeyE')) + p.touch.turn) * dt * 2.1
        const controls = input()
        if (p.multiplayer && controls.tag && state.player.tagCooldown <= 0 && state.player.taggedRemaining <= 0) {
          const target = p.remotes.filter(r => canTag(state.player.position, r))
            .sort((a, b) => Math.hypot(a.x - state.player.position.x, a.z - state.player.position.z)
              - Math.hypot(b.x - state.player.position.x, b.z - state.player.position.z))[0]
          if (target) { state.player.tagCooldown = TAG_COOLDOWN; p.onTag(target.id) }
        }
        const updated = stepGame(state, controls, dt)
        if (state.tagEvent !== lastTagEvent) {
          lastTagEvent = state.tagEvent
          p.onTagNotice(state.tagMessage)
        }
        if (state.powerupEvent !== lastPowerupEvent) {
          lastPowerupEvent = state.powerupEvent
          p.onPowerupNotice(state.powerupMessage)
        }
        if (state.rallyEvent !== lastRallyEvent) {
          lastRallyEvent = state.rallyEvent
          p.onTagNotice(state.rallyMessage)
        }
        if (updated.phase === 'finished' && !finished) { finished = true; p.onFinish(state.player.score, state.player.kills, state.player.rallyIndex) }
      }
      const preview = p.mode === 'preview'
      avatarAura.visible = p.mode === 'playing'
      avatarAura.position.set(state.player.position.x, state.player.position.y + .035, state.player.position.z)
      avatarAura.material.color.set(skins.find(s => s.id === p.skin)?.accent || '#87f0d7')
      avatarAura.material.emissive.copy(avatarAura.material.color).multiplyScalar(.52)
      powerupGroups.forEach(({ group, halo, light }, i) => {
        const power = state.powerups[i]
        group.visible = power.active
        if (power.active) {
          group.position.y = Math.sin(time * .0014 + i * 2.1) * .09
          group.rotation.y = Math.sin(time * .00048 + i * 1.7) * .18
          halo.material.emissiveIntensity = 1.2 + Math.sin(time * .002 + i) * .42
          light.intensity = 2.8 + Math.sin(time * .0024 + i) * .65
        }
      })
      routeGates.forEach(({ group, halo, light }, i) => {
        group.visible = p.mode === 'playing' && p.gameMode === 'rally'
          && i >= state.player.rallyIndex && i < state.player.rallyIndex + 3
        const isCurrent = i === state.player.rallyIndex
        halo.material.opacity = isCurrent ? .95 : .32
        halo.material.emissiveIntensity = isCurrent ? 2.1 : .55
        light.intensity = isCurrent ? 5 : 1.5
        group.scale.setScalar(isCurrent ? 1 + Math.sin(time * .0028) * .028 : .92)
      })
      trailTimer -= dt
      if (!preview && p.mode === 'playing' && p.trailColor && !p.paused && trailTimer <= 0
        && Math.hypot(state.player.velocity.x, state.player.velocity.z) > .4) {
        const t = trail[trailIndex++ % trail.length]
        t.life = .65; t.particle.position.set(state.player.position.x, state.player.position.y + .22, state.player.position.z)
        t.particle.material.color.set(p.trailColor); trailTimer = .035
      }
      for (const t of trail) {
        t.life = Math.max(0, t.life - dt)
        t.particle.visible = !!p.trailColor && p.mode === 'playing' && t.life > 0
        t.particle.material.opacity = t.life / .65
        t.particle.scale.setScalar(Math.max(.01, t.life / .65))
      }
      const all = [state.player, ...state.bots]
      const remote = preview ? [] : p.remotes
      weaponHand.visible = p.mode === 'playing' && p.gameMode === 'shooter' && state.player.health > 0
      if (weaponHand.visible) {
        const sideX = Math.cos(state.player.yaw) * .37, sideZ = -Math.sin(state.player.yaw) * .37
        weaponHand.position.set(state.player.position.x + sideX, state.player.position.y + 1.08, state.player.position.z + sideZ)
        weaponHand.rotation.y = state.player.yaw
        weaponModels.forEach((model, index) => { model.visible = index === state.weaponSlot })
      }
      if (state.shotEvent !== lastShotEvent) {
        lastShotEvent = state.shotEvent; tracerUntil = time + 95
        tracerMaterial.color.set(state.shotHit ? '#fff0a5' : state.weaponSlot === 2 ? '#c2a0ff' : '#78ffed')
        tracerGeometry.setFromPoints([
          new THREE.Vector3(state.shotFrom.x, state.shotFrom.y, state.shotFrom.z),
          new THREE.Vector3(state.shotTo.x, state.shotTo.y, state.shotTo.z),
        ])
        tracerGeometry.computeBoundingSphere(); tracer.visible = p.mode === 'playing' && p.gameMode === 'shooter'
      }
      if (time > tracerUntil || p.gameMode !== 'shooter') tracer.visible = false
      actors.forEach((a, i) => {
        const actor = all[i], r = remote[i - all.length]
        a.visible = !!actor || !!r
        if (actor || r) {
          const id = i === 0 ? p.skin : actor?.isBoss ? 'stikerpo' : r?.skin || skins[i % skins.length].id
          useSkin(i, id)
        }
        if (actor) {
          a.position.set(actor.position.x, actor.position.y, actor.position.z)
          a.rotation.y = actor.yaw
          const moving = Math.hypot(actor.velocity.x, actor.velocity.z) > .3 && !preview
          a.rotation.z = moving ? Math.sin(time * .012 + i) * .035 : 0
          a.scale.y = actor.crouched ? .65 : 1
          if (moving && actor.grounded) a.position.y += Math.abs(Math.sin(time * .012 + i)) * .035
          const pose = joints[i], stride = moving ? Math.sin(time * .012 + i) * .72 : 0
          if (pose.leg_l) pose.leg_l.rotation.x = stride
          if (pose.leg_r) pose.leg_r.rotation.x = -stride
          if (pose.arm_l) pose.arm_l.rotation.x = -stride * .8
          if (pose.arm_r) pose.arm_r.rotation.x = stride * .8
          if (pose.head) pose.head.rotation.y = Math.sin(time * .001 + i) * .045
          if (pose.cape) pose.cape.rotation.x = Math.sin(time * .003 + i) * (moving ? .13 : .025)
        } else if (r) { a.position.set(r.x, r.y, r.z); a.rotation.y = 0 }
        const label = i === 0 || preview ? '' : actor?.isBoss ? 'Stikerpo' : actor ? botNames[i - 1] : r?.name || ''
        const t = tags[i]
        if (label && label !== t.name) {
          scene.remove(t.tag); t.tag.material.map?.dispose(); t.tag.material.dispose()
          t.tag = nameTag(label); t.name = label; scene.add(t.tag)
        }
        t.tag.visible = !!label && a.visible
        if (t.tag.visible) t.tag.position.copy(a.position).add(new THREE.Vector3(0, 2.2, 0))
      })
      crystals.forEach((g, i) => {
        const orb = state.orbs[i]; if (!orb) return
        g.visible = orb.active; g.position.set(orb.position.x, orb.position.y + Math.sin(time * .002 + i) * .11, orb.position.z)
        g.rotation.y = time * .00065 + i
      })
      if (preview) {
        const t = Math.sin(time * .00012) * .025
        const aspect = Math.max(.3, el.clientWidth / Math.max(el.clientHeight, 1))
        const scale = 1.17
        const fov = Math.min(95, 2 * Math.atan(Math.tan(43 * Math.PI / 360) * Math.max(1, 1.55 / aspect)) * 180 / Math.PI)
        if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
        camera.position.set((32 + t * 20) * scale, 32 * scale, (40 - t * 20) * scale)
        camera.lookAt(0, -.5, 0)
        const w = Math.max(el.clientWidth, 1), h = Math.max(el.clientHeight, 1)
        camera.setViewOffset(w, h, w > 800 ? -w * .17 : 0, w > 800 ? 0 : h * .17, w, h)
      } else {
        camera.clearViewOffset()
        const a = state.player.position
        const height = state.player.crouched ? .95 : 1.65
        const target = new THREE.Vector3(a.x, a.y + height, a.z)
        const back = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
        const pos = target.clone().addScaledVector(back, 4.1 * Math.cos(pitch)).addScaledVector(right, .65)
        pos.y += .65 - Math.sin(pitch) * 4.1
        const ray = new THREE.Ray(target, pos.clone().sub(target).normalize())
        const distance = target.distanceTo(pos), hit = new THREE.Vector3()
        let safeDistance = distance
        for (const box of boxesForMap(state.mapId)) {
          if (box.id === 'floor') continue
          const center = new THREE.Vector3(box.center.x, box.center.y, box.center.z)
          const half = new THREE.Vector3(box.size.x, box.size.y, box.size.z).multiplyScalar(.5)
          if (ray.intersectBox(new THREE.Box3(center.clone().sub(half), center.clone().add(half)), hit)) {
            safeDistance = Math.min(safeDistance, Math.max(.45, target.distanceTo(hit) - .22))
          }
        }
        if (safeDistance < distance) pos.copy(target).addScaledVector(ray.direction, safeDistance)
        camera.position.lerp(pos, 1 - Math.exp(-dt * 18))
        const aim = target.clone().addScaledVector(back, -4 * Math.cos(pitch))
        aim.y += Math.sin(pitch) * 4
        camera.lookAt(aim)
        const desiredFov = keys.has('ShiftLeft') || keys.has('ShiftRight') || p.touch.sprint ? 70 : 62
        camera.fov += (desiredFov - camera.fov) * Math.min(1, dt * 7); camera.updateProjectionMatrix()
      }
      if (time - snapshotAt > 100 && !preview) {
        snapshotAt = time
        p.onSnapshot({ score: state.player.score, remaining: state.remaining,
          taggedRemaining: state.player.taggedRemaining, tagCooldown: state.player.tagCooldown,
          rallyIndex: state.player.rallyIndex, sprintBoostRemaining: state.player.sprintBoostRemaining,
          jumpBoostRemaining: state.player.jumpBoostRemaining, powerupEvent: state.powerupEvent,
          powerupMessage: state.powerupMessage, health: state.player.health, kills: state.player.kills,
          bossHealth: state.bots.find(bot => bot.isBoss)?.health, bossMaxHealth: state.bots.find(bot => bot.isBoss)?.maxHealth,
          weaponSlot: state.weaponSlot, weaponAmmo: [...state.weaponAmmo], reloadRemaining: state.reloadRemaining,
          damageEvent: state.damageEvent, standings: [
          { name: 'Du', score: state.player.score }, ...state.bots.map((b, i) => ({ name: botNames[i], score: b.score })),
          ...remote.map(r => ({ name: r.name, score: r.score })),
        ].sort((a, b) => b.score - a.score) })
        p.onPosition({ ...state.player.position, score: state.player.score })
      }
      renderer.render(scene, camera)
    }
    frame = requestAnimationFrame(animate)
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect()
      window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', blur)
      document.removeEventListener('mousemove', mouseMove); document.removeEventListener('pointerlockchange', lockChange)
      renderer.domElement.removeEventListener('pointerdown', down); renderer.domElement.removeEventListener('pointermove', move)
      renderer.domElement.removeEventListener('pointerup', up); renderer.domElement.removeEventListener('pointercancel', up)
      scene.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.dispose()) } })
      tags.forEach(({ tag }) => { tag.material.map?.dispose(); tag.material.dispose() })
      if (scene.background instanceof THREE.Texture) scene.background.dispose()
      renderer.dispose(); renderer.domElement.remove()
    }
  }, [])
  return <div className="scene-host" ref={host} aria-label="Interaktive 3D-Arena">
    {unavailable && <div className="webgl-error">Die 3D-Ansicht konnte nicht gestartet werden. Bitte öffne die Seite in einem Browser mit WebGL-Unterstützung.</div>}
  </div>
}
