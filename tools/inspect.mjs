// Diagnostic drawing stream only. No engine evidence is produced.
import {Game} from '../reference/assets/Game.ts'
import assert from 'node:assert/strict'
const game=new Game(),counts={},seen=new Set()
const target=process.argv[2]
let prev=[]
for(let i=0;i<4200;i++){
 const shot=game.snapshot().shot
 if(!target||target===shot){
  const ops=[],p={}
  for(const method of ['text','poly','ellipse','line','rect','circle'])p[method]=(...args)=>{
   for(const a of args.flat())if(typeof a==='number')assert.ok(Number.isFinite(a))
   ops.push([method,...args])
  }
  const snap=JSON.stringify(game)
  game.draw(p)
  assert.equal(JSON.stringify(game),snap)
  if(target){console.log(JSON.stringify(ops));break}
  const labels=ops.filter(v=>v[0]==='text').length
  const c=counts[shot]??={shapes:0,labels:0,frames:0}
  c.shapes=Math.max(c.shapes,ops.length-labels);c.labels=Math.max(c.labels,labels);c.frames++
  seen.add(shot)
 }
 if(game.phase==='lose')break
 if(game.phase==='win'){game.step(['KeyR'],['KeyR']);prev=[];continue}
 const keys=seen.has('win')&&game.phase==='play'||target==='lose'&&game.phase==='play'?['KeyF']:game.bot()
 game.step(keys,keys.filter(k=>!prev.includes(k)));prev=keys
}
if(!target)console.log(JSON.stringify(counts))
