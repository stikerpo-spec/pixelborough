import type { ReactNode } from 'react'
import { STARTER } from './model.js'

export type Decoration = 'house' | 'pine' | 'flowers' | 'lamp' | 'rock' | 'pond'
export type Placed = { x: number; y: number; type: Decoration }
export const decorations: { type: Decoration; name: string; cost: number }[] = [
  { type: 'pine', name: 'Kiefer', cost: 0 },
  { type: 'flowers', name: 'Blumenbeet', cost: 0 },
  { type: 'house', name: 'Häuschen', cost: 15 },
  { type: 'lamp', name: 'Laterne', cost: 8 },
  { type: 'rock', name: 'Felsgruppe', cost: 5 },
  { type: 'pond', name: 'Teich', cost: 12 },
]
export const starter = STARTER as Placed[]
const p = (x: number, y: number, z = 0) => [310 + (x-y)*23, 79 + (x+y)*10.8-z*18]
const pts = (v: number[][]) => v.map(a => a.join(',')).join(' ')
function face(coords: number[][], fill: string, key?: string) {
  return <polygon key={key} points={pts(coords.map(([x,y,z]) => p(x,y,z)))} fill={fill} />
}
type Palette = [string, string, string]
function box(x: number, y: number, z: number, w: number, d: number, h: number, c: Palette, key?: string) {
  return <g key={key}>
    {face([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],c[2])}
    {face([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],c[1])}
    {face([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],c[0])}
  </g>
}
const wood: Palette = ['#b77845','#965734','#75432c']
const leaf: Palette = ['#77d18a','#3eaa69','#278456']
const darkLeaf: Palette = ['#54bb7b','#279461','#19734d']
function object(type: Decoration, x: number, y: number, s = 1): ReactNode {
  const b = (dx:number,dy:number,z:number,w:number,d:number,h:number,c:Palette) =>
    box(x+dx*s,y+dy*s,z*s,w*s,d*s,h*s,c)
  if (type === 'pine') return <g>
    {b(.3,.3,0,.26,.26,.65,wood)}
    {b(-.1,-.1,.55,1.05,1.05,.4,darkLeaf)}
    {b(.04,.04,.95,.77,.77,.43,leaf)}
    {b(.16,.16,1.38,.53,.53,.42,leaf)}
    {b(.29,.29,1.8,.27,.27,.35,leaf)}
  </g>
  if (type === 'house') return <g>
    {b(-.1,-.1,0,1.4,1.4,.16,['#ddbc83','#b58b59','#967148'])}
    {b(0,0,.16,1.2,1.2,1.12,['#ffe3a3','#f4c77c','#d79b5e'])}
    {face([[x+.35*s,y+1.205*s,.16*s],[x+.75*s,y+1.205*s,.16*s],[x+.75*s,y+1.205*s,.88*s],[x+.35*s,y+1.205*s,.88*s]],'#79442d')}
    {face([[x+1.205*s,y+.25*s,.65*s],[x+1.205*s,y+.7*s,.65*s],[x+1.205*s,y+.7*s,1.04*s],[x+1.205*s,y+.25*s,1.04*s]],'#78c9df')}
    {[0,1,2,3,4].map(i => <g key={i}>{b(-.13+i*.135,-.13,1.28+i*.19,1.46-i*.27,1.46,.2,
      x>5 ? (i%2 ? ['#85aee9','#598bd0','#416fb2'] : ['#9fc2f2','#6e9cda','#4e7ebb']) :
      (i%2 ? ['#ef8968','#d9674e','#b84d42'] : ['#fa9b76','#e57555','#c75543']))}</g>)}
    {b(.84,.24,1.6,.24,.25,.58,['#e2af83','#b67c5b','#946249'])}
  </g>
  if (type === 'flowers') return <g>
    {b(0,0,0,.85,.85,.12,['#946749','#81533d','#694532'])}
    {[[.15,.18],[.52,.17],[.24,.53],[.58,.55]].map(([a,c],i) => <g key={i}>
      {b(a,c,.12,.08,.08,.3,leaf)}
      {b(a-.09,c-.09,.4,.26,.26,.16,i%2 ? ['#f7b4dc','#df72a9','#bd558b'] : ['#ffe28b','#edb64b','#d49a32'])}
    </g>)}
  </g>
  if (type === 'lamp') return <g>
    {b(.28,.28,0,.35,.35,.13,wood)}{b(.41,.41,.13,.1,.1,1.05,wood)}
    {b(.24,.24,1.12,.44,.44,.43,['#ffe78e','#ffc75e','#e7a43c'])}
    {b(.19,.19,1.55,.54,.54,.13,wood)}
  </g>
  if (type === 'rock') return <g>
    {b(.05,.1,0,.75,.7,.38,['#b1bec8','#899cae','#718498'])}
    {b(.2,.2,.38,.43,.43,.34,['#c4cfd4','#9daebd','#8194a5'])}
  </g>
  return <g>
    {b(0,0,0,1,1,.1,['#79dce4','#47adca','#328db2'])}
    {b(.18,.22,.11,.4,.08,.02,['#c2f4f0','#c2f4f0','#a4e9e9'])}
  </g>
}
function avatar(x:number,y:number) {
  return <g>
    {face([[x+.15,y+.15,.04],[x+.85,y+.15,.04],[x+.85,y+.85,.04],[x+.15,y+.85,.04]],'#44844d')}
    {box(x+.28,y+.29,.05,.22,.46,.32,['#444c83','#39416d','#2d345c'])}
    {box(x+.53,y+.29,.05,.22,.46,.32,['#444c83','#39416d','#2d345c'])}
    {box(x+.23,y+.23,.37,.57,.57,.55,['#f49360','#df724c','#bd573e'])}
    {box(x+.17,y+.2,.68,.67,.67,.15,['#f9d576','#e9ae43','#c48c32'])}
    {box(x+.22,y+.22,.83,.58,.58,.57,['#f6c68b','#e6a970','#c68c57'])}
    {box(x+.19,y+.18,1.31,.64,.65,.23,['#654633','#543827','#422b21'])}
    {face([[x+.39,y+.805,1.03],[x+.46,y+.805,1.03],[x+.46,y+.805,1.18],[x+.39,y+.805,1.18]],'#3c3342')}
    {face([[x+.805,y+.38,1.03],[x+.805,y+.46,1.03],[x+.805,y+.46,1.18],[x+.805,y+.38,1.18]],'#3c3342')}
  </g>
}
const noise = (x:number,y:number) => Math.abs(Math.sin(x*127.1+y*311.7)*43758.5453)%1
const grass = ['#80cb72','#8bd478','#91d77d','#78c66e','#9ada82']
export function Island({ items = starter, grid = false, onTile, player }: {
  items?: Placed[]; grid?: boolean; onTile?: (x:number,y:number)=>void; player?:{x:number;y:number}
}) {
  const tiles: [number,number][] = []
  for (let x=0;x<10;x++) for (let y=0;y<10;y++) {
    if ((x===0 || x===9) && (y<2 || y>7)) continue
    if ((y===0 || y===9) && (x<2 || x>7)) continue
    tiles.push([x,y])
  }
  tiles.sort(([a,b],[c,d]) => a+b-c-d || a-c)
  return <svg className="island-art" viewBox="35 10 550 350" role={onTile?'group':'img'} aria-label="Isometrische Pixelinsel mit Häusern und Bäumen">
    <defs>
      <radialGradient id={grid ? 'islandGlowBuild' : 'islandGlow'}><stop stopColor="#b2e9ff" stopOpacity=".4"/><stop offset="1" stopColor="#90b5ff" stopOpacity="0"/></radialGradient>
    </defs>
    {!grid && <>
      <ellipse cx="320" cy="222" rx="300" ry="172" fill="url(#islandGlow)"/>
      <g fill="#e1f4ff" opacity=".8">
        <path d="M37 99h18V88h23V76h30v12h17v11h16v9H37z"/>
        <path d="M486 59h16V49h18V39h24v10h15v10h15v8h-88z"/>
        <path d="M519 291h12v-8h17v-8h20v8h12v8h11v7h-72z" opacity=".65"/>
      </g>
      <g fill="#fff1aa">
        {[[156,58],[457,94],[568,136],[58,205],[471,30],[178,317]].map(([x,y],i) =>
          <path key={i} d={`M${x} ${y-6}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z`}/>)}
      </g>
    </>}
    {tiles.map(([x,y]) => {
      const n = noise(x,y)
      const sand = (x===4 || x===5) && y>=3 || y===5 && x>=2 && x<=6
      const top = sand ? ['#e9c88c','#bd9965','#a68154'] as Palette :
        [grass[Math.floor(n*grass.length)],'#5cae59','#448e49'] as Palette
      const depth = 2.0 + n*1.1
      return <g key={`${x}-${y}`}>
        {box(x,y,-depth,1,1,depth-1.05,['#997250','#79543d','#63442f'])}
        {box(x,y,-1.05,1,1,.83,['#b88052','#a66c43','#895839'])}
        {box(x,y,-.22,1,1,.22,top)}
        {!sand && n>.64 && face([[x+.22,y+.25,.01],[x+.43,y+.25,.01],[x+.43,y+.34,.01],[x+.22,y+.34,.01]],'#a7e58b')}
        {!sand && n<.21 && face([[x+.56,y+.54,.01],[x+.72,y+.54,.01],[x+.72,y+.68,.01],[x+.56,y+.68,.01]],'#63b665')}
      </g>
    })}
    {grid && tiles.map(([x,y]) => <polygon key={`grid-${x}-${y}`}
      points={pts([[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(([a,b])=>p(a,b,.025)))}
      fill="transparent" stroke="#326e4d" strokeOpacity=".35" strokeWidth="1"/>)}
    {[...items.map(item=>({...item,isPlayer:false})),...(player?[{...player,type:'pine' as Decoration,isPlayer:true}]:[])]
      .sort((a,b)=>a.x+a.y-b.x-b.y).map((item,i) => item.isPlayer ?
      <g key="player">{avatar(item.x,item.y)}</g> :
      <g key={`${item.x}-${item.y}-${i}`}>
        {face([[item.x-.06,item.y-.06,.02],[item.x+(item.type==='house'?1.65:1),item.y-.06,.02],
          [item.x+(item.type==='house'?1.65:1),item.y+(item.type==='house'?1.65:1),.02],
          [item.x-.06,item.y+(item.type==='house'?1.65:1),.02]],'#559a51')}
        {object(item.type,item.x,item.y,item.type==='house' ? 1.25 : 1)}
      </g>)}
    {onTile && tiles.map(([x,y]) => <polygon key={`hit-${x}-${y}`}
      className="tile-hit" role="button" tabIndex={0} aria-label={`Feld ${x+1}, ${y+1}`}
      points={pts([[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(([a,b])=>p(a,b,.04)))}
      onClick={()=>onTile?.(x,y)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onTile?.(x,y)}}}
      fill="transparent"/>)}
  </svg>
}

export type GameId = 'color' | 'dash' | 'memory'
export function GameArt({ game }: { game: GameId }) {
  return <svg viewBox="0 0 280 130" className="game-art" aria-hidden="true">
    {game==='color' && <>
      <rect width="280" height="130" fill="#b9a2f5"/>
      <circle cx="218" cy="22" r="44" fill="#cdbbff"/>
      <path d="M0 106L280 65v65H0z" fill="#a58be8"/>
      {[[52,65,'#fb7986'],[105,39,'#ffd168'],[158,63,'#5ed1c1'],[103,87,'#8e83f0']].map(([x,y,c],i)=><g key={i}>
        <path d={`M${x} ${y}l27 -14 27 14-27 15z`} fill={String(c)}/>
        <path d={`M${x} ${y}l27 15v13l-27-15z`} fill={String(c)} opacity=".8"/>
        <path d={`M${Number(x)+27} ${Number(y)+15}l27-15v13l-27 15z`} fill="#51458e" opacity=".65"/>
      </g>)}
      <path d="M32 29l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fef0a7"/>
    </>}
    {game==='dash' && <>
      <rect width="280" height="130" fill="#8ed8eb"/>
      <circle cx="226" cy="26" r="17" fill="#ffe5a0"/>
      <path d="M0 91l39-41 31 33 42-49 55 56 41-39 72 43v36H0z" fill="#78bfd2"/>
      <path d="M0 110h74V94h55v18h44V88h64v18h43v24H0z" fill="#4a9f79"/>
      <path d="M0 117h74V101h55v18h44V95h64v18h43v17H0z" fill="#a77752"/>
      <g transform="translate(92 49)">
        <path d="M0 9L17 0l17 8-17 9z" fill="#ffb365"/>
        <path d="M0 9l17 8v22L0 30z" fill="#ed7953"/>
        <path d="M17 17l17-9v22l-17 9z" fill="#c75547"/>
        <path d="M21 19l4-2v5l-4 2zM28 15l4-2v5l-4 2z" fill="#343650"/>
      </g>
      <path d="M47 36h17M35 44h20" stroke="#e6fbff" strokeWidth="3" strokeLinecap="round"/>
    </>}
    {game==='memory' && <>
      <rect width="280" height="130" fill="#a5d9ad"/>
      <circle cx="43" cy="30" r="39" fill="#bde7bf"/>
      <path d="M0 110q55-26 104-6t90-7 86 5v28H0z" fill="#86c996"/>
      <g transform="rotate(-13 110 67)"><rect x="76" y="24" width="57" height="83" rx="8" fill="#528e77"/><rect x="72" y="19" width="57" height="83" rx="8" fill="#f5eac9"/><path d="M101 39l15 18-15 19-15-19z" fill="#f09173"/></g>
      <g transform="rotate(13 163 66)"><rect x="137" y="26" width="57" height="83" rx="8" fill="#528e77"/><rect x="133" y="21" width="57" height="83" rx="8" fill="#fff2d6"/><path d="M160 73q-23-21 0-32 22 11 0 32z" fill="#65ae76"/><path d="M160 72V49" stroke="#398553" strokeWidth="3"/></g>
      <g fill="#fff1ad"><path d="M220 49l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><circle cx="50" cy="82" r="3"/></g>
    </>}
  </svg>
}
