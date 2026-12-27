import {Game} from '../reference/assets/Game.ts'
import {writeFileSync} from 'node:fs'
const results=[]
for(const style of ['lantern','rush','wait']){
 for(let i=0;i<64;i++){
  const seed=15466+i,g=new Game()
  let prev=[], path=[],keys=[],frames=0,minHP=g.hp,casts=0,drinks=0
  const shots={}
  function press(b){
   g.step(b,b.filter(k=>!prev.includes(k)));prev=b
   const s=g.snapshot()
   if(s.shot&&shots[s.shot]===undefined)shots[s.shot]=frames
   frames++
   if(path.at(-1)!==g.room&&g.phase!=='title')path.push(g.room)
   minHP=Math.min(minHP,g.hp)
  }
  for(let n=0;n<i;n++){press(['ArrowRight']);press([])}
  for(let n=0;n<3600&&!['win','lose'].includes(g.phase);n++){
   let b=g.bot()
   if(style==='wait'&&g.phase==='play')b=['KeyF']
   if(style==='rush'&&b.length){
    if(g.phase==='cache')b=['Digit1']
    else if(g.phase==='play'&&g.mobs.length){
     // Blind approach by shortest traversable path to any monster.
     const q=[[g.pos,'']],seen=new Set([g.pos])
     for(const [p,first] of q){
      if(g.mobs.some(m=>m.pos===p)){b=[first];break}
      for(const [d,key] of [[1,'ArrowRight'],[-11,'ArrowUp'],[11,'ArrowDown'],[-1,'ArrowLeft']]){
       const t=p+d
       if(t<0||t>=77||Math.abs(t%11-p%11)>1||seen.has(t)||g.here.rocks.includes(t)||g.here.doors.some(v=>v.pos===t))continue
       seen.add(t);q.push([t,first||key])
      }
     }
    }
   }
   if(b.length){keys.push(b[0]);if(b[0]==='Space')casts++;if(b[0]==='KeyQ')drinks++}
   press(b)
  }
  results.push({style,seed,phase:g.phase,floor:g.floor,turns:g.turn,frames,hp:g.hp,minHP,taken:g.taken,heals:g.heals,coins:g.coins,spent:g.spent,kills:g.kills,casts,drinks,score:g.score,bag:g.bag,path,shots,...(i===0?{keys}:{} )})
 }
}
const summary={}
for(const style of new Set(results.map(r=>r.style))){
 const rows=results.filter(r=>r.style===style)
 const avg=k=>Number((rows.reduce((a,v)=>a+v[k],0)/rows.length).toFixed(2))
 const win=rows.filter(v=>v.phase==='win').length,lose=rows.filter(v=>v.phase==='lose').length
 summary[style]={runs:rows.length,win,lose,timeouts:rows.filter(v=>!['win','lose'].includes(v.phase)).map(r=>[r.seed,r.floor,r.turns]),meanTurns:avg('turns'),meanFloor:avg('floor'),meanTaken:avg('taken'),meanScore:avg('score')}
}
console.log(JSON.stringify(summary))
if(!process.argv.includes('--dry'))writeFileSync(new URL('trials.json',import.meta.url),JSON.stringify({summary,results},null,2)+'\n')

