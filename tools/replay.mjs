// Produce an input-only replay. The browser independently derives all state.
import { Game } from '../reference/assets/Game.ts'
const g=new Game()
let previous=[],runs=[],seen=new Set()
for(let i=0;i<65000;i++){
 const keys=g.bot()
 g.step(keys,keys.filter(x=>!previous.includes(x)))
 const s=g.snapshot()
 let last=runs.at(-1)
 if(last && !last.shot && last.keys.join()==keys.join() && last.n<90) last.n++
 else {last={keys,n:1,shot:''};runs.push(last)}
 if(s.shot&&!seen.has(s.shot)){last.shot=s.shot;seen.add(last.shot)}
 if(s.phase==='win')break
 previous=keys
}
if(g.phase!=='win')throw new Error(g.phase)
console.log(JSON.stringify(runs))
