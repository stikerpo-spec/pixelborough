import test from 'node:test'
import assert from 'node:assert/strict'
import { validTile, footprint, canPlace, occupied, cleanItems, findPath, freshState, normalizeState, finishRound, weekKey, encodeIsland, decodeIsland } from '../src/model.js'

test('island edges and corners are bounded', () => {
  assert.equal(validTile(0,0),false)
  assert.equal(validTile(0,3),true)
  assert.equal(validTile(10,4),false)
  assert.equal(validTile(2.5,4),false)
})
test('houses occupy four tiles and cannot overlap', () => {
  const items=[{x:2,y:3,type:'house'}]
  assert.equal(footprint(2,3,'house').length,4)
  assert.equal(occupied(items,3,4),items[0])
  assert.equal(canPlace(items,3,4,'pine'),false)
  assert.equal(canPlace(items,9,7,'house'),false)
  assert.equal(canPlace(items,5,5,'house'),true)
})
test('starter layout is valid and does not lose objects on reload', () => {
  const state=freshState()
  assert.deepEqual(cleanItems(state.items),state.items)
  assert.deepEqual(normalizeState(state).items,state.items)
})
test('invalid saved objects are ignored', () => {
  assert.deepEqual(cleanItems([null,{x:1,y:1,type:'unknown'},{x:-1,y:2,type:'pine'},{x:3,y:3,type:'pine'},{x:3,y:3,type:'flowers'}]),[{x:3,y:3,type:'pine'}])
  assert.equal(normalizeState(null).version,1)
  assert.equal(normalizeState({version:1,stars:-7}).stars,0)
})
test('walking routes avoid objects and stay on the island', () => {
  const items=[{x:4,y:4,type:'house'}]
  const path=findPath(items,{x:3,y:4},{x:6,y:4})
  assert.deepEqual(path.at(-1),{x:6,y:4})
  assert.ok(path.every(p=>validTile(p.x,p.y)&&!occupied(items,p.x,p.y)))
  assert.deepEqual(findPath(items,{x:3,y:4},{x:4,y:4}),[])
})
test('weekly bonus is granted once and resets on a new week', () => {
  let state=freshState()
  for(let i=0;i<3;i++) state=finishRound(state,'color',5)
  assert.equal(state.stars,25)
  state=finishRound(state,'dash',4)
  assert.equal(state.stars,29)
  assert.equal(state.games.dash,1)
  state=normalizeState({...state,week:'2000-01-03'})
  assert.equal(state.weeklyRounds,0)
  assert.equal(state.week,weekKey())
})
test('share links round-trip and malformed links are ignored', () => {
  const state={...freshState(),name:'Sonneninsel 🌿'}
  const shared=decodeIsland('#insel='+encodeIsland(state))
  assert.equal(shared.name,state.name)
  assert.deepEqual(shared.items,state.items)
  assert.equal(decodeIsland('#insel=%ZZ'),null)
  assert.equal(decodeIsland('#other'),null)
})
