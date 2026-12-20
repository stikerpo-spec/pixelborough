import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Draw a small faceted prism on a rounded, shaded tile.
const polygons = [
  ['#102039',[128,47,218,98,218,173,128,227,38,173,38,98]],
  ['#a5f2d8',[128,35,214,85,128,135,42,85]],
  ['#52c9b9',[42,85,128,135,128,218,42,168]],
  ['#f2a764',[128,135,214,85,214,168,128,218]],
  ['#e0ffec',[128,50,189,85,128,120,67,85]],
  ['#79dfc9',[54,109,112,143,112,177,54,143]],
  ['#ffd18a',[143,149,201,115,201,128,143,162]],
].map(([color, points]) => [color.match(/\w\w/g).map(c => parseInt(c,16)), points])
function inside(x,y,points) {
  let hit=false
  for(let i=0,j=points.length-2;i<points.length;j=i,i+=2) {
    const xi=points[i],yi=points[i+1],xj=points[j],yj=points[j+1]
    if((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi) hit=!hit
  }
  return hit
}
const size=256, raw=Buffer.alloc((size*4+1)*size)
for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
  const sum=[0,0,0,0]
  for(const oy of [.25,.75]) for(const ox of [.25,.75]) {
    const px=x+ox,py=y+oy
    const dx=Math.max(34-px,0,px-222),dy=Math.max(34-py,0,py-222)
    if(px<8||py<8||px>248||py>248||dx*dx+dy*dy>26*26) continue
    let c=[52-36*py/256,70-46*py/256,109-63*py/256]
    for(const [color,points] of polygons) if(inside(px,py,points)) c=color
    for(let k=0;k<3;k++) sum[k]+=c[k]
    sum[3]+=255
  }
  const at=y*(size*4+1)+1+x*4
  if(sum[3]) for(let k=0;k<3;k++) raw[at+k]=Math.round(sum[k]*255/sum[3])
  raw[at+3]=Math.round(sum[3]/4)
}
const crcTable=Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++) n=n&1?0xedb88320^(n>>>1):n>>>1
  return n>>>0
})
function chunk(type,data) {
  const tag=Buffer.from(type), body=Buffer.concat([tag,data])
  let crc=0xffffffff
  for(const b of body) crc=crcTable[(crc^b)&255]^(crc>>>8)
  const out=Buffer.alloc(data.length+12)
  out.writeUInt32BE(data.length);body.copy(out,4);out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4)
  return out
}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
const ico=Buffer.alloc(22)
ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12)
ico.writeUInt32LE(png.length,14);ico.writeUInt32LE(22,18)
writeFileSync(fileURLToPath(new URL('./icon.ico',import.meta.url)),Buffer.concat([ico,png]))
