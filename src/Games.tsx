import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Play, RotateCcw, Sparkles } from 'lucide-react'
import type { GameId } from './Art'

export const gameInfo: Record<GameId,{name:string; description:string; tag:string; length:string; color:string}> = {
  color:{name:'Color Rush',description:'Finde die passende Farbe im Pixelgewimmel.',tag:'Reaktion',length:'30 Sek.',color:'violet'},
  dash:{name:'Block Dash',description:'Springe mit deinem Pixel-Helden über Hindernisse.',tag:'Arcade',length:'20 Sek.',color:'blue'},
  memory:{name:'Memory Garden',description:'Entdecke die passenden Paare im Pixelgarten.',tag:'Gedächtnis',length:'Flexibel',color:'green'},
}
type GameProps = { onFinish:(reward:number)=>void; onBack:()=>void }
const colors = [
  {name:'Koralle',hex:'#ef6d77',symbol:'●'}, {name:'Gold',hex:'#e6ab3f',symbol:'◆'},
  {name:'Mint',hex:'#38ab91',symbol:'▲'}, {name:'Lavendel',hex:'#9278db',symbol:'■'},
]
const random = (n:number) => Math.floor(Math.random()*n)
function colorRound() {
  const target = random(4)
  const cells = Array.from({length:12},()=>random(4))
  cells[random(12)] = target
  return {target,cells}
}
function ColorGame({onFinish}: Pick<GameProps,'onFinish'>) {
  const [round,setRound] = useState(colorRound)
  const [running,setRunning] = useState(false)
  const [seconds,setSeconds] = useState(30)
  const [score,setScore] = useState(0)
  const [done,setDone] = useState(false)
  const scoreRef = useRef(0)
  const finishRef = useRef(onFinish)
  finishRef.current=onFinish
  useEffect(()=>{
    if (!running) return
    const end=Date.now()+30000
    const timer=window.setInterval(()=>{
      const left=Math.max(0,Math.ceil((end-Date.now())/1000))
      setSeconds(left)
      if (!left) {
        window.clearInterval(timer); setRunning(false); setDone(true)
        finishRef.current(Math.min(12,2+Math.floor(scoreRef.current/3)))
      }
    },100)
    return ()=>window.clearInterval(timer)
  },[running])
  function start() {
    scoreRef.current=0; setScore(0); setSeconds(30); setRound(colorRound()); setDone(false); setRunning(true)
  }
  return <div className="game-body">
    <div className="game-stats"><span>⏱ {seconds} Sek.</span><span>✦ {score} Treffer</span></div>
    {!running ? <div className="game-intro">
      <div className="intro-symbol">◆</div><h2>{done ? 'Runde beendet!' : 'Finde das richtige Feld'}</h2>
      <p>{done ? score+' Treffer gesammelt.' : 'Tippe auf Felder mit dem angezeigten Symbol und der passenden Farbe.'}</p>
      <button className="primary" onClick={start}>{done?<RotateCcw size={18}/>:<Play size={18}/>} {done?'Noch eine Runde':'Starten'}</button>
    </div> : <>
      <div className="target" style={{borderColor:colors[round.target].hex}}>Gesucht <strong style={{color:colors[round.target].hex}}>{colors[round.target].symbol} {colors[round.target].name}</strong></div>
      <div className="color-grid">{round.cells.map((c,i)=><button key={i} style={{background:colors[c].hex}} aria-label={colors[c].name} onClick={()=>{
        if(c===round.target) {scoreRef.current++;setScore(scoreRef.current);setRound(colorRound())}
      }}>{colors[c].symbol}</button>)}</div>
    </>}
  </div>
}
function shuffled<T>(a:T[]):T[] {
  const b=[...a]
  for(let i=b.length-1;i>0;i--){const j=random(i+1);[b[i],b[j]]=[b[j],b[i]]}
  return b
}
const symbols=['🌼','🍄','🌵','🦋','🍓','🌙']
function MemoryGame({onFinish}: Pick<GameProps,'onFinish'>) {
  const [cards,setCards]=useState<number[]>(()=>shuffled([...symbols.keys(),...symbols.keys()]))
  const [open,setOpen]=useState<number[]>([])
  const [matched,setMatched]=useState<number[]>([])
  const [moves,setMoves]=useState(0)
  const [done,setDone]=useState(false)
  const finishRef=useRef(onFinish); finishRef.current=onFinish
  useEffect(()=>{
    if(open.length!==2) return
    const [a,b]=open
    const timer=window.setTimeout(()=>{
      if(cards[a]===cards[b]) {
        const next=[...matched,cards[a]]
        setMatched(next)
        if(next.length===symbols.length) {setDone(true);finishRef.current(Math.max(4,12-Math.floor(moves/3)))}
      }
      setOpen([])
    },550)
    return ()=>window.clearTimeout(timer)
  },[open,cards,matched,moves])
  function reset() {setCards(shuffled([...symbols.keys(),...symbols.keys()]));setOpen([]);setMatched([]);setMoves(0);setDone(false)}
  return <div className="game-body">
    <div className="game-stats"><span>◇ {matched.length} / {symbols.length} Paare</span><span>{moves} Züge</span></div>
    {done ? <div className="game-intro"><div className="intro-symbol">✿</div><h2>Alle Paare gefunden!</h2><p>Dein Garten ist komplett.</p><button className="primary" onClick={reset}><RotateCcw size={18}/> Noch eine Runde</button></div> :
      <div className="memory-grid">{cards.map((v,i)=>{
        const visible=open.includes(i)||matched.includes(v)
        return <button key={i} className={visible?'revealed':''} disabled={visible||open.length===2} aria-label={visible?'Karte '+symbols[v]:'Karte '+(i+1)+' aufdecken'} onClick={()=>{
          setOpen([...open,i]);if(open.length===1)setMoves(m=>m+1)
        }}>{visible?symbols[v]:'✦'}</button>
      })}</div>}
  </div>
}
type Runner = {distance:number; y:number; velocity:number; last:number; over:boolean}
const obstacles=[420,760,1100,1450,1800,2160,2500,2870,3250,3600,3970]
function DashGame({onFinish}: Pick<GameProps,'onFinish'>) {
  const [mode,setMode]=useState<'ready'|'run'|'done'>('ready')
  const [frame,setFrame]=useState({distance:0,y:0})
  const [won,setWon]=useState(false)
  const sim=useRef<Runner>({distance:0,y:0,velocity:0,last:0,over:false})
  const finishRef=useRef(onFinish);finishRef.current=onFinish
  function jump() { if(mode==='run' && sim.current.y===0) sim.current.velocity=610 }
  useEffect(()=>{
    if(mode!=='run') return
    let id=0
    const tick=(time:number)=>{
      const s=sim.current
      const dt=s.last?Math.min(.035,(time-s.last)/1000):0
      s.last=time; s.distance+=220*dt; s.velocity-=1650*dt; s.y=Math.max(0,s.y+s.velocity*dt)
      if(s.y===0) s.velocity=0
      const hit=obstacles.some(o=>o-s.distance < -2 && o-s.distance > -60 && s.y<30)
      if(hit || s.distance>=4400) {
        if(s.over) return
        s.over=true; setFrame({distance:s.distance,y:s.y});setWon(!hit);setMode('done')
        finishRef.current(hit?Math.max(1,Math.floor(s.distance/450)):12);return
      }
      setFrame({distance:s.distance,y:s.y});id=requestAnimationFrame(tick)
    }
    const key=(e:KeyboardEvent)=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();if(sim.current.y===0)sim.current.velocity=610}}
    window.addEventListener('keydown',key);id=requestAnimationFrame(tick)
    return ()=>{cancelAnimationFrame(id);window.removeEventListener('keydown',key)}
  },[mode])
  function start(){sim.current={distance:0,y:0,velocity:0,last:0,over:false};setFrame({distance:0,y:0});setMode('run')}
  return <div className="game-body">
    <div className="game-stats"><span>▰ {Math.min(100,Math.floor(frame.distance/44))}% Strecke</span><span>20 Sek.</span></div>
    <div className="runner" onPointerDown={jump} aria-label="Laufstrecke, tippen zum Springen">
      <svg viewBox="0 0 640 220" aria-hidden="true">
        <rect width="640" height="220" fill="#a5dff2"/><circle cx="540" cy="38" r="23" fill="#fff0b0"/>
        <path d="M0 153l80-72 70 61 85-91 95 92 77-67 90 76 75-62 68 59v71H0z" fill="#81c5d6"/>
        <path d="M0 165l70-38 70 34 85-42 85 48 90-36 80 28 90-48 70 44v65H0z" fill="#69b99a"/>
        <rect y="180" width="640" height="40" fill="#ad8059"/><rect y="176" width="640" height="10" fill="#66b864"/>
        {obstacles.map(o=><g key={o} transform={'translate('+(90+o-frame.distance)+' 0)'}><rect x="0" y="146" width="28" height="30" fill="#a65d50"/><rect x="3" y="148" width="22" height="5" fill="#dc8b6a"/></g>)}
        <g transform={'translate(58 '+(140-frame.y)+')'}><rect width="30" height="36" rx="3" fill="#ee8053"/><rect x="4" y="4" width="22" height="8" fill="#ffb569"/><rect x="17" y="15" width="5" height="7" fill="#443452"/><rect x="24" y="15" width="4" height="7" fill="#443452"/></g>
      </svg>
    </div>
    {mode==='run' ? <button className="primary jump-button" onPointerDown={jump} onClick={e=>{if(e.detail===0)jump()}}>Springen · Leertaste</button> :
      <div className="game-intro compact"><h2>{mode==='done'?(won?'Ziel erreicht!':'Runde beendet'):'Bereit für Block Dash?'}</h2>
        <p>Springe mit der Leertaste oder per Tipp über die Blöcke.</p>
        <button className="primary" onClick={start}>{mode==='done'?<RotateCcw size={18}/>:<Play size={18}/>} {mode==='done'?'Noch eine Runde':'Starten'}</button></div>}
  </div>
}
export function GameScreen({game,onFinish,onBack}: GameProps & {game:GameId}) {
  return <section className="panel game-panel">
    <button className="text-button back" onClick={onBack}><ArrowLeft size={17}/> Zur Arcade</button>
    <div className="eyebrow"><Sparkles size={15}/> ARCADE</div>
    <h1>{gameInfo[game].name}</h1><p className="muted">{gameInfo[game].description}</p>
    {game==='color'?<ColorGame onFinish={onFinish}/>:game==='dash'?<DashGame onFinish={onFinish}/>:<MemoryGame onFinish={onFinish}/>}
  </section>
}
