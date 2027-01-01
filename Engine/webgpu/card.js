"use strict";
// WEBGPU, PART 2: THE CARD. The game gives its orders in the words of WebGL (bind this picture, use that program, draw these corners). This object understands the words the game uses and carries
// them out with WebGPU on the device that three.js r188 has opened (webgpu/three-host.js). Nothing is copied back to the processor, and orders are collected and sent in a few parcels.
// The rows of a picture lie as in WebGL (the lowest first): everything is drawn upside down and turned once, when it goes to the screen.
const WGF={0x8058:['rgba8unorm',4],0x8229:['r8unorm',1],0x822B:['rg8unorm',2],0x822D:['r16float',2],0x822F:['rg16float',4],0x881A:['rgba16float',8],0x822E:['r32float',4,1],0x8230:['rg32float',8,1],0x8814:['rgba32float',16,1],0x81A6:['depth24plus',4,2],0x81A5:['depth16unorm',2,2],0x8CAC:['depth32float',4,2],0x8C3A:['rg11b10ufloat',4],0x8C43:['rgba8unorm-srgb',4]};
const WGH=(()=>{let b;return F=>{if(typeof Float16Array!=='undefined'){const h=new Float16Array(F);return new Uint16Array(h.buffer)}b=b||(()=>{const f=new Float32Array(1);return{f,u:new Uint32Array(f.buffer)}})();const o=new Uint16Array(F.length);for(let i=0;i<F.length;i++){b.f[0]=F[i];const x=b.u[0],s=x>>>16&0x8000,e=(x>>>23&255)-112;o[i]=e<=0?(e<-10?s:s|((x&0x7fffff|0x800000)>>14-e)):e>=31?s|0x7c00|(e===143&&x&0x7fffff?0x200:0):s|e<<10|x>>>13&0x3ff}return o}})();
let WGID=1;
const WGAT={0x1406:[4,'float32','float32'],0x1401:[1,'uint8','unorm8'],0x1400:[1,'sint8','snorm8'],0x1403:[2,'uint16','unorm16'],0x1402:[2,'sint16','snorm16'],0x140B:[2,'float16','float16'],0x1405:[4,'uint32','uint32'],0x1404:[4,'sint32','sint32']};
class WebGPUCard{
  constructor(dev,canvas,info){this.dev=dev;this.q=dev.queue;this.canvas=canvas;this.info=info||'';this.webgpu=true;this.sid=1;this.enc=null;this.rp=null;this.lost=false;this.errs=[];this.nErr=0;this.f32=dev.features.has('float32-filterable');this.b32=dev.features.has('float32-blendable');this.ts=dev.features.has('timestamp-query');
    this.al=dev.limits.minUniformBufferOffsetAlignment;this.ringN=6<<20;this.ring=dev.createBuffer({size:this.ringN,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.rc=new Uint8Array(this.ringN);this.ro=0;this.fences=[];this.trash=[];this.pool=new Map();this.back=[];this.stat={draws:0,passes:0,submits:0,pipes:0,skipped:0};
    this.act=0;this.units=Array.from({length:32},()=>({}));this.smpU=[];this.P=null;this.va0=this.va=this.vaNew();this.ab=null;this.bufs={};this.rb=null;this.dfb=null;this.rfb=null;this.S={blend:false,src:1,dst:0,srcA:1,dstA:0,eq:0x8006,bc:[0,0,0,0],mask:15,dt:false,df:0x201,dm:true,cull:false,front:0x901,po:false,pf:0,pu:0,sc:false,rd:false};this.sv=1;this.vp=[0,0,canvas.width,canvas.height];this.sr=[0,0,canvas.width,canvas.height];this.dr=[0,1];this.cc=[0,0,0,0];this.un={};this.cst=new Map();this.layouts=new Map();this.layN=0;this.smps=new Map();this.bgl=new Map();
    this.scr={def:true,c:[null],d:null,db:[0]};this.dum={};this.timer=null;this.seen=WGSEEN.load();this.warmN=0;this.want=new Set()}
  // ---- small things
  say(m){this.nErr++;if(this.msAsked&&!this.msErr&&/sampl|resolve|attachment|command ?buffer/i.test(m))this.msErr=m.slice(0,200);if(this.errs.length<12&&!this.errs.includes(m)){this.errs.push(m);console.warn('WebGPU:',m);try{gpuPhase('webgpu: '+m.slice(0,300))}catch(e){}}}
  isContextLost(){return this.lost}
  getError(){return 0}
  getExtension(n){const E=this.ext||(this.ext={EXT_color_buffer_float:{},EXT_color_buffer_half_float:{},OES_texture_float_linear:this.f32?{}:null,EXT_texture_filter_anisotropic:{TEXTURE_MAX_ANISOTROPY_EXT:0x84FE,MAX_TEXTURE_MAX_ANISOTROPY_EXT:0x84FF},KHR_parallel_shader_compile:{COMPLETION_STATUS_KHR:0x91B1},EXT_disjoint_timer_query_webgl2:this.ts?{TIME_ELAPSED_EXT:0x88BF,GPU_DISJOINT_EXT:0x8FBB}:null,WEBGL_debug_renderer_info:{UNMASKED_RENDERER_WEBGL:0x9246,UNMASKED_VENDOR_WEBGL:0x9245},WEBGL_lose_context:{loseContext:()=>this.dev.destroy(),restoreContext(){}}});return E[n]||null}
  getParameter(k){const L=this.dev.limits;switch(k){case 0x9246:case 0x1F01:return this.info;case 0x0D33:return L.maxTextureDimension2D;case 0x84FF:return 16;case 0x8FBB:return false;case 0x8B8D:return this.P;case 0x85B5:return this.va===this.va0?null:this.va;case 0x84E0:return 0x84C0+this.act;case 0x8069:return this.units[this.act][0x0DE1]||null;case 0x8CA6:return this.dfb;case 0x8CAA:return this.rfb;case 0x0BA2:return new Int32Array(this.vp);case 0x8872:return 16;case 0x88FF:return L.maxTextureArrayLayers;case 0x8D57:return 4;case 0x8073:return L.maxTextureDimension3D}return 0}
  getInternalformatParameter(t,f,k){return k===0x80A9?[4]:[]}
  getSupportedExtensions(){return[]}
  getContextAttributes(){return{alpha:false,depth:false,antialias:false}}
  // ---- what is switched on
  set(k,v){if(this.S[k]!==v){this.S[k]=v;this.sv++}}
  sw(k,v){switch(k){case 0x0BE2:this.set('blend',v);break;case 0x0B71:this.set('dt',v);break;case 0x0B44:this.set('cull',v);break;case 0x8037:this.set('po',v);break;case 0x0C11:if(this.S.sc!==v){this.S.sc=v;this.rv=true}break;case 0x8C89:this.S.rd=v}}
  enable(k){this.sw(k,true)}
  disable(k){this.sw(k,false)}
  isEnabled(k){const S=this.S;return{0x0BE2:S.blend,0x0B71:S.dt,0x0B44:S.cull,0x8037:S.po,0x0C11:S.sc}[k]||false}
  blendFunc(a,b){this.blendFuncSeparate(a,b,a,b)}
  blendFuncSeparate(a,b,c,d){const S=this.S;if(S.src!==a||S.dst!==b||S.srcA!==c||S.dstA!==d){S.src=a;S.dst=b;S.srcA=c;S.dstA=d;this.sv++}}
  blendEquation(e){this.set('eq',e)}
  blendColor(...c){this.S.bc=c;this.rb_=true}
  colorMask(r,g,b,a){this.set('mask',(r?1:0)|(g?2:0)|(b?4:0)|(a?8:0))}
  depthMask(v){this.set('dm',!!v)}
  depthFunc(f){this.set('df',f)}
  frontFace(f){this.set('front',f)}
  cullFace(){}
  polygonOffset(f,u){if(this.S.pf!==f||this.S.pu!==u){this.S.pf=f;this.S.pu=u;this.sv++}}
  depthRange(a,b){if(this.dr[0]!==a||this.dr[1]!==b){this.dr=[a,b];this.rv=true}}
  viewport(x,y,w,h){const v=this.vp;if(v[0]!==x||v[1]!==y||v[2]!==w||v[3]!==h){this.vp=[x,y,w,h];this.rv=true}}
  scissor(x,y,w,h){this.sr=[x,y,w,h];this.rv=true}
  clearColor(...c){this.cc=c}
  pixelStorei(k,v){this.un[k]=v}
  flush(){this.submit()}
  finish(){this.submit()}
  // ---- sending the parcel. What is thrown away meanwhile is thrown away afterwards
  encoder(){return this.enc||(this.enc=this.dev.createCommandEncoder())}
  end(){if(this.rp){this.rp.end();this.rp=null}}
  submit(){if(this.lost)return;this.end();const T=this.timer;if(T&&T.over&&!T.sent&&T.b>T.a&&!T.map){const e=this.encoder(),n=T.b*2;e.resolveQuerySet(this.qs,0,n,this.qb,0);const m=this.mapB||this.dev.createBuffer({size:2048,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});this.mapB=null;e.copyBufferToBuffer(this.qb,0,m,0,n*8);T.map=m}
    if(this.enc){if(this.ro)this.q.writeBuffer(this.ring,0,this.rc,0,Math.ceil(this.ro/4)*4);this.q.submit([this.enc.finish()]);this.enc=null;this.stat.submits++}this.ro=0;this.sid++;
    if(T&&T.map&&!T.sent){T.sent=true;const m=T.map,n=T.b*2;m.mapAsync(GPUMapMode.READ,0,n*8).then(()=>{const B=new BigUint64Array(m.getMappedRange(0,n*8).slice(0));m.unmap();this.mapB=m;let s=0,to=T.a>0?B[T.a*2-1]:0n;for(let i=T.a*2;i<n;i+=2){const f=B[i]>to?B[i]:to,d=B[i+1]-f;if(B[i]&&d>0n&&d<4000000000n)s+=Number(d);if(B[i+1]>to)to=B[i+1]}T.v=s;T.done=true}).catch(()=>{T.v=0;T.done=true})}
    for(const o of this.trash)o.destroy();this.trash.length=0;for(const b of this.back){const L=this.pool.get(b.size)||[];if(L.length<12){L.push(b);this.pool.set(b.size,L)}else b.destroy()}this.back.length=0;
    if(this.fences.length){const F=this.fences;this.fences=[];this.q.onSubmittedWorkDone().then(()=>{for(const f of F)f.done=true},()=>{for(const f of F)f.done=true})}}
  fenceSync(){const f={done:false};this.fences.push(f);if(!this.enc)this.submit();return f}
  clientWaitSync(f){return f.done||this.lost?0x911A:0x911B}
  deleteSync(){}
  // ---- a clock in the card
  createQuery(){return{n:0,v:0,done:false}}
  deleteQuery(q){if(this.timer===q&&!q.sent)this.timer=null}
  beginQuery(t,q){if(this.timer&&!this.timer.done&&!this.lost){q.done=true;q.v=NaN;return}if(!this.qs){this.qs=this.dev.createQuerySet({type:'timestamp',count:256});this.qb=this.dev.createBuffer({size:2048,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});this.ix=0}this.end();if(this.ix>70)this.ix=0;this.timer=q;q.a=this.ix;q.b=q.a;q.over=false}
  endQuery(){const T=this.timer;if(!T||T.over)return;this.end();T.b=this.ix;T.over=true;if(T.b<=T.a){T.done=true;T.v=0}}
  getQueryParameter(q,k){return k===0x8867?q.done||this.lost:q.v}
  stamps(){if(!this.qs)return undefined;if(this.ix>=128){if(this.timer&&!this.timer.over)return undefined;this.ix=0}const i=this.ix++*2;return{querySet:this.qs,beginningOfPassWriteIndex:i,endOfPassWriteIndex:i+1}}
  // ---- lists of corners
  createBuffer(){return{id:WGID++,gpu:null,size:0,sid:0,cpu:null}}
  deleteBuffer(b){if(!b)return;if(b.gpu){if(b.sid===this.sid)this.trash.push(b.gpu);else b.gpu.destroy();b.gpu=null}b.cpu=null;b.size=0}
  bindBuffer(t,b){if(t===0x8893)this.va.ib=b;else if(t===0x8892)this.ab=b;else this.bufs[t]=b}
  bindBufferBase(t,i,b){this.bufs[t]=b;if(t===0x8C8E&&this.tf)this.tf.b=b}
  buf(t){return t===0x8893?this.va.ib:t===0x8892?this.ab:this.bufs[t]}
  store(n){const s=n<=65536?Math.max(256,2**Math.ceil(Math.log2(n))):Math.ceil(n/65536)*65536,L=this.pool.get(s);if(L?.length)return L.pop();return this.dev.createBuffer({size:s,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.INDEX|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})}
  bufferData(t,d,u,so,len){const b=this.buf(t);if(!b)return;const has=typeof d!=='number',el=d?.BYTES_PER_ELEMENT||1,n=has?(len?len*el:d.byteLength-(so||0)*el):d;if(t===0x88EB){b.size=n;return}const dyn=u!==0x88E4;
    if(!b.gpu||b.gpu.size<n||b.sid===this.sid){if(b.gpu){if(dyn)this.back.push(b.gpu);else this.trash.push(b.gpu)}b.gpu=dyn?this.store(n):this.dev.createBuffer({size:Math.max(16,Math.ceil(n/4)*4),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.INDEX|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})}b.size=n;b.sid=0;b.cpu=null;
    if(!has&&b.ev)b.cpu=new ArrayBuffer(n);if(has&&n){this.fill(b.gpu,0,d,(so||0)*el,n);if((!dyn||el<4&&d.BYTES_PER_ELEMENT)&&n<=(this.small??=matchMedia('(pointer:coarse)').matches)*-13e6+16e6)b.cpu=(d.buffer||d).slice((d.byteOffset||0)+(so||0)*el,(d.byteOffset||0)+(so||0)*el+n)}if(b.ev)for(const k in b.ev)this.evened(b,b.ev[k])}
  fill(g,at,d,o,n){const B=d.buffer||d,f=(d.byteOffset||0)+o;if(n%4||at%4){const a=at-at%4,x=new Uint8Array(Math.ceil((n+at-a)/4)*4);x.set(new Uint8Array(B,f,n),at-a);this.q.writeBuffer(g,a,x)}else this.q.writeBuffer(g,at,B,f,n)}
  bufferSubData(t,at,d,so,len){const b=this.buf(t);if(!b?.gpu)return;const el=d.BYTES_PER_ELEMENT||1,n=Math.min(len?len*el:d.byteLength-(so||0)*el,b.size-at);if(n<=0)return;if(b.sid===this.sid)this.submit();this.fill(b.gpu,at,d,(so||0)*el,n);if(b.cpu)new Uint8Array(b.cpu).set(new Uint8Array(d.buffer||d,(d.byteOffset||0)+(so||0)*el,n),at);if(b.ev)for(const k in b.ev)this.evened(b,b.ev[k],at+n)}
  getBufferSubData(t,at,d){const b=this.buf(t);const D=new Uint8Array(d.buffer||d,d.byteOffset||0,d.byteLength);if(b?.cpu)D.set(new Uint8Array(b.cpu,at,Math.min(D.length,b.cpu.byteLength-at)));else this.say('a list of corners was asked back that only the card has')}
  copyBufferSubData(a,b,x,y,n){const A=this.buf(a),B=this.buf(b);if(!A?.gpu||!B?.gpu)return;this.end();this.encoder().copyBufferToBuffer(A.gpu,x,B.gpu,y,n);A.sid=B.sid=this.sid}
  vaNew(){return{id:WGID++,a:Array.from({length:16},()=>null),on:0,ib:null,v:1,ov:0}}
  createVertexArray(){return this.vaNew()}
  deleteVertexArray(v){if(this.va===v)this.va=this.va0}
  bindVertexArray(v){this.va=v||this.va0}
  enableVertexAttribArray(i){const v=this.va;if(!(v.on>>i&1)){v.on|=1<<i;v.v++}}
  disableVertexAttribArray(i){const v=this.va;v.on&=~(1<<i);v.v++}
  attr(i,n,t,nm,int,st,o){const v=this.va,q=v.a[i]||(v.a[i]={dv:0});if(q.b0===this.ab&&q.n===n&&q.t===t&&q.nm===nm&&q.st===st&&!q.odd){/* the same list, only another place in it */if(q.o!==o){q.o=o;v.ov++}return}
    const B4=WGAT[t],z=B4[0]*n,b=nm?B4[2]:B4[1],S0=st||z,odd=S0%4||o%Math.min(4,z);q.b0=this.ab;q.st=st;q.odd=!!odd;q.b=odd?this.even(this.ab,S0):this.ab;const fn=n===1&&z<4?4/z:n;q.f=b+(fn>1?'x'+fn:'');q.z=z;q.s=odd?Math.ceil(S0/4)*4:S0;q.o=odd?Math.floor(o/S0)*q.s+o%S0:o;q.t=t;q.n=n;q.nm=nm;v.v++}
  // WebGPU wants the corners of a list in steps of four bytes. A list with other steps gets a second one beside it
  even(b,s){const E=b.ev||(b.ev={});let q=E[s];if(!q){q=E[s]=this.createBuffer();q.of=b;q.st=s;if(!b.cpu)b.cpu=new ArrayBuffer(b.size);this.evened(b,q)}return q}
  evened(b,q,to){const s=q.st,w=Math.ceil(s/4)*4,d=b.cpu;if(!d)return;const n=Math.floor((to?Math.max(to,(q.size||0)/w*s):d.byteLength)/s),A=new Uint8Array(d),D=new Uint8Array(Math.max(4,n*w));for(let i=0;i<n;i++)for(let k=0;k<s;k++)D[i*w+k]=A[i*s+k];const was=this.ab;this.ab=q;this.bufferData(0x8892,D,0x88E4);this.ab=was}
  vertexAttribPointer(i,n,t,nm,st,o){this.attr(i,n,t,nm,false,st,o)}
  vertexAttribIPointer(i,n,t,st,o){this.attr(i,n,t,false,true,st,o)}
  vertexAttribDivisor(i,d){const v=this.va,q=v.a[i]||(v.a[i]={});if(q.dv!==d){q.dv=d;v.v++}}
  vertexAttrib4f(i,...c){this.cst.set(i,c);this.cstV=(this.cstV||0)+1}
  // ---- pictures
  createTexture(){return{id:WGID++,gpu:null,w:0,h:0,d:1,l:1,f:null,p:{},sid:0,vw:new Map(),tg:0}}
  deleteTexture(t){if(!t)return;if(t.gpu){if(t.sid===this.sid)this.trash.push(t.gpu);else t.gpu.destroy();t.gpu=null}t.vw.clear();t.dead=true;for(const u of this.units)for(const k in u)if(u[k]===t)u[k]=null}
  activeTexture(k){this.act=k-0x84C0}
  bindTexture(k,t){const u=this.units[this.act];if(u[k]!==t){u[k]=t;this.tv=(this.tv||0)+1}if(t&&!t.tg)t.tg=k}
  tex(k){return this.units[this.act][k>=0x8515&&k<=0x851A?0x8513:k]}
  texParameteri(k,p,v){const t=this.tex(k);if(t&&t.p[p]!==v){t.p[p]=v;t.pv=(t.pv||0)+1;if(p===0x813C||p===0x813D)t.vw.clear();this.tv=(this.tv||0)+1}}
  texParameterf(k,p,v){this.texParameteri(k,p,v)}
  fmt(i,ty){if(i===0x1908)i=ty===0x140B?0x881A:ty===0x1406?0x8814:0x8058;if(i===0x1902)i=0x81A6;if(i===0x1903)i=0x8229;const f=WGF[i];if(!f)this.say('unknown kind of picture '+i.toString(16));return f||WGF[0x8058]}
  make(t,f,w,h,d,l,n=1){if(t.gpu){if(t.sid===this.sid)this.trash.push(t.gpu);else t.gpu.destroy()}t.vw.clear();t.f=f;t.w=w;t.h=h;t.d=d;t.l=l;t.n=n;t.sid=0;t.id=WGID++;t.sk=0;const D3=t.tg===0x806F;this.tv=(this.tv||0)+1;
    t.gpu=this.dev.createTexture({size:[w,h,d],mipLevelCount:l,format:f[0],dimension:D3?'3d':'2d',...(n>1?{sampleCount:n}:{}),usage:n>1?GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.COPY_SRC|GPUTextureUsage.RENDER_ATTACHMENT});if(this.dfb&&(this.dfb.c.some(q=>q?.t===t)||this.dfb.d?.t===t))this.end()}
  texStorage2D(k,l,i,w,h){const t=this.tex(k);t.fix=true;this.make(t,this.fmt(i),w,h,k===0x8513?6:1,l)}
  texStorage3D(k,l,i,w,h,d){const t=this.tex(k);t.fix=true;this.make(t,this.fmt(i),w,h,d,l)}
  texImage2D(k,l,i,w,h,b,f,ty,src){const t=this.tex(k);if(arguments.length<=6){src=b;ty=h;const s=src.videoWidth||src.naturalWidth||src.width,z=src.videoHeight||src.naturalHeight||src.height;const F=this.fmt(i,ty);if(!l&&(!t.gpu||t.w!==s||t.h!==z||t.f!==F))this.make(t,F,s,z,1,1);return this.dom(t,l,0,0,0,s,z,src)}
    const F=this.fmt(i,ty);if(l){if(t.l<=l)this.chain(t)}else if(!t.gpu||t.w!==w||t.h!==h||t.f!==F)this.make(t,F,w,h,1,1);if(src)this.up(t,l,0,0,0,w,h,1,f,ty,src,0)}
  texImage3D(k,l,i,w,h,d,b,f,ty,src){const t=this.tex(k);this.make(t,this.fmt(i,ty),w,h,d,1);if(src)this.up(t,0,0,0,0,w,h,d,f,ty,src,0)}
  texSubImage2D(k,l,x,y,w,h,f,ty,src,so){const t=this.tex(k);if(arguments.length<=7){src=f;return this.dom(t,l,x,y,0,src.videoWidth||src.width,src.videoHeight||src.height,src)}if(src)this.up(t,l,x,y,k>=0x8515&&k<=0x851A?k-0x8515:0,w,h,1,f,ty,src,so||0)}
  texSubImage3D(k,l,x,y,z,w,h,d,f,ty,src,so){const t=this.tex(k);if(!src)return;if(src.byteLength===undefined)return this.dom(t,l,x,y,z,w,h,src);this.up(t,l,x,y,z,w,h,d,f,ty,src,so||0)}
  up(t,l,x,y,z,w,h,d,f,ty,src,so){if(!t?.gpu||w<1||h<1)return;if(t.sid===this.sid)this.submit();let n={0x1903:1,0x8227:2,0x1907:3,0x1908:4}[f]||1,s=ty===0x1406?4:ty===0x140B?2:1;let A=so?src.subarray(so):src;if(ty===0x1406&&/16float/.test(t.f[0])){A=WGH(A.length>w*h*d*n?A.subarray(0,w*h*d*n):A);s=2}const al=this.un[0x0CF5]??4,row=Math.ceil(w*n*s/al)*al;
    this.q.writeTexture({texture:t.gpu,mipLevel:l,origin:[x,y,z]},A.buffer?A:new Uint8Array(A),{offset:0,bytesPerRow:row,rowsPerImage:h},[w,h,d])}
  dom(t,l,x,y,z,w,h,src){if(!t?.gpu||!w||!h)return;if(t.sid===this.sid)this.submit();try{this.q.copyExternalImageToTexture({source:src,flipY:!!this.un[0x9240]},{texture:t.gpu,mipLevel:l,origin:[x,y,z],premultipliedAlpha:!!this.un[0x9241]},[w,h])}catch(e){this.say('picture: '+e.message)}}
  chain(t){const l=Math.floor(Math.log2(Math.max(t.w,t.h)))+1;if(t.l>=l||t.tg===0x806F)return;const o=t.gpu,ol=t.l,sid=t.sid;t.gpu=null;this.make(t,t.f,t.w,t.h,t.d,l);this.end();const e=this.encoder();for(let i=0;i<ol;i++)e.copyTextureToTexture({texture:o,mipLevel:i},{texture:t.gpu,mipLevel:i},[Math.max(1,t.w>>i),Math.max(1,t.h>>i),t.d]);t.sid=this.sid;this.trash.push(o)}
  generateMipmap(k){const t=this.tex(k);if(!t?.gpu)return;if(!t.fix)this.chain(t);if(t.l<2||t.tg===0x806F)return;this.end();for(let z=0;z<t.d;z++)for(let l=1;l<t.l;l++)this.copyTo(this.one(t,l,z),[0,0,Math.max(1,t.w>>l),Math.max(1,t.h>>l)],this.one(t,l-1,z),[0,0,1,1],t.f[0],'linear');t.sid=this.sid}
  one(t,l,z){if(t.tg===0x806F){let v=t.vw.get('o3'+l);if(!v)t.vw.set('o3'+l,v=t.gpu.createView({dimension:'3d',baseMipLevel:l,mipLevelCount:1}));return v}const k='o'+l+'_'+z;let v=t.vw.get(k);if(!v)t.vw.set(k,v=t.gpu.createView({dimension:'2d',baseMipLevel:l,mipLevelCount:1,baseArrayLayer:z,arrayLayerCount:1}));return v}
  // from one picture into another, also larger, smaller or turned. r: the part that is written, u: the part that is read (0 to 1)
  copyTo(to,r,from,u,f,flt){const d=this.dev,C=this.cp||(this.cp={m:d.createShaderModule({code:'@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var<uniform> u:vec4<f32>;struct O{@builtin(position) p:vec4<f32>,@location(0) q:vec2<f32>};@vertex fn v(@builtin(vertex_index) i:u32)->O{let c=vec2<f32>(f32(i&1u)*2.0,f32(i>>1u)*2.0);var o:O;o.p=vec4<f32>(c*2.0-1.0,0.0,1.0);o.p.y=-o.p.y;o.q=u.xy+c*(u.zw-u.xy);return o;}@fragment fn f(i:O)->@location(0) vec4<f32>{return textureSampleLevel(t,s,i.q,0.0);}'}),L:d.createBindGroupLayout({entries:[{binding:0,visibility:2,texture:{sampleType:'float'}},{binding:1,visibility:2,sampler:{}},{binding:2,visibility:3,buffer:{hasDynamicOffset:true,minBindingSize:16}}]}),p:{},s:{linear:d.createSampler({minFilter:'linear',magFilter:'linear'}),nearest:d.createSampler()},g:new WeakMap()});
    const P=C.p[f]||(C.p[f]=d.createRenderPipeline({layout:d.createPipelineLayout({bindGroupLayouts:[C.L]}),vertex:{module:C.m,entryPoint:'v'},fragment:{module:C.m,entryPoint:'f',targets:[{format:f}]},primitive:{topology:'triangle-list'}}));let g=C.g.get(from);if(!g)C.g.set(from,g={});const G=g[flt]||(g[flt]=d.createBindGroup({layout:C.L,entries:[{binding:0,resource:from},{binding:1,resource:C.s[flt]},{binding:2,resource:{buffer:this.ring,size:16}}]}));
    const o=this.room(16);new Float32Array(this.rc.buffer,o,4).set(u);const p=this.encoder().beginRenderPass({colorAttachments:[{view:to,loadOp:'load',storeOp:'store'}]});p.setViewport(r[0],r[1],r[2],r[3],0,1);p.setPipeline(P);p.setBindGroup(0,G,[o]);p.draw(3);p.end()}
  room(n){let o=this.ro;if(o+n>this.ringN){this.submit();o=0}this.ro=o+Math.ceil(n/this.al)*this.al;return o}
  // ---- what is drawn into
  createFramebuffer(){return{id:WGID++,c:[],d:null,db:[0]}}
  deleteFramebuffer(f){if(f&&this.dfb===f){this.end();this.dfb=null}if(f&&this.rfb===f)this.rfb=null}
  bindFramebuffer(k,f){f=f||null;if(k!==0x8CA8&&this.dfb!==f){this.end();this.dfb=f;this.sv++}if(k!==0x8CA9)this.rfb=f}
  att(k,a,q){const f=k===0x8CA8?this.rfb:this.dfb;if(!f)return;if(f===this.dfb)this.end();if(a===0x8D00||a===0x821A)f.d=q;else f.c[a-0x8CE0]=q;f.v=(f.v||0)+1;this.sv++}
  framebufferTexture2D(k,a,tt,t,l){this.att(k,a,t?{t,l:l||0,z:tt>=0x8515&&tt<=0x851A?tt-0x8515:0}:null)}
  framebufferTextureLayer(k,a,t,l,z){this.att(k,a,t?{t,l:l||0,z}:null)}
  createRenderbuffer(){const t=this.createTexture();t.tg=0x0DE1;return t}
  deleteRenderbuffer(t){this.deleteTexture(t)}
  bindRenderbuffer(k,t){this.rb=t}
  renderbufferStorage(k,i,w,h){this.make(this.rb,this.fmt(i),w,h,1,1)}
  renderbufferStorageMultisample(k,n,i,w,h){this.make(this.rb,this.fmt(i),w,h,1,1,n>1?4:1)}
  // the samples of every point become one: the colour is averaged by the card itself, the depth is taken from the first sample
  resolve(s,t,z,y){this.end();const d=this.dev,ask=!this.msAsked;if(ask){this.msAsked=1;d.pushErrorScope('out-of-memory');d.pushErrorScope('validation')}
    if(s&&t){s.t.sid=t.t.sid=this.sid;this.encoder().beginRenderPass({colorAttachments:[{view:this.one(s.t,s.l,s.z),resolveTarget:this.one(t.t,t.l,t.z),loadOp:'load',storeOp:'store'}]}).end()}
    if(z&&y){z.t.sid=y.t.sid=this.sid;const C=this.dr_||(this.dr_={m:d.createShaderModule({code:'@group(0) @binding(0) var t:texture_depth_multisampled_2d;@vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4<f32>{return vec4<f32>(f32(i&1u)*4.0-1.0,f32(i>>1u)*4.0-1.0,0.0,1.0);}@fragment fn f(@builtin(position) p:vec4<f32>)->@builtin(frag_depth) f32{return textureLoad(t,vec2<i32>(p.xy),0);}'}),L:d.createBindGroupLayout({entries:[{binding:0,visibility:2,texture:{sampleType:'depth',multisampled:true}}]}),p:{}}),f=y.t.f[0];
      const P=C.p[f]||(C.p[f]=d.createRenderPipeline({layout:d.createPipelineLayout({bindGroupLayouts:[C.L]}),vertex:{module:C.m,entryPoint:'v'},fragment:{module:C.m,entryPoint:'f',targets:[]},primitive:{topology:'triangle-list'},depthStencil:{format:f,depthWriteEnabled:true,depthCompare:'always'}}));if(C.of!==z.t.gpu){C.of=z.t.gpu;C.g=d.createBindGroup({layout:C.L,entries:[{binding:0,resource:this.one(z.t,z.l,z.z)}]})}
      const p=this.encoder().beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:this.one(y.t,y.l,y.z),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'store'}});p.setPipeline(P);p.setBindGroup(0,C.g);p.draw(3);p.end()}
    if(ask)for(let i=0;i<2;i++)d.popErrorScope().then(e=>{if(e){this.msErr=e.message.slice(0,200);this.say('MSAA: '+this.msErr)}},()=>{})}
  framebufferRenderbuffer(k,a,rt,t){this.att(k,a,t?{t,l:0,z:0}:null)}
  checkFramebufferStatus(){const f=this.dfb;return!f||(f.c.every(q=>!q||q.t.gpu&&q.t.f[2]!==2)&&(!f.d||f.d.t.gpu))?0x8CD5:0x8CD6}
  drawBuffers(L){const f=this.dfb;if(!f)return;this.end();f.db=L.map(a=>a===0?-1:a===0x0405?0:a-0x8CE0);this.sv++}
  readBuffer(){}
  // the picture that goes to the screen at the end
  screen(){const c=this.canvas,s=this.scr,w=Math.max(1,c.width),h=Math.max(1,c.height);if(!s.c[0]){const t=this.createTexture();t.tg=0x0DE1;s.c[0]={t,l:0,z:0}}const t=s.c[0].t;if(!t.gpu||t.w!==w||t.h!==h)this.make(t,WGF[0x8058],w,h,1,1);if(!this.pq){this.pq=true;queueMicrotask(()=>{this.pq=false;if(!this.lost)this.show?.()})}return s}
  goal(f=this.dfb){f=f||this.screen();const c=[];for(const i of f.db)c.push(i>=0&&f.c[i]?.t.gpu?f.c[i]:null);while(c.length&&!c[c.length-1])c.pop();return{f,c,d:f.d?.t.gpu?f.d:null}}
  pass(clr){if(this.rp&&!clr)return this.rp;this.end();const G=this.goal();if(!G.c.length&&!G.d)return null;let w=0,h=0;const ca=G.c.map((q,i)=>{if(!q)return null;q.t.sid=this.sid;w=Math.max(1,q.t.w>>q.l);h=Math.max(1,q.t.h>>q.l);const c=clr?.c?.[i];return{view:this.one(q.t,q.l,q.z),...(q.t.tg===0x806F?{depthSlice:q.z}:{}),loadOp:c?'clear':'load',storeOp:'store',...(c?{clearValue:c}:{})}}),e=this.encoder(),D={colorAttachments:ca};
    if(G.d){G.d.t.sid=this.sid;w=w||Math.max(1,G.d.t.w>>G.d.l);h=h||Math.max(1,G.d.t.h>>G.d.l);D.depthStencilAttachment={view:this.one(G.d.t,G.d.l,G.d.z),depthLoadOp:clr?.d!==undefined?'clear':'load',depthStoreOp:'store',...(clr?.d!==undefined?{depthClearValue:clr.d}:{})}}const ts=this.stamps();if(ts)D.timestampWrites=ts;
    this.rp=e.beginRenderPass(D);this.stat.passes++;this.G=G;this.pw=w;this.ph=h;this.ns=(G.c.find(q=>q)||G.d).t.n||1;this.gk=G.c.map(q=>q?q.t.f[0]:'-').join()+'|'+(G.d?G.d.t.f[0]:'')+(this.ns>1?'*'+this.ns:'');this.rv=true;this.rb_=true;this.lp=null;this.lg=null;this.lv=[];this.li=null;return this.rp}
  clear(m){const S=this.S,G=this.goal(),C=(m&0x4000)&&S.mask&&G.c.length,D=(m&0x100)&&S.dm&&G.d;if(!C&&!D)return;if(!S.sc&&(!C||S.mask===15)){this.pass({c:C?G.c.map(()=>({r:this.cc[0],g:this.cc[1],b:this.cc[2],a:this.cc[3]})):null,d:D?1:undefined});return}
    // only a part of it: a flat triangle
    const rp=this.pass();if(!rp)return;const k=this.gk+(C?S.mask:0)+(D?'d':'');const L=this.cl||(this.cl={});let P=L[k];if(!P){const n=G.c.length,mod=this.dev.createShaderModule({code:`@group(0) @binding(0) var<uniform> c:vec4<f32>;@vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4<f32>{return vec4<f32>(f32(i&1u)*4.0-1.0,f32(i>>1u)*4.0-1.0,1.0,1.0);}`+(n?`struct O{${G.c.map((q,i)=>`@location(${i}) o${i}:vec4<f32>`).join(',')}};@fragment fn f()->O{var o:O;${G.c.map((q,i)=>`o.o${i}=c;`).join('')}return o;}`:'@fragment fn f(){}')});this.clL=this.clL||this.dev.createBindGroupLayout({entries:[{binding:0,visibility:3,buffer:{hasDynamicOffset:true,minBindingSize:16}}]});this.clG=this.clG||this.dev.createBindGroup({layout:this.clL,entries:[{binding:0,resource:{buffer:this.ring,size:16}}]});
      P=L[k]=this.dev.createRenderPipeline({layout:this.dev.createPipelineLayout({bindGroupLayouts:[this.clL]}),vertex:{module:mod,entryPoint:'v'},fragment:{module:mod,entryPoint:'f',targets:G.c.map(q=>q?{format:q.t.f[0],writeMask:C?S.mask:0}:null)},primitive:{topology:'triangle-list'},...(G.d?{depthStencil:{format:G.d.t.f[0],depthWriteEnabled:!!D,depthCompare:'always'}}:{}),...(this.ns>1?{multisample:{count:this.ns}}:{})})}
    const o=this.room(16),r2=this.pass();new Float32Array(this.rc.buffer,o,4).set(this.cc);const a=this.cut();if(!a)return;r2.setViewport(0,0,this.pw,this.ph,0,1);r2.setScissorRect(...a);r2.setPipeline(P);r2.setBindGroup(0,this.clG,[o]);r2.draw(3);this.rv=true;this.lp=null;this.lg=null}
  clearBufferfv(k,i,v){const G=this.goal();if(k===0x1800){if(G.c[i])this.pass({c:G.c.map((q,j)=>j===i?{r:v[0],g:v[1],b:v[2],a:v[3]}:null)})}else if(G.d)this.pass({d:v[0]})}
  cut(){const w=this.pw,h=this.ph;if(!this.S.sc)return[0,0,w,h];let[x,y,a,b]=this.sr;const X=Math.min(w,Math.max(0,Math.floor(x))),Y=Math.min(h,Math.max(0,Math.floor(y))),Z=Math.min(w,Math.max(0,Math.floor(x+a))),T=Math.min(h,Math.max(0,Math.floor(y+b)));return Z>X&&T>Y?[X,Y,Z-X,T-Y]:null}
  blitFramebuffer(a,b,c,d,e,f,g,h,m,flt){const R=this.goal(this.rfb),W=this.goal();this.end();if((R.c[0]||R.d)?.t.n>1)return this.resolve(m&0x4000?R.c[0]:null,W.c[0],m&0x100?R.d:null,W.d);const s=R.c[0],t=W.c[0],same=a===e&&b===f&&c===g&&d===h&&a<c&&b<d,en=this.encoder();
    if(m&0x4000&&s&&t){s.t.sid=t.t.sid=this.sid;if(same&&s.t.f[0]===t.t.f[0])en.copyTextureToTexture({texture:s.t.gpu,mipLevel:s.l,origin:[a,b,s.z]},{texture:t.t.gpu,mipLevel:t.l,origin:[e,f,t.z]},[Math.min(c-a,s.t.w-a,t.t.w-e),Math.min(d-b,s.t.h-b,t.t.h-f)]);
      else{let u=[a/s.t.w,b/s.t.h,c/s.t.w,d/s.t.h],r=[e,f,g,h];if(r[2]<r[0]){r=[r[2],r[1],r[0],r[3]];u=[u[2],u[1],u[0],u[3]]}if(r[3]<r[1]){r=[r[0],r[3],r[2],r[1]];u=[u[0],u[3],u[2],u[1]]}this.copyTo(this.one(t.t,t.l,t.z),[r[0],r[1],r[2]-r[0],r[3]-r[1]],this.one(s.t,s.l,s.z),u,t.t.f[0],flt===0x2600?'nearest':'linear')}}
    if(m&0x100&&R.d&&W.d&&R.d.t.w===W.d.t.w&&R.d.t.h===W.d.t.h&&R.d.t.f[0]===W.d.t.f[0]){this.encoder().copyTextureToTexture({texture:R.d.t.gpu},{texture:W.d.t.gpu},[R.d.t.w,R.d.t.h]);R.d.t.sid=W.d.t.sid=this.sid}}
  // a finished picture as numbers, at once: through a flat canvas
  readPixels(x,y,w,h,f,ty,out){if(ty!==0x1401||!out?.byteLength)return;const G=this.goal(this.rfb),s=G.c[0];if(!s)return;const C=this.rdC||(this.rdC=document.createElement('canvas'));C.width=w;C.height=h;const c=C.getContext('webgpu');c.configure({device:this.dev,format:'rgba8unorm',alphaMode:'opaque'});this.end();this.copyTo(c.getCurrentTexture().createView(),[0,0,w,h],this.one(s.t,s.l,s.z),[x/s.t.w,y/s.t.h,(x+w)/s.t.w,(y+h)/s.t.h],'rgba8unorm','nearest');this.submit();const D=document.createElement('canvas');D.width=w;D.height=h;const g=D.getContext('2d',{willReadFrequently:true});g.drawImage(C,0,0);out.set(g.getImageData(0,0,w,h).data.subarray(0,out.length))}
  // ---- programs
  createShader(t){return{t,s:''}}
  shaderSource(o,s){o.s=s}
  compileShader(){}
  deleteShader(){}
  getShaderParameter(){return true}
  getShaderInfoLog(){return''}
  createProgram(){return{id:WGID++,sh:{},U:new Map(),pipes:new Map(),bg:new Map(),lay:new Map()}}
  attachShader(p,o){p.sh[o.t]=o.s}
  detachShader(){}
  deleteProgram(){}
  transformFeedbackVaryings(p,L){p.feed=L}
  linkProgram(p){try{const v=p.sh[0x8B31],f=p.sh[0x8B30],r=WGT.make(v,p.feed?null:f,p.feed);p.r=r;p.data=new ArrayBuffer(Math.max(16,r.size));p.F=new Float32Array(p.data);p.I=new Int32Array(p.data);p.nF=p.F.length;p.ud=true;p.at=r.at.flatMap(a=>Array.from({length:a.k},(_,i)=>a.l+i));let s=0;for(const x of r.X){x.u=0;x.tg=x.t==='sampler2DArray'?0x8C1A:x.t==='sampler3D'?0x806F:x.t==='samplerCube'?0x8513:0x0DE1}
      if(!p.feed){p.vm=this.dev.createShaderModule({code:r.vs});p.fm=this.dev.createShaderModule({code:r.fs});let h=5381;for(const t of[r.vs,r.fs])for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))|0;p.h=h;this.warm(p)}p.ok=true}catch(e){p.err=String(e.message||e);this.say('shader: '+p.err)}}
  getProgramParameter(p,k){if(k===0x8B82)return!!p.ok;if(k===0x8B86)return p.ok?p.r.U.length+p.r.X.length:0;if(k===0x91B1)return!p.wait;return true}
  getProgramInfoLog(p){return p.err||''}
  getActiveUniform(p,i){const n=p.r.U.length,q=i<n?p.r.U[i]:p.r.X[i-n];return{name:q.n+(q.c>1?'[0]':''),size:q.c||1,type:0}}
  getUniformLocation(p,n){n=n.replace(/\[0\]$/,'');const s=p.r?.X.find(x=>x.n===n);if(s)return{p,x:s};const m=/^(\w+)\[(\d+)\]$/.exec(n),u=p.r?.U.find(x=>x.n===(m?m[1]:n));return u?{p,u,o:(u.o+(m?u.st*m[2]:0))/4,s:(u.st||0)/4,c:u.c-(m?+m[2]:0),i:/^i|^u/.test(u.el)}:null}
  useProgram(p){this.P=p}
  uniform1i(l,v){if(!l)return;if(l.x){if(l.x.u!==v){l.x.u=v;this.tv=(this.tv||0)+1}return}this.P.ud=true;(l.i?l.p.I:l.p.F)[l.o]=v}
  uniform1f(l,v){if(l){const F=l.p.F;if(F[l.o]!==v){F[l.o]=v;l.p.ud=true}}}
  uniform2f(l,a,b){if(l){const F=l.p.F,o=l.o;F[o]=a;F[o+1]=b;l.p.ud=true}}
  uniform3f(l,a,b,c){if(l){const F=l.p.F,o=l.o;F[o]=a;F[o+1]=b;F[o+2]=c;l.p.ud=true}}
  uniform4f(l,a,b,c,d){if(l){const F=l.p.F,o=l.o;F[o]=a;F[o+1]=b;F[o+2]=c;F[o+3]=d;l.p.ud=true}}
  uniform2i(l,...v){if(l){l.p.I.set(v,l.o);l.p.ud=true}}
  uniform3i(l,...v){if(l){l.p.I.set(v,l.o);l.p.ud=true}}
  many(l,v,n){if(!l)return;l.p.ud=true;const F=l.p.F;if(!l.s){for(let i=0;i<n&&i<v.length;i++)F[l.o+i]=v[i];return}const c=Math.min(l.c,v.length/n|0);if(n===4&&l.s===4&&v.subarray){F.set(v.length>c*4?v.subarray(0,c*4):v,l.o);return}for(let j=0,o=l.o,k=0;j<c;j++,o+=l.s)for(let i=0;i<n;i++)F[o+i]=v[k++]}
  uniform1fv(l,v){this.many(l,v,1)}
  uniform2fv(l,v){this.many(l,v,2)}
  uniform3fv(l,v){this.many(l,v,3)}
  uniform4fv(l,v){this.many(l,v,4)}
  uniformMatrix4fv(l,t,v){this.many(l,v,16)}
  uniformMatrix3fv(l,t,v){if(!l)return;const F=l.p.F;for(let i=0;i<3;i++)for(let j=0;j<3;j++)F[l.o+i*4+j]=v[i*3+j];l.p.ud=true}
  // ---- how a picture is read
  createSampler(){return{id:WGID++,p:{}}}
  samplerParameteri(s,k,v){s.p[k]=v;s.sk=0}
  deleteSampler(){}
  bindSampler(u,s){if(this.smpU[u]!==s){this.smpU[u]=s;this.tv=(this.tv||0)+1}}
  smp(o,t,cmp,raw){const q=o.p,mn=q[0x2801]??0x2702,mg=q[0x2800]??0x2601,mip=mn>=0x2700,an=raw||cmp?1:q[0x84FE]||1,W=k=>({0x812F:'clamp-to-edge',0x8370:'mirror-repeat'})[q[k]]||'repeat',k=[raw?0:mn,raw?0:mg,an,q[0x2802],q[0x2803],q[0x8072],cmp?q[0x884D]:0,mip].join();let s=this.smps.get(k);if(!s){const lin=!raw&&(mn&1)===1,lm=!raw&&mn>=0x2702;s=this.dev.createSampler({minFilter:lin?'linear':'nearest',magFilter:!raw&&mg===0x2601?'linear':'nearest',mipmapFilter:lm?'linear':'nearest',lodMaxClamp:mip?32:0,addressModeU:W(0x2802),addressModeV:W(0x2803),addressModeW:W(0x8072),maxAnisotropy:an>1&&lin&&lm&&mg===0x2601?Math.min(16,an|0):1,...(cmp?{compare:{0x201:'less',0x203:'less-equal',0x204:'greater',0x206:'greater-equal'}[q[0x884D]]||'less-equal'}:{})});s.id_=WGID++;this.smps.set(k,s)}return s}
  view(t){let v=t.vw.get('s');if(!v){const b=t.p[0x813C]||0,m=Math.min(t.p[0x813D]??99,t.l-1);t.vw.set('s',v=t.gpu.createView({dimension:{0x0DE1:'2d',0x8C1A:'2d-array',0x806F:'3d',0x8513:'cube'}[t.tg]||'2d',baseMipLevel:Math.min(b,t.l-1),mipLevelCount:Math.max(1,m-b+1)}));v.id_=WGID++}return v}
  // nothing there: one grey point
  none(k){let t=this.dum[k];if(!t){t=this.dum[k]=this.createTexture();t.tg={sampler2D:0x0DE1,sampler2DShadow:0x0DE1,sampler2DArray:0x8C1A,sampler3D:0x806F,samplerCube:0x8513}[k];this.make(t,k==='sampler2DShadow'?WGF[0x81A6]:WGF[0x8058],1,1,k==='samplerCube'?6:1,1);t.p[0x2801]=0x2600}return t}
  // the pictures and numbers of a program, ready to be bound
  group(P){if(P.tvAt===this.tv&&P.gAt===this.G&&P.cur)return P.cur;const X=P.r.X;const at=this.G,M=P.mem||(P.mem=[]);for(let m=0;m<M.length;m++){const e=M[m];if(e.at!==at)continue;let i=0;for(;i<X.length;i++){const x=X[i],t=this.units[x.u][x.tg]||null;if(t!==e.t[i]||t&&(t.id!==e.i[i]||(t.pv||0)!==e.p[i])||(this.smpU[x.u]||null)!==e.s[i])break}if(i===X.length){P.tl=e.tl;P.L=e.L;P.tvAt=this.tv;P.gAt=at;if(P.sAt!==-1)P.sAt=-1;return P.cur=e.g}}
    const T0=[];P.tl=T0;let k='',lk='';for(let i=0;i<X.length;i++){const x=X[i],u=this.units[x.u],tg=x.tg;let t=u[tg];if(!t||!t.gpu||t.tg!==tg||x.t==='sampler2DShadow'&&t.f[2]!==2||(at&&(at.d?.t===t||at.c.some(q=>q&&q.t===t&&!(t.p[0x813C]>q.l||(t.p[0x813D]??99)<q.l)))))t=this.none(x.t);
      const raw=x.t==='sampler2DShadow'?0:t.f[2]===2?1:t.f[2]===1&&!this.f32?1:0,v=this.view(t),s=x.samp?this.smp(this.smpU[x.u]||t,t,x.t==='sampler2DShadow',raw):null;t.sid=this.sid;T0[i]=t;x.v=v;x.s=s;lk+=raw;k+=v.id_+(s?'.'+s.id_:'')+',' }
    let L=P.lay.get(lk);if(!L){const V=b=>(b&1?1:0)|(b&2?2:0),e=P.r.U.length?[{binding:0,visibility:3,buffer:{hasDynamicOffset:true,minBindingSize:P.data.byteLength}}]:[];X.forEach((x,i)=>{const vi=V(x.vis);e.push({binding:x.b,visibility:vi,texture:{sampleType:x.t==='sampler2DShadow'?'depth':lk[i]==='1'?'unfilterable-float':'float',viewDimension:{sampler2D:'2d',sampler2DShadow:'2d',sampler2DArray:'2d-array',sampler3D:'3d',samplerCube:'cube'}[x.t]}});if(x.samp)e.push({binding:x.sb,visibility:vi,sampler:{type:x.t==='sampler2DShadow'?'comparison':lk[i]==='1'?'non-filtering':'filtering'}})});const l=this.dev.createBindGroupLayout({entries:e});L={k:lk,l,p:this.dev.createPipelineLayout({bindGroupLayouts:[l]})};P.lay.set(lk,L)}
    let g=P.bg.get(k);if(!g){if(P.bg.size>300)P.bg.clear();const e=P.r.U.length?[{binding:0,resource:{buffer:this.ring,size:P.data.byteLength}}]:[];for(const x of X){e.push({binding:x.b,resource:x.v});if(x.samp)e.push({binding:x.sb,resource:x.s})}g=this.dev.createBindGroup({layout:L.l,entries:e});P.bg.set(k,g)}P.tvAt=this.tv;P.gAt=this.G;P.sAt=this.sid;P.L=L;const us=X.map(x=>this.units[x.u][x.tg]||null);if(M.length>5)M.shift();M.push({at,t:us,i:us.map(t=>t?t.id:0),p:us.map(t=>t?t.pv||0:0),s:X.map(x=>this.smpU[x.u]||null),tl:T0,L,g});return P.cur=g}
  // where the numbers of every corner lie: lists that belong together are one
  corners(P,va){const c=va.c||(va.c=new Map()),o=c.get(P);if(o&&o.v===va.v&&o.cv===this.cstV){if(o.ov===va.ov)return o;/* only places have changed: is every list still laid out as before? */let same=true;for(const g of o.S){let lo=1e15;for(const e of g.L)if(e[1].o<lo)lo=e[1].o;for(const e of g.L)if(e[1].o-lo!==e[2]){same=false;break}if(!same)break;g.hi+=lo-g.lo;g.lo=lo}if(same){o.ov=va.ov;return o}}const S=[],un=[];for(const l of P.at){const a=va.a[l];if(!(va.on>>l&1)||!a?.b){un.push(l);continue}let g=null;for(const q of S)if(q.b===a.b&&q.s===a.s&&q.dv===a.dv&&Math.max(q.hi,a.o+a.z)-Math.min(q.lo,a.o)<=q.s){g=q;break}if(!g)S.push(g={b:a.b,s:a.s,dv:a.dv,lo:a.o,hi:0,L:[]});g.lo=Math.min(g.lo,a.o);g.hi=Math.max(g.hi,a.o+a.z);g.L.push([l,a])}
    let k='';for(const g of S){for(const e of g.L)e[2]=e[1].o-g.lo;k+=`${g.s}/${g.dv}:`;for(const[l,a]of g.L)k+=`${l},${a.f},${a.o-g.lo};`;k+='|'}if(un.length)k+='c'+un.join();let L=this.layouts.get(k);if(!L){L={id:this.layN++,d:S.map(g=>({arrayStride:g.s,stepMode:g.dv?'instance':'vertex',attributes:g.L.map(([l,a])=>({shaderLocation:l,format:a.f,offset:a.o-g.lo}))}))};for(const l of un)L.d.push({arrayStride:0,stepMode:'vertex',attributes:[{shaderLocation:l,format:'float32x4',offset:0}]});this.layouts.set(k,L)}const r={v:va.v,ov:va.ov,cv:this.cstV,S,un,L};c.set(P,r);return r}
  desc(P,top,strip,L,V){const S=this.S,G=this.G,bf={0:'zero',1:'one',0x300:'src',0x301:'one-minus-src',0x302:'src-alpha',0x303:'one-minus-src-alpha',0x304:'dst-alpha',0x305:'one-minus-dst-alpha',0x306:'dst',0x307:'one-minus-dst',0x8001:'constant',0x8002:'one-minus-constant',0x8003:'constant',0x8004:'one-minus-constant'},op={0x8006:'add',0x8008:'max',0x8007:'min',0x800A:'subtract'}[S.eq]||'add',mx=op==='max'||op==='min';
    const bl=S.blend?{color:{srcFactor:mx?'one':bf[S.src],dstFactor:mx?'one':bf[S.dst],operation:op},alpha:{srcFactor:mx?'one':bf[S.srcA],dstFactor:mx?'one':bf[S.dstA],operation:op}}:null,can=f=>!/32float/.test(f)||this.b32,tri=top.startsWith('tri');
    return{t:G.c.map((q,i)=>q?{format:q.t.f[0],writeMask:P.r.outs.includes(i)?S.mask:0,...(bl&&can(q.t.f[0])?{blend:bl}:{})}:null),v:V,p:{topology:top,...(strip?{stripIndexFormat:strip}:{}),cullMode:S.cull&&tri?'back':'none',frontFace:S.front===0x901?'cw':'ccw'},d:G.d?{format:G.d.t.f[0],depthWriteEnabled:S.dt&&S.dm,depthCompare:S.dt?{0x200:'never',0x201:'less',0x202:'equal',0x203:'less-equal',0x204:'greater',0x205:'not-equal',0x206:'greater-equal',0x207:'always'}[S.df]:'always',...(S.po&&tri?{depthBias:Math.round(S.pu),depthBiasSlopeScale:S.pf}:{})}:null,l:L.k,...(this.ns>1?{m:this.ns}:{})}}
  full(P,D){return{layout:P.lay.get(D.l).p,vertex:{module:P.vm,entryPoint:'main',buffers:D.v},fragment:{module:P.fm,entryPoint:'main',targets:D.t},primitive:D.p,...(D.d?{depthStencil:D.d}:{}),...(D.m?{multisample:{count:D.m}}:{})}}
  // programs are made ready while the game loads, for the ways in which they were used last time
  warm(p){const L=this.seen[p.h];if(!L||!p.r)return;for(const D of L){try{const k=JSON.stringify(D);if(!p.lay.has(D.l))this.layFor(p,D.l);p.wait=(p.wait||0)+1;this.warmN++;const q=p.hot||(p.hot=new Map());this.dev.createRenderPipelineAsync(this.full(p,D)).then(x=>{q.set(k,x)},e=>{}).finally(()=>{p.wait--})}catch(e){}}}
  layFor(P,lk){const X=P.r.X;if(lk.length!==X.length)throw Error('other pictures');const V=b=>b&3,e=P.r.U.length?[{binding:0,visibility:3,buffer:{hasDynamicOffset:true,minBindingSize:P.data.byteLength}}]:[];X.forEach((x,i)=>{const vi=V(x.vis);e.push({binding:x.b,visibility:vi,texture:{sampleType:x.t==='sampler2DShadow'?'depth':lk[i]==='1'?'unfilterable-float':'float',viewDimension:{sampler2D:'2d',sampler2DShadow:'2d',sampler2DArray:'2d-array',sampler3D:'3d',samplerCube:'cube'}[x.t]}});if(x.samp)e.push({binding:x.sb,visibility:vi,sampler:{type:x.t==='sampler2DShadow'?'comparison':lk[i]==='1'?'non-filtering':'filtering'}})});const l=this.dev.createBindGroupLayout({entries:e});P.lay.set(lk,{k:lk,l,p:this.dev.createPipelineLayout({bindGroupLayouts:[l]})})}
  pipe(P,top,strip,C){if(P.k1===top&&P.k2===C.L.id&&P.k3===this.sv&&P.k4===this.gk&&P.k5===P.L&&P.k6===strip)return P.pp;const S=this.S,f=[top,strip,C.L.id,this.gk,P.L.k,S.blend?[S.src,S.dst,S.srcA,S.dstA,S.eq]:0,S.mask,S.dt?[S.df,S.dm]:0,S.cull,S.cull?S.front:0,S.po?[S.pf,S.pu]:0].join();let p=P.pipes.get(f);if(!p){const D=this.desc(P,top,strip,P.L,C.L.d),j=JSON.stringify(D);p=P.hot?.get(j);if(!p){this.dev.pushErrorScope('validation');p=this.dev.createRenderPipeline(this.full(P,D));const bad=p;this.dev.popErrorScope().then(e=>{if(e){bad.bad_=true;if(D.m)this.msErr=e.message.slice(0,200);this.say('program '+(P.nm||P.id)+': '+e.message.replace(/\s+/g,' ').slice(0,400))}},()=>{});this.stat.pipes++}P.pipes.set(f,p);WGSEEN.add(this.seen,P.h,D,j)}P.k1=top;P.k2=C.L.id;P.k3=this.sv;P.k4=this.gk;P.k5=P.L;P.k6=strip;return P.pp=p}
  draw(mode,first,n,inst,idx,off){const P=this.P;if(!P||!P.ok||!n||!inst||this.lost)return;if(this.tfOn)return this.feed(P,first,n);if(this.S.rd)return;let rp=this.pass();if(!rp)return;
    const top={0:'point-list',1:'line-list',3:'line-strip',4:'triangle-list',5:'triangle-strip'}[mode],ix=idx?(idx===0x1405?'uint32':'uint16'):null,va=this.va,C=this.corners(P,va);
    // room for the numbers first: when the parcel is full it is sent, and a new one begins
    const need=P.data.byteLength+C.un.length*this.al;if(this.ro+need+1024>this.ringN){this.submit();rp=this.pass()}
    // is every list long enough? A list that is too short would spoil the whole parcel
    for(const g of C.S){const m=(g.dv?inst:idx?1:first+n);if(!g.b.gpu||g.lo+(m-1)*g.s+(g.hi-g.lo)>g.b.gpu.size){this.stat.skipped++;if(!g.b.w_){g.b.w_=1;this.say('a list of corners is too short: '+(g.b.gpu?g.b.gpu.size:0)+' < '+(g.lo+(m-1)*g.s+(g.hi-g.lo)))}return}}if(idx&&(!va.ib?.gpu||off+n*(ix==='uint32'?4:2)>va.ib.gpu.size)){this.stat.skipped++;return}
    if(this.rv){let[x,y,w,h]=this.vp;const c=this.cut();if(!c||w<=0||h<=0)return;rp.setViewport(x,y,w,h,Math.min(this.dr[0],this.dr[1]),Math.max(this.dr[0],this.dr[1]));rp.setScissorRect(...c);this.rv=false}
    const g=this.group(P);if(P.sAt!==this.sid){for(const t of P.tl)t.sid=this.sid;P.sAt=this.sid}const p=this.pipe(P,top,idx&&mode===5?ix:undefined,C);if(p.bad_)return;if(p!==this.lp){rp.setPipeline(p);this.lp=p}if(P.r.U.length){if(P.ud||P.uAt!==this.sid){const o=this.room(P.data.byteLength);this.rc.set(P.b8||(P.b8=new Uint8Array(P.data)),o);P.uo=o;P.uAt=this.sid;P.ud=false}if(this.lg!==g||this.lo!==P.uo){rp.setBindGroup(0,g,[P.uo]);this.lg=g;this.lo=P.uo}}else if(this.lg!==g){rp.setBindGroup(0,g);this.lg=g}
    if(this.S.blend&&this.rb_&&(this.S.src>=0x8001&&this.S.src<=0x8004||this.S.dst>=0x8001&&this.S.dst<=0x8004)){const b=this.S.bc,a=this.S.src===0x8003||this.S.src===0x8004||this.S.dst===0x8004;rp.setBlendConstant(a?[b[3],b[3],b[3],b[3]]:b);this.rb_=false}
    let s=0;for(const q of C.S){const l=this.lv[s];if(!l||l[0]!==q.b.gpu||l[1]!==q.lo){rp.setVertexBuffer(s,q.b.gpu,q.lo);this.lv[s]=[q.b.gpu,q.lo]}q.b.sid=this.sid;s++}for(const l of C.un){const o=this.room(16);new Float32Array(this.rc.buffer,o,4).set(this.cst.get(l)||[0,0,0,1]);rp.setVertexBuffer(s,this.ring,o,16);this.lv[s]=null;s++}
    this.stat.draws++;if(idx){const b=va.ib;b.sid=this.sid;if(this.li!==b.gpu||this.lx!==ix){rp.setIndexBuffer(b.gpu,ix);this.li=b.gpu;this.lx=ix}rp.drawIndexed(n,inst,off/(ix==='uint32'?4:2))}else rp.draw(n,inst,first)}
  drawArrays(m,f,n){this.draw(m,f,n,1,0,0)}
  drawArraysInstanced(m,f,n,i){this.draw(m,f,n,i,0,0)}
  drawElements(m,n,t,o){this.draw(m,0,n,1,t,o)}
  drawElementsInstanced(m,n,t,o,i){this.draw(m,0,n,i,t,o)}
  // ---- corners worked out by the card and kept (the skin of your own people)
  createTransformFeedback(){return{b:null}}
  deleteTransformFeedback(){}
  bindTransformFeedback(k,t){this.tf=t}
  beginTransformFeedback(){this.tfOn=true}
  endTransformFeedback(){this.tfOn=false}
  feed(P,first,n){const out=this.tf?.b;if(!P.feed||!out?.gpu)return;this.end();this.G=null;const va=this.va,B=[];let code='';const rd=[];for(const a of P.r.at){const q=va.a[a.l];if(!q?.b?.gpu)return;let i=B.indexOf(q.b);if(i<0){B.push(q.b);i=B.length-1}const at=(k)=>`inB${i}[(i*${q.s}u+${q.o+k*4}u)/4u]`,N=q.n;let e;if(q.t===0x1406)e=N>1?`vec${N}<f32>(${Array.from({length:N},(_,k)=>`bitcast<f32>(${at(k)})`)})`:`bitcast<f32>(${at(0)})`;else if(q.t===0x1405)e=N>1?`vec${N}<u32>(${Array.from({length:N},(_,k)=>at(k))})`:at(0);else if(q.t===0x1403)e=`vec4<u32>(${at(0)}&65535u,${at(0)}>>16u,${at(1)}&65535u,${at(1)}>>16u)`;else return;rd.push(`g_${a.n}=${e};`)}
    const key=rd.join('')+n;let K=P.cs?.[key];if(!K){const nb=B.map((b,i)=>`@group(1) @binding(${i}) var<storage,read> inB${i}:array<u32>;`).join('')+`@group(1) @binding(${B.length}) var<storage,read_write> feedO:array<u32>;const feedN=vec2<u32>(${n}u,0u);fn readAll(i:u32){${rd.join('')}}`,m=this.dev.createShaderModule({code:P.r.cs(nb)});const X=P.r.X,L0=this.dev.createBindGroupLayout({entries:[...(P.r.U.length?[{binding:0,visibility:4,buffer:{hasDynamicOffset:true,minBindingSize:P.data.byteLength}}]:[]),...X.map(x=>({binding:x.b,visibility:4,texture:{sampleType:'unfilterable-float'}}))]}),L1=this.dev.createBindGroupLayout({entries:[...B.map((b,i)=>({binding:i,visibility:4,buffer:{type:'read-only-storage'}})),{binding:B.length,visibility:4,buffer:{type:'storage'}}]});K={L0,L1,p:this.dev.createComputePipeline({layout:this.dev.createPipelineLayout({bindGroupLayouts:[L0,L1]}),compute:{module:m,entryPoint:'main'}})};(P.cs||(P.cs={}))[key]=K}
    const X=P.r.X,d=[];if(P.r.U.length){const o=this.room(P.data.byteLength);this.rc.set(new Uint8Array(P.data),o);d.push(o)}const e=[...(P.r.U.length?[{binding:0,resource:{buffer:this.ring,size:P.data.byteLength}}]:[]),...X.map(x=>{const t=this.units[x.u][0x0DE1]||this.none(x.t);t.sid=this.sid;return{binding:x.b,resource:this.view(t)}})],c=this.encoder().beginComputePass();c.setPipeline(K.p);c.setBindGroup(0,this.dev.createBindGroup({layout:K.L0,entries:e}),d);c.setBindGroup(1,this.dev.createBindGroup({layout:K.L1,entries:[...B.map((b,i)=>({binding:i,resource:{buffer:b.gpu}})),{binding:B.length,resource:{buffer:out.gpu}}]}));c.dispatchWorkgroups(Math.ceil(n/64));c.end();out.sid=this.sid;for(const b of B)b.sid=this.sid}
}
// the numbers that WebGL gives its words
{const W=typeof WebGL2RenderingContext!=='undefined'?WebGL2RenderingContext:null;if(W)for(const k of Object.getOwnPropertyNames(W))if(/^[A-Z]/.test(k)&&typeof W[k]==='number')WebGPUCard.prototype[k]=W[k]}
// in which ways every program was used: remembered, so that the next start prepares them while it loads
const WGSEEN={key:'wgseen',load(){try{const q=JSON.parse(localStorage.getItem(this.key)||'{}');return q.v===2?q.p:{}}catch(e){return{}}},add(S,h,D,j){const L=S[h]||(S[h]=[]);if(L.length>14||L.some(q=>JSON.stringify(q)===j))return;L.push(D);this.new=S;clearTimeout(this.t);this.t=setTimeout(()=>this.save(),4000)},save(){try{const k=Object.keys(this.new);while(k.length>160)delete this.new[k.shift()];localStorage.setItem(this.key,JSON.stringify({v:2,p:this.new}))}catch(e){}}};
