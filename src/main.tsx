import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronRight, Clock3, Compass, Copy, Gamepad2, Grid2X2, House, Map, MousePointer2, Pickaxe, Settings2, Sparkles, Star, Trash2, Trophy, UserRound, Volume2, VolumeX, WandSparkles } from 'lucide-react'
import { Island, GameArt, decorations, type Decoration, type GameId, type Placed } from './Art'
import { GameScreen, gameInfo } from './Games'
import { canPlace, decodeIsland, encodeIsland, findPath, finishRound, freshState, normalizeState, occupied, validTile } from './model.js'
import './style.css'

type Save = {
  version:number; name:string; stars:number; unlocked:Decoration[]; items:Placed[]
  rounds:number; games:Record<GameId,number>; week:string; weeklyRounds:number; sound:boolean
}
type View = 'lobby'|'island'|'world'|'arcade'|'game'|'visit'
const storageKey='pixelborough.save.v1'
function loadSave():Save {
  try { const raw=localStorage.getItem(storageKey); return (raw?normalizeState(JSON.parse(raw)):freshState()) as Save }
  catch { return freshState() as Save }
}
function Logo() {
  return <svg viewBox="0 0 42 46" className="brand-mark" aria-hidden="true">
    <path d="M21 1 40 11 21 22 2 11z" fill="#c6f38c"/>
    <path d="M2 11 21 22v22L2 33z" fill="#74c79b"/>
    <path d="M21 22 40 11v22L21 44z" fill="#38a889"/>
    <path d="m10 11 11-6 11 6-11 6z" fill="#e2ffb5"/>
    <path d="m6 22 11 6v8L6 30z" fill="#58b28d"/>
  </svg>
}
const nav = [
  {id:'lobby' as const,label:'Lobby',Icon:House},
  {id:'island' as const,label:'Meine Insel',Icon:Grid2X2},
  {id:'world' as const,label:'Weltkarte',Icon:Map},
  {id:'arcade' as const,label:'Arcade',Icon:Gamepad2},
]
const titles:Record<View,string>={lobby:'Lobby',island:'Meine Insel',world:'Weltkarte',arcade:'Arcade',game:'Spiel',visit:'Inselbesuch'}
const gameIds:GameId[]=['color','dash','memory']
const examples:{name:string; items:Placed[]; theme:string}[]=[
  {name:'Waldwinkel',theme:'Wald & Blumen',items:[
    {x:2,y:3,type:'house'},{x:1,y:5,type:'pine'},{x:2,y:6,type:'pine'},{x:3,y:7,type:'pine'},
    {x:5,y:2,type:'pine'},{x:6,y:3,type:'pine'},{x:7,y:4,type:'pine'},{x:5,y:6,type:'flowers'},{x:6,y:6,type:'flowers'}]},
  {name:'Sonnenbucht',theme:'Teiche & Laternen',items:[
    {x:3,y:3,type:'house'},{x:1,y:5,type:'pond'},{x:2,y:6,type:'pond'},{x:6,y:5,type:'pond'},
    {x:6,y:2,type:'lamp'},{x:7,y:4,type:'lamp'},{x:4,y:6,type:'flowers'},{x:5,y:7,type:'flowers'},{x:2,y:2,type:'rock'}]},
  {name:'Felsenhöhe',theme:'Felsen & Kiefern',items:[
    {x:4,y:3,type:'house'},{x:2,y:3,type:'rock'},{x:2,y:4,type:'rock'},{x:1,y:5,type:'pine'},
    {x:3,y:6,type:'pine'},{x:5,y:6,type:'pine'},{x:7,y:3,type:'rock'},{x:7,y:5,type:'rock'}]},
]
function App() {
  const [save,setSave]=useState<Save>(loadSave)
  const [shared,setShared]=useState(()=>decodeIsland(window.location.hash) as {name:string;items:Placed[]}|null)
  const [view,setView]=useState<View>(()=>decodeIsland(window.location.hash)?'visit':'lobby')
  const [game,setGame]=useState<GameId>('color')
  const [settings,setSettings]=useState(false)
  const [draftName,setDraftName]=useState(save.name)
  const [selected,setSelected]=useState<Decoration>('pine')
  const [erase,setErase]=useState(false)
  const [islandMode,setIslandMode]=useState<'explore'|'build'>('explore')
  const [player,setPlayer]=useState({x:4,y:6})
  const [path,setPath]=useState<{x:number;y:number}[]>([])
  const [notice,setNotice]=useState('')
  const [share,setShare]=useState('')
  const [copied,setCopied]=useState(false)
  const [storageFailed,setStorageFailed]=useState(false)
  useEffect(()=>{
    try {localStorage.setItem(storageKey,JSON.stringify(save));setStorageFailed(false)}
    catch {setStorageFailed(true)}
  },[save])
  useEffect(()=>{
    const change=()=>{
      const island=decodeIsland(window.location.hash) as {name:string;items:Placed[]}|null
      setShared(island);setView(island?'visit':'lobby')
    }
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useEffect(()=>{
    if(!notice) return
    const id=window.setTimeout(()=>setNotice(''),3200)
    return ()=>window.clearTimeout(id)
  },[notice])
  useEffect(()=>{
    if(!settings&&!share) return
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setSettings(false);setShare('')}}
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[settings,share])
  useEffect(()=>{
    if(view!=='island'||islandMode!=='explore'||!path.length) return
    const timer=window.setTimeout(()=>{setPlayer(path[0]);setPath(p=>p.slice(1))},140)
    return ()=>window.clearTimeout(timer)
  },[path,view,islandMode])
  useEffect(()=>{
    if(view!=='island'||islandMode!=='explore'||settings||share) return
    const key=(e:KeyboardEvent)=>{
      const directions:Record<string,[number,number]>={ArrowUp:[-1,-1],ArrowDown:[1,1],ArrowLeft:[-1,1],ArrowRight:[1,-1],w:[-1,-1],s:[1,1],a:[-1,1],d:[1,-1]}
      const d=directions[e.key]
      if(!d) return
      e.preventDefault()
      setPath(findPath(save.items,player,{x:player.x+d[0],y:player.y+d[1]}))
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[view,islandMode,settings,share,save.items,player])
  function sound() {
    if(!save.sound) return
    try {
      const ctx=new AudioContext(), oscillator=ctx.createOscillator(), gain=ctx.createGain()
      oscillator.type='sine';oscillator.frequency.value=620
      gain.gain.setValueAtTime(.035,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.09)
      oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start();oscillator.stop(ctx.currentTime+.1)
      oscillator.onended=()=>{void ctx.close()}
    } catch { /* Audio may be unavailable in some browsers. */ }
  }
  function navigate(next:View) {
    sound();setView(next);setShare('');setNotice('')
    if(window.location.hash) window.history.replaceState(null,'',window.location.pathname+window.location.search)
    window.scrollTo({top:0,behavior:'instant'})
  }
  function openGame(id:GameId) {setGame(id);navigate('game')}
  function tile(x:number,y:number) {
    if(islandMode==='explore') {setPath(findPath(save.items,player,{x,y}));return}
    if(erase) {
      const item=occupied(save.items,x,y) as Placed|undefined
      if(!item) {setNotice('Auf diesem Feld steht kein Objekt.');return}
      setSave(s=>({...s,items:s.items.filter(i=>i.x!==item.x||i.y!==item.y)}));sound();return
    }
    if(!save.unlocked.includes(selected)) {setNotice('Schalte dieses Objekt zuerst frei.');return}
    if(!canPlace(save.items,x,y,selected)) {setNotice('Hier ist kein Platz für dieses Objekt.');return}
    setSave(s=>({...s,items:[...s.items,{x,y,type:selected}]}));sound()
  }
  function unlock(type:Decoration,cost:number) {
    if(save.unlocked.includes(type)) {setSelected(type);setErase(false);setIslandMode('build');setPath([]);sound();return}
    if(save.stars<cost) {setNotice('Spiele in der Arcade, um Sterne zu sammeln.');return}
    setSave(s=>({...s,stars:s.stars-cost,unlocked:[...s.unlocked,type]}))
    setSelected(type);setErase(false);setIslandMode('build');setPath([]);setNotice('Objekt freigeschaltet!');sound()
  }
  function changeIslandMode(mode:'explore'|'build') {
    setIslandMode(mode);setPath([]);setErase(false)
    if(mode==='explore' && occupied(save.items,player.x,player.y)) {
      for(let y=0;y<10;y++) for(let x=0;x<10;x++) {
        if(validTile(x,y)&&!occupied(save.items,x,y)) {setPlayer({x,y});return}
      }
    }
  }
  function move(dx:number,dy:number) {
    setPath(findPath(save.items,player,{x:player.x+dx,y:player.y+dy}))
  }
  function createShare() {
    const url=new URL(window.location.href);url.hash='insel='+encodeIsland(save)
    setShare(url.toString());setCopied(false)
  }
  async function copyShare() {
    try {await navigator.clipboard.writeText(share);setCopied(true)}
    catch {setNotice('Markiere den Link und kopiere ihn selbst.')}
  }
  const active=view==='game'?'arcade':view==='visit'?'world':view
  const weekly=Math.min(3,save.weeklyRounds)
  const level=1+Math.floor(save.rounds/5)
  function GameCards() {
    return <div className="game-cards">{gameIds.map(id=>{
      const info=gameInfo[id]
      return <button className="game-card" key={id} onClick={()=>openGame(id)}>
        <div className="card-art"><GameArt game={id}/></div>
        <div className="card-content">
          <div className="card-meta"><span className={'tag '+info.color}>{info.tag}</span><span className="duration"><Clock3 size={14}/>{info.length}</span></div>
          <div className="card-title"><h3>{info.name}</h3><span className="card-arrow"><ArrowRight size={17}/></span></div>
          <p>{info.description}</p>
        </div>
      </button>
    })}</div>
  }
  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={()=>navigate('lobby')} aria-label="Pixelborough Lobby"><Logo/><span><strong>Pixelborough</strong><small>BROWSER WORLD</small></span></button>
      <div className="side-label">SPIELWELT</div>
      <nav className="side-nav" aria-label="Hauptnavigation">{nav.map(({id,label,Icon})=><button key={id} className={active===id?'active':''} onClick={()=>navigate(id)} aria-label={label} aria-current={active===id?'page':undefined}><Icon size={20} strokeWidth={2}/><span>{label}</span>{active===id&&<i/>}</button>)}</nav>
      <div className="side-bottom">
        <div className="level-card"><div className="level-icon"><Sparkles size={18}/></div><div><strong>Level {level}</strong><small>Inselentdecker</small></div>
          <div className="level-track"><span style={{width:((save.rounds%5)/5*100)+'%'}}/></div><small>{save.rounds%5} / 5 Runden</small>
        </div>
        <button className="profile-button" onClick={()=>{setDraftName(save.name);setSettings(true)}}><span className="avatar"><UserRound size={20}/></span><span className="profile-name"><strong>{save.name}</strong><small>Lokales Profil</small></span><Settings2 size={18}/></button>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <div className="breadcrumbs"><span>Spielwelt</span><ChevronRight size={15}/><strong>{titles[view]}</strong></div>
        <div className="top-actions"><span className="star-count"><Star size={17} fill="currentColor"/>{save.stars}<span className="star-label"> Sterne</span></span>
          <button className="top-settings" aria-label="Einstellungen öffnen" onClick={()=>{setDraftName(save.name);setSettings(true)}}><Settings2 size={19}/></button>
        </div>
      </header>
      <main className="main-content">
        {storageFailed&&<div className="warning">Der Browser erlaubt keine lokale Speicherung. Dein Fortschritt bleibt nur für diese Sitzung erhalten.</div>}
        {view==='lobby'&&<>
          <section className="hero">
            <div className="hero-pattern"/>
            <div className="hero-copy">
              <div className="hero-badge"><span/> STARTER-LOBBY</div>
              <h1>Deine kleine<br/>Pixelwelt.</h1>
              <p>Baue deine Insel, spiele Arcade-Games und entdecke die Welt von Pixelborough.</p>
              <div className="hero-actions"><button className="hero-primary" onClick={()=>navigate('island')}>Meine Insel <ArrowRight size={19}/></button>
                <button className="hero-secondary" onClick={()=>navigate('arcade')}><Gamepad2 size={18}/> Zur Arcade</button></div>
            </div>
            <div className="hero-scene"><Island/><div className="scene-label"><Compass size={14}/> Startinsel</div></div>
          </section>
          <section className="arcade-section">
            <div className="section-heading"><div className="heading-group"><span className="section-icon violet-icon"><Gamepad2 size={23}/></span><div><h2>Arcade</h2><p>Kurze Spiele, große Sternenbeute.</p></div></div>
              <button className="text-button all-games" onClick={()=>navigate('arcade')}>Alle Spiele <ArrowRight size={17}/></button></div>
            <GameCards/>
          </section>
          <section className="quest">
            <div className="quest-icon"><Trophy size={23}/></div>
            <div className="quest-copy"><div className="quest-kicker">WOCHENAUFGABE</div><h3>Arcade-Ausflug</h3><p>Spiele 3 Runden und erhalte 10 Bonussterne.</p></div>
            <div className="quest-progress"><span>{weekly} / 3 Runden</span><div><i style={{width:weekly/3*100+'%'}}/></div></div>
            <button className="quest-button" onClick={()=>navigate('arcade')}>{weekly===3?'Erledigt':'Spielen'} {weekly===3?<Check size={16}/>:<ArrowRight size={16}/>}</button>
          </section>
        </>}
        {view==='arcade'&&<section className="page-section"><div className="page-heading"><div className="eyebrow"><Gamepad2 size={16}/> SPIELWELT</div><h1>Arcade</h1><p>Wähle ein Minispiel und sammle Sterne für deine Insel.</p></div><GameCards/></section>}
        {view==='game'&&<GameScreen key={game} game={game} onBack={()=>navigate('arcade')} onFinish={reward=>{
          const bonus=save.weeklyRounds===2?10:0
          setSave(s=>finishRound(s,game,reward));setNotice('Runde beendet · +'+(reward+bonus)+' Sterne');sound()
        }}/>}
        {view==='island'&&<section className="page-section">
          <div className="page-heading split"><div><div className="eyebrow"><WandSparkles size={16}/> INSEL</div><h1>Meine Insel</h1><p>{islandMode==='explore'?'Erkunde deine Insel oder gestalte sie im Bau-Modus.':'Wähle ein Objekt und tippe auf ein freies Feld.'}</p></div><button className="outline-button" onClick={createShare}><Copy size={17}/> Insel teilen</button></div>
          <div className="mode-switch"><button className={islandMode==='explore'?'selected':''} onClick={()=>changeIslandMode('explore')}><Compass size={17}/> Erkunden</button><button className={islandMode==='build'?'selected':''} onClick={()=>changeIslandMode('build')}><Pickaxe size={17}/> Bauen</button></div>
          <div className="editor-layout"><div><div className="editor-canvas"><Island items={save.items} grid={islandMode==='build'} onTile={tile} player={islandMode==='explore'?player:undefined}/><div className="canvas-hint"><MousePointer2 size={15}/> {islandMode==='explore'?'Zum Laufen tippen':'Feld auswählen'}</div></div>
            {islandMode==='explore'&&<div className="move-controls"><span>Pfeiltasten oder antippen</span><div><button aria-label="Nach links" onClick={()=>move(-1,1)}><ArrowLeft size={17}/></button><button aria-label="Nach oben" onClick={()=>move(-1,-1)}><ArrowUp size={17}/></button><button aria-label="Nach unten" onClick={()=>move(1,1)}><ArrowDown size={17}/></button><button aria-label="Nach rechts" onClick={()=>move(1,-1)}><ArrowRight size={17}/></button></div></div>}</div>
            {islandMode==='explore'?<div className="inventory panel"><h2><Compass size={19}/> Inselbesuch</h2><p className="muted">Laufe über freie Felder und entdecke deine Startinsel.</p><button className="primary explore-build" onClick={()=>changeIslandMode('build')}><Pickaxe size={16}/> Insel bauen</button></div>:<div className="inventory panel"><h2><Pickaxe size={19}/> Baukatalog</h2>
              <div className="inventory-list">{decorations.map(d=><button key={d.type} className={'inventory-item '+(!erase&&selected===d.type?'selected':'')} onClick={()=>unlock(d.type,d.cost)}>
                <span className="item-swatch">{({pine:'♠',flowers:'✿',house:'⌂',lamp:'✦',rock:'◆',pond:'≈'})[d.type]}</span>
                <span><strong>{d.name}</strong><small>{save.unlocked.includes(d.type)?'Verfügbar':d.cost+' Sterne'}</small></span>
                {!save.unlocked.includes(d.type)&&<Star size={15}/>}
              </button>)}</div>
              <button className={'outline-button erase '+(erase?'selected':'')} onClick={()=>setErase(!erase)}><Trash2 size={16}/> {erase?'Löschen aktiv':'Objekt entfernen'}</button>
            </div>}</div>
        </section>}
        {view==='world'&&<section className="page-section"><div className="page-heading"><div className="eyebrow"><Map size={16}/> ENTDECKEN</div><h1>Weltkarte</h1><p>Besuche Beispielinseln und hole dir Ideen für deine Welt.</p></div>
          <div className="world-cards">{examples.map((ex,i)=><div className="world-card" key={ex.name}><div className={'world-art world-'+i}><Island items={ex.items}/></div><div className="card-content"><span className="tag green">{ex.theme}</span><h3>{ex.name}</h3><button className="text-button" onClick={()=>{setShared(ex);navigate('visit')}}>Insel besuchen <ArrowRight size={16}/></button></div></div>)}</div>
        </section>}
        {view==='visit'&&shared&&<section className="page-section"><button className="text-button back" onClick={()=>navigate('world')}><ArrowLeft size={17}/> Zur Weltkarte</button>
          <div className="page-heading"><div className="eyebrow"><Compass size={16}/> INSELBESUCH</div><h1>{shared.name}</h1><p>Eine Momentaufnahme dieser Insel.</p></div>
          <div className="visit-canvas"><Island items={shared.items}/></div>
        </section>}
      </main>
    </div>
    {notice&&<div className="toast" role="status">{notice}</div>}
    {(settings||share)&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget){setSettings(false);setShare('')}}}>
      <div className="modal panel" role="dialog" aria-modal="true" aria-label={settings?'Einstellungen':'Insel teilen'}>
        {settings?<><div className="eyebrow"><Settings2 size={16}/> PROFIL</div><h2>Einstellungen</h2>
          <label className="field-label">Spielername<input value={draftName} maxLength={20} onChange={e=>setDraftName(e.target.value)}/></label>
          <button className="setting-row" onClick={()=>setSave(s=>({...s,sound:!s.sound}))}>{save.sound?<Volume2 size={18}/>:<VolumeX size={18}/>} Sound <strong>{save.sound?'An':'Aus'}</strong></button>
          <div className="modal-actions"><button className="outline-button" onClick={()=>setSettings(false)}>Schließen</button><button className="primary" onClick={()=>{setSave(s=>({...s,name:draftName.trim().slice(0,20)||'Gastspieler'}));setSettings(false)}}>Speichern</button></div>
        </>:<><div className="eyebrow"><Copy size={16}/> INSEL-LINK</div><h2>Insel teilen</h2><p className="muted">Der Link enthält eine Momentaufnahme deiner Insel.</p>
          <input className="share-input" readOnly value={share} onFocus={e=>e.currentTarget.select()} aria-label="Insel-Link"/>
          <div className="modal-actions"><button className="outline-button" onClick={()=>setShare('')}>Schließen</button><button className="primary" onClick={()=>void copyShare()}>{copied?<Check size={17}/>:<Copy size={17}/>} {copied?'Kopiert':'Link kopieren'}</button></div></>}
      </div>
    </div>}
  </div>
}
const root=import.meta.hot?.data.root ?? createRoot(document.getElementById('root')!)
if(import.meta.hot) import.meta.hot.data.root=root
root.render(<App/>)
