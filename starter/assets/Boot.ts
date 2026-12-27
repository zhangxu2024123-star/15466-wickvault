import { _decorator, Component, Graphics, Label, Node, Color } from 'cc';
@_decorator.ccclass('Boot')
export class Boot extends Component {
 start(){
  const n=new Node('Workshop'); this.node.addChild(n); n.layer=this.node.layer;
  const g=n.addComponent(Graphics);g.fillColor=new Color(14,31,52);g.rect(-640,-360,1280,720);g.fill();
  const t=new Node('Brief');this.node.addChild(t);t.layer=n.layer;
  const l=t.addComponent(Label); l.string='WORKSHOP  /  15466     +     TODO   BUILD THE GAME'; l.fontSize=32;
  console.log('Workshop ready');
 }
}
