// Wickvault | deterministic turn model + immediate-mode illustration
const W=11, H=7, N=W*H, ENTRY=34
const dx=(a:number)=>a%W, dy=(a:number)=>Math.floor(a/W)
const dist=(a:number,b:number)=>Math.abs(dx(a)-dx(b))+Math.abs(dy(a)-dy(b))
const cells=Array.from({length:N},(_,i)=>i)
const dirs=[1,-W,W,-1]
const arrows=['ArrowRight','ArrowUp','ArrowDown','ArrowLeft']
const wasd=['KeyD','KeyW','KeyS','KeyA']
const around=(a:number)=>dirs.map(v=>a+v).filter(b=>b>=0&&b<N&&dist(a,b)===1)
const minus=(n:number)=>String(n).padStart(2,'0')
const names=['灰烬长廊','青盐古井','绯砂矿脉','沉星渡口','无昼王庭','千灯圣所']
const titles=['猎齿','铃眼','撞角','蚀灯王']
const roomNames=['岔厅','泉卫','金卫','灯龛','王座','密井']
const relics=[
 ['赤铜剪','近击伤害 +1','剪去焦黑的灯花。'],
 ['晴焰油','灯爆伤害 +2','以一滴白昼为引。'],
 ['苔心石','生命上限 +5，并回 5','它仍在缓慢呼吸。'],
 ['星纹镜','灯爆半径 +1','把火种映向远处。'],
 ['双生芯','灯爆间隔 −1','两簇光交替燃起。'],
 ['拾灰铃','每次击杀回复 1','余烬也有回响。'],
 ['琉璃瓶','每次饮药多回 4','盛满林间的露水。'],
 ['守夜蜡','每室护盾 +3','替旅人挡下寒夜。']
]
type Mob={id:number,k:number,pos:number,hp:number,max:number,cd:number,aim:number[],from:number,wind:number}
type Gate={pos:number,to:number}
type Room={id:number,z:number,k:number,rocks:number[],coals:number[],mobs:Mob[],doors:Gate[],cards:number[]}
type Flash={pos:number,n:number,label:string,c:string}
function randomSource(seed:number){
 let v=seed>>>0
 return (limit:number)=>{
  v=(Math.imul(v,1664525)+1013904223)>>>0
  let x=v^(v>>>16)
  x=Math.imul(x,0x45d9f3b)
  return Math.floor((((x>>>16)^x)>>>0)/4294967296*limit)
 }
}
function flood(start:number,walls:number[]){
 const order=[start],d:number[]=Array(N).fill(999)
 d[start]=0
 for(let i=0;i<order.length;i++){
  const at=order[i]
  for(const b of around(at))if(!walls.includes(b)&&d[b]===999){d[b]=d[at]+1;order.push(b)}
 }
 return d
}
function makeMob(id:number,k:number,pos:number,z:number,elite:boolean):Mob{
 const hp=k===3?46:[4,3,6][k]+Math.floor((z-1)/2)*2+(elite?1:0)
 return {id,k,pos,hp,max:hp,cd:0,aim:[],from:pos,wind:0}
}
function labyrinth(seed:number){
 const rand=randomSource(seed), list:Room[]=[]
 function add(z:number,k:number){
  const r:Room={z,k,id:list.length,rocks:[],coals:[],mobs:[],doors:[],cards:[]}
  list.push(r)
  if(k===3){
   const deck=relics.map((_,i)=>i)
   while(r.cards.length<3)r.cards.push(deck.splice(rand(deck.length),1)[0])
   return r
  }
  const boss=k===4,elite=k===2
  const obstacles=cells.filter(i=>dx(i)>1&&dx(i)<10&&i!==41&&i!==42)
  const quota=boss?4:7+rand(5)
  // The union of hazards and walls can never cut the safe board in two.
  while(obstacles.length&&r.rocks.length+r.coals.length<quota+(boss?4:z>2?3:2)){
   const i=obstacles.splice(rand(obstacles.length),1)[0]
   const mask=r.rocks.concat(r.coals,[i,21,43,65])
   if(flood(ENTRY,mask).filter(t=>t===999).length!==mask.length)continue
   if(r.rocks.length<quota)r.rocks.push(i)
   else r.coals.push(i)
  }
  const kinds=boss?[3,0,1]:[0,z===1&&k===0?0:rand(3),z===1?1:2]
  if(!boss&&(elite||z>=3))kinds.push(rand(3))
  if(elite&&z>=4)kinds.push(1)
  const spawns=cells.filter(i=>dx(i)>=5&&dx(i)<10&&!r.rocks.includes(i)&&!r.coals.includes(i)&&i!==41)
  kinds.forEach((kind,i)=>r.mobs.push(makeMob(i,kind,kind===3?41:spawns.splice(rand(spawns.length),1)[0],z,elite)))
  return r
 }
 let previous:Room|undefined
 for(let z=1;z<=6;z++){
  const root=add(z,z===6?4:0)
  if(previous)previous.doors.push({pos:43,to:root.id})
  if(z===6)break
  const paths=rand(2)?[1,2]:[2,1]
  if(rand(3)===0)paths.splice(1,0,5)
  const edges=paths.map(k=>add(z,k))
  const cache=add(z,3)
  edges.forEach((room,i)=>{
   root.doors.push({pos:i===0?21:i===edges.length-1?65:43,to:room.id})
   room.doors.push({pos:43,to:cache.id})
  })
  previous=cache
 }
 return list
}
const gold='#FFD384',cream='#FFF1C8',mint='#7EF1D1',coral='#FF8278',faint='#A8AECA',night='#101327'
export class Game {
 phase='title'
 sound=''
 seed=15466
 rooms:Room[]=[]
 room=0
 floor=1
 turn=0
 local=0
 tick=0
 age=0
 pos=ENTRY
 from=ENTRY
 facing=1
 hp=24
 max=24
 ward=0
 coins=0
 score=0
 kills=0
 spent=0
 taken=0
 heals=0
 cd=0
 drank=false
 bag:number[]=[]
 mobs:Mob[]=[]
 log=''
 last=''
 effect=0
 hit=0
 target=-1
 burst=false
 motes:Flash[]=[]
 repeat=0
 held=''
 get here(){return this.rooms[this.room]}
 get power(){return 3+this.count(0)}
 get flare(){return 5+2*this.count(1)}
 get radius(){return 2+this.count(3)}
 get delay(){return Math.max(2,5-this.count(4))}
 get potion(){return 7+4*this.count(6)}
 count(k:number){return this.bag.filter(n=>n===k).length}
 start(seed=this.seed){
  Object.assign(this,new Game())
  this.seed=seed>>>0
  this.rooms=labyrinth(this.seed)
  this.visit(0)
 }
 visit(id:number){
  const r=this.rooms[id]
  this.room=id;this.floor=r.z;this.pos=this.from=ENTRY;this.facing=1
  this.mobs=r.mobs.map(m=>({...m,aim:[]}))
  this.phase=r.k===3?'cache':'play'
  this.local=this.age=this.effect=this.hit=this.cd=0
  this.drank=this.burst=false; this.motes=[]; this.ward=3*this.count(7)
  this.log=r.k===4?'斩灭蚀灯王，夺回晨火':r.k===0?'清敌后，选择一道灯门':r.k===2?'清场奖励  5 金':'清敌后走向右侧灯龛'
  this.last=''
  this.sound='jump'
 }
 heal(n:number){
  const inc=Math.min(n,this.max-this.hp)
  this.hp+=inc; this.heals+=inc
  return inc
 }
 choose(i:number){
  if(this.phase!=='cache'||i<0||i>2)return
  if(i===2&&this.coins<8){this.log='需要 8 金';return}
  const k=this.here.cards[i]
  if(i===2){this.coins-=8;this.spent+=8}
  this.bag.push(k)
  if(k===2){this.max+=5;this.heal(5)}
  this.heal(3); this.score+=50
  this.visit(this.here.doors[0].to)
  this.last='获得 '+relics[k][0]+'  ·  层间回复 3'
  this.sound='coin'
 }
 step(keys:string[],pressed:string[]):void{
  this.tick++; this.age++
  if(this.effect>0)this.effect--
  if(this.hit>0)this.hit--
  this.motes=this.motes.filter(f=>--f.n>0)
  const has=(s:string)=>pressed.includes(s)
  if(this.phase==='title'){
   if(has('ArrowRight')||has('KeyD'))this.seed=(this.seed+1)>>>0
   if(has('ArrowLeft')||has('KeyA'))this.seed=(this.seed-1)>>>0
   if(has('Enter'))this.start()
   return
  }
  if(this.phase==='win'||this.phase==='lose'){
   if(has('KeyR')){const seed=this.seed;Object.assign(this,new Game());this.seed=seed}
   return
  }
  if(this.phase==='cache'){
   for(let i=0;i<3;i++)if(has('Digit'+(i+1))){this.choose(i);return}
   return
  }
  const order=['Space','KeyQ','KeyF',...arrows,...wasd]
  let action=order.find(k=>has(k))
  if(!action){
   const key=order.slice(2).find(k=>keys.includes(k))||''
   if(!key||key!==this.held){this.held=key;this.repeat=0;return}
   this.repeat++
   if(this.repeat<17||(this.repeat-17)%9!==0)return
   action=key
  }else{this.held=action;this.repeat=0}
  this.act(action)
 }
 act(key:string){
  const r=this.here
  this.burst=false;this.target=-1;this.from=this.pos
  this.last=''
  if(key==='Space'){
   if(this.cd){this.last='灯爆还需 '+this.cd+' 回合';return}
   const targets=this.mobs.filter(m=>dist(m.pos,this.pos)<=this.radius)
   if(!targets.length){this.last='灯圈内没有目标';return}
   this.burst=true; this.cd=this.delay; this.sound='jump'
   for(const m of targets)this.strike(m,this.flare)
   this.last='灯爆  ·  命中 '+targets.length+' 个目标'
  }else if(key==='KeyQ'){
   if(this.drank||this.coins<5||this.hp===this.max){this.last=this.drank?'本室已饮药':this.coins<5?'饮药需要 5 金':'生命已满';return}
   this.drank=true;this.coins-=5;this.spent+=5
   this.last='饮药  ·  生命 +'+this.heal(this.potion)
   this.sound='coin'
  }else if(key!=='KeyF'){
   const i=Math.max(arrows.indexOf(key),wasd.indexOf(key))
   if(i<0)return
   const dest=this.pos+dirs[i]
   if(!around(this.pos).includes(dest)||r.rocks.includes(dest)){this.last='石壁挡路';return}
   if(i===0||i===3)this.facing=i===0?1:-1
   const enemy=this.mobs.find(m=>m.pos===dest)
   const gate=r.doors.find(d=>d.pos===dest)
   if(enemy){
    this.target=dest; this.strike(enemy,this.power)
    this.last='近击  ·  '+titles[enemy.k]+' −'+this.power
   }else if(gate){
    if(this.mobs.length){this.last='清场后灯门才会开启';return}
    const kind=this.rooms[gate.to].k
    if(kind===5&&this.coins<6){this.last='密井需要 6 金';return}
    if(kind===5){this.coins-=6;this.spent+=6;this.heal(8)}
    if(kind===1)this.heal(3)
    this.turn++;this.visit(gate.to);return
   }else{
    this.pos=dest
    if(r.coals.includes(dest))this.damage(2,'烫伤')
   }
  }else this.last='驻足一回合'
  this.turn++;this.local++;this.effect=10
  if(this.cd>0)this.cd--
  if(this.hp>0){
   if(r.k===4&&!this.mobs.some(m=>m.k===3)){
    this.phase='win';this.age=0;this.score+=500+this.hp*10+this.coins*5;this.sound='win';return
   }
   if(!this.mobs.length&&this.log!=='灯门已开'){
    this.log='灯门已开';this.score+=60
    if(r.k===2){this.coins+=5;this.last='金卫已破  ·  额外 +5 金'}
   }
   this.respond()
  }
  if(this.hp<=0){this.phase='lose';this.age=0;this.sound='hit'}
 }
 strike(m:Mob,value:number){
  m.hp-=value;this.sound='hit'
  this.motes.push({pos:m.pos,n:17,label:'−'+value,c:gold})
  if(m.hp<=0){
   this.mobs=this.mobs.filter(a=>a!==m)
   const drop=m.k===3?6:m.k===2?2:1
   this.kills++;this.coins+=drop;this.score+=25*drop
   this.heal(this.count(5));this.sound='coin'
   const f=this.motes[this.motes.length-1];f.label='+'+drop+' 金';f.c=gold
  }
 }
 damage(n:number,why:string){
  const soak=Math.min(this.ward,n)
  this.ward-=soak
  const loss=Math.min(this.hp,n-soak)
  this.hp-=loss;this.taken+=loss;this.hit=11
  this.last=why+(loss?'  ·  生命 −'+loss:'  ·  护盾吸收')
  this.sound='hit'
 }
 respond(){
  const block=this.here.rocks.concat(this.here.doors.map(g=>g.pos))
  const d=flood(this.pos,block)
  for(const m of this.mobs){
   m.from=m.pos
   if(!this.hp)break
   const gap=dist(this.pos,m.pos), angry=m.k===3&&m.hp<=23
   const free=(b:number)=>!block.includes(b)&&!this.mobs.some(v=>v.pos===b)&&b!==this.pos
   const chase=()=>{
    const next=around(m.pos).filter(free).sort((a,b)=>d[a]-d[b])[0]
    if(next!==undefined&&d[next]<d[m.pos])m.pos=next
   }
   if(m.aim.length){
    if(m.aim.includes(this.pos))this.damage(m.k===1?3:m.k===2?4:angry?6:5,titles[m.k])
    if(m.k===2)for(const b of m.aim){if(!free(b))break;m.pos=b}
    m.aim=[];m.cd=m.k===3&&angry?0:1
    continue
   }
   if(m.cd){m.cd--;if(m.k!==1&&gap>1)chase();continue}
   if(m.k===3){
    m.wind++
    const c=this.pos
    m.aim=cells.filter(b=>!block.includes(b)&&(
     m.wind%2===1?dist(c,b)<=1:dx(b)===dx(c)||dy(b)===dy(c)))
    // Leave the orthogonal neighbours out of the warning pattern.
    m.aim=m.aim.filter(b=>b===c||(m.wind%2===1?dy(b)===dy(c):dx(b)===dx(c)||dist(c,b)>1))
   }else if(m.k===1&&gap<=5){
    m.aim=[this.pos]
   }else if(m.k===2&&(dx(this.pos)===dx(m.pos)||dy(this.pos)===dy(m.pos))&&gap<=6){
    const dir=Math.sign(this.pos-m.pos)*(dx(this.pos)===dx(m.pos)?W:1)
    for(let t=m.pos+dir;t>=0&&t<N&&dist(t,t-dir)===1&&!block.includes(t);t+=dir)m.aim.push(t)
    if(!m.aim.includes(this.pos)){m.aim=[];chase()}
   }else if(gap===1){this.damage(2,titles[m.k]);m.cd=1}
   else chase()
  }
 }


 bot():string[]{
  if(this.phase==='title')return ['Enter']
  if(this.phase==='cache'){
   if(this.age<22)return []
   const value=(k:number)=>[this.power<5?11:7,10,7,this.radius<3?9:5,8,this.count(5)?6:12,4,8][k]
   const cards=this.here.cards
   const pick=[0,1,2].filter(i=>i<2||this.coins>=13).sort((a,b)=>value(cards[b])-value(cards[a]))[0]
   return ['Digit'+(pick+1)]
  }
  if(this.phase!=='play'||this.age<12||this.age%5)return []
  const r=this.here, me=this.pos, ms=this.mobs
  const risk=(b:number,dead:Mob[]=[])=>ms.filter(m=>!dead.includes(m)).reduce((t,m)=>t+
    (m.aim.includes(b)?(m.k===3?6:m.k===2?4:3):!m.aim.length&&!m.cd&&m.k===0&&dist(b,m.pos)===1?2:0),0)
  if(!this.drank&&this.coins>=5&&this.hp<=this.max-this.potion&&!risk(me))return ['KeyQ']
  const near=ms.filter(m=>dist(m.pos,me)<=this.radius)
  const dead=near.filter(m=>m.hp<=this.flare)
  const options:{key:string,cost:number}[]=[]
  if(!this.cd&&near.length){
   options.push({key:'Space',cost:-9-near.length*3+6*risk(me,dead)})
  }
  const gates=r.doors.map(g=>g.pos)
  const walls=r.rocks.concat(gates)
  const desired=this.hp>=this.max-4&&this.floor<5?2:this.hp<this.max-7&&this.coins>=11&&r.doors.some(g=>this.rooms[g.to].k===5)?5:1
  const gate=r.doors.find(g=>this.rooms[g.to].k===desired)||r.doors[0]
  const goals=ms.length?ms.map(m=>m.pos):[gate.pos]
  const distances=Array(N).fill(999),q=goals.slice()
  for(const goal of goals)distances[goal]=0
  for(let j=0;j<q.length;j++){
   const i=q[j],cost=distances[i]+(r.coals.includes(i)?4:1)
   for(const adj of around(i))if(!walls.includes(adj)&&distances[adj]>cost){
    distances[adj]=cost;q.push(adj)
   }
  }
  for(const b of around(me)){
   const key=arrows[dirs.indexOf(b-me)]
   if(r.rocks.includes(b))continue
   const m=ms.find(v=>v.pos===b)
   if(m){
    const kill=m.hp<=this.power
    options.push({key,cost:(kill?-8:-3)+risk(me,kill?[m]:[])*6+(m.k===3?-2:0)})
   }else if(!gates.includes(b)||(!ms.length&&b===gate.pos)){
    const proximity=distances[b]
    const hazard=r.coals.includes(b)?3:0
    options.push({key,cost:proximity+hazard+6*risk(b)+(this.from===b?.3:0)})
   }
  }
  if(this.local>=36&&this.local%11<5&&ms.length){
   if(near.length&&!this.cd)return ['Space']
   const greedy=flood(me,walls)
   const goal=goals.sort((a,b)=>greedy[a]-greedy[b])[0]
   const route=flood(goal,walls)
   const next=around(me).find(b=>route[b]<route[me])
   if(next!==undefined)return [arrows[dirs.indexOf(next-me)]]
  }
  return [options.sort((a,b)=>a.cost-b.cost)[0]?.key||'KeyF']
 }
 snapshot():any{
  let shot:string=this.phase
  if(this.phase==='play'){
   shot=this.floor===6?(this.mobs.some(m=>m.k===3&&m.aim.length)&&this.local>=2?'boss':''):this.burst&&this.effect>0?'flare':!this.mobs.length&&this.here.k===0?'fork':
    this.here.k===2?'elite':this.mobs.some(m=>m.aim.length)?'danger':this.floor===1&&this.room===0?'explore':''
  }
  return {phase:this.phase,seed:this.seed,floor:this.floor,room:this.room,turn:this.turn,hp:this.hp,max:this.max,
   score:this.score,coins:this.coins,kills:this.kills,pos:this.pos,cd:this.cd,ward:this.ward,
   foes:this.mobs.length,boss:this.mobs.find(m=>m.k===3)?.hp,bag:this.bag.slice(),shot}
 }
 draw(p:any):void{paint(this,p)}
}

// Drawing is a projection of the current state. No clocks, random draws or inputs here.
function paint(g:Game,p:any){
 const t=g.tick/60, sin=Math.sin, cos=Math.cos
 const R=(x:number,y:number,w:number,h:number,c:string,r=0)=>p.rect(x,y,w,h,c,r)
 const B=(x:number,y:number,r:number,c:string)=>p.circle(x,y,r,c)
 const E=(x:number,y:number,w:number,h:number,c:string)=>p.ellipse(x,y,w,h,c)
 const P=(v:number[],c:string)=>p.poly(v,c)
 const L=(x:number,y:number,u:number,v:number,c:string,w=2)=>p.line(x,y,u,v,c,w)
 const T=(s:string,x:number,y:number,n:number,c=cream,a='center',b=true)=>p.text(s,x,y,n,c,a,b)
 const diamond=(x:number,y:number,w:number,h:number,c:string)=>P([x,y-h,x+w,y,x,y+h,x-w,y],c)
 function glow(x:number,y:number,r:number,c:string){
  B(x,y,r,c+'0E');B(x,y,r*.72,c+'15');B(x,y,r*.43,c+'23')
 }
 function flame(x:number,y:number,s:number,c='#FF863F'){
  const v=sin(x+t*5)*.23
  P([x-8*s,y-5*s,x+v*s*8,y-s*(24+sin(t*5+x)*3),x+8*s,y-s*5,x,y+s*4],c)
  B(x,y-5*s,7.6*s,c);E(x,y-4*s,4*s,8*s,'#FFFAC1')
 }
 function pillar(x:number,y:number,s:number){
  const h=s*38
  R(x-6*s,y-h,s*12,h,'#B17056',s*2)
  R(x-6*s,y-h,8*s,h,'#F6BF77',s*2)
  E(x,y-h,6*s,2*s,cream)
  glow(x,y-h,40*s,'#FF9D36');flame(x,y-h,0.74*s)
 }
 function lantern(x:number,y:number,s:number){
  glow(x,y,s*48,'#FF892F')
  R(x-12*s,y-15*s,24*s,30*s,'#6F3931',3*s)
  R(x-9*s,y-13*s,18*s,26*s,'#FFAE40',3*s)
  E(x,y,5*s,12*s,'#FFF4A6')
  P([x-16*s,y-14*s,x,y-25*s,x+16*s,y-14*s],gold)
  R(x-14*s,y+12*s,28*s,4*s,'#DF8052')
  diamond(x,y+20*s,4*s,6*s,gold)
 }
 function hero(x:number,y:number,s:number,face=1){
  const a=(u:number)=>x+u*s*face,b=(v:number)=>y+v*s
  const shape=(xy:number[],c:string)=>P(xy.map((v,i)=>i%2?b(v):a(v)),c)
  const wave=sin(t*3)*3
  E(x,y+2*s,24*s,6*s,'#080D21B0')
  // Long trailing scarf and a two-tone rain cape.
  shape([-9,-31,-28,-33+wave,-49,-25+wave,-36,-26,-42,-19+wave,-21,-25,-7,-23],'#EA6046')
  shape([-7,-31,-27,-30+wave,-39,-26+wave,-26,-35+wave],gold)
  E(a(-9),b(-4),5*s,6*s,'#221932');E(a(10),b(-4),5*s,6*s,'#221932')
  shape([-9,-34,-23,-7,-9,-9,-4,-5,19,-8,10,-34],'#184457')
  shape([-6,-34,-16,-11,-8,-14,-5,-9,15,-11,7,-31],'#32AFAD')
  shape([4,-30,6,-12,16,-10,9,-28],mint)
  L(a(-17),b(-10),a(-4),b(-7),gold,s*2)
  shape([-19,-33,-17,-50,-11,-58,6,-67,4,-60,16,-54,21,-40,16,-29,0,-24],'#943C40')
  shape([-18,-35,-16,-48,-9,-56,5,-67,3,-59,15,-54,20,-39,14,-30,1,-29],'#EE7144')
  shape([-16,-46,-9,-57,5,-67,3,-59,12,-55,3,-54],'#FFB851')
  E(a(4),b(-41),15*s,13*s,'#FFBC5E')
  E(a(5),b(-40),13*s,11*s,'#181729')
  for(const i of [1,11])E(a(i),b(-40),1.65*s,3.6*s,'#FFF6BB')
  shape([-16,-31,-1,-27,15,-31,12,-24,-4,-21,-14,-24],'#FFAF40')
  diamond(a(-3),b(-24),3.3*s,4*s,cream)
  L(a(13),b(-22),a(27),b(-28),night,s*4)
  B(a(19),b(-25),3.3*s,gold)
  lantern(a(27),b(-18+sin(t*4)*1.4),.45*s)
  flame(a(-1),b(-61),.54*s)
 }
 const hues=['#34626B','#236875','#783F54','#4F4679','#674060','#7D413E']
 const tint=hues[g.floor-1]
 function cavern(full:boolean){
  R(0,0,1280,720,'#0B1123')
  for(let i=0;i<9;i++)E(874,300,910-i*88,680-i*62,tint+'26')
  for(let i=0;i<6;i++){
   const x=404+i*164
   P([x,0,x+24+i*9,0,x-245,650,x-361,650],'#9AFDDE0B')
  }
  for(let layer=0;layer<3;layer++){
   const v:number[]=[0,720]
   for(let i=0;i<=25;i++){
    const h=362+layer*83+53*sin(3*i+layer)+45*cos(i*38+layer)
    v.push(i*53,h,i*53+20,h-35-100*Math.abs(sin(7*i)))
   }
   P([...v,1340,720],['#21394B','#192941','#0D172F'][layer])
  }
  for(let i=0;i<23;i++){
   const x=i*60-20,h=35+83*Math.abs(sin(i*27))+(full?24:0)
   P([x-26,0,x+13,h,x+60,0],i%2?'#142637':'#152136')
  }
  if(full){
   for(let i=0;i<28;i++){
    const x=16+((i*259)%1270),y=350+100*sin(i*11)+i*5
    R(x-4,y,8,630-y,'#101E31')
    E(x,y,2,6,i%3?gold:mint)
   }
   for(const [x,h,s] of [[70,176,1],[634,124,.8],[1128,172,1.25],[1224,293,.76],[720,232,.48]]){
    L(x,0,x,h,'#0B1220',4)
    for(let j=18;j<h-10;j+=32)diamond(x,j,4,8,'#986949')
    lantern(x,h,s)
   }
   for(let i=0;i<45;i++){
    const x=(i*311+sin(t+i)*6)%1279,y=700-((86*i+t*11)%688)
    diamond(x,y,i%3+1,i%3+2,i%4?'#FBC883A8':'#80FFE9')
   }
  }
 }
 function plate(x:number,y:number,w:number,h:number,edge:string,fill:string){
  R(x,y,w,h,edge,12);R(x+2,y+2,w-4,h-4,fill,11)
  for(const i of [x+12,x+w-12])for(const j of [y+12,y+h-12])diamond(i,j,3,4,edge)
 }
 function sigil(x:number,y:number,r:number,c:string){
  B(x,y,r,c+'4A');B(x,y,r-3,'#173044')
  B(x,y,r-12,c+'4E');B(x,y,r-14,'#143045')
  for(let j=0;j<24;j++){
   const u=cos(j*Math.PI/12),v=sin(j*Math.PI/12)
   diamond(x+u*(r-7),y+v*(r-7),j%3?2:5,j%3?3:8,c)
  }
 }
 if(g.phase==='title'||g.phase==='win'||g.phase==='lose'){
  const title=g.phase==='title',win=g.phase==='win',theme=g.phase==='lose'?coral:win?gold:mint
  cavern(true)
  const x=903
  glow(x,325,330,theme)
  sigil(x,327,196,theme)
  for(let i=0;i<12;i++){
   const u=cos(i*.5236+t*.07),v=sin(i*.5236+t*.07)
   diamond(x+u*217,327+v*217,4,8,gold)
  }
  P([536,720,595,634,669,622,705,539,827,524,1003,530,1119,547,1162,610,1280,587,1280,720],'#0A1021')
  P([650,569,756,517,1037,518,1159,565,1015,590,781,584],'#3B4954')
  P([660,570,787,576,1035,576,1151,564,1029,608,757,606],'#253041')
  for(let i=0;i<7;i++){
   const u=697+69*i
   P([u,589,u+28,599,u+16,688-(i%3)*23,u-13,615],'#182236')
  }
  E(x,543,148,29,'#FCAF4933')
  hero(x-16,548,4.55,1)
  for(const [u,v,s] of [[710,563,1.3],[737,565,.72],[1130,569,1.7],[1106,570,.85],[1175,637,2.4],[1228,652,1.3],[640,658,1.2],[58,687,1.55],[84,689,.85]])pillar(u,v,s)
  R(0,0,596,720,'#080F219E')
  for(let i=0;i<8;i++)R(596+i*12,0,12,720,'#080F21'+(150-i*19).toString(16).padStart(2,'0'))
  const cx=334
  for(const i of [-1,1])L(cx+107*i,132,cx+205*i,132,'#A9764C')
  T('W I C K V A U L T',cx,131,20,gold)
  T(title?'薄暮灯窟':win?'长夜初明':'灯火熄灭',cx,234,86,cream)
  diamond(cx,312,7,10,theme)
  for(const i of [-1,1])L(cx+i*18,312,cx+i*126,312,theme+'77',1)
  if(title){
   T('穿过六层石窟，夺回最后一盏晨火',cx,365,22)
   T('步步回合   /   走向敌人攻击   /   空格引爆灯火',cx,414,17,faint)
   T('‹     A     选种     '+g.seed+'     D     ›',cx,607,18,mint)
  }else{
   T(win?'蚀灯王落幕，万盏灯随你醒来。':'倒在'+names[g.floor-1]+'  ·  '+g.last,cx,354,20,theme)
   T('第 '+g.floor+' 层     '+g.turn+' 回合     击倒 '+g.kills+'     余金 '+g.coins,cx,401,18,faint)
   T('总分   '+g.score,cx,450,29,gold)
   T('种子  '+g.seed+'     /     可重走同一条路',cx,611,17,faint)
  }
  R(149,501,370,70,'#6D372C',13);R(149,496,370,69,gold,13)
  diamond(184,530,6,9,'#9B532E');diamond(484,530,6,9,'#9B532E')
  T(title?'ENTER    点灯出发':'R    返回标题',cx,530,24,'#352136')
  return
 }
 if(g.phase==='cache'){
  cavern(true)
  R(0,0,1280,720,'#090D22A8')
  T('第 '+g.floor+' 层    /    灯龛',640,64,19,mint)
  T('留下一件灯遗物',640,123,43)
  T('按数字键选择   ·   进入下层回复 3 点生命   ·   持有 '+g.coins+' 金',640,175,18,gold)
  for(let i=0;i<3;i++){
   const k=g.here.cards[i],x=263+377*i,c=[mint,'#C7A5FF',gold][i]
   plate(x-169,221,338,390,c,'#111C32')
   R(x-157,234,314,364,c+'09',7)
   sigil(x,339,78,c); glow(x,339,72,c)
   icon(x,339,k,c)
   T(relics[k][0],x,458,29,c)
   T(relics[k][1],x,498,19)
   T(relics[k][2],x,530,16,faint)
   R(x-110,552,220,38,i===2&&g.coins<8?'#52465C':c,7)
   T('[ '+(i+1)+' ]   '+(i===2?'花费 8 金':'免费取用'),x,571,18,i===2&&g.coins<8?cream:night)
  }
  T(g.log==='需要 8 金'?g.log:'遗物效果本局叠加   /   未选中的将沉入黑暗',640,664,18,g.log==='需要 8 金'?coral:faint)
  return
 }
 function icon(x:number,y:number,k:number,c:string){
  if(k===0){
   for(const i of [-1,1]){
    B(x+17*i,y+24,13,c);B(x+17*i,y+24,7,night)
    P([x+14*i,y+22,x-30*i,y-43,x-6*i,y-22],c)
   }
   B(x,y,5,cream)
  }else if(k===2||k===3){
   diamond(x,y,36,46,c);diamond(x,y,29,38,night)
   if(k===2){R(x-6,y-20,12,40,c);R(x-18,y-6,36,12,c)}
   else{B(x,y,19,c);B(x,y,14,night);diamond(x,y,7,12,cream)}
  }else if(k===1||k===6){
   R(x-11,y-33,22,32,c);B(x,y+9,30,c);B(x,y+9,25,night)
   E(x,y+16,19,13,c);R(x-16,y-40,32,10,gold,3);B(x-10,y,5,cream)
   if(k===1)flame(x,y+16,1)
  }else if(k===5){
   B(x,y-34,10,gold);B(x,y+25,12,gold)
   B(x,y-7,24,c);P([x-23,y-10,x+23,y-10,x+34,y+22,x-34,y+22],c)
   diamond(x,y,6,12,night)
  }else{
   for(const i of k===4?[-16,16]:[0])pillar(x+i,y+38,1.22)
   if(k===7)P([x-32,y-8,x,y+3,x+32,y-8,x+23,y+25,x,y+43,x-23,y+25],c)
  }
 }


 // Lantern-lit flagstones, recessed columns and a separate field journal.
 const r=g.here,open=g.mobs.length===0
 const X=(i:number)=>84+78*dx(i),Y=(i:number)=>170+66*dy(i)
 const warned=new Set<number>()
 g.mobs.forEach(m=>m.aim.forEach(a=>warned.add(a)))
 const accents=[mint,'#91DCFF','#FFA87D','#C9ACFF','#FF9AA5',gold]
 const accent=accents[g.floor-1]
 R(0,0,1280,720,'#090F20')
 for(let i=0;i<16;i++){
  const x=i*61
  P([x-14,70,x+18,224+sin(i*7)*63,x+64,70],i%2?'#122336':'#172840')
  P([x-23,646,x+20,508+sin(i*11)*52,x+61,646],i%2?'#15243C':'#1B3146')
 }
 R(30,119,887,504,'#202E44',16);R(35,124,877,490,'#445064',12)
 R(40,131,867,477,'#0E1628',9)
 const palette=[['#38465A','#354053','#41495A'],['#294A5C','#2E5260','#345566'],['#554052','#5B4658','#584254'],['#403F62','#474469','#484761'],['#523954','#47394F','#4F415C'],['#55374B','#493647','#5B4050']][g.floor-1]
 for(const i of cells){
  const x=X(i),y=Y(i),v=(i*71+g.room*23+dx(i)*dy(i)*13)%89
  const danger=warned.has(i),lit=!g.cd&&dist(g.pos,i)<=g.radius&&!open
  R(x-38,y-32,76,62,danger?'#A6394C':lit?'#615048':palette[v%3],6)
  if(!r.rocks.includes(i)){
   if(danger){
    R(x-34,y-28,68,54,'#722635',5)
    P([x-13,y+23,x,y+11,x+13,y+23,x,y+18],coral)
   }else if(lit){
    L(x-29,y-28,x+29,y-28,'#E7A356',2)
    diamond(x,y+20,3,4,gold)
   }else if(v%3===0) L(x-28,y-28,x+10+v%16,y-28,'#B0C2D73E',2)
   else if(v%6===1)diamond(x+15,y-13,3,4,'#93B2CF44')
   if(r.coals.includes(i)){
    E(x,y+3,28,19,'#25182A')
    P([x-25,y+5,x-9,y-8,x-4,y+9,x+10,y-14,x+20,y,x+3,y+16,x-16,y+12],'#E45038')
    flame(x,y+8,.85)
   }
  }else{
   E(x,y+13,36,16,'#141928')
   P([x-29,y-17,x+29,y-19,x+28,y+12,x+15,y+22,x-20,y+19,x-30,y+9],'#172438')
   P([x-22,y-25,x+15,y-28,x+30,y-16,x+21,y-6,x-16,y-3,x-30,y-11],'#536077')
   L(x-16,y-4,x+19,y-7,'#78849A',2)
   if(i%3===1){diamond(x-7,y-17,5,13,accent);diamond(x+5,y-16,4,8,'#58ABAA')}
  }
 }
 for(const door of r.doors){
  const x=X(door.pos),y=Y(door.pos),k=g.rooms[door.to].k
  const c=k===1?mint:k===5?'#C9ACFF':gold
  if(open)glow(x,y,62,c)
  B(x,y-7,22,c);R(x-22,y-8,44,28,c)
  B(x,y-7,17,night);R(x-17,y-7,34,27,night)
  if(open){
   E(x,y+20,30,5,c)
   P([x-7,y-12,x+9,y,x-7,y+12,x-1,y],c)
  }else{
   R(x-9,y-4,18,14,c,2)
   B(x,y-7,7,c);B(x,y-7,4,night)
   R(x-2,y,4,6,night)
  }
 }
 for(const x of [30,917]){
  for(const y of [149,348,580]){
   R(x-11,y-26,22,54,'#26354A',4)
   lantern(x,y,1)
  }
 }
 function foe(m:Mob,x:number,y:number){
  E(x,y+12,23,8,'#070D22B9')
  const v=sin(m.id*2+t*3)*2
  if(m.k===0){
   for(const a of [-1,1]){
    P([x+a*5,y-16,x+a*19,y-27+v,x+a*17,y+2],coral)
    E(x+a*12,y+10,6,5,'#A73B52')
   }
   E(x,y-3,20,16,'#DC5661');E(x,y,16,11,'#391831')
   for(const a of [-1,1]){
    L(x+5*a,y-2,x+11*a,y-5,'#FFD479',3)
    P([x+a*6,y+5,x+a*11,y+5,x+a*9,y+13],cream)
   }
  }else if(m.k===1){
   for(const a of [-1,1]){
    P([x+11*a,y-11,x+33*a,y-24+v*2,x+26*a,y-2,x+16*a,y+6],'#AF82D5')
    L(x+19*a,y-8,x+27*a,y-15+v*2,'#F0C8FF')
   }
   diamond(x,y-3+v,19,24,'#E29AFF')
   B(x,y-4+v,14,'#482357');E(x,y-4+v,8,10,cream);E(x,y-4+v,4,8,'#A23073')
  }else if(m.k===2){
   E(x,y,22,18,'#672E42')
   for(const a of [-1,1]){
    P([x+a*11,y+3,x+a*28,y-6,x+a*27,y-23,x+a*18,y-12,x+a*6,y-11],gold)
    E(x+a*12,y+11,7,6,'#AC4649')
   }
   P([x-18,y-11,x,y-23,x+18,y-11,x+13,y+7,x,y+16,x-13,y+7],'#DC6642')
   L(x-12,y-1,x+12,y-1,'#381938',6);diamond(x,y,5,10,'#FFF59E')
  }else{
   const c=m.hp<=23?'#FF725A':'#C19AFF'
   glow(x,y,66,c)
   for(const a of [-1,1]){
    P([x+12*a,y-30,x+48*a,y-49+v,x+38*a,y-18,x+47*a,y+7,x+16*a,y+18],c)
    P([x+12*a,y-25,x+42*a,y-42+v,x+31*a,y-18,x+37*a,y+3,x+13*a,y+13],'#472343')
    diamond(x+a*34,y+5+v,9,15,gold)
   }
   P([x-18,y-26,x+18,y-26,x+31,y+19,x,y+29,x-31,y+19],night)
   P([x-24,y-24,x-29,y-51,x-11,y-39,x,y-60,x+11,y-39,x+29,y-51,x+24,y-24],gold)
   E(x,y-18,24,18,'#542440');diamond(x,y-17,16,10,c)
   E(x,y-17,5,9,night);diamond(x,y+6,7,11,coral)
  }
  if(m.k!==3){
   R(x-21,y+19,42,6,night,2);R(x-20,y+20,40*m.hp/m.max,4,m.aim.length?gold:coral,1)
   if(m.aim.length)T('!',x+26,y-22,21,gold)
  }
 }
 const ratio=Math.max(0,(g.effect-5)/5)
 const px=X(g.pos),py=Y(g.pos)
 if(g.burst&&g.effect){
  const w=32+(1-g.effect/11)*g.radius*62
  glow(px,py,w+36,gold)
  for(let j=0;j<12;j++){
   const u=cos(j*.5236+t),v=sin(j*.5236+t)
   L(px+u*w*.65,py+v*w*.58,px+u*w,py+v*w*.9,j%2?gold:cream,3)
  }
 }
 if(g.target>=0&&g.effect){
  const x=X(g.target),y=Y(g.target)
  P([x-30,y+23,x+13,y-15,x+31,y-25,x+18,y-6],cream)
 }
 for(const m of g.mobs){
  const a=dist(m.from,m.pos)===1?ratio:0
  foe(m,X(m.pos)+(X(m.from)-X(m.pos))*a,Y(m.pos)+(Y(m.from)-Y(m.pos))*a)
 }
 const x=px+(X(g.from)-px)*ratio*.82,y=py+(Y(g.from)-py)*ratio*.82
 if(warned.has(g.pos)){
  E(px,py+14,34,12,'#FE526F');E(px,py+14,28,8,'#74192E')
 }
 glow(x,y,103,'#FFA132')
 hero(x,y+18-6*sin(Math.PI*ratio),.82,g.facing)
 for(const f of g.motes.slice(-4))T(f.label,X(f.pos),Y(f.pos)-22-(17-f.n)*1.3,17,f.c)
 R(0,0,1280,87,'#10182B')
 L(0,86,1280,86,'#3B485C')
 lantern(49,43,1.01)
 T('薄暮灯窟',87,35,26,cream,'left')
 T('W I C K V A U L T',88,62,12,gold,'left')
 L(244,24,244,64,'#435068',2)
 T(minus(g.floor)+'   '+names[g.floor-1],277,43,24,accent,'left')
 T(roomNames[r.k],517,43,19,cream)
 for(let i=1;i<=6;i++){
  const x=608+43*i
  if(i>1)L(x-40,43,x,43,i<=g.floor?accent:'#465068',2)
  diamond(x,43,9,11,i<=g.floor?accent:'#465068')
  if(i===g.floor)diamond(x,43,4,5,night)
 }
 T('回合   '+g.turn,956,43,20,cream,'left')
 T('分数   '+g.score,1233,43,20,gold,'right')
 T(g.mobs.some(m=>m.aim.length)?'红色警戒格将在下一步受击':open?'走上右侧亮门，继续前进':'金边为灯爆范围  ·  绕开炭火',477,109,16,g.mobs.some(m=>m.aim.length)?coral:faint)
 plate(948,106,306,504,'#37485C','#141F33')
 T('提灯人',972,140,21,cream,'left')
 T('护盾 '+g.ward,1227,140,17,mint,'right')
 R(972,169,256,22,'#452639',6)
 if(g.hp)R(972,169,256*g.hp/g.max,22,g.hit?cream:'#DD5862',5)
 T(g.hp+'  /  '+g.max,1100,180,16,g.hit?night:'#FFF7E3')
 T('近击 '+g.power+'     灯爆 '+g.flare+'     半径 '+g.radius,972,218,17,faint,'left')
 L(972,244,1228,244,'#33455D')
 T('灯爆',972,273,19,cream,'left')
 T(g.cd?g.cd+' 回合后':'已就绪',1227,273,18,g.cd?faint:gold,'right')
 for(let i=0;i<g.delay;i++){
  const w=256/g.delay
  R(972+w*i,293,w-4,6,i<g.delay-g.cd?gold:'#3A425B',2)
 }
 T('金币  '+g.coins,972,326,18,gold,'left')
 T(g.drank?'本室已饮药':'5 金回 '+g.potion,1227,326,16,g.drank?faint:mint,'right')
 L(972,352,1228,352,'#33455D')
 const king=g.mobs.find(m=>m.k===3)
 if(king){
  T('蚀灯王  '+(king.hp<=23?'狂怒':'守夜'),972,387,20,coral,'left')
  T(king.hp+' / 46',1227,387,16,cream,'right')
  R(972,413,256,9,'#503147',3);R(972,413,256*king.hp/46,9,coral,3)
  T(king.aim.length?'避开红格，再反击':'下一式将锁定你的位置',972,455,17,gold,'left')
  T('击败王即可夺回晨火',972,486,16,faint,'left')
 }else if(open||!g.local&&r.k===0&&g.floor>1){
  T(open?'灯门已开':'清场后选门',972,382,20,mint,'left')
  for(const gate of r.doors){
   const kind=g.rooms[gate.to].k
   const label=kind===3?'灯龛   ·   选取遗物':kind===1?'泉卫   ·   进门回 3':kind===2?'金卫   ·   强敌，奖 5 金':'密井   ·   6 金回 8'
   T((dy(gate.pos)===1?'上':dy(gate.pos)===5?'下':'中')+'   '+label,972,419+(dy(gate.pos)-1)*9,16,kind===1?mint:kind===5?'#C9ACFF':gold,'left')
  }
 }else{
  T('敌情   /   '+g.mobs.length,972,382,20,cream,'left')
  const info=['贴身撕咬 2','锁定脚下 3','直线冲撞 4']
  for(let i=0;i<3;i++){
   const group=g.mobs.filter(m=>m.k===i)
   T(titles[i]+' × '+group.length+'     '+info[i],972,417+i*33,17,group.length?[coral,'#DEAAFF',gold][i]:'#717F98','left')
  }
 }
 L(972,512,1228,512,'#33455D')
 T(g.bag.length?'遗物  × '+g.bag.length:'本层目标',972,539,16,faint,'left')
 T(g.bag.length?g.bag.slice(-3).map(k=>relics[k][0]).join('  '):'清敌 → 选门 → 取遗物',972,570,16,cream,'left')
 T(g.last||g.log,640,636,19,g.hit?coral:gold)
 R(0,663,1280,57,'#131D30')
 for(const [i,s] of ['WASD / 方向键    移动 · 撞敌近击','SPACE    灯爆','Q    饮药','F    等待','种子   '+g.seed].entries()){
  T(s,[42,454,682,855,1047][i],691,17,i===4?faint:cream,'left')
 }
}

