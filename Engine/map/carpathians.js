"use strict";
// THE CARPATHIANS: a landscape with a map of its own, 26 x 26 kilometres, where nothing repeats: a long snowy ridge with side
// ridges like a feather, a second range, a gorge with reservoirs, foothills, valleys, a plateau in the north and a farmed plain
// in the south. The shape was worked out once by tools/erode-carpathians.c and tools/finish-carpathians.py: mountains rise, rivers
// cut them down, slopes slide. The three pictures in textures/landscape: carpathians-height (metres, 25 m apart), -slope
// (east | south, 13 m apart) and -cover (water, fields, forest). The base lies in the open basin in the middle
const CARP={side:26000,n:1024,h:null,on:false,W:null,F:null,A:null,
  // a value of one of its maps at x, z
  get(M,x,z){const n=this.n,u=clamp((x/this.side+.5)*n-.5,0,n-1.001),v=clamp((z/this.side+.5)*n-.5,0,n-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i;return(M[k]*(1-a)+M[k+1]*a)*(1-b)+(M[k+n]*(1-a)+M[k+n+1]*a)*b},
  // height of the ground. The middle is the ground every landscape has
  height(x,z){const r=Math.hypot(x,z);if(r<1000)return rollH(x,z);const y=this.get(this.h,x,z)*(1-sstep(11700,12900,r)),k=sstep(1000,1700,r);return k<1?lerp(rollH(x,z),y,k):y},
  // how thick the forest stands, in the numbers of woodAt; v: what would grow here without this map
  wood(x,z,v){const r=Math.hypot(x,z);return r<1000?v:lerp(v,.36+this.get(this.F,x,z)/255*.32+(v-.5)*.10+(this.farm?0:.21*sstep(.44,.64,lnoise(x/210+9.3,z/210+3.1)*.6+lnoise(x/75+2.2,z/75+17.4)*.4)),sstep(1000,1700,r))},
  // no tree stands in water, and hardly one in a field
  bare(x,z){if(!this.on||x*x+z*z<2.5e6)return false;return this.get(this.W,x,z)>113||this.get(this.A,x,z)>110&&hash(x*.37,z*.53)>.04},
  // fetched only when a mission has this landscape, one picture after the other
  async load(R){if(this.ld)return;this.ld=1;try{const gl=R.gl,pic=async(n,o)=>createImageBitmap(await getFile('textures/landscape/carpathians-'+n+'.webp'),{premultiplyAlpha:'none',colorSpaceConversion:'none',...o}),
      px=(im,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);return x},n=this.n,N=n*n;
      let im=await pic('height'),x=px(im,n,n);im.close?.();await nap();const H=new Float32Array(N);for(let j=0;j<n;j+=256){const d=x.getImageData(0,j,n,256).data;for(let i=0;i<n*256;i++)H[j*n+i]=(d[i*4]*256+d[i*4+1])/4-64;await nap()}
      const cv=await pic('cover');x=px(cv,n*2,n*2);await nap();const part=async(a,b)=>{const o=new Uint8Array(N),d=x.getImageData(a*n,b*n,n,n).data;for(let i=0;i<N;i++)o[i]=d[i*4];await nap();return o};const W=await part(0,0),A=await part(1,0),F=await part(0,1);
      // slopes, water and fields go into one picture on the graphics card
      const m=R.touch?1024:2048,big=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096,sl=await pic('slope',big&&!R.touch?{}:{resizeWidth:2048,resizeHeight:1024,resizeQuality:'medium'});await nap();if(gl.isContextLost())return;
      const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;'+s);gl.compileShader(o);return o},p=gl.createProgram(),v=sh(gl.VERTEX_SHADER,'out vec2 u;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;u=p;gl_Position=vec4(p*2.-1.,0,1);}'),f=sh(gl.FRAGMENT_SHADER,'in vec2 u;out vec4 o;uniform sampler2D a,b;void main(){vec2 e=clamp(u,.0005,.9995);o=vec4(texture(a,vec2(e.x*.5,e.y)).r,texture(a,vec2(e.x*.5+.5,e.y)).r,texture(b,e*.5).r,texture(b,vec2(e.x*.5+.5,e.y*.5)).r);}');gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);
      const tex=(u,s)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);if(s)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,s);else gl.texStorage2D(gl.TEXTURE_2D,Math.log2(m)+1,gl.RGBA8,m,m);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);const a=tex(0,sl),b=tex(1,cv),t=tex(2),fb=gl.createFramebuffer(),vo=gl.createVertexArray(),was=gl.getParameter(gl.VIEWPORT),of=gl.getParameter(gl.FRAMEBUFFER_BINDING),on=[gl.BLEND,gl.DEPTH_TEST,gl.CULL_FACE,gl.SCISSOR_TEST].filter(k=>gl.isEnabled(k));on.forEach(k=>gl.disable(k));gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,m,m);gl.useProgram(p);gl.uniform1i(gl.getUniformLocation(p,'a'),0);gl.uniform1i(gl.getUniformLocation(p,'b'),1);gl.bindVertexArray(vo);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,of);gl.viewport(...was);on.forEach(k=>gl.enable(k));gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE2);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(R.af)gl.texParameterf(gl.TEXTURE_2D,R.af.TEXTURE_MAX_ANISOTROPY_EXT,8);gl.deleteTexture(a);gl.deleteTexture(b);gl.deleteFramebuffer(fb);gl.deleteVertexArray(vo);gl.deleteProgram(p);gl.deleteShader(v);gl.deleteShader(f);sl.close?.();cv.close?.();
      this.W=W;this.A=A;this.F=F;this.h=H;this.tx=t;R.landReady?.()}catch(e){console.warn(e);R.hor.dead=true}}};
// the colours of the fields by season, in the order of THEMES
const FIELDS=[[0xb79a62,0xc7a987,0x8c9455,0xa8825c],[0xc79a63,0xd0a877,0xb58c5a,0xa9704a],[0x9a8a70,0xa79a86,0x7f7a62,0x8a7460],[0x7f9a4c,0x9aae5c,0xa08a68,0x6d8a42],[0xa88752,0xb59a78,0x7c6248,0x9c9252]];
// true when the height of a landscape is known
const landHere=T=>T.map?!!CARP.h:!T.amp||!!TILE.h;
