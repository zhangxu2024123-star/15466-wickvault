import {Game} from '../reference/assets/Game.ts'
import assert from 'node:assert/strict'
const tests=[],test=(name,f)=>tests.push([name,f])
const {deepStrictEqual:eq,ok}=assert
function tap(g,k){g.step([k],[k]);g.step([],[])}
function fresh(seed=15466){const g=new Game();g.start(seed);return g}
function adjacent(i){
 return [i+1,i-1,i+11,i-11].filter(j=>j>=0&&j<77&&Math.abs(j%11-i%11)<=1)
}
// Independent walk of the graph, and walkable floor without fire or exit tiles.
const seeds=[0,4294967295,2147483648,...Array.from({length:128},(_,i)=>15466+i)]
const worlds=seeds.map(s=>fresh(s).rooms)
const rooms=worlds.flat()
console.log(JSON.stringify({seeds:seeds.length,rooms:rooms.length}))
test('same seed reproduces all rooms, enemies and cards',()=>worlds.forEach((w,i)=>eq(fresh(seeds[i]).rooms,w)))
test('different seeds vary board, graph, draws and monsters',()=>{
 for(const key of ['rocks','doors','cards','mobs'])ok(new Set(worlds.map(w=>JSON.stringify(w.map(r=>r[key])))).size>10)
})
test('six layers with five caches and one final king',()=>worlds.forEach(w=>{
 eq(w.filter(r=>r.k===3).map(r=>r.z),[1,2,3,4,5]);eq(w.filter(r=>r.k===4).map(r=>r.z),[6])
 eq(w.at(-1).mobs.map(m=>m.k),[3,0,1]);eq(w.at(-1).mobs[0].hp,46)
 ok(w.length>=21&&w.length<=26)
}))
test('every node reachable from foyer, forward exits to nonoptional path',()=>worlds.forEach(w=>{
 const q=new Set([0])
 for(const i of q){
  const r=w[i];eq(i,r.id)
  if(r.k===4)eq(r.doors.length,0)
  else ok(r.doors.some(d=>w[d.to].k!==5))
  for(const d of r.doors){ok(d.to>i&&d.to<w.length);q.add(d.to)}
  if(r.k===0){const kinds=r.doors.map(d=>w[d.to].k).sort();eq(kinds,kinds.length===2?[1,2]:[1,2,5])}
 }
 eq(q.size,w.length)
}))
test('all spawns, rocks, fire and gates unique and in bounds',()=>rooms.forEach(r=>{
 const data=[34,...r.rocks,...r.coals,...r.mobs.map(m=>m.pos),...r.doors.map(d=>d.pos)]
 ok(data.every(i=>Number.isInteger(i)&&i>=0&&i<77));eq(new Set(data).size,data.length)
}))
test('all safe ground connected, each door reachable without touching fire',()=>rooms.forEach(r=>{
 const walls=new Set([...r.rocks,...r.coals,...r.doors.map(d=>d.pos)])
 const reached=new Set([34])
 for(const i of reached)for(const j of adjacent(i))if(!walls.has(j))reached.add(j)
 eq(reached.size+walls.size,77)
 for(const d of r.doors)ok(adjacent(d.pos).some(i=>reached.has(i)))
}))
test('room size, enemy scaling and hazard count obey formulas',()=>rooms.filter(r=>r.k!==3).forEach(r=>{
 const elite=r.k===2,king=r.k===4
 ok(king?r.rocks.length===4:r.rocks.length>=7&&r.rocks.length<=11)
 eq(r.coals.length,king?4:r.z>2?3:2)
 eq(r.mobs.length,king?3:3+Number(elite||r.z>=3)+Number(elite&&r.z>=4))
 for(const m of r.mobs)eq(m.hp,m.k===3?46:[4,3,6][m.k]+2*Math.floor((r.z-1)/2)+Number(elite))
}))
test('cache is three distinct draws, all eight relics occur',()=>{
 const cards=rooms.filter(r=>r.k===3).map(r=>r.cards)
 for(const c of cards){eq(c.length,3);eq(new Set(c).size,3)}
 eq([...new Set(cards.flat())].sort(),[0,1,2,3,4,5,6,7])
})
test('title left and right wrap unsigned seed',()=>{
 const g=new Game();g.seed=0;tap(g,'ArrowLeft');eq(g.seed,4294967295);tap(g,'KeyD');eq(g.seed,0)
 tap(g,'Enter');eq(g.rooms,worlds[0])
})
// Small synthetic fixtures isolate collisions, exact HP boundaries and timers.
function setup(k=0,pos=35,hp=4){
 const g=fresh();g.here.rocks=[];g.here.coals=[]
 g.mobs=[{...g.mobs[0],k,pos,from:pos,hp,max:hp}]
 return g
}
test('idle animation never advances the enemy turn',()=>{
 const g=fresh(),before=g.snapshot();for(let i=0;i<420;i++)g.step([],[])
 eq(g.snapshot(),before)
})
test('solid walls and map boundaries cost zero actions',()=>{
 const g=setup();g.here.rocks=[33];tap(g,'KeyA');eq(g.pos,34)
 g.pos=33;tap(g,'ArrowLeft');eq(g.pos,33);eq(g.turn,0)
})
test('held wait repeats after 17 ticks, then every nine',()=>{
 const g=setup(0,74);g.step(['KeyF'],['KeyF']);for(let i=0;i<16;i++)g.step(['KeyF'],[])
 eq(g.turn,1);g.step(['KeyF'],[]);eq(g.turn,2);for(let i=0;i<9;i++)g.step(['KeyF'],[]);eq(g.turn,3)
})
test('melee stays in place, chase hits for two then rests',()=>{
 const g=setup();tap(g,'KeyD');eq([g.pos,g.mobs[0].hp,g.hp],[34,1,22]);tap(g,'KeyF');eq(g.hp,22)
})
test('hunter walks shortest route around rock',()=>{
 const g=setup(0,36);g.here.rocks=[35];tap(g,'KeyF');ok([25,47].includes(g.mobs[0].pos))
})
test('eye lock deals three after one action; moving evades',()=>{
 for(const miss of [false,true]){const g=setup(1,38);tap(g,'KeyF');eq(g.mobs[0].aim,[34]);tap(g,miss?'KeyW':'KeyF');eq(g.hp,miss?24:21)}
})
test('ram stops before hero, deals four, blocked line cannot prime',()=>{
 const g=setup(2,39);tap(g,'KeyF');ok(g.mobs[0].aim.includes(34));tap(g,'KeyF');eq([g.hp,g.mobs[0].pos],[20,35])
 const h=setup(2,39);h.here.rocks=[38];tap(h,'KeyF');eq(h.mobs[0].aim,[])
})
test('empty flare fails without spending a turn',()=>{const g=setup(1,37);tap(g,'Space');eq([g.turn,g.cd],[0,0])})
test('flare strikes multiple targets, elite drop and clear reward once',()=>{
 const g=setup(2,36,5);g.here.k=2;g.mobs.push({...g.mobs[0],id:1,k:0,pos:23})
 tap(g,'Space');eq([g.mobs.length,g.coins,g.kills,g.score],[0,8,2,135])
 tap(g,'KeyF');eq([g.coins,g.score],[8,135])
})
test('flare interval five actions, early recast refused',()=>{
 const g=setup(1,36,20);tap(g,'Space');eq([g.cd,g.mobs[0].hp],[4,15]);tap(g,'Space');eq(g.turn,1)
 for(let i=0;i<4;i++)tap(g,'KeyF');eq(g.cd,0);tap(g,'Space');eq([g.turn,g.mobs[0].hp],[6,10])
})
test('fire subtracts two only upon entry, ward absorbs before HP',()=>{
 const g=setup(0,75);g.here.coals=[35];g.ward=1;tap(g,'ArrowRight');eq([g.ward,g.hp,g.taken],[0,23,1]);tap(g,'KeyF');eq(g.hp,23)
})
test('potion full HP, insufficient funds, exact cost, once per room',()=>{
 const g=setup(0,75);g.coins=10;tap(g,'KeyQ');eq(g.turn,0)
 g.hp=7;g.coins=4;tap(g,'KeyQ');eq(g.turn,0);g.coins=10
 tap(g,'KeyQ');tap(g,'KeyQ');eq([g.turn,g.hp,g.coins,g.spent],[1,14,5,5])
})
test('locked gate refuses entry, spring heals on clear',()=>{
 const g=fresh(),door=g.here.doors.find(d=>g.rooms[d.to].k===1);g.pos=door.pos-1;g.hp=14
 tap(g,'KeyD');eq(g.turn,0);g.mobs=[];tap(g,'KeyD');eq([g.room,g.hp,g.pos],[door.to,17,34])
})
test('well refuses five gold, accepts six and restores eight',()=>{
 const g=fresh();g.mobs=[];g.pos=42;g.hp=11;g.coins=5;tap(g,'KeyD');eq(g.turn,0)
 g.coins++;tap(g,'KeyD');eq([g.here.k,g.coins,g.hp],[5,0,19])
})
function cache(){const g=fresh();g.visit(g.rooms.find(r=>r.k===3).id);return g}
test('third card refuses seven, exact eight pays once and advances',()=>{
 const g=cache(),card=g.here.cards[2];g.coins=7;tap(g,'Digit3');eq([g.phase,g.bag.length,g.coins],['cache',0,7])
 g.coins++;tap(g,'Digit3');tap(g,'Digit3');eq([g.floor,g.spent,g.coins,g.bag,g.score],[2,8,0,[card],50])
})
test('both free slots work, only one card per floor, +3 HP',()=>{
 for(const i of [0,1]){const g=cache(),k=g.here.cards[i];g.hp=9;tap(g,'Digit'+(i+1));eq([g.hp,g.bag,g.coins],[12+(k===2?5:0),[k],0])}
})
test('stacking melee, flare, radius and minimum interval',()=>{
 const g=setup(1,37,15);g.bag=[0,0,1,3,4,4,4,4];eq([g.power,g.flare,g.radius,g.delay],[5,7,3,2]);tap(g,'Space');eq([g.cd,g.mobs[0].hp],[1,8])
})
test('heart raises max HP, heals five then intermission three',()=>{
 const g=cache();g.here.cards=[2,0,1];g.hp=9;tap(g,'Digit1');eq([g.hp,g.max,g.heals],[17,29,8])
})
test('bell heals on kill, bottle increases potion, wax restores on entering',()=>{
 const g=setup(1,35,3);g.bag=[5,6,7];g.hp=7;tap(g,'KeyD');eq(g.hp,8)
 g.coins=5;tap(g,'KeyQ');eq(g.hp,19);g.visit(1);eq([g.ward,g.drank],[3,false])
})
test('king telegraphs, strikes for five; at half HP deals six without recovery',()=>{
 for(const hp of [23,24]){
  const g=setup(3,41,hp);tap(g,'KeyF');eq(g.mobs[0].aim,[33,34,35]);tap(g,'KeyF')
  eq(g.hp,hp===23?18:19);tap(g,'KeyF');eq(g.mobs[0].aim.includes(34),hp===23)
 }
})
test('last king hit wins before surviving adds act, exact score',()=>{
 const g=setup(3,35,3);g.here.k=4;g.mobs.push({...g.mobs[0],id:1,k:0,pos:33});tap(g,'KeyD')
 eq([g.phase,g.hp,g.kills,g.coins,g.score],['win',24,1,6,920])
})
test('zero HP freezes loss until reset',()=>{
 const g=setup();g.hp=1;tap(g,'KeyF');eq([g.hp,g.phase],[0,'lose']);const end=g.snapshot();tap(g,'KeyQ');eq(g.snapshot(),end)
})
function run(seed,policy){
 const g=new Game();g.seed=seed;let prev=[],seen=new Set(),trace=[],shots=new Set()
 for(let i=0;i<3600&&!['win','lose'].includes(g.phase);i++){
  const keys=policy==='wait'&&g.phase==='play'?['KeyF']:g.bot()
  g.step(keys,keys.filter(k=>!prev.includes(k)));prev=keys
  if(keys.length)trace.push(keys[0])
  seen.add(g.room);shots.add(g.snapshot().shot)
  const positions=[g.pos,...g.mobs.map(m=>m.pos)]
  eq(positions.length,new Set(positions).size);ok(positions.every(x=>x>=0&&x<77&&!g.here.rocks.includes(x)))
  ok(g.hp>=0&&g.hp<=g.max&&g.coins>=0)
 }
 return {g,seen,trace,shots}
}
test('input-only run clears six floors, observes hazards, cards and boss',()=>{
 const {g,seen,shots,trace}=run(15466,'lantern')
 console.log(JSON.stringify({automatic:true,end:g.snapshot(),rooms:[...seen],first:trace.slice(0,20)}))
 eq(g.phase,'win');eq(g.floor,6);eq(g.bag.length,5);eq(seen.size,16);ok(g.taken>0&&g.turn>150&&g.score>0)
 for(const k of ['explore','danger','flare','fork','elite','cache','boss','win'])ok(shots.has(k))
 const replay=new Game();for(const key of trace)tap(replay,key);eq(replay.snapshot(),g.snapshot())
})
test('no carried inventory, HP or progression on either restart; seed retained',()=>{
 for(const policy of ['wait','lantern']){
  const {g}=run(15467,policy);eq(g.phase,policy==='wait'?'lose':'win')
  tap(g,'KeyR');eq(g.phase,'title');eq(g.seed,15467);eq(g.rooms.length,0)
  tap(g,'Enter');eq(g.snapshot(),fresh(15467).snapshot());eq(g.rooms,fresh(15467).rooms)
 }
})
test('no-input wait strategy loses, tactical route wins on same eight seeds',()=>{
 for(let s=15466;s<15474;s++){eq(run(s,'wait').g.phase,'lose');eq(run(s,'lantern').g.phase,'win')}
})
let passed=0
for(const [name,fn] of tests){
 try{fn();passed++;console.log('PASS',name)}
 catch(e){console.error('FAIL',name,e);process.exitCode=1}
}
console.log(JSON.stringify({passed,total:tests.length}))

