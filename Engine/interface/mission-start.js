"use strict";
// WHERE THE MISSION STARTS: choose the place on the ground, anywhere in the world, and the direction you look. It is the same
// object as "Player start" in Build, Mission, so it can be dragged, turned and undone like everything else

Object.assign(App.prototype,{
  startOf(){return this.M.obj.find(o=>o.t==='start')},
  // the card in the Mission panel
  startCard(){const s=this.startOf();return[el('h3',{textContent:'Where the mission starts'}),el('p',{cls:s?'':'warn',textContent:s?`Chosen, ${Math.round(Math.hypot(s.x,s.z))} m from the middle of the map.`:'Not chosen yet. Without it you begin where the editor is looking.'}),el('div',{cls:'row'},btn(s?'Choose another place':'Choose the place',()=>{this.close();this.startPick()},{cls:'grow',id:'stPick'}),s?btn('Go to it',()=>{this.close();this.startGo()},{cls:'grow'}):null)]},
  startGo(){const s=this.startOf();if(!s){this.startPick();return}this.setTool(0);this.sel=s;Object.assign(this.cam,{x:s.x,z:s.z,d:Math.min(this.cam.d,60),up:0});this.ui();this.busy=2},
  startPick(far){this.setTool(0);this.sel=null;this.sp=1;if(far)Object.assign(this.cam,{d:Math.max(this.cam.d,420),p:.8,up:0});this.ui();this.busy=2},
  startSet(h){const M=this.M,o=this.startOf(),r=wrapA(this.cam.yaw),q=o||this.make('start',h.x,h.z);Object.assign(q,{x:h.x,z:h.z,r,y:0});delete q._m;if(h.obj&&!TYPES[h.obj.t].nat){const L=this.w.levels(h.x,h.z,q),b=this.w.h(h.x,h.z),y=L.filter(v=>v<=h.y+.3).pop();if(y>b+.2)q.y=round2(y-b)}if(!o)M.obj.push(q);this.sp=0;this.sel=q;this.rot=r;this.snd.noise(.06,900,300,.15);Object.assign(this.cam,{x:h.x,z:h.z,d:Math.min(this.cam.d,70)});this.commit();this.toast('The mission starts here. Drag it to move it, turn it to choose where you look')},
  startRows(){return[el('div',{cls:'row'},el('b',{cls:'grow',textContent:'Where does the mission start?'}),btn('Cancel',()=>{this.sp=0;this.ui();this.busy=2})),el('p',{textContent:(this.touchUI?'Tap':'Click')+' the place, anywhere on the land. You will look the same way as this view.'})]},
  startInk(){const h=this.hovP&&!this.ptr.size&&!this.touchUI?this.hit(...this.hovP):null;if(!h)return;const R=this.R,k=[.25,.75,.5,.95],c=this.cam,w=Math.max(.2,c.d*.004),r=Math.max(1.6,c.d*.02),y=this.w.h(h.x,h.z)+.3,a=c.yaw,p=(d,s)=>[h.x+Math.sin(a)*d+Math.cos(a)*s,Math.max(h.y,y)+.2,h.z+Math.cos(a)*d-Math.sin(a)*s];ring(R,this.w,h.x,h.z,r,w,k);R.ribbon(p(r*.4,0),p(r*2.6,0),w,k);R.ribbon(p(r*2.6,0),p(r*1.8,r*.6),w,k);R.ribbon(p(r*2.6,0),p(r*1.8,-r*.6),w,k)}
});
{const A=App.prototype,{tap,props,hint,setTool,key,open,draw,startPlay}=A;
  A.tap=function(x,y){if(this.sp&&this.tool===0){const h=this.hit(x,y);if(h)this.startSet(h);return}return tap.call(this,x,y)};
  A.props=function(){return this.sp?this.startRows():props.call(this)};
  A.hint=function(){hint.call(this);if(this.sp&&this.tool===0&&!this.play&&!(this.hu>performance.now()))$('hint').textContent=(this.touchUI?'Tap':'Click')+' where the mission starts. '+(this.touchUI?'Two fingers move, zoom and turn the view.':'Drag moves the view, right drag turns it, wheel zooms.')};
  A.setTool=function(i){if(i!==4)this.sp=0;return setTool.call(this,i)};A.open=function(...a){this.sp=0;return open.apply(this,a)};A.startPlay=function(...a){this.sp=0;return startPlay.apply(this,a)};
  A.key=function(e){if(!this.play&&this.sp&&e.code==='Escape'&&$('wrap').hidden){this.sp=0;this.ui();this.busy=2;return}return key.call(this,e)};}
