import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, ChevronRight, Clock3, Copy, Crosshair, Download, Expand, Gamepad2, Keyboard, Layers3, LogOut, Palette, Play, RotateCcw, Sparkles, Ticket, Trophy, UserRound, UsersRound, X } from 'lucide-react'
import type { Mode, SceneSnapshot } from './ArenaScene'
import { ArenaRoom, loadLeaderboard, recordScore, type LeaderboardEntry, type RemotePlayer, type RoomStatus } from './multiplayer'
import { ORB_SPAWNS, ROUND_SECONDS, RALLY_SECONDS, routeForMap, type GameMode, type MapId } from './simulation'
import { SkinPicker } from './SkinPicker'
import { SeasonPass } from './SeasonPass'
import { LobbyMusic } from './LobbyMusic'
import { AccountPanel } from './AccountPanel'
import { CampaignPanel } from './CampaignPanel'
import { loadCampaignProgress, saveCampaignResult, type CampaignMission } from './campaign'
import { finishOnlineRound, startOnlineRound } from './cloud'
import { canClaim, equippedReward, loadSeason, rewards, saveSeason, type SeasonProfile } from './season'
import { addProgress, loadProgress, loadSkin, skins } from './skins'
import { getPlayerValue, setPlayerValue } from './storage'
import './style.css'

type Modal = 'rooms' | 'records' | 'controls' | 'profile' | 'pause' | 'skins' | 'updates' | 'season' | 'account' | 'campaign' | null
const ArenaScene = lazy(() => import('./ArenaScene').then(m => ({ default: m.ArenaScene })))
const emptyTouch = { forward: 0, strafe: 0, jump: false, turn: 0, sprint: false, crouch: false, tag: false, fire: false }
const initialSnapshot: SceneSnapshot = { score: 0, remaining: 120, standings: [] }
function loadName() {
  return getPlayerValue('prism-run.name')?.slice(0, 20) || 'Runner'
}
function PrismMark() {
  return <svg className="prism-mark" viewBox="0 0 46 46" aria-hidden="true">
    <path d="M23 2 43 13 23 25 3 13z" fill="#a8f4dc"/>
    <path d="M3 13 23 25v19L3 32z" fill="#55cbbd"/>
    <path d="M23 25 43 13v19L23 44z" fill="#f3a965"/>
    <path d="m23 7 11 6-11 7-11-7z" fill="#e1fff0"/>
    <path d="m7 19 11 7v7L7 26z" fill="#76dfce"/>
  </svg>
}
function timeText(seconds: number) {
  const n = Math.ceil(Math.max(0, seconds))
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
}
function captureMouse() {
  const canvas = document.querySelector<HTMLCanvasElement>('.scene-host canvas')
  if (!canvas || !matchMedia('(pointer: fine)').matches) return
  try { const result = canvas.requestPointerLock(); if (result) void result.catch(() => {}) } catch { /* Click the arena to capture the mouse. */ }
}
function App() {
  const [mode, setMode] = useState<Mode>('preview')
  const [gameMode, setGameMode] = useState<GameMode>('collect')
  const [mapId, setMapId] = useState<MapId>(() => getPlayerValue('prism-run.map') === 'sky-gardens' ? 'sky-gardens' : 'emerald-bay')
  const [runId, setRunId] = useState(0)
  const [initialUpdate] = useState(() => window.prismDesktop?.getUpdateState() || null)
  const [modal, setModal] = useState<Modal>(initialUpdate?.unseen ? 'updates' : null)
  const [name, setName] = useState(loadName)
  const [skin, setSkin] = useState(loadSkin)
  const [progress, setProgress] = useState(loadProgress)
  const [campaign, setCampaign] = useState(loadCampaignProgress)
  const [activeCampaign, setActiveCampaign] = useState<CampaignMission | null>(null)
  const [campaignWon, setCampaignWon] = useState(false)
  const [season, setSeason] = useState(loadSeason)
  function changeSeason(next: SeasonProfile) {
    const merged = { ...next, skin: loadSeason().skin }
    saveSeason(merged); setSeason(merged)
  }
  const [unlocks, setUnlocks] = useState<string[]>([])
  const finishedRun = useRef(false)
  const autoShown = useRef(false)
  const [draftName, setDraftName] = useState(name)
  const [codeInput, setCodeInput] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [status, setStatus] = useState<RoomStatus>('idle')
  const [roomMessage, setRoomMessage] = useState('')
  const [remotes, setRemotes] = useState<RemotePlayer[]>([])
  const [snapshot, setSnapshot] = useState(initialSnapshot)
  const [records, setRecords] = useState<LeaderboardEntry[]>(loadLeaderboard)
  const [touch, setTouch] = useState(emptyTouch)
  const [taggedAt, setTaggedAt] = useState(0)
  const [tagNotice, setTagNotice] = useState('')
  const [powerupNotice, setPowerupNotice] = useState('')
  const [copied, setCopied] = useState(false)
  const [fullError, setFullError] = useState('')
  const [update, setUpdate] = useState<UpdateStatus | null>(initialUpdate)
  const [checking, setChecking] = useState(false)
  const [download, setDownload] = useState<DownloadProgress | null>(null)
  const room = useRef<ArenaRoom | null>(null)
  const onlineRound = useRef<string | null>(null)
  const roundToken = useRef(0)
  const nameRef = useRef(name); nameRef.current = name
  const skinRef = useRef(skin); skinRef.current = skin
  const modeRef = useRef(mode); modeRef.current = mode
  const gameModeRef = useRef(gameMode); gameModeRef.current = gameMode
  const mapIdRef = useRef(mapId); mapIdRef.current = mapId
  useEffect(() => {
    if (!tagNotice) return
    const timer = window.setTimeout(() => setTagNotice(''), 2400)
    return () => window.clearTimeout(timer)
  }, [tagNotice])
  useEffect(() => {
    if (!powerupNotice) return
    const timer = window.setTimeout(() => setPowerupNotice(''), 2300)
    return () => window.clearTimeout(timer)
  }, [powerupNotice])
  const inRoom = status === 'hosting' || status === 'joined'
  const activeSkin = skins.find(item => item.id === skin) || skins[0]
  async function checkUpdates() {
    if (!window.prismDesktop) return
    setChecking(true)
    try {
      const result = await window.prismDesktop.checkUpdate()
      setUpdate(result)
      if (!autoShown.current) {
        autoShown.current = true
        if ((result.unseen || result.release) && modeRef.current === 'preview') setModal('updates')
      }
    }
    catch { setUpdate({ version: '', notes: [], unseen: false, release: null, error: 'Update-Dienst nicht erreichbar.' }) }
    finally { setChecking(false) }
  }
  useEffect(() => {
    if (!window.prismDesktop) return
    void checkUpdates()
    const timer = window.setInterval(() => void checkUpdates(), 30 * 60 * 1000)
    const unsubscribe = window.prismDesktop.onDownload(setDownload)
    return () => { window.clearInterval(timer); unsubscribe() }
  }, [])
  useEffect(() => {
    if (modal === 'updates' && update?.unseen && window.prismDesktop) {
      void window.prismDesktop.markUpdatesSeen().catch(() => {})
    }
  }, [modal, update?.unseen])
  function begin(roundMode: GameMode = gameModeRef.current, roundMap: MapId = mapIdRef.current, mission: CampaignMission | null = null) {
    const token = ++roundToken.current
    onlineRound.current = null
    void startOnlineRound().then(id => { if (token === roundToken.current) onlineRound.current = id }).catch(() => {})
    finishedRun.current = false
    setUnlocks([])
    setTagNotice('')
    setPowerupNotice('')
    setGameMode(roundMode)
    setMapId(roundMap)
    setActiveCampaign(mission)
    setCampaignWon(false)
    setSnapshot(initialSnapshot); setRunId(n => n + 1); setTouch(emptyTouch)
    setModal(null); setMode('playing')
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    captureMouse()
  }
  useEffect(() => {
    const r = new ArenaRoom({
      onPlayers: setRemotes,
      onStatus: (s, message) => {
        setStatus(s); setRoomMessage(message || '')
        if (s === 'idle' || s === 'disconnected' || s === 'error') setRoomCode('')
        if ((s === 'disconnected' || s === 'error') && modeRef.current === 'playing') {
          setMode('preview'); setModal('rooms')
        }
      },
      onCode: setRoomCode,
      onStart: (roundMode, roundMap) => begin(roundMode, roundMap),
      onTagged: () => { if (modeRef.current === 'playing') setTaggedAt(n => n + 1) },
      onTagNotice: setTagNotice,
    })
    room.current = r
    return () => { r.close(); room.current = null }
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modal) setModal(null)
        else if (mode === 'playing') setModal('pause')
      }
    }
    const blur = () => setTouch(emptyTouch)
    window.addEventListener('keydown', key); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('blur', blur) }
  }, [modal, mode])
  useEffect(() => {
    if ((modal || mode !== 'playing') && document.pointerLockElement) document.exitPointerLock()
  }, [modal, mode])
  function finish(score: number, kills?: number, rallyIndex?: number) {
    if (finishedRun.current) return
    finishedRun.current = true
    setMode('finished'); setTouch(emptyTouch)
    const earnedScore = gameMode === 'shooter' ? kills ?? snapshot.kills ?? 0 : score
    setSnapshot(current => ({ ...current, score, kills: kills ?? current.kills, rallyIndex: rallyIndex ?? current.rallyIndex }))
    setRecords(recordScore(nameRef.current, earnedScore))
    const before = loadProgress()
    const total = addProgress(earnedScore)
    setProgress(total)
    const profile = loadSeason()
    setUnlocks(rewards.filter(r => !canClaim(r.id, before, profile) && canClaim(r.id, total, profile)).map(r => r.name))
    if (activeCampaign) {
      const campaignScore = gameMode === 'rally' ? rallyIndex ?? snapshot.rallyIndex ?? 0 : earnedScore
      const won = campaignScore >= activeCampaign.goal
      setCampaignWon(won)
      setCampaign(saveCampaignResult(activeCampaign, campaignScore, won))
    }
    const roundId = onlineRound.current
    onlineRound.current = null
    if (roundId) void finishOnlineRound(roundId, earnedScore).catch(() => {})
  }
  function start() {
    if (status === 'hosting' && gameMode === 'shooter') setRoomMessage('Der Shooter ist vorerst ein Solomodus. Wähle Prismensuche oder Himmels-Rallye für diesen Raum.')
    else if (status === 'hosting') room.current?.startRound(gameMode, mapId)
    else if (status === 'joined') setModal('rooms')
    else begin(gameModeRef.current, mapIdRef.current, activeCampaign)
  }
  async function hostRoom() {
    if (gameModeRef.current === 'shooter') { setRoomMessage('Der Shooter ist vorerst ein Solomodus. Wähle Prismensuche oder Himmels-Rallye für den Raum.'); return }
    setRoomMessage('')
    try { await room.current?.host(nameRef.current, skinRef.current) }
    catch (e) { setRoomMessage(e instanceof Error ? e.message : 'Raum konnte nicht erstellt werden.') }
  }
  async function joinRoom() {
    setRoomMessage('')
    try { await room.current?.join(codeInput, nameRef.current, skinRef.current) }
    catch (e) { setRoomMessage(e instanceof Error ? e.message : 'Raum nicht erreichbar.') }
  }
  function leaveRoom() {
    room.current?.close(); setMode('preview'); setRunId(n => n + 1); setTouch(emptyTouch)
    setRoomMessage(''); setCopied(false); setModal(null)
  }
  async function copyCode() {
    try { await navigator.clipboard.writeText(roomCode); setCopied(true) }
    catch { setRoomMessage('Markiere den Raumcode und kopiere ihn selbst.') }
  }
  async function fullscreen() {
    try {
      if (window.prismDesktop) await window.prismDesktop.toggleFullscreen()
      else if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      else throw new Error()
    } catch { setFullError('Vollbild ist in diesem Browser nicht verfügbar.'); window.setTimeout(() => setFullError(''), 3500) }
  }
  function control(label: string, icon: React.ReactNode, patch: Partial<typeof emptyTouch>, reset: Partial<typeof emptyTouch>) {
    return <button aria-label={label} onPointerDown={e => {
      e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setTouch(t => ({ ...t, ...patch }))
    }} onPointerUp={() => setTouch(t => ({ ...t, ...reset }))} onPointerCancel={() => setTouch(t => ({ ...t, ...reset }))}
      onLostPointerCapture={() => setTouch(t => ({ ...t, ...reset }))}>{icon}</button>
  }
  const modalTitle = modal === 'rooms' ? 'Mehrspieler' : modal === 'records' ? 'Bestenliste' : modal === 'controls' ? 'Steuerung' : modal === 'profile' ? 'Spielerprofil' : modal === 'updates' ? 'Spiel-Updates' : modal === 'campaign' ? 'Kampagne' : 'Runde pausieren'
  return <div className="app">
    <header className="header">
      <button className="brand" onClick={() => { if (mode === 'playing') setModal('pause'); else { setMode('preview'); setModal(null) } }} aria-label="Prism Run Arena">
        <PrismMark/><span><strong>PRISM RUN</strong><small>ARENA SERIES</small></span>
      </button>
      <nav className="nav" aria-label="Spielnavigation">
        <button aria-label="Arena" title="Arena" className={!modal || modal === 'pause' ? 'current' : ''} onClick={() => setModal(mode === 'playing' ? 'pause' : null)}><Layers3 size={18}/><span>Arena</span></button>
        <button aria-label="Skins" title="Skins" className={modal === 'skins' ? 'current' : ''} onClick={() => { if (!inRoom && mode !== 'playing') setModal('skins') }} disabled={inRoom || mode === 'playing'}><Palette size={18}/><span>Skins</span></button>
        <button aria-label="Season Pass" title="Season Pass" className={modal === 'season' ? 'current' : ''} onClick={() => setModal('season')} disabled={mode === 'playing'}><Ticket size={18}/><span>Season</span></button>
        <button aria-label="Mehrspieler" title="Mehrspieler" className={modal === 'rooms' ? 'current' : ''} onClick={() => setModal('rooms')}><UsersRound size={18}/><span>Mehrspieler</span></button>
        <button aria-label="Account und Clans" title="Account und Clans" className={modal === 'account' ? 'current' : ''} onClick={() => setModal('account')}><UserRound size={18}/><span>Account</span></button>
        <button aria-label="Rekorde" title="Rekorde" className={modal === 'records' ? 'current' : ''} onClick={() => setModal('records')}><Trophy size={18}/><span>Rekorde</span></button>
      </nav>
      <div className="header-actions">
        <button className={'icon-button update-button' + (update?.release ? ' has-update' : '')} onClick={() => setModal('updates')} aria-label="Spiel-Updates" title="Spiel-Updates"><Download size={19}/>{update?.release && <i/>}</button>
        <LobbyMusic inLobby={mode !== 'playing'}/>
        <button className="icon-button fullscreen" onClick={() => void fullscreen()} aria-label="Vollbild"><Expand size={19}/></button>
        <button className="profile" aria-label="Spielerprofil" onClick={() => { setDraftName(name); setModal('profile') }}><span>{name.charAt(0).toUpperCase()}</span><strong>{name}</strong></button>
      </div>
    </header>
    <main className={'stage ' + mode}>
      <Suspense fallback={<div className="scene-loading">3D-Arena wird geladen …</div>}>
        <ArenaScene key={mapId} mode={mode} runId={runId} multiplayer={inRoom} remotes={remotes} touch={touch} skin={skin} gameMode={gameMode} mapId={mapId}
          missionGoal={activeCampaign?.goal}
          trailColor={equippedReward(season.trail, 'trail')?.color}
          taggedAt={taggedAt} onTag={id => room.current?.sendTag(id)} onTagNotice={setTagNotice}
          onPowerupNotice={setPowerupNotice}
          onPointerUnlock={() => setModal('pause')}
          paused={!!modal && !inRoom} onSnapshot={setSnapshot} onPosition={p => room.current?.update(p)} onFinish={finish}/>
      </Suspense>
      {mode === 'preview' && <>
        <div className="cover-shade"/>
        <div className="cover">
          {update?.release && <button className="update-banner" onClick={() => setModal('updates')}><Download size={15}/> Update {update.release.version} verfügbar <ChevronRight size={15}/></button>}
          <div className="eyebrow"><span className="pulse"/> {mapId === 'emerald-bay' ? 'EMERALD BAY' : 'LUMEN COAST'} <i/> {mapId === 'emerald-bay' ? 'STADT-ERKUNDUNG' : 'SKY GARDENS'}</div>
          <h1>Prism <em>Run</em></h1>
          <p>{gameMode === 'rally' ? 'Rase durch die leuchtenden Tore. Der Parcours wartet.' : gameMode === 'shooter' ? 'Wechsle deine Blaster, lade nach und hole 15 Bot-Treffer.' : 'Sammle Prismen, schnapp dir Power-ups und teste die neue Skyline.'}</p>
          <div className="cover-actions">
            <button className="start-button" onClick={start}><Play size={19} fill="currentColor"/>{status === 'joined' ? 'Auf Start warten' : 'Runde starten'}<ArrowRight size={19}/></button>
            <button className="guide-button campaign-open" onClick={() => setModal('campaign')}><BookOpen size={18}/> Kampagne</button>
            <button className="guide-button" onClick={() => setModal('controls')}><Keyboard size={18}/> Steuerung</button>
          </div>
          {activeCampaign && <div className="active-campaign"><BookOpen size={15}/><span>Kapitel {activeCampaign.chapter}: {activeCampaign.title}<small>{campaignWon ? 'Abgeschlossen · nächstes Kapitel freigeschaltet' : 'Ziel: ' + activeCampaign.goalLabel}</small></span><button onClick={() => setModal('campaign')}>Ändern</button></div>}
          <div className="mode-selector" aria-label="Spielmodus">
            <button className={gameMode === 'collect' ? 'selected' : ''} disabled={inRoom} onClick={() => { setActiveCampaign(null); setGameMode('collect') }}><Sparkles size={16}/><span><b>Prismensuche</b><small>2 Minuten · Prismen sammeln</small></span></button>
            <button className={gameMode === 'rally' ? 'selected' : ''} disabled={inRoom} onClick={() => { setActiveCampaign(null); setGameMode('rally') }}><Gamepad2 size={16}/><span><b>Himmels-Rallye</b><small>{routeForMap(mapId).length} Tore · Zeitrennen</small></span></button>
            <button className={gameMode === 'shooter' ? 'selected' : ''} disabled={inRoom} onClick={() => { setActiveCampaign(null); setGameMode('shooter') }}><Crosshair size={16}/><span><b>Prism-Blaster</b><small>3 Waffen · 15 Abschüsse · solo</small></span></button>
          </div>
          <div className="map-selector" aria-label="Spielkarte">
            <button className={mapId === 'emerald-bay' ? 'selected' : ''} disabled={inRoom} onClick={() => { setActiveCampaign(null); setMapId('emerald-bay'); setPlayerValue('prism-run.map', 'emerald-bay') }}><b>EMERALD BAY</b><small>Große Stadtinsel · 80 × 80</small></button>
            <button className={mapId === 'sky-gardens' ? 'selected' : ''} disabled={inRoom} onClick={() => { setActiveCampaign(null); setMapId('sky-gardens'); setPlayerValue('prism-run.map', 'sky-gardens') }}><b>SKY GARDENS</b><small>Skyline · Parkour · Rallye</small></button>
          </div>
          <div className="cover-stats"><span><Clock3 size={16}/> {gameMode === 'rally' ? RALLY_SECONDS : gameMode === 'shooter' ? 180 : ROUND_SECONDS} Sek.</span><b/><span><Gamepad2 size={16}/> {inRoom ? 'Mehrspieler' : '3 Bots'}</span><b/><span>{gameMode === 'shooter' ? <Crosshair size={16}/> : <Sparkles size={16}/>} {gameMode === 'rally' ? routeForMap(mapId).length + ' Tore' : gameMode === 'shooter' ? (activeCampaign?.goal || 15) + ' Ziele' : (mapId === 'emerald-bay' ? 28 : ORB_SPAWNS.length) + ' Prismen'}</span></div>
          <div className="progress-card"><span><Sparkles size={16}/> {progress} Prismen gesammelt</span>
            <div className="progress-track"><i style={{ width: Math.min(100, progress / 500 * 100) + '%' }}/></div>
            <small>Season Pass · Stufe {Math.min(20, Math.floor(progress / 25))} / 20</small>
          </div>
          <button className="lobby-skin" onClick={() => setModal('skins')} disabled={inRoom}
            style={{ '--portrait-accent': activeSkin.accent, '--portrait-main': activeSkin.primary } as React.CSSProperties}>
            <span className="lobby-portrait"><img src={import.meta.env.BASE_URL + 'portraits/' + skin + '.png'} alt=""/></span>
            <span className="lobby-skin-info"><small>AUSGEWÄHLTER SKIN</small><strong>{activeSkin.name}</strong></span>
            <ChevronRight size={17}/>
          </button>
        </div>
        <div className="stage-badge"><span/> {inRoom ? 'RAUM AKTIV' : 'TRAINING'}</div>
        <div className="map-label"><span>{mapId === 'emerald-bay' ? '02' : '01'}</span> {mapId === 'emerald-bay' ? 'EMERALD BAY' : 'PRISM PLAZA'}</div>
      </>}
      {mode === 'playing' && <>
        <div className="hud-score"><span>{gameMode === 'shooter' ? <Crosshair size={17}/> : <Sparkles size={17}/>} {gameMode === 'shooter' ? 'ABSCHÜSSE' : 'PRISMEN'}</span><strong>{gameMode === 'shooter' ? snapshot.kills || 0 : snapshot.score}</strong></div>
        <div className="hud-time"><Clock3 size={18}/>{timeText(snapshot.remaining)}</div>
        {activeCampaign ? <div className="campaign-hud"><span>KAPITEL {String(activeCampaign.chapter).padStart(2, '0')} · {activeCampaign.title}</span>
          {activeCampaign.id === 'bay-guardian' ? <><b>STIKERPO · BOSS</b><div className="boss-meter"><i style={{ width: Math.max(0, Math.min(100, (snapshot.bossHealth ?? snapshot.bossMaxHealth ?? 200) / (snapshot.bossMaxHealth ?? 200) * 100)) + '%' }}/></div><small>{snapshot.bossHealth ?? snapshot.bossMaxHealth ?? 200} / 200 ENERGIE</small></>
            : <b>{gameMode === 'rally' ? 'CHECKPOINT' : gameMode === 'shooter' ? 'BOTS' : 'PRISMEN'} {gameMode === 'rally' ? snapshot.rallyIndex || 0 : gameMode === 'shooter' ? snapshot.kills || 0 : snapshot.score} / {activeCampaign.goal}</b>}</div>
          : gameMode === 'rally' && <div className="rally-hud"><b>HIMMELS-RALLYE</b><span>TOR {Math.min(snapshot.rallyIndex || 0, routeForMap(mapId).length)} / {routeForMap(mapId).length}</span></div>}
        {gameMode === 'shooter' && <div className="shooter-hud">
          <div className="shooter-health"><b>ENERGIE</b><span><i style={{ width: Math.max(0, Math.min(100, snapshot.health ?? 100)) + '%' }}/></span><strong>{Math.max(0, snapshot.health ?? 100)}</strong></div>
          <div className="shooter-weapon"><span>WAFFE {['PULS-BLASTER', 'NOVA-STREUER', 'ARC-LANZE'][snapshot.weaponSlot || 0]}</span><b>{snapshot.weaponAmmo?.[snapshot.weaponSlot || 0] ?? 24} / {[24, 8, 12][snapshot.weaponSlot || 0]}</b><small>{snapshot.reloadRemaining ? 'LÄDT NACH …' : '1 · 2 · 3 WECHSELN  /  R NACHLADEN'}</small></div>
        </div>}
        <div className="hud-rank"><div><Trophy size={15}/> RANG</div>
          {snapshot.standings.slice(0, 4).map((s, i) => <p key={i} className={s.name === 'Du' ? 'you' : ''}><span>{i + 1}</span><b>{s.name}</b><strong>{s.score}</strong></p>)}
        </div>
        <div className="reticle" aria-hidden="true"/>
        {tagNotice && <div className="tag-notice" role="status">{tagNotice}</div>}
        {powerupNotice && <div className="powerup-notice" role="status">{powerupNotice}</div>}
        {!!snapshot.sprintBoostRemaining && <div className="boost-chip">⚡ TURBO {snapshot.sprintBoostRemaining.toFixed(1)} s</div>}
        {!!snapshot.jumpBoostRemaining && <div className="boost-chip boost-jump">↟ SPRUNG {snapshot.jumpBoostRemaining.toFixed(1)} s</div>}
        {!!snapshot.taggedRemaining && <div className="tag-status">Sammelpause {snapshot.taggedRemaining.toFixed(1)} s</div>}
        <button className="pause-button" onClick={() => setModal('pause')}>Ⅱ <span>Pause</span></button>
        <div className="touch-controls">
          <div className="touch-pad">
            {control('Vorwärts', <ArrowUp/>, { forward: 1 }, { forward: 0 })}
            {control('Links', <ArrowLeft/>, { strafe: -1 }, { strafe: 0 })}
            {control('Rückwärts', <ArrowDown/>, { forward: -1 }, { forward: 0 })}
            {control('Rechts', <ArrowRight/>, { strafe: 1 }, { strafe: 0 })}
          </div>
          <div className="touch-actions">
            {gameMode === 'shooter' ? control('Feuern', <span>FEUER</span>, { fire: true }, { fire: false }) : control('Abklatschen', <span>TAG</span>, { tag: true }, { tag: false })}
            {control('Sprinten', <span>SPRINT</span>, { sprint: true }, { sprint: false })}
            {control('Ducken und Rutschen', <span>DUCKEN</span>, { crouch: true }, { crouch: false })}
            {control('Springen', <span>SPRUNG</span>, { jump: true }, { jump: false })}
          </div>
        </div>
      </>}
      {mode === 'finished' && <div className="finish-overlay">
        <div className="finish-card"><div className="eyebrow"><Trophy size={15}/> RUNDE BEENDET</div>
          {activeCampaign && <div className={'campaign-result ' + (campaignWon ? 'won' : 'missed')}><BookOpen size={18}/><span><b>{campaignWon ? 'Kapitel abgeschlossen' : 'Ziel noch offen'}</b><small>{activeCampaign.title} · {campaignWon ? 'Das nächste Kapitel ist freigeschaltet.' : 'Du brauchst ' + activeCampaign.goalLabel + '. Versuche es erneut.'}</small></span></div>}
          <h2>Dein Ergebnis</h2><div className="result-score">{gameMode === 'shooter' ? <Crosshair size={24}/> : <Sparkles size={24}/>} {gameMode === 'shooter' ? snapshot.kills || 0 : snapshot.score} <small>{gameMode === 'shooter' ? 'Abschüsse' : 'Prismen'}</small></div>
          <p className="small-note">Insgesamt {progress} Prismen gesammelt</p>
          {unlocks.map(name => <p className="unlock-note" role="status" key={name}><Sparkles size={16}/> Im Season Pass abholbar: {name}</p>)}
          <div className="result-list">{snapshot.standings.slice(0, 4).map((s, i) => <div key={i}><span>{i + 1}.</span><b>{s.name}</b><strong>{s.score}</strong></div>)}</div>
          <button className="start-button" onClick={start}><RotateCcw size={18}/> Noch eine Runde</button>
          <button className="subtle-button" onClick={() => setMode('preview')}>Zur Lobby</button>
        </div>
      </div>}
    </main>
    <footer className="footer">
      <div className="footer-controls"><Keyboard size={18}/><strong>Steuerung</strong><span className="foot-divider"/>
        <span className="key-set"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span>Laufen</span>
        <span className="key-set"><kbd>Space</kbd></span><span>Springen</span>
        <span className="key-set"><kbd>Shift</kbd></span><span>Sprinten</span>
        <span className="key-set camera-key"><kbd>Q</kbd><kbd>E</kbd></span><span className="camera-key">Drehen</span>
      </div>
      <button onClick={() => setModal('controls')}>Hilfe <ChevronRight size={15}/></button>
    </footer>
    {fullError && <div className="toast" role="status">{fullError}</div>}
    {modal === 'skins' && <SkinPicker selected={skin} progress={progress} onSelect={id => { setSkin(id); setSeason(loadSeason()) }} onClose={() => setModal(null)}/>}
    {modal === 'season' && <SeasonPass progress={progress} profile={season} onChange={changeSeason} onClose={() => setModal(null)}/>}
    {modal === 'account' && <AccountPanel initialName={name} onNameChange={n => { setName(n); setDraftName(n); setPlayerValue('prism-run.name', n) }} onClose={() => setModal(null)}/>}
    {modal && modal !== 'skins' && modal !== 'season' && modal !== 'account' && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(null) }}>
      <section className={'dialog' + (modal === 'campaign' ? ' campaign-dialog' : '')} role="dialog" aria-modal="true" aria-label={modalTitle}>
        <button className="close" onClick={() => setModal(null)} aria-label="Schließen"><X size={20}/></button>
        <div className="dialog-kicker"><span/> PRISM RUN</div><h2>{modalTitle}</h2>
        {modal === 'campaign' && <>
          <p>Sechs Missionen verbinden Sammeln, Rallye und Shooter zu einer fortlaufenden Geschichte.</p>
          <CampaignPanel progress={campaign} disabled={inRoom} onLaunch={mission => {
            if (inRoom) return
            setGameMode(mission.mode); setMapId(mission.map)
            setPlayerValue('prism-run.map', mission.map)
            begin(mission.mode, mission.map, mission)
          }}/>
          {inRoom && <p className="small-note">Verlasse den Mehrspielerraum, um eine Kampagnenmission zu starten.</p>}
          <button className="dialog-secondary" onClick={() => setModal(null)}>Zurück zur Lobby</button>
        </>}
        {modal === 'controls' && <>
          <p>{gameMode === 'shooter' ? 'Wechsle die Waffen mit 1, 2 und 3. Treffer werden sofort gezählt.' : gameMode === 'rally' ? 'Durchquere die Tore der Reihe nach. Der nächste Checkpoint wird hervorgehoben.' : 'Sammle möglichst viele Prismen. Sie erscheinen nach kurzer Zeit erneut.'}</p>
          <div className="help-list">
            <div><b>Bewegen</b><span>W A S D / Pfeiltasten</span></div>
            <div><b>Springen</b><span>Leertaste</span></div>
            <div><b>Sprinten</b><span>Umschalt gedrückt halten</span></div>
            <div><b>Ducken / Rutschen</b><span>Strg oder C</span></div>
            <div><b>Kamera drehen</b><span>Maus / Q / E</span></div>
            {gameMode !== 'shooter' && <div><b>Abklatschen</b><span>F / TAG</span></div>}
            {gameMode === 'shooter' && <><div><b>Schießen</b><span>Linke Maustaste / FEUER auf Touch</span></div><div><b>Waffen wechseln</b><span>1 Puls · 2 Nova · 3 Arc</span></div><div><b>Nachladen</b><span>R drücken</span></div></>}
            <div><b>Power-ups</b><span>Aufnehmen · Turbo und Sprungschub</span></div>
            {gameMode === 'rally' && <div><b>Himmels-Rallye</b><span>Die Tore der Reihe nach durchqueren</span></div>}
            <div><b>Vollbild</b><span>F11</span></div>
            <div><b>Pause</b><span>Esc</span></div>
          </div>
          <p className="small-note">Auf Touch-Geräten erscheinen Bewegungstasten und eine Sprungtaste während der Runde.</p>
          <button className="dialog-primary" onClick={() => setModal(null)}>Verstanden <Check size={17}/></button>
        </>}
        {modal === 'updates' && <>
          {!window.prismDesktop ? <p className="small-note">Das Update-Protokoll ist in der Windows-App verfügbar.</p> : <>
            <div className="room-box"><small>INSTALLIERTE VERSION</small><strong>{update?.version || '…'}</strong></div>
            <h3>Änderungen dieser Version</h3>
            <ul className="update-notes">{update?.notes.map(note => <li key={note}>{note}</li>)}</ul>
            {update?.release && <>
              <div className="room-box"><small>NEUES UPDATE</small><strong>{update.release.version}</strong></div>
              <ul className="update-notes">{update.release.notes.map(note => <li key={note}>{note}</li>)}</ul>
              <button className="dialog-primary" disabled={download?.state === 'progress'} onClick={async () => {
                setDownload({ state: 'progress' })
                try { if (!await window.prismDesktop!.downloadUpdate()) setDownload({ state: 'failed' }) }
                catch { setDownload({ state: 'failed' }) }
              }}><Download size={17}/> Installieren und Spiel neu laden</button>
            </>}
            {download?.state === 'progress' && <p className="small-note" role="status">Update wird installiert {download.total ? Math.round((download.received || 0) / download.total * 100) + ' %' : '…'}</p>}
            {download?.state === 'failed' && <p className="error-note" role="status">Installation fehlgeschlagen. Bitte erneut versuchen.</p>}
            {update?.error && <p className="error-note">{update.error}</p>}
            {update && !update.error && !update.release && <p className="small-note">Deine Version ist aktuell.</p>}
            <button className="dialog-secondary" disabled={checking || download?.state === 'progress'} onClick={() => void checkUpdates()}><RotateCcw size={17}/> {checking ? 'Prüfe …' : 'Erneut prüfen'}</button>
          </>}
        </>}
        {modal === 'rooms' && <>
          <p>Erstelle einen Raum für bis zu acht Spieler oder tritt mit einem Raumcode bei.</p>
          {inRoom ? <>
            <div className="room-box"><small>RAUMCODE</small><strong>{roomCode || codeInput.toUpperCase()}</strong>
              {status === 'hosting' && <button className="icon-button" onClick={() => void copyCode()} aria-label="Code kopieren">{copied ? <Check size={18}/> : <Copy size={18}/>}</button>}</div>
            <div className="room-people"><UsersRound size={17}/> {remotes.length + 1} / 8 Spieler · {status === 'hosting' ? 'Du bist Host' : 'Verbunden'}</div>
            {status === 'hosting' && <button className="dialog-primary" onClick={() => room.current?.startRound(gameMode, mapId)}><Play size={17}/> Runde für alle starten</button>}
            {status === 'joined' && <p className="small-note">Der Host startet die nächste Runde.</p>}
            <button className="subtle-button" onClick={leaveRoom}><LogOut size={16}/> Raum verlassen</button>
          </> : <>
            <button className="dialog-primary" disabled={status === 'connecting'} onClick={() => void hostRoom()}><UsersRound size={17}/> Raum erstellen</button>
            <div className="or">oder</div>
            <label className="input-label">Raumcode<input value={codeInput} maxLength={8} placeholder="8 Zeichen" onChange={e => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))}/></label>
            <button className="dialog-secondary" disabled={status === 'connecting' || codeInput.length !== 8} onClick={() => void joinRoom()}>Beitreten <ArrowRight size={17}/></button>
          </>}
          {status === 'connecting' && <p className="small-note">Verbindung wird hergestellt …</p>}
          {roomMessage && <p className="error-note" role="status">{roomMessage}</p>}
          <p className="small-note">Der Raumdienst benötigt eine Internetverbindung. Der Host muss verbunden bleiben.</p>
        </>}
        {modal === 'records' && <>
          <p>Deine besten Ergebnisse auf diesem Gerät.</p>
          {records.length ? <div className="result-list">{records.map((r, i) => <div key={i}><span>{i + 1}.</span><b>{r.name}</b><strong>{r.score}</strong></div>)}</div> :
            <div className="empty-records"><Trophy size={28}/><strong>Noch keine Rekorde</strong><span>Spiele eine Runde, um deinen ersten Eintrag zu sammeln.</span></div>}
          <button className="dialog-primary" onClick={() => setModal(null)}>Zurück zur Arena <ArrowRight size={17}/></button>
        </>}
        {modal === 'profile' && <>
          <p>Dein Name wird auf diesem Gerät gespeichert und in Räumen angezeigt.</p>
          <p className="small-note">Profilabzeichen · {equippedReward(season.badge, 'badge')?.name || 'Keines ausgewählt'}</p>
          <label className="input-label">Spielername<input value={draftName} maxLength={20} onChange={e => setDraftName(e.target.value)}/></label>
          <button className="dialog-primary" disabled={inRoom} onClick={() => {
            const n = draftName.trim() || 'Runner'; setName(n)
            setPlayerValue('prism-run.name', n)
            setModal(null)
          }}>Speichern <Check size={17}/></button>
          {inRoom && <p className="small-note">Verlasse zuerst den Raum, um deinen Namen zu ändern.</p>}
        </>}
        {modal === 'pause' && <>
          <p>{inRoom ? 'Die Mehrspielerrunde läuft weiter, während dieses Fenster geöffnet ist.' : 'Deine Trainingsrunde ist angehalten.'}</p>
          <button className="dialog-primary" onClick={() => { setModal(null); captureMouse() }}><Play size={17}/> Weiterspielen</button>
          <button className="dialog-secondary" onClick={() => {
            if (inRoom) leaveRoom()
            else { setMode('preview'); setRunId(n => n + 1); setModal(null) }
          }}>Zur Lobby <ArrowRight size={17}/></button>
        </>}
      </section>
    </div>}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
