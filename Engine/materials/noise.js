"use strict";
// NOISE: one set of natural patterns that every shader can use. The graphics card draws them once, while the game starts,
// into two pictures that join on all sides. A read from a picture is quicker than working the pattern out for every pixel,
// and its smaller sizes melt fine detail into its mean by themselves, so nothing flickers far away.
// Picture 1 (nA): red = soft cloudy spots (5 sizes), green = cells (3 sizes), blue = ridges, alpha = fine grain.
// Picture 2 (nB): red, green = the slopes of the soft spots, for bumps, blue = one slope of the cells, alpha = blue noise:
// points without any clumps, a square of 64 that repeats. Shadows use it for their soft edges, because the eye hardly sees it
// The noise that shapes the land and places trees and fields is NOT here (engine/math.js, map/*.js)

const NOISEN=512,NOISEC=8,NSLOPE=48;// points on a side; how many of the largest spots fit into the picture; steepest slope that is kept

// what the shaders get. nzP must hold the size of a pixel in metres. In all of them scale = metres of the largest spots
const NOISE=`
uniform sampler2D nA,nB;float nzP=1e-4;
float nzL(float s){return log2(max(nzP*${(NOISEN/NOISEC).toFixed(1)}/s,1e-4));}
vec4 nz4(vec2 p,float s){return textureLod(nA,p/(s*${NOISEC}.),nzL(s));}
float nz(vec2 p,float s){return nz4(p,s).r;}
// two layers, turned against each other and of different size: no repeat can be seen. As strong as one layer. On Low one layer is enough
float nz2(vec2 p,float s){if(qual<.5)return nz(p,s);return .5+(nz(p,s)-.5)*.79+(nz(mat2(.8,.6,-.6,.8)*p+s*3.7,s*.618)-.5)*.61;}
// how the soft spots rise along x and y, per metre
vec2 nzSlope(vec2 p,float s){return (textureLod(nB,p/(s*${NOISEC}.),nzL(s)).rg-.5)*(${(2*NSLOPE).toFixed(1)}/${NOISEC}.)/s;}
// three chances from 0 to 1 that belong to a place in a grid
vec3 h3(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
// a place pushed about by up to amount metres, so that borders bend and curl
vec2 warp(vec2 p,float a){return p+(nz4(p,a*1.5).rg-.5)*2.*a;}
`;

// the program that draws both pictures at once, from the noise functions of the clouds (FNZ in engine/sky.js)
const noiseShader=()=>{const a=FNZ.indexOf('uvec3 pcg'),b=FNZ.indexOf('void main');return`#version 300 es
precision highp float;precision highp int;in vec2 q;uniform highp sampler2D BN;layout(location=0)out vec4 o;layout(location=1)out vec4 s;
${FNZ.slice(a,b)}
float soft(vec2 u){float v=0.,w=1.;for(int i=0;i<5;i++){v+=pe(vec3(u,.13+.17*float(i)),${NOISEC}<<i)*w;w*=.5;}return .5+v*.966;}
float cell(vec2 u){return .5+(wo(vec3(u,.21),${NOISEC})*.6+wo(vec3(u,.47),${NOISEC*2})*.27+wo(vec3(u,.77),${NOISEC*4})*.13-.481)*1.6;}
float ridge(vec2 u){float v=0.,w=.55;for(int i=0;i<4;i++){v+=(1.-min(1.,abs(pe(vec3(u,.31+.19*float(i)),${NOISEC}<<i))*2.6))*w;w*=.5;}return v-.119;}
void main(){vec2 u=q*.5+.5;float e=1./${NOISEN}.,k=.5/e/${(2*NSLOPE).toFixed(1)};
 o=vec4(soft(u),cell(u),ridge(u),.5+pe(vec3(u,.41),64)*.55+pe(vec3(u,.83),128)*.55);
 s=vec4(soft(u+vec2(e,0))-soft(u-vec2(e,0)),soft(u+vec2(0,e))-soft(u-vec2(0,e)),cell(u+vec2(e,0))-cell(u-vec2(e,0)),0)*k+.5;s.a=texelFetch(BN,ivec2(gl_FragCoord.xy)&63,0).r;}`};
// blue noise: every new point goes where the others are farthest away. In short pieces, so the start never stops
async function blueNoise(){const n=64,N=n*n,E=new Float32Array(N),R=new Uint8Array(N),G=[],r=7;for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)G.push([x,y,Math.exp(-(x*x+y*y)/7.2)]);let q=1;for(let i=0;i<N;i++){q=(q*16807)%2147483647;E[i]=q/2147483647*1e-3}
  for(let k=0,t=performance.now();k<N;k++){let b=0,m=1e9;for(let i=0;i<N;i++)if(E[i]<m){m=E[i];b=i}R[b]=k*256/N;const x=b%n,y=b/n|0;for(const[u,v,w]of G)E[(y+v&n-1)*n+(x+u&n-1)]+=w;E[b]=1e9;if(!(k&63)&&performance.now()-t>7){await nap();t=performance.now()}}return R}

// drawn in 16 small tiles, with a pause after each, so the start never stops
async function drawNoise(R){const B=await blueNoise(),gl=R.gl;if(gl.isContextLost())return;const bn=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bn);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,64,64,0,gl.RED,gl.UNSIGNED_BYTE,B);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);for(const a of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST);const N=NOISEN,h=R.hdr,T=[0,1].map(()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.log2(N)+1,h?gl.RGBA16F:gl.RGBA8,N,N);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t}),f=gl.createFramebuffer();
  for(let i=0;i<16;i++){if(gl.isContextLost())return;gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(!i){T.forEach((t,k)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+k,gl.TEXTURE_2D,t,0));gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])}
    R.sky.state();gl.useProgram(R.pNz.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bn);gl.uniform1i(R.pNz.u.BN,0);gl.viewport(0,0,N,N);gl.enable(gl.SCISSOR_TEST);gl.scissor(i%4*N/4,(i>>2)*N/4,N/4,N/4);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);gl.depthMask(true);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);await nap()}
  gl.activeTexture(gl.TEXTURE0);for(const t of T){gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D)}gl.deleteFramebuffer(f);gl.deleteTexture(bn);[R.nA,R.nB]=T}
