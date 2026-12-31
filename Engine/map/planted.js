"use strict";
// PLANTED NATURE: trees, bushes and rocks set by hand, and places cleared by hand. They are part of the land: they are not
// counted as objects and cannot be selected. What grows by itself all over the map is in map/wild.js. In the mission file:
// nature: {planted: [[kind, x, z, turn, size, up]], cleared: [[x, z, radius]]}

const packNature=M=>({planted:M.obj.filter(o=>TYPES[o.t].nat).map(o=>{const q=packObj(o),a=[q.type,q.x,q.z,q.turn];if(q.scale||q.up)a.push(q.scale||1);if(q.up)a.push(q.up);return a}),cleared:M.clr||[]});
const readNature=n=>(Array.isArray(n?.planted)?n.planted:[]).slice(0,MAXNAT).filter(a=>Array.isArray(a)&&typeof a[0]==='string'&&Object.hasOwn(TYPES,a[0])&&TYPES[a[0]].nat).map(a=>readObj({type:a[0],x:a[1],z:a[2],turn:a[3],scale:a[4],up:a[5]}));
const readCleared=n=>(Array.isArray(n?.cleared)?n.cleared:[]).slice(0,MAXCLR).filter(Array.isArray).map(a=>[numOf(a[0],-LIM,LIM),numOf(a[1],-LIM,LIM),numOf(a[2],.5,60,5)]);
Object.assign(World.prototype,{
  // one new plant takes its place at once, without working out the whole land again
  join(o){const t=need(o.t);o._up=0;o._y=this.oy(o);o._c=Math.cos(o.r);o._s=Math.sin(o.r);this.lie(o);this.file(o,t);this.fellIn=true},
  // everything that grows or lies within r of a spot goes; it stays away when the land grows again (M.clr)
  weed(x,z,r){let n=0;const M=this.M,k=M.obj.length;M.obj=M.obj.filter(o=>!TYPES[o.t].nat||Math.hypot(o.x-x,o.z-z)>r);if(M.obj.length<k){n=k-M.obj.length;this.fellIn=true}for(const L of[this.wc,this.far.values()])for(const c of L){if(Math.hypot(c.x-x,c.z-z)>r+40)continue;for(const l of[c.big,c.low||[]])for(const b of l)if(!b._gone&&Math.hypot(b.x-x,b.z-z)<=r){this.fell(b);n++}}return n}
});
