"use strict";
// WATER IN THE BUILDER: lakes and rivers are painted with a brush. Its width, how deep it digs and how wide the shore is can
// be set. Dams and bridges are drawn like roads (interface/roads.js); this tool also leads to them

// how deep it may be against its width, so that the banks do not fall in
const WSTEEP=.36,WTOOLS=['Lake','River','Fill in'],WDEEP=[['Shallow',.9],['Medium',2.2],['Deep',4.5]],WSHORE=[['Gravel',2],['Earth',1],['Grass',0]];
TOOLS.push('Water');
{const A=App.prototype,{ui,hint,begin,brush,startBrush,commit,cancel,setTool,hit,key,open}=A;
  // what the brush is set to
  A.wb=null;A.wbr=function(){return this.wb||(this.wb={m:0,w:[36,18,24],dp:[2.2,2.6],sh:4,p:0})};
  A.wR=function(){const b=this.wbr();return b.w[b.m]/2};
  A.setTool=function(i){if(i!==6)this.w.ws=null;return setTool.call(this,i)};
  A.ui=function(){ui.call(this);const T=$('tabs');T.classList.toggle('t7',TOOLS.length>6);
    // the tab stands between Paint and Roads
    const w=[...T.children].find(b=>b.textContent==='Water'),r=[...T.children].find(b=>b.textContent==='Roads');if(w&&r)T.insertBefore(w,r);if(this.tool!==6)return;const b=this.wbr(),river=b.m===1,k=[el('div',{cls:'scroll'},...WTOOLS.map((n,i)=>btn(n,()=>{b.m=i;this.ui();this.busy=2},{cls:'chip','aria-pressed':String(i===b.m)})),btn('Dam',()=>this.goSpan(3),{cls:'chip'}),btn('Bridge',()=>this.goSpan(2),{cls:'chip'})),
      el('div',{cls:'row'},this.range('Width',4,b.m===1?70:140,b.w[b.m],v=>b.w[b.m]=v,' m'),null),b.m<2?this.deepRow(b):null].filter(Boolean);
    if(b.m<2)k.push(el('div',{cls:'row'},this.range('Shore',0,24,b.sh,v=>b.sh=v,' m'),el('div',{cls:'grow wide'},segs(WSHORE.map(d=>d[0]),b.p,i=>{b.p=i;this.ui()}))));
    $('tray').replaceChildren(...k)};
  // how deep: from a brook you walk through to water for boats
  A.deepRow=function(b){const say=v=>{const m=b.w[b.m]*WSTEEP;return v.toFixed(1)+' m'},hint=v=>{const m=b.w[b.m]*WSTEEP,d=Math.min(v,m);return(d<.55?'You can walk through.':d<1.3?'Up to your chest, vehicles get through slowly.':'You have to swim, soldiers and cars need a bridge.')+(v>m?' For this depth make it wider: now '+m.toFixed(1)+' m.':'')},o=el('span',{cls:'lv',textContent:say(b.dp[b.m])}),t=el('p',{textContent:hint(b.dp[b.m])}),i=el('input',{type:'range',id:'wdeep','aria-label':'Depth in metres',min:.3,max:14,step:.1,value:b.dp[b.m],on:{input:e=>{b.dp[b.m]=+e.target.value;o.textContent=say(b.dp[b.m]);t.textContent=hint(b.dp[b.m])}}});return el('div',{},el('label',{cls:'rg'},'Depth',i,o),t)};
  A.goSpan=function(i){this.setTool(5);this.rk_=i;this.ui();this.busy=2};
  A.hint=function(){hint.call(this);if(this.tool!==6||this.play||this.hu>performance.now())return;const b=this.wbr(),t=this.touchUI?' Two fingers move the view.':' Right drag turns the view, wheel zooms.';$('hint').textContent=(b.m===0?'Drag over the ground to make a lake. Begin in a lake to make it larger.':b.m===1?'Drag along the way the river should take. It always runs downhill.':'Drag over water to fill it with ground.')+t};
  A.begin=function(p){if(this.tool===6&&p.b!==2&&p.b!==1){this.startBrush();return}return begin.call(this,p)};
  A.startBrush=function(){startBrush.call(this);if(this.tool!==6)return;const b=this.wbr();if(b.m<2)this.w.wetStart({kind:b.m?'river':'lake',R:b.w[b.m]/2,D:Math.min(b.dp[b.m],b.w[b.m]*WSTEEP),B:b.sh,P:WSHORE[b.p][1]})};
  A.brush=function(px,py,dt){if(this.tool!==6)return brush.call(this,px,py,dt);const h=this.hit(px,py,false);if(!h)return;const w=this.w,b=this.wbr();if(b.m===2)w.dry(h.x,h.z,b.w[2]/2);else{if(!w.ws)return;// a fast stroke is followed in small steps
      const l=w.ws.pts[w.ws.pts.length-1],d=l?Math.hypot(h.x-l[0],h.z-l[1]):0,n=Math.min(12,Math.max(1,Math.ceil(d/Math.max(4,b.w[b.m]*.4))));for(let i=1;i<=n;i++)w.wetTo(l?lerp(l[0],h.x,i/n):h.x,l?lerp(l[1],h.z,i/n):h.z)}this.hov=h};
  A.commit=function(...a){if(this.w.ws){this.w.wetEnd();this.w.flush(1e9);this.w.ring()}return commit.apply(this,a)};
  A.cancel=function(){const s=this.w.ws;this.w.ws=null;return cancel.call(this)};
  // the pointer meets the surface of the water, and the deck of a bridge, not the ground under them
  A.hit=function(px,py,objs=true){const r=hit.call(this,px,py,objs),w=this.w;if(objs||!r||!(this.tool===5||this.tool===6)&&!(this.tool===1))return r;const d=this.dir(px,py),e=this.eye,far=Math.hypot(r.x-e[0],r.y-e[1],r.z-e[2]);if(this.tool!==6&&w.spanKey()){const st=Math.max(1,far/900);for(let t=0,u=null;t<=far;t+=st){const x=e[0]+d[0]*t,y=e[1]+d[1]*t,z=e[2]+d[2]*t,k=w.bridgeY(x,z);if(k!==null&&u!==null&&u>=0&&y<k){return{x,y:k,z,obj:null,deck:1}}u=k===null?(y>r.y?1:null):y-k}}
    if(this.tool===6&&w.M.W?.size){const l=w.water(r.x,r.z);if(l>r.y&&d[1]<-.02){const t=(l-e[1])/d[1];return{...r,x:e[0]+d[0]*t,y:l,z:e[2]+d[2]*t}}}return r};
  A.key=function(e){if(!this.play&&$('wrap').hidden&&!/INPUT|TEXTAREA/.test(e.target.tagName||'')&&!e.ctrlKey&&!e.metaKey){if(e.code==='Digit6'){this.setTool(6);return}if(this.tool===6&&/^Bracket(Left|Right)$/.test(e.code)){const b=this.wbr(),k=e.code==='BracketLeft'?-1:1;b.w[b.m]=clamp(b.w[b.m]+k*2*Math.max(1,Math.round(b.w[b.m]/16)),4,b.m===1?70:140);this.ui();this.busy=1;return}}return key.call(this,e)}}
