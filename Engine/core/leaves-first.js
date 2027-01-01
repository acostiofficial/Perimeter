"use strict";
// LEAVES FIRST: a crown is many leaves behind each other, and each of them was lit in full although only the front one is seen. Here the shape of all leaves is laid down first, which is
// cheap, and then only what is really in front gets its light. Whether that is faster depends on the card and on how many corners the trees have: so in play both ways are
// measured against each other for a few seconds, and the faster one stays
const LEAF={k:()=>VER+'|'+(GCARD.backend||'')+'|'+(GCARD.raw||'').slice(0,60),on:null,b:0,n:0,s:[0,0],c:[0,0],last:0,
  get(){if(this.on===null){const q=LS.get('leaf');this.on=q&&q.k===this.k()?!!q.on:-1}return this.on},
  // called for every picture with trees; says whether the shape goes first
  now(R,n){const on=this.get();if(on!==-1)return on;if(!R.tq||n<4||!window.perimeter?.play)return false;const v=this.b&1;if(R.gs!==this.last){this.last=R.gs;if(++this.n>6&&R.rawMs>0){this.s[v]+=R.rawMs;this.c[v]++}if(this.n>=24){this.n=0;if(++this.b>=8){const a=this.s[0]/Math.max(1,this.c[0]),b=this.s[1]/Math.max(1,this.c[1]);this.on=b<a*.98;LS.set('leaf',{k:this.k(),on:this.on?1:0,ms:[+a.toFixed(1),+b.toFixed(1)]})}}}return!!v}};
Renderer.prototype.leafShape=function(S,L){const gl=this.gl;if(!this.qi||gl.webgpu||this.msN>1||S.mir||!L.length||!LEAF.now(this,L.length))return false;if(!this.pLF)this.pLF=this.prog(...[VSM,FSM].map(x=>x.replace('#version 300 es','#version 300 es\n#define FOL\n#define PRE')));if(!this.ready(this.pLF))return false;
  this.uni(this.pLF,S,this.VP);gl.disable(gl.CULL_FACE);gl.colorMask(false,false,false,false);for(const m of L)this.draw(m);gl.colorMask(true,true,true,true);return true};
