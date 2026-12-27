// Frequency smoke test, not a statistical certificate of independence.
import {Game} from '../reference/assets/Game.ts'
import assert from 'node:assert/strict'
const counts={}
function add(k,v){const s=counts[k]??={};s[v]=(s[v]||0)+1}
for(let seed=0;seed<512;seed++){
 const g=new Game();g.start(seed)
 for(const r of g.rooms){
  if(r.k===0){add('top',g.rooms[r.doors[0].to].k);add('gates',r.doors.length)}
  if(r.k===3){for(const [i,v] of r.cards.entries())add('slot'+i,v);continue}
  if(r.k===4)continue
  add('rocks',r.rocks.length)
  if(r.z!==1||r.k!==0)add('second',r.mobs[1].k)
  if(r.mobs.length>=4)add('fourth',r.mobs[3].k)
 }
}
console.log(JSON.stringify(counts))
for(const [k,n] of Object.entries({top:2,gates:2,rocks:5,second:3,fourth:3,slot0:8,slot1:8,slot2:8})){
 const rows=Object.entries(counts[k]);assert.equal(rows.length,n)
 const total=rows.reduce((s,[,v])=>s+v,0)
 for(const [i,v] of rows){
  const p=k==='gates'?(i==='3'?1/3:2/3):1/n
  assert.ok(Math.abs(v/total-p)<0.04,k+' outside tolerance')
 }
}
console.log(JSON.stringify({seeds:512,groups:8,passed:true}))
