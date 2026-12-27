import { _decorator, Component, Node, Graphics, Color, Label, UITransform } from 'cc';
import { Game } from './Game';

class Painter {
    private g: Graphics;
    private labels: Label[] = [];
    private index = 0;
    private colors = new Map<string, Color>();
    private parent: Node;
    constructor(root:Node) {
        this.parent=root;
        this.g=this.child('Scenery').addComponent(Graphics);
    }
    private child(name:string) {
        const n=new Node(name);
        this.parent.addChild(n);
        n.layer=this.parent.layer;
        n.addComponent(UITransform);
        return n;
    }
    private ink(s:string) {
        let c=this.colors.get(s);
        if(!c){
            c=new Color().fromHEX(s);
            if(this.colors.size>1024) this.colors.clear();
            this.colors.set(s,c);
        }
        return c;
    }
    begin(){this.g.clear();this.index=0;}
    end(){for(let i=this.index;i<this.labels.length;i++)this.labels[i].node.active=false;}
    rect(x:number,y:number,w:number,h:number,c:string,r=0){
        if(!w||!h)return;
        if(w<0){w=-w;x-=w;}
        if(h<0){h=-h;y-=h;}
        const g=this.g;g.fillColor=this.ink(c);
        if(r>0)g.roundRect(x-640,360-y-h,w,h,Math.min(r,w/2,h/2));
        else g.rect(x-640,360-y-h,w,h);
        g.fill();
    }
    ellipse(x:number,y:number,a:number,b:number,c:string){
        if(a<=0||b<=0)return;
        const g=this.g;g.fillColor=this.ink(c);g.ellipse(x-640,360-y,a,b);g.fill();
    }
    circle(x:number,y:number,r:number,c:string){this.ellipse(x,y,r,r,c);}
    poly(v:number[],c:string){
        if(v.length<6)return;
        const g=this.g;g.fillColor=this.ink(c);g.moveTo(v[0]-640,360-v[1]);
        for(let j=2;j<v.length;j+=2)g.lineTo(v[j]-640,360-v[j+1]);
        g.close();g.fill();
    }
    line(x:number,y:number,u:number,v:number,c:string,w=2){
        if(w<=0)return;
        const g=this.g;g.strokeColor=this.ink(c);g.lineWidth=w;
        g.moveTo(x-640,360-y);g.lineTo(u-640,360-v);g.stroke();
    }
    text(s:any,x:number,y:number,size:number,c:string,align='center',bold=true){
        let l=this.labels[this.index++];
        if(!l){
            l=this.child('Lettering').addComponent(Label);
            l.fontFamily='Microsoft YaHei';
            l.enableWrapText=false;
            this.labels.push(l);
        }
        l.node.active=true;
        l.node.getComponent(UITransform)!.setAnchorPoint(align==='left'?0:align==='right'?1:.5,.5);
        l.node.setPosition(x-640,360-y);
        l.fontSize=Math.round(size);l.lineHeight=Math.ceil(size*1.22);
        l.isBold=bold;l.string=String(s);l.color=this.ink(c);
    }
}

@_decorator.ccclass('Boot')
export class Boot extends Component {
    private game=new Game();
    private layer2D:Painter;
    private held=new Set<string>();
    private taps=new Set<string>();
    private previous:string[]=[];
    private timeBank=0;
    private audioCtx:any;
    private frozen=false;
    private dirty=true;
    private frames=0;
    private steps=0;

    private keyDown=(ev:KeyboardEvent)=>{
        if(ev.altKey||ev.ctrlKey||ev.metaKey)return;
        if(/^(Arrow|Space|Enter)/.test(ev.code))ev.preventDefault();
        if(ev.repeat)return;
        if(!this.audioCtx && window.AudioContext)this.audioCtx=new AudioContext();
        if(this.audioCtx?.state==='suspended')this.audioCtx.resume();
        this.held.add(ev.code);this.taps.add(ev.code);
    };
    private keyUp=(ev:KeyboardEvent)=>{this.held.delete(ev.code);};
    private blur=()=>{this.held.clear();this.taps.clear();};
    start(){
        this.layer2D=new Painter(this.node);
        window.addEventListener('keydown',this.keyDown);
        window.addEventListener('keyup',this.keyUp);
        window.addEventListener('blur',this.blur);
        // Replay is opt-in and can only submit regular game inputs.
        if(new URLSearchParams(window.location.search).has('proof')){
            this.frozen=true;
            (window as any).__proof={
                state:()=>({...this.game.snapshot(),renderCount:this.frames,stepCount:this.steps}),
                live:(on:boolean)=>{this.frozen=!on;this.timeBank=0;},
                advance:(count:number,mode:string,seen:string[]=[],keys:string[]=[])=>{
                    if(!this.frozen)throw Error('pause live input before replay');
                    for(let i=0;i<count;i++){
                        const k=mode==='bot'?this.game.bot():mode==='keys'?Array.from(this.held):keys;
                        this.tick(k,mode==='keys'?Array.from(this.taps):k.filter(x=>!this.previous.includes(x)));
                        this.taps.clear();
                        const s=this.game.snapshot();
                        if(mode==='bot'&&s.shot&&!seen.includes(s.shot))break;
                        if(s.phase==='lose'||s.phase==='win')break;
                    }
                    this.dirty=true;
                    return (window as any).__proof.state();
                }
            };
        }
    }
    onDestroy(){
        window.removeEventListener('keydown',this.keyDown);
        window.removeEventListener('keyup',this.keyUp);
        window.removeEventListener('blur',this.blur);
        this.audioCtx?.close();
        delete (window as any).__proof;
    }
    private ping(kind:string){
        const a=this.audioCtx;if(!a||a.state!=='running')return;
        const notes=kind==='hit'?[123,61]:kind==='jump'?[294,440]:kind==='win'?[392,494,587,784]:[660,988];
        notes.forEach((hz,i)=>{
            const o=a.createOscillator(),gain=a.createGain(),t=a.currentTime+i*.061;
            o.type=kind==='hit'?'sawtooth':'triangle';o.frequency.value=hz;
            o.connect(gain);gain.connect(a.destination);
            gain.gain.setValueAtTime(.037,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.17);
            o.start(t);o.stop(t+.18);
        });
    }
    private tick(keys:string[],pressed:string[]){
        this.game.step(keys,pressed);
        this.previous=keys.slice();this.steps++;
        const g=this.game as any;
        if(g.sound){if(!this.frozen)this.ping(g.sound);g.sound='';}
        this.dirty=true;
    }
    update(dt:number){
        if(!this.frozen){
            this.timeBank+=Math.min(dt,.1);
            while(this.timeBank>=1/60){
                this.tick(Array.from(new Set([...this.held,...this.taps])),Array.from(this.taps));
                this.taps.clear();this.timeBank-=1/60;
            }
        }
        if(this.dirty){
            this.layer2D.begin();this.game.draw(this.layer2D);this.layer2D.end();
            this.dirty=false;this.frames++;
        }
    }
}


