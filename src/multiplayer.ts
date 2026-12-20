import Peer, { type DataConnection } from 'peerjs'
import { isSkinId, type SkinId } from './skins.ts'
import { canTag, TAG_COOLDOWN, TAG_SECONDS, type GameMode, type MapId } from './simulation.ts'

export type PlayerState = { x: number; y: number; z: number; score: number }
export type RemotePlayer = PlayerState & { id: string; name: string; skin: SkinId }
export type RoomStatus = 'idle' | 'connecting' | 'hosting' | 'joined' | 'disconnected' | 'error'
export type RoomCallbacks = {
  onPlayers: (players: RemotePlayer[]) => void
  onStatus: (status: RoomStatus, message?: string) => void
  onCode?: (code: string) => void
  onStart?: (mode: GameMode, mapId: MapId) => void
  onTagged?: () => void
  onTagNotice?: (message: string) => void
}
type Message =
  | { kind: 'hello'; name: string; skin: SkinId }
  | { kind: 'state'; state: PlayerState }
  | { kind: 'roster'; players: RemotePlayer[] }
  | { kind: 'start'; mode: GameMode; mapId: MapId }
  | { kind: 'tag'; target: string }
  | { kind: 'tagged' }
  | { kind: 'tag-result'; success: boolean }

const initialState: PlayerState = { x: 0, y: 1, z: 0, score: 0 }
const prefix = 'arena3d-'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const cleanName = (name: string) => name.trim().slice(0, 20) || 'Runner'
const newCode = () => Array.from({ length: 8 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')

function readState(value: unknown): PlayerState | null {
  if (!value || typeof value !== 'object') return null
  const s = value as Record<string, unknown>
  if (![s.x, s.y, s.z, s.score].every(n => typeof n === 'number' && Number.isFinite(n))) return null
  const { x, y, z, score } = s as PlayerState
  if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 10000 || score < 0 || score > 1000000) return null
  return { x, y, z, score: Math.floor(score) }
}

/**
 * Host relays positions to at most seven guests. PeerJS uses its public
 * signaling service by default, so room creation needs an internet connection.
 * The host owns the room lifetime. Call close() when leaving the game.
 */
export class ArenaRoom {
  private peer: Peer | null = null
  private hostConnection: DataConnection | null = null
  private connections = new Map<string, DataConnection>()
  private players = new Map<string, RemotePlayer>()
  private local: RemotePlayer = { ...initialState, id: '', name: 'Runner', skin: 'stikerpo' }
  private hosting = false
  private tagReady = new Map<string, number>()
  private taggedUntil = new Map<string, number>()
  private generation = 0
  private cancelPending: ((error: Error) => void) | null = null
  private callbacks: RoomCallbacks

  constructor(callbacks: RoomCallbacks) { this.callbacks = callbacks }

  private emitPlayers() {
    this.callbacks.onPlayers([...this.players.values()].filter(p => p.id !== this.local.id))
  }
  private broadcast() {
    const message: Message = { kind: 'roster', players: [...this.players.values()] }
    for (const conn of this.connections.values()) {
      if (conn.open) conn.send(message)
    }
    this.emitPlayers()
  }
  private disconnect(status: RoomStatus, message?: string) {
    this.generation++
    const cancel = this.cancelPending
    this.cancelPending = null
    cancel?.(new Error(message || 'Raumverbindung geschlossen.'))
    const peer = this.peer
    this.peer = null
    this.hostConnection = null
    for (const conn of this.connections.values()) conn.close()
    this.connections.clear()
    this.players.clear()
    this.tagReady.clear(); this.taggedUntil.clear()
    this.hosting = false
    peer?.destroy()
    this.callbacks.onPlayers([])
    this.callbacks.onStatus(status, message)
  }
  close() { this.disconnect('idle') }

  private accept(conn: DataConnection, generation: number) {
    if (this.connections.size >= 7) { conn.close(); return }
    this.connections.set(conn.peer, conn)
    conn.on('data', data => {
      if (generation !== this.generation || !data || typeof data !== 'object') return
      const m = data as Partial<Message>
      if (m.kind === 'hello' && typeof m.name === 'string') {
        this.players.set(conn.peer, { ...initialState, id: conn.peer, name: cleanName(m.name), skin: isSkinId(m.skin) ? m.skin : 'stikerpo' })
        this.broadcast()
      } else if (m.kind === 'state' && this.players.has(conn.peer)) {
        const state = readState(m.state)
        if (state) {
          this.players.set(conn.peer, { ...this.players.get(conn.peer)!, ...state })
          this.broadcast()
        }
      } else if (m.kind === 'tag' && typeof m.target === 'string') {
        this.processTag(conn.peer, m.target)
      }
    })
    const remove = () => {
      if (generation !== this.generation) return
      this.connections.delete(conn.peer)
      this.players.delete(conn.peer)
      this.broadcast()
    }
    conn.on('close', remove)
    conn.on('error', remove)
  }

  host(name: string, skin: SkinId = 'stikerpo'): Promise<string> {
    this.close()
    const generation = this.generation
    this.hosting = true
    this.local = { ...initialState, id: '', name: cleanName(name), skin }
    this.callbacks.onStatus('connecting')
    return new Promise((resolve, reject) => {
      this.cancelPending = reject
      const code = newCode()
      const peer = new Peer(prefix + code.toLowerCase())
      this.peer = peer
      const timer = window.setTimeout(() => {
        if (generation !== this.generation) return
        this.disconnect('error', 'Raum konnte nicht erstellt werden.')
        reject(new Error('Zeitüberschreitung beim Erstellen des Raums.'))
      }, 20000)
      peer.on('open', id => {
        if (generation !== this.generation) return
        window.clearTimeout(timer)
        this.local.id = id
        this.players.set(id, { ...this.local })
        this.callbacks.onStatus('hosting')
        this.callbacks.onCode?.(code)
        this.cancelPending = null
        resolve(code)
      })
      peer.on('connection', conn => {
        if (generation === this.generation) this.accept(conn, generation)
        else conn.close()
      })
      peer.on('error', error => {
        if (generation !== this.generation) return
        window.clearTimeout(timer)
        this.disconnect('error', error.message)
        reject(error)
      })
      peer.on('disconnected', () => {
        if (generation !== this.generation) return
        window.clearTimeout(timer)
        this.disconnect('disconnected', 'Verbindung zum Raumdienst verloren.')
        reject(new Error('Verbindung zum Raumdienst verloren.'))
      })
    })
  }

  join(code: string, name: string, skin: SkinId = 'stikerpo'): Promise<void> {
    this.close()
    const normalized = code.trim().toUpperCase()
    if (!/^[A-Z2-9]{8}$/.test(normalized)) {
      this.callbacks.onStatus('error', 'Bitte einen gültigen achtstelligen Raumcode eingeben.')
      return Promise.reject(new Error('Ungültiger Raumcode.'))
    }
    const generation = this.generation
    this.hosting = false
    this.local = { ...initialState, id: '', name: cleanName(name), skin }
    this.callbacks.onStatus('connecting')
    return new Promise((resolve, reject) => {
      this.cancelPending = reject
      const peer = new Peer()
      this.peer = peer
      const timer = window.setTimeout(() => {
        if (generation !== this.generation) return
        this.disconnect('error', 'Raum nicht erreichbar.')
        reject(new Error('Zeitüberschreitung beim Beitreten.'))
      }, 20000)
      peer.on('open', id => {
        if (generation !== this.generation) return
        this.local.id = id
        const conn = peer.connect(prefix + normalized.toLowerCase(), { reliable: true })
        this.hostConnection = conn
        conn.on('open', () => {
          if (generation !== this.generation) return
          window.clearTimeout(timer)
          conn.send({ kind: 'hello', name: this.local.name, skin: this.local.skin } satisfies Message)
          conn.send({ kind: 'state', state: this.local } satisfies Message)
          this.callbacks.onStatus('joined')
          this.cancelPending = null
          resolve()
        })
        conn.on('data', data => {
          if (generation !== this.generation || !data || typeof data !== 'object') return
          const m = data as Partial<Message>
          if (m.kind === 'start') { this.callbacks.onStart?.(m.mode === 'rally' ? 'rally' : 'collect', m.mapId === 'emerald-bay' ? 'emerald-bay' : 'sky-gardens'); return }
          if (m.kind === 'tagged') { this.callbacks.onTagged?.(); return }
          if (m.kind === 'tag-result') {
            this.callbacks.onTagNotice?.(m.success ? 'Gegner abgeklatscht!' : 'Abklatschen nicht möglich.')
            return
          }
          if (m.kind !== 'roster' || !Array.isArray(m.players)) return
          this.players.clear()
          for (const p of m.players.slice(0, 8)) {
            if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') continue
            const state = readState(p)
            if (state) this.players.set(p.id, { ...state, id: p.id, name: cleanName(p.name), skin: isSkinId(p.skin) ? p.skin : 'stikerpo' })
          }
          this.emitPlayers()
        })
        conn.on('close', () => {
          if (generation !== this.generation) return
          window.clearTimeout(timer)
          this.disconnect('disconnected', 'Der Host hat den Raum verlassen.')
          reject(new Error('Raumverbindung geschlossen.'))
        })
        conn.on('error', error => {
          if (generation !== this.generation) return
          window.clearTimeout(timer)
          this.disconnect('error', error.message)
          reject(error)
        })
      })
      peer.on('error', error => {
        if (generation !== this.generation) return
        window.clearTimeout(timer)
        this.disconnect('error', error.message)
        reject(error)
      })
      peer.on('disconnected', () => {
        if (generation !== this.generation) return
        window.clearTimeout(timer)
        this.disconnect('disconnected', 'Verbindung zum Raumdienst verloren.')
        reject(new Error('Verbindung zum Raumdienst verloren.'))
      })
    })
  }

  /** Call at a modest rate, e.g. 10 times per second while playing. */
  startRound(mode: GameMode = 'collect', mapId: MapId = 'sky-gardens') {
    if (!this.hosting) return
    this.tagReady.clear(); this.taggedUntil.clear()
    for (const conn of this.connections.values()) {
      if (conn.open) conn.send({ kind: 'start', mode, mapId } satisfies Message)
    }
    this.callbacks.onStart?.(mode, mapId)
  }

  private processTag(source: string, target: string) {
    if (!this.hosting) return
    const now = performance.now()
    const a = this.players.get(source), b = this.players.get(target)
    const success = !!a && !!b && source !== target && canTag(a, b)
      && (this.tagReady.get(source) || 0) <= now && (this.taggedUntil.get(source) || 0) <= now
      && (this.taggedUntil.get(target) || 0) <= now
    if (success) {
      this.tagReady.set(source, now + TAG_COOLDOWN * 1000)
      this.taggedUntil.set(target, now + TAG_SECONDS * 1000)
      if (target === this.local.id) this.callbacks.onTagged?.()
      else this.connections.get(target)?.send({ kind: 'tagged' } satisfies Message)
    }
    if (source === this.local.id) this.callbacks.onTagNotice?.(success ? 'Gegner abgeklatscht!' : 'Abklatschen nicht möglich.')
    else this.connections.get(source)?.send({ kind: 'tag-result', success } satisfies Message)
  }

  sendTag(target: string) {
    if (this.hosting) this.processTag(this.local.id, target)
    else if (this.hostConnection?.open) this.hostConnection.send({ kind: 'tag', target } satisfies Message)
  }

  /** Call at a modest rate, e.g. 10 times per second while playing. */
  update(state: PlayerState) {
    const valid = readState(state)
    if (!valid) return
    this.local = { ...this.local, ...valid }
    if (this.hosting && this.local.id) {
      this.players.set(this.local.id, { ...this.local })
      this.broadcast()
    } else if (this.hostConnection?.open) {
      this.hostConnection.send({ kind: 'state', state: valid } satisfies Message)
    }
  }
}

export type LeaderboardEntry = { name: string; score: number; date: string }
const leaderboardKey = 'arena3d.leaderboard.v1'
export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw: unknown = JSON.parse(getPlayerValue(leaderboardKey) || '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter((r): r is LeaderboardEntry =>
      !!r && typeof r.name === 'string' && typeof r.score === 'number' &&
      Number.isFinite(r.score) && r.score >= 0 && typeof r.date === 'string'
    ).sort((a, b) => b.score - a.score).slice(0, 10)
  } catch { return [] }
}
export function recordScore(name: string, score: number): LeaderboardEntry[] {
  const entries = [...loadLeaderboard(), {
    name: cleanName(name),
    score: Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0,
    date: new Date().toISOString(),
  }].sort((a, b) => b.score - a.score).slice(0, 10)
  setPlayerValue(leaderboardKey, JSON.stringify(entries))
  return entries
}
import { getPlayerValue, setPlayerValue } from './storage.ts'
