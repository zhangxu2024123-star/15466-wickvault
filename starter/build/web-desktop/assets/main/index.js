System.register("chunks:///_virtual/Boot.ts",["./rollupPluginModLoBabelHelpers.js","cc"],(function(o){var e,r,t,n,i,a,l,s;return{setters:[function(o){e=o.inheritsLoose},function(o){r=o.cclegacy,t=o._decorator,n=o.Node,i=o.Graphics,a=o.Color,l=o.Label,s=o.Component}],execute:function(){var c;r._RF.push({},"823e9lEr1pbSZai6PxrxRvv","Boot",void 0);o("Boot",t.ccclass("Boot")(c=function(o){function r(){return o.apply(this,arguments)||this}return e(r,o),r.prototype.start=function(){var o=new n("Workshop");this.node.addChild(o),o.layer=this.node.layer;var e=o.addComponent(i);e.fillColor=new a(14,31,52),e.rect(-640,-360,1280,720),e.fill();var r=new n("Brief");this.node.addChild(r),r.layer=o.layer;var t=r.addComponent(l);t.string="WORKSHOP  /  15466     +     TODO   BUILD THE GAME",t.fontSize=32,console.log("Workshop ready")},r}(s))||c);r._RF.pop()}}}));

System.register("chunks:///_virtual/main",["./Boot.ts"],(function(){return{setters:[null],execute:function(){}}}));

(function(r) {
  r('virtual:///prerequisite-imports/main', 'chunks:///_virtual/main'); 
})(function(mid, cid) {
    System.register(mid, [cid], function (_export, _context) {
    return {
        setters: [function(_m) {
            var _exportObj = {};

            for (var _key in _m) {
              if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _m[_key];
            }
      
            _export(_exportObj);
        }],
        execute: function () { }
    };
    });
});