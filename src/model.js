export const TYPES = ['pine','flowers','house','lamp','rock','pond']
export const COSTS = { pine:0, flowers:0, house:15, lamp:8, rock:5, pond:12 }
export const GAMES = ['color','dash','memory']
export const STARTER = [
  {x:2,y:3,type:'house'}, {x:1,y:6,type:'pine'}, {x:2,y:7,type:'pine'},
  {x:6,y:2,type:'pine'}, {x:7,y:3,type:'pine'}, {x:5,y:6,type:'flowers'},
  {x:6,y:6,type:'flowers'}, {x:3,y:5,type:'lamp'}, {x:7,y:5,type:'rock'},
  {x:5,y:0,type:'house'}, {x:8,y:4,type:'pine'}, {x:3,y:7,type:'pine'},
  {x:4,y:7,type:'flowers'}, {x:6,y:7,type:'flowers'}, {x:4,y:3,type:'lamp'}
]
export function validTile(x,y) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x<0 || y<0 || x>9 || y>9) return false
  if ((x===0 || x===9) && (y<2 || y>7)) return false
  if ((y===0 || y===9) && (x<2 || x>7)) return false
  return true
}
export function footprint(x,y,type) {
  return type==='house' ? [[x,y],[x+1,y],[x,y+1],[x+1,y+1]] : [[x,y]]
}
export function occupied(items,x,y) {
  return items.find(item=>footprint(item.x,item.y,item.type).some(([a,b])=>a===x && b===y))
}
export function canPlace(items,x,y,type) {
  return TYPES.includes(type) && footprint(x,y,type).every(([a,b])=>validTile(a,b) && !occupied(items,a,b))
}
export function findPath(items, start, end) {
  if (!validTile(end.x,end.y) || occupied(items,end.x,end.y)) return []
  const queue=[[start]], seen=new Set([start.x+','+start.y])
  for (let i=0;i<queue.length;i++) {
    const path=queue[i], last=path[path.length-1]
    if (last.x===end.x && last.y===end.y) return path.slice(1)
    for (const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const x=last.x+dx,y=last.y+dy,key=x+','+y
      if (validTile(x,y) && !occupied(items,x,y) && !seen.has(key)) {
        seen.add(key);queue.push([...path,{x,y}])
      }
    }
  }
  return []
}
export function cleanItems(value) {
  if (!Array.isArray(value)) return []
  const result = []
  for (const item of value.slice(0,100)) {
    if (item && canPlace(result,item.x,item.y,item.type)) result.push({x:item.x,y:item.y,type:item.type})
  }
  return result
}
export function weekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()))
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay()+6)%7)
  return d.toISOString().slice(0,10)
}
export function freshState() {
  return { version:1, name:'Gastspieler', stars:0, unlocked:['pine','flowers'], items:STARTER.map(x=>({...x})),
    rounds:0, games:{color:0,dash:0,memory:0}, week:weekKey(), weeklyRounds:0, sound:false }
}
const natural = n => Number.isSafeInteger(n) && n>=0 ? Math.min(n,1000000000) : 0
export function normalizeState(raw) {
  if (!raw || raw.version!==1) return freshState()
  const week = weekKey()
  return { version:1, name:typeof raw.name==='string' && raw.name.trim() ? raw.name.trim().slice(0,20) : 'Gastspieler',
    stars:natural(raw.stars), unlocked:[...new Set(['pine','flowers',...(Array.isArray(raw.unlocked)?raw.unlocked.filter(t=>TYPES.includes(t)):[])])],
    items:cleanItems(raw.items), rounds:natural(raw.rounds),
    games:Object.fromEntries(GAMES.map(g=>[g,natural(raw.games?.[g])])),
    week, weeklyRounds:raw.week===week ? natural(raw.weeklyRounds) : 0, sound:raw.sound===true }
}
export function finishRound(state, game, reward) {
  if (!GAMES.includes(game)) return state
  const week = weekKey()
  const weekly = state.week===week ? state.weeklyRounds : 0
  const next = weekly+1
  return {...state, week, weeklyRounds:next, rounds:state.rounds+1,
    stars:state.stars+Math.max(0,Math.min(12,Math.floor(reward)||0))+(next===3?10:0),
    games:{...state.games,[game]:state.games[game]+1}}
}
export function encodeIsland(state) {
  return encodeURIComponent(JSON.stringify({v:1,n:state.name,i:state.items}))
}
export function decodeIsland(hash) {
  try {
    if (!hash.startsWith('#insel=') || hash.length>16000) return null
    const data = JSON.parse(decodeURIComponent(hash.slice(7)))
    if (data.v!==1 || !Array.isArray(data.i)) return null
    return {name:typeof data.n==='string' ? data.n.slice(0,20) : 'Insel',items:cleanItems(data.i)}
  } catch { return null }
}
