// Compare action mistakes rather than a faster clock in a turn-based game.
import {Game} from '../reference/assets/Game.ts'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const runs=[],summary=[]
for(const period of [0,8,5,3,2,1]){
 const batch=[]
 for(let seed=15466;seed<15530;seed++){
  const g=new Game()
  let challenges=0,errors=0,prior=[],casts=0
  function tick(keys){g.step(keys,keys.filter(k=>!prior.includes(k)));prior=keys}
  for(let j=15466;j<seed;j++){tick(['ArrowRight']);tick([])}
  for(let i=0;i<5000&&!['win','lose'].includes(g.phase);i++){
   let keys=g.bot()
   if(g.phase==='play'&&keys.length&&(keys[0]==='Space'||g.mobs.some(m=>m.aim.includes(g.pos)))){
    challenges++
    if(period&&challenges%period===0){keys=['KeyF'];errors++}
   }
   casts+=Number(keys[0]==='Space')
   tick(keys)
  }
  assert.ok(['win','lose'].includes(g.phase))
  batch.push({period,seed,phase:g.phase,floor:g.floor,turns:g.turn,hp:g.hp,taken:g.taken,casts,challenges,errors})
 }
 runs.push(...batch)
 const mean=k=>Number((batch.reduce((s,b)=>s+b[k],0)/batch.length).toFixed(2))
 summary.push({period,win:batch.filter(b=>b.phase==='win').length,meanFloor:mean('floor'),meanTurns:mean('turns'),meanTaken:mean('taken'),meanMissed:mean('errors'),meanCasts:mean('casts')})
}
console.log(JSON.stringify(summary))
if(!process.argv.includes('--dry'))writeFileSync(new URL('timing.json',import.meta.url),JSON.stringify({automatic:true,summary,runs},null,2)+'\n')
