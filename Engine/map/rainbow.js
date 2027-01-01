"use strict";
// RAINBOWS. They stand where they really do: a circle of 42 degrees round the point opposite the sun, red outside, violet inside. So you see one only with the sun behind you, when it stands lower than 42 degrees, when
// its light comes through, and while there is water in the air: in a shower that the sun shines into, and for some minutes after the rain. The lower the sun, the higher the bow. Around it there is always a second one,
// at 51 degrees, with its colours the other way round. Mostly it is too faint to be seen; now and then it is strong, and between the two the sky is darker
// World.bow: k how strong it is now, m how much water is in the air, two how strong the second one is, t seconds since it rained
const FBOW=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D D;uniform vec3 X,Y,Z,sunD,sC;uniform vec2 tn,of,nf;uniform vec3 bw;
vec3 hue(float x){vec3 a=(vec3(x)-vec3(.84,.56,.29))/vec3(.19,.20,.21);vec3 c=exp(-a*a);c.r+=.22*exp(-(x-.06)*(x-.06)/.012);c.b+=.16*exp(-(x-.08)*(x-.08)/.016);return c;}
void main(){vec2 k=(q+of)*tn;vec3 dv=X*k.x+Y*k.y-Z,d=normalize(dv);float c=dot(d,-sunD);if(c<.57)discard;float a=degrees(acos(clamp(c,-1.,1.)));
 // it hangs in the air between you and what lies far behind it: a tree close by stands before it, a mountain behind it
 float z=(textureLod(D,q*.5+.5,0.).r-.06)/.94*2.-1.;float s=z>=.999999?1e5:2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x))*length(dv),w=(1.-exp(-s/1400.))*smoothstep(40.,260.,s);if(w<.004)discard;
 // not equally strong along the circle, as the showers are not
 vec3 r=normalize(cross(sunD,vec3(0.,1.,0.))+vec3(1e-4,0.,0.)),u=cross(r,sunD);float p=atan(dot(d,r),dot(d,u));w*=.74+.16*sin(p*2.3+bw.z*.021)+.10*sin(p*5.1-bw.z*.034+1.7);
 vec3 l=hue((a-40.25)/2.25)*bw.x+hue(1.-(a-50.1)/3.7)*bw.y;
 // the sky inside the bow is brighter, between the two bows it is darker
 l+=vec3(.95,1.,1.05)*.085*bw.x*smoothstep(40.8,38.5,a)*smoothstep(4.,38.,a);float dk=.16*(bw.x*.45+bw.y)*smoothstep(42.2,43.4,a)*(1.-smoothstep(48.6,50.4,a))*w;
 o=vec4(l*sC*w,clamp(dk,0.,.2));}`;
{const P=Play.prototype,{passTime}=P,C=CloudLayer.prototype,{draw}=C;
  // is this a moment for one?
  P.bowStep=function(dt){const w=this.w,W=w.wx,e=w.env,c=e?.cl;if(!W||!c)return;let b=w.bow;if(!b||b.G!==this)b=w.bow={G:this,k:0,m:/^After rain/.test(W.name||'')?1:0,t:0,two:0,n:0,seed:Math.random()*90};
    const r=W.rain||0;if(r>.05){b.m=Math.min(1,b.m+dt/14);b.t=0}else{b.t+=dt;b.m=Math.max(0,b.m-dt/240)}
    const y=e.sunD[1],sun=e.night?0:sstep(.015,.07,y)*(1-sstep(.56,.655,y))*sstep(.04,.30,e.sunK||0);
    // the sky has to be open somewhere. A low sun also shines in under the clouds
    const open=Math.max(1-sstep(.62,.94,c.cov),y<.27?.7*(1-sstep(.20,.27,y)):0),air=W.snow||W.dust?0:(1-.7*sstep(1.3,2.2,r))*(1-sstep(.006,.013,e.fogD||0));
    // right after the rain it is there; in a long rain it comes and goes
    const now=r<=.05&&b.t<200?1:sstep(.42,.56,lnoise(this.time/75+b.seed,5.3)),goal=clamp(sstep(.05,.45,b.m)*sun*open*air*now,0,1);
    if(goal>.01&&!b.on){b.on=1;b.two=Math.random()<.42?rnd(.38,.62):rnd(.03,.09)}if(b.k<.004&&goal<=.01)b.on=0;b.k+=clamp(goal-b.k,-dt/9,dt/9)};
  P.passTime=function(dt){const r=passTime.call(this,dt);this.bowStep(dt);return r};
  C.draw=function(S){const r=draw.call(this,S),R=this.R,b=R.wld?.bow;if(!b||b.k<.006||b.G!==window.perimeter?.play||S.bg||S.fogD===0||S.view||S.tv&&S.tv[0]&&(S.gK??1)>.98||S.env!==R.wld.env)return r;
    try{if(!this.pBow){R.step='rainbow';this.pBow=R.prog(VQ,FBOW)}if(!R.ready(this.pBow))return r}catch(e){console.warn(e);b.k=0;return r}
    const gl=R.gl,M=R.main,V=R.V,Q=R.P,E=S.env,u=this.pBow.u,g=.088*b.k*Math.min(1,.35+(E.sunK||0));if(!M.fc){M.fc=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,M.fc);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,M.t,0)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,M.fc);gl.viewport(0,0,R.W,R.H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(R.eV);gl.useProgram(this.pBow.p);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,M.d);gl.uniform1i(u.D,0);gl.uniform3f(u.X,V[0],V[4],V[8]);gl.uniform3f(u.Y,V[1],V[5],V[9]);gl.uniform3f(u.Z,V[2],V[6],V[10]);gl.uniform2f(u.tn,1/Q[0],1/Q[5]);gl.uniform2f(u.of,Q[8],Q[9]);gl.uniform2f(u.nf,R.near,R.far);
    gl.uniform3fv(u.sunD,E.sunD);gl.uniform3f(u.sC,...E.sunC.map(v=>v*.7+.9));gl.uniform3f(u.bw,g,g*b.two,S.time||0);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,M.f);gl.enable(gl.DEPTH_TEST);return r}}
// a scene to see one: stand with the sun behind you. It rains for half a minute, then the sky opens
SCENES.push(['Morning fog below the peaks',{theme:0,weather:'Clear',e:7,am:1,mist:40,mtv:45,snow:2}],['Sunset over alpine meadows',{theme:3,weather:'After rain',e:5,mist:14,mtv:45,snow:2}],['Rainbow after the rain',{theme:0,weather:'Rain',e:23,mist:0,turn:{to:'After rain',at:.5,over:1}}]);
