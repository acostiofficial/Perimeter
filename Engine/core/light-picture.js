"use strict";
// THE LIGHT PICTURE, for the game in the browser. It is for phones, for weak cards, and for a card that has stopped with the full picture.
// Here every surface has a short shader of its own: one look at the picture of the surface, one look at the shadow map, soft light of the sky, lamps, haze. No long loops, no jumps, nothing that depends on the quality.
// LITE.on: 0 the full picture, 1 light, 2 lightest (720p, no shadows, no far land). Which one is kept in LS litepic {v version, l}. After a stop the next start is one step lighter
const WEBGAME=GAMEONLY&&!PROGRAM;
const LITE={on:0,key:'litepic',get kept(){const q=LS.get(this.key);return q&&q.v===VER&&[0,1,2].includes(q.l)?q.l:null},
  // without a choice: the full picture, as in the programs; light on phones. What stopped the card with DirectX was the smoke, and that has a way of its own now (plain-smoke.js)
  want(){if(!WEBGAME)return 0;return this.kept??(PHONE.strong()?0:1)},
  put(l,n){LS.set(this.key,{v:VER,l,...(n?{n}:{})})},
  begin(){this.on=WEBGAME&&GCARD.weak===2?2:this.want();if(WEBGAME)gpuPhase('picture: '+['full','light','lightest'][this.on]+', '+GCARD.backend)},
  // one step lighter for the next start
  // When the part that stopped the card has been named and can be left out, the full picture stays, twice at most: after the third stop the browser takes the card away
  down(){const q=LS.get(this.key),n=(q?.v===VER&&q.n||0)+1,part=typeof SF!=='undefined'&&SF.hit;this.left='';if(this.on===0&&part&&n<3&&(SF.L.includes(part)||GUILTY[part])){this.left=part;this.put(0,n);return}if(this.on===1&&LS.get('litegrass')!==0){LS.set('litegrass',0);this.put(1);return}this.put(Math.min(2,this.on+1))},
  fit(R){if(!this.on)return R;const L=['volume','mirror','ao','contact','lamps','cloudsun','large','air','bands','motion','steady','splash','rain'];if(this.on>1)L.push('far','snow');if(this.on>1||LS.get('litegrass')===0)L.push('grass');R.go.compatOff=new Set(L);return R}};
{const IN='in vec3 wp,wn;in vec2 uv;in vec4 co;in float mS_;',four=f=>[0,1,2,3].map(f).join('\n');
  const HEAD=()=>`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;
out vec4 o;uniform sampler2DArray tA,tB;uniform sampler2D nA;uniform sampler2DShadow sZ,sS;uniform mat4 MZ[4],MS;uniform vec4 zW[4],zU,inIa[2],inIb[2],inIl,LP[8],LD[8],boom;uniform vec3 onS,sunD,sunC,fogS[6],skyD,eye,sh9[9],boomC,inIc,LC[8];uniform float sunK,fK,snowy,snA,wet,time,nat_;uniform int nL;
${SHE}
`,BODY=()=>`
// 1 in the open, less in a tunnel
float day_(vec3 p){float d=1.;if(inIa[0].w>0.){vec3 a=p-inIa[0].xyz,b=p-inIa[1].xyz;if(dot(a,inIb[0].xyz)<-.02&&dot(b,inIb[1].xyz)<-.02&&(inIl.x>.5||abs(a.x*inIb[0].z-a.z*inIb[0].x)<inIa[0].w+.3&&a.y<inIb[0].w+.3&&a.y>-1.))d=.92*exp(-max(min(length(a),length(b))-2.5,0.)/5.5);}return d;}
float so_(vec2 u,vec2 t,float z){return .25*(textureLod(sZ,vec3(u+t*vec2(-.9,-.35),z),0.)+textureLod(sZ,vec3(u+t*vec2(.35,-.9),z),0.)+textureLod(sZ,vec3(u+t*vec2(.9,.35),z),0.)+textureLod(sZ,vec3(u+t*vec2(-.35,.9),z),0.));}
float sun_(vec3 p,vec3 g){float gs=dot(g,sunD),s=1.;if(gs<0.){g=-g;gs=-gs;}bool f=false;vec3 c;vec2 e;
${four(i=>` if(!f&&zW[${i}].w>.5&&(zW[${i}].w>1.5||onS.x>0.)){c=(MZ[${i}]*vec4(p+g*(zW[${i}].z/zW[${i}].x*(.6+1.6*(1.-gs))),1)).xyz;e=abs(c.xy-.5);if(max(e.x,e.y)<.47&&c.z<1.){f=true;s=so_((clamp(c.xy,zW[${i}].z*1.5,1.-zW[${i}].z*1.5)+vec2(${i&1}.,${i>>1}.))*vec2(.5,.5*zU.w),zW[${i}].z*vec2(.5,.5*zU.w),c.z-(.03+.9*zW[${i}].z/zW[${i}].x+.04*(1.-gs))*zW[${i}].y);}}`)}
 return s;}
float roof(vec3 p,vec3 n){float s=1.;if(onS.z>0.){vec3 c=(MS*vec4(p+n*.45+vec3(0,.12,0),1)).xyz;vec2 e=abs(c.xy-.5);float k=max(e.x,e.y);if(k<.49)s=mix(1.,mix(textureLod(sS,c-vec3(0,0,.0010),0.),1.,smoothstep(.40,.49,k)),onS.z);}return s;}
vec3 lamp1(vec4 p,vec4 q,vec3 L,vec3 n,float tr){vec3 d=p.xyz-wp,c=vec3(0);float r=max(length(d),.001),k=r/max(p.w,.01);if(k<1.){d/=r;float a=dot(-d,q.xyz),w=q.w,at;if(w>-1.&&abs(w-.8)>.02){float e=smoothstep(w,mix(w,1.,.8),a),h=1.-k*k*k*k;at=e*e*h*h*.0625/(k*k+.0625);}else at=smoothstep(w,w+.25,a)*pow(1.-k,1.6);c=L*at*(.12+.88*max(dot(n,d),0.)+tr*max(-dot(n,d),0.));}return c;}
// A colour, n the way it faces, g the same without bumps, tr how much light comes through, oc how open it lies, sh its own shade
vec3 lit(vec3 A,vec3 n,vec3 g,float tr,float oc,float sh){float day=day_(wp),nl=dot(n,sunD),s=0.;if(sunK>0.)s=sun_(wp,g)*sunK*sh*mS_*smoothstep(.02,.12,day);
 vec3 c=mix(inIc*(.82+.26*n.y),shE(n)*mix(.36,1.,roof(wp,g)),day)*oc+sunC*s*(max(nl,0.)+tr*(max(-nl,0.)*.55+.12));
${[0,1,2,3,4,5].map(i=>` if(nL>${i})c+=lamp1(LP[${i}],LD[${i}],LC[${i}],n,tr);`).join('\n')}
 if(boom.w>0.){vec3 d=boom.xyz-wp;float r=max(length(d),.01),at=boom.w*max(0.,1.-r/(boom.w>1.6?46.:18.));c+=boomC*at*(.3+.7*max(dot(n,d/r),0.));}
 return A*c;}
vec3 air_(vec3 d){float w=dot(normalize(d.xz+1e-5),normalize(skyD.xz+1e-5));vec3 a=w>0.?mix(fogS[1],fogS[0],w):mix(fogS[1],fogS[2],-w),b=w>0.?mix(fogS[4],fogS[3],w):mix(fogS[4],fogS[5],-w);return mix(a,b,smoothstep(0.,.17,d.y));}
vec3 haze(vec3 c,vec3 V,float d){if(fK>0.&&day_(wp)>.999){float f=1.-exp(-(d*d/(d+min(.35/fK,12.))+max(d-2000.,0.)*.95)*fK*(.80+.35*exp(-max(wp.y,0.)/520.)));c=mix(c,air_(-V),f);}return clamp(c,vec3(0),vec3(6e4));}
const vec3 SN=vec3(.80,.85,.90);
vec3 lsk_(vec3 d){return mix(shE(vec3(0,1,0))*vec3(.20,.22,.14),air_(d),smoothstep(-.05,.04,d.y));}
`;
  const M={};
  M.GROUND=far=>`${IN}${far?'in vec4 at;in float ek;uniform vec3 rA,rB,oC;uniform vec4 lA,lG;uniform float eS;':''}uniform sampler2D pT,kT,fT;uniform sampler2DArray gG;uniform vec4 thm,trf_,trg_;uniform vec3 g3[3],cliffA,cliffB,tC,lP;uniform vec2 mdA;uniform vec4 bN[4];
void main(){float e=max(abs(wp.x),abs(wp.z));if(uv.x>.5){${far?`if(e<${RN*RS/2-8}.)discard;`:''}if(e<${LIM}.&&texelFetch(kT,ivec2(floor(wp.xz/${TS}.))+${TKH},0).r>.5)discard;}
 vec3 g=normalize(wn),V=eye-wp;float dd=length(V);V/=max(dd,.001);vec2 pw=wp.xz;float n1=texture(nA,pw/330.).r,n2=texture(nA,pw/47.+.3).r;
 vec4 P=e>${HALF}.?vec4(0):texture(pT,(pw+${HALF+1}.)/${SZ+2}.);P=smoothstep(.25,.75,max(P,co));P.xy*=1.-vec2(.62,.55)*trf_.w;float nat=clamp(1.-dot(P,vec4(1)),0.,1.),k=smoothstep(.3,.7,n1);
 vec3 tint=k<.5?mix(g3[2],g3[0],k*2.):mix(g3[0],g3[1],k*2.-1.),G,n=g;${far?'':'vec3 rb=vec3(.5,.5,1.);'}
 if(thm.x>13.5&&thm.x<14.5){${far?'':'rb=texture(gG,vec3(pw/6.4,1)).xyz;'}vec4 q=texture(gG,vec3(pw/6.4,0)),r=texture(gG,vec3(pw.yx/47.,0));G=q.rgb*(q.rgb*(q.rgb*.305+.682))+.0125;vec3 h=r.rgb*(r.rgb*(r.rgb*.305+.682))+.0125;G*=mix(vec3(1),clamp(h/vec3(.122,.127,.039),.45,1.9),.55)*mix(vec3(1),sqrt(tint/vec3(.117,.168,.061)),.75);}
 else{int l=int(thm.x+.5);${far?'':'rb=texture(tB,vec3(pw/3.1,l)).xyz;'}G=mix(texture(tA,vec3(pw/3.1,l)).rgb,texture(tA,vec3(pw.yx/11.7+.3,l)).rgb,.45)*tint*2.;}
 G*=.84+.32*n2;if(trf_.w>0.){float t=trf_.w*nat*smoothstep(.72,.90,g.y)*.85;G=mix(G,mix(trf_.rgb,trg_.rgb,clamp(trg_.w*smoothstep(.35,.65,n1)*1.6,0.,1.))*mix(vec3(.80,.85,.85),vec3(1.24,1.14,1.),n2)*clamp(dot(G,vec3(.3,.6,.1))/.085,.55,1.5),t);}
 vec3 A=G*nat+texture(tA,vec3(pw/2.6,15)).rgb*vec3(.45,.34,.23)*P.x+texture(tA,vec3(pw/1.7,16)).rgb*vec3(.60,.57,.50)*P.y+texture(tA,vec3(pw/2.4,2)).rgb*vec3(.72,.71,.66)*P.z+texture(tA,vec3(pw/3.4,17)).rgb*vec3(.187,.191,.198)*P.w;A/=max(nat+dot(P,vec4(1)),.01);
 float cover=snowy>0.?max(nat*smoothstep(.02,.24,snA),(P.x+P.y+P.z+P.w)*smoothstep(.25,.75,snA+(n2-.5)*.8)):0.,sh=1.;
${far?` sh=mix(.22,1.,at.z);float h=wp.y+lP.z,ro=1.-smoothstep(.58,.76,g.y+(n2-.5)*.10),hi=h+(n1-.5)*340.;vec3 w_=abs(g);w_=max(w_-.2,0.);w_/=w_.x+w_.y+w_.z;float rk_=dot(w_,vec3(texture(tA,vec3(wp.zy/71.,7)).a+texture(tA,vec3(wp.yz/183.+.4,7)).a,texture(tA,vec3(pw/71.,7)).a+texture(tA,vec3(pw.yx/183.+.4,7)).a,texture(tA,vec3(wp.xy/71.,7)).a+texture(tA,vec3(wp.yx/183.+.4,7)).a))*.5;vec3 R=mix(rA,rB,n2)*(.55+.9*rk_);if(lG.a>.5)A=mix(A,lG.rgb*(.62+.7*n2*.5),smoothstep(120.,400.,h));else A=mix(A,oC*(.7+.6*n2),smoothstep(lA.y-120.,lA.y+300.,hi)*smoothstep(120.,400.,h));
 A=mix(A,tC*(.55+.5*n2),.75*smoothstep(.55,.8,g.y)*smoothstep(lA.y+90.,lA.y-110.,hi)*smoothstep(.35,.60,n1*.5+n2*.5)*step(lG.a,.5));A=mix(A,R,ro);if(lA.x<9e4)A=mix(A,SN,smoothstep(-110.,170.,h-lA.x+(n1-.5)*500.)*smoothstep(.42,.62,g.y));A*=mix(1.,clamp(at.w,.45,1.15),.6);`:`
 float st=(1.-smoothstep(.68,.84,g.y))*nat;if(st>.01){vec3 w=abs(g);vec2 v_=w.x>w.z?wp.zy:wp.xy;vec4 r=mix(texture(tA,vec3(v_/5.5,7)),texture(tA,vec3(v_.yx/13.7+.3,7)),.5);A=mix(A,r.rgb*2.*mix(cliffA,cliffB,clamp(.5+.5*sin(wp.y*.75+n2*6.),0.,1.)),st);}cover*=1.-st;
 {vec2 e_=(rb.xy-.5)*(1.-smoothstep(18.,48.,dd))*(1.-st)*(1.-cover*.7);n=normalize(g+vec3(e_.x,0.,e_.y)*1.9);A*=1.-min(.28,dot(e_,e_)*2.2);}`}
 A=mix(A,SN,cover*.95);if(mdA.y>0.)A=mix(A,vec3(.58,.415,.235),mdA.y*.6*(1.-cover));if(wet>0.)A*=mix(1.,.72,wet);
${four(i=>` if(bN[${i}].w>0.)A=mix(A,vec3(.035,.031,.027),bN[${i}].w*.92*(1.-smoothstep(bN[${i}].z*.8,bN[${i}].z*1.1,distance(pw,bN[${i}].xy)+(n2-.5)*30.)));`)}
 vec3 c=haze(lit(A,n,g,0.,1.,sh),V,dd);o=${far?'vec4(c,1.)*eS':'vec4(c,0.)'};}`;
  M.STD=()=>`${IN}in vec3 op,on;in vec4 ti;flat in vec4 xm;flat in vec2 xo;uniform vec4 tsX[8];
uniform mat3 lwG;uniform vec4 lwK;
float lcr_(vec2 q,float w){vec2 a=abs(q);float t=.016+w*.5,p=.050+w*.5,l=max(1.-smoothstep(t,t+w,a.x),1.-smoothstep(t,t+w,a.y)),s=max((1.-smoothstep(p,p+w,a.x))*smoothstep(.50-w,.50+w,a.y),(1.-smoothstep(p,p+w,a.y))*smoothstep(.50-w,.50+w,a.x));return max(l*.9,s);}
const float SZ_[24]=float[24](${MATERIALS.map(m=>m.size.toFixed(4))});
vec2 pick(int x,vec3 v){return x==1?v.xz:x==0?v.zy:v.xy;}
void main(){int id=int(co.a*255.+.5)-1;bool raw=id>=128;if(id>=0)id=id&63;float cl=1.;if(id==34||id==35){id=10;cl=.6;}else if(id==31)id=12;else if(id==32)id=13;else if(id==36){if(lwK.w<-.5)id=13;}else if(id==33)id=9;else if(id>23&&id<31){id=0;cl=.5;}int ex=0;if(id>47){ex=id>55?2:1;id=24+(id&7);}else if(id>23&&id!=36)raw=true;
 vec3 a=pow(max(co.rgb,vec3(0)),vec3(2.2)),n=normalize(wn),V=eye-wp;float dd=length(V);V/=max(dd,.001);
 if(id<0){o=vec4(haze(mix(a,ti.rgb,max(ti.a,0.))*5.5,V,dd),0.);return;}
 float pl_=max(length(dFdx(wp)),length(dFdy(wp)));if(id==36&&lwK.w>1.5)discard;if(id==36&&lwK.w>-.5){bool oc=on.z<0.;vec2 e=on.xy/max(abs(on.z),.3)/.26;float r=length(e),w=clamp(pl_/.017,.004,.5);vec3 ax=lwG[2]*(oc?-1.:1.),sd=n-ax*dot(n,ax),r1=reflect(-V,n),r2=reflect(-V,normalize(ax-sd*1.5));float fr=.10+.90*pow(1.-clamp(dot(n,V),0.,1.),4.),hd=oc?1.-.55*smoothstep(.962,.988,dot(r1,V)):1.;vec3 c=lsk_(r1)*hd*mix(vec3(.50,.30,.72),vec3(.24,.55,.40),smoothstep(.15,1.05,r+.35*e.y))*(.25+fr*.8)+lsk_(r2)*vec3(.10,.17,.12),v=vec3(dot(V,lwG[0]),dot(V,lwG[1]),dot(V,ax));vec2 t=v.xy/max(v.z,.25);
  if(oc){vec2 p=-t*1.15;p*=min(1.,.50/max(length(p),1e-3));vec2 q=(e-p)/.40;float z=w*2.5,k=1.-smoothstep(.70,1.06+z,length(q));vec3 f=lsk_(normalize(-ax+lwG[0]*q.x*.10+lwG[1]*q.y*.10)),im=lwK.w>.5?mix(f*.45,vec3(1.6,.08,.03),1.-smoothstep(.10,.10+z,length(q))):f*mix(.46,.015,lcr_(q,z));c=mix(c,c*.55+im,k*.8);}
  c*=(1.-.60*smoothstep(.84,1.02,r))*mix(.35,1.,day_(wp));if(sunK>0.)c+=sunC*pow(max(dot(n,normalize(sunD+V)),0.),90.)*.25*sun_(wp,n)*sunK;o=vec4(clamp(c,vec3(0),vec3(6e4)),0.);return;}
 vec3 an=abs(on);int x=an.y>an.x&&an.y>an.z?1:an.x>an.z?0:2;float s=ex>0?max(tsX[clamp(id-24,0,7)].w,.05):SZ_[clamp(id,0,23)];if(id==0&&length(op)<1.2)s=.7;mat2 X=mat2(xm.x,xm.z,xm.y,xm.w);vec2 t=(X*pick(x,op)+xo)/s,gx=X*pick(x,dFdx(op))/s,gy=X*pick(x,dFdy(op))/s;
 vec4 T=textureGrad(tA,vec3(t,id),gx,gy);if(ex>0){T.rgb=pow(T.rgb,vec3(2.2));if(ex>1)T.rgb=vec3(dot(T.rgb,vec3(.21,.72,.07))/max(2.*tsX[clamp(id-24,0,7)].x,.02));}if(id==7){vec4 U=textureGrad(tA,vec3(t.yx*.37+.31,7),gx.yx*.37,gy.yx*.37);T=mix(T,U,.5);T.rgb=mix(vec3(dot(T.rgb,vec3(.33))),T.rgb,.6);T.rgb*=.80+.45*texture(nA,op.xz*.11+op.y*.17).r;}else if(id==4)T.rgb=mix(T.rgb,vec3(.5),.65);if(raw)T=vec4(.5);
 vec3 A=a*mix(vec3(.5),T.rgb,cl)*2.;if(ti.a>0.)A=mix(A,ti.rgb,ti.a);if(ti.a<-.01&&ti.a>-.2){A=mix(A,SN,snowy*smoothstep(.45,.80,n.y)*.9*clamp(.4+snA,0.,1.)*roof(wp,n));A*=mix(1.,.75,wet);}
 vec3 g0=n;if(!raw&&ex==0){vec3 b=textureGrad(tB,vec3(t,id),gx,gy).xyz;vec3 p1=dFdx(wp),p2=dFdy(wp),T_=p1*gy.y-p2*gx.y,B_=p2*gx.x-p1*gy.x;float q_=sign(gx.x*gy.y-gx.y*gy.x)*inversesqrt(max(max(dot(T_,T_),dot(B_,B_)),1e-20));n=normalize(n+(T_*(b.x*2.-1.)+B_*(b.y*2.-1.))*q_*.85*(1.-smoothstep(16.,42.,dd)));}
 vec3 c=lit(A,n,g0,cl>.55&&cl<.65?.5:0.,1.,1.);
 {bool st_=id==4||id==13;float nv=max(dot(n,V),0.),f_=(st_?.34:.03)+(st_?.5:.20)*pow(1.-nv,5.);vec3 r_=reflect(-V,n);c=mix(c,air_(r_)*(st_?mix(vec3(1),a*2.,.5):vec3(1))*roof(wp,g0)*smoothstep(-.35,.25,r_.y),f_*day_(wp)*(raw?.5:1.));}
 if(sunK>0.&&(id==4||id==13||id==0||id==12)){float h=pow(max(dot(n,normalize(sunD+V)),0.),id==0||id==12?24.:48.);c+=sunC*h*(id==4||id==13?.16:.05)*sun_(wp,n)*sunK*step(0.,dot(n,sunD))*day_(wp);}
 o=vec4(haze(c,V,dd),0.);}`;
  M.FOL=()=>`${IN}in vec4 ti;flat in mat3 nm;
void main(){int id=int(co.a*255.+.5)-1;bool pk=id>39,bk=id==40||id==42,nd=id==21||id==41;vec4 a=texture(tA,vec3(id==41?clamp(uv,.002,.998):uv,pk?id-40:id));if(pk)a.rgb*=a.rgb;vec3 V=eye-wp;float dd=length(V);V/=max(dd,.001);if(a.a<mix(pk?.42:.45,pk?.24:.30,smoothstep(8.,70.,dd))||dd<.7)discard;
 float oc=clamp(length(wn)/max(length(nm[1]),.001),.4,1.);vec3 n=normalize(wn);n=normalize(n+V*max(0.,.3-dot(n,V)));vec3 A=a.rgb*2.*pow(max(co.rgb,vec3(0)),vec3(2.2));if(!bk){if(ti.a<0.){if(ti.g>0.)A=mix(A,dot(A,vec3(.32,.56,.12))*ti.rgb,-ti.a);}else A=mix(A,ti.rgb,ti.a);}if(nd)A*=mix(vec3(1),vec3(.84,.78,.66),nat_)*vec3(.84,.78,.74);else if(!bk&&id!=22&&id!=43)A*=.86;
 if(snowy>0.&&id!=22)A=mix(A,SN,snowy*(.18+.55*clamp(.4+snA,0.,1.)*smoothstep(-.1,.7,n.y)));A*=mix(1.,.74,wet);vec3 c=lit(A,n,sunD,bk?0.:.62*oc,mix(oc,1.,.35),1.)+A*(shE(vec3(0,1,0))*.20+shE(n)*.16+sunC*sunK*mS_*(bk?.02:.055))*day_(wp);o=vec4(haze(c,V,dd),0.);}`;
  M.GRS=()=>`${IN}in vec3 on;in vec4 ti;
void main(){vec3 V=eye-wp;float dd=length(V);V/=max(dd,.001);if(ti.w>1.5&&length(uv)>.9)discard;vec3 n=normalize(on+vec3(0,.2,0)),A=co.rgb;float y=ti.x;if(snowy>0.)A=mix(A,SN,snowy*smoothstep(.45,.95,y)*.6);A*=mix(1.,.74,wet);o=vec4(haze(lit(A,n,n,.45*y,mix(ti.z,1.,smoothstep(0.,.78,y)),1.),V,dd),0.);}`;
  M.LINK=()=>`${IN}
void main(){vec3 V=eye-wp;float dd=length(V);V/=max(dd,.001);vec2 q=uv/.062,g=vec2(q.x+q.y,q.x-q.y),c=abs(fract(g)-.5);float w=max(length(dFdx(q)),length(dFdy(q))),r=max(.035,min(w*.5,.10)),al=mix(max(1.-smoothstep(r-w*.5,r+w*.5,c.x),1.-smoothstep(r-w*.5,r+w*.5,c.y)),.10,smoothstep(.30,.85,w))*mix(1.,.62,smoothstep(8.,55.,dd));if(al<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.9+.05)discard;
 vec3 n=normalize(wn);if(dot(n,V)<0.)n=-n;o=vec4(haze(lit(vec3(.22,.23,.235),normalize(n+vec3(0,.45,0)),n,0.,1.,1.),V,dd),0.);}`;
  M.WATER=()=>`${IN}
void main(){float d=co.x;if(d<=.004)discard;vec3 V=eye-wp;float dd=length(V);V/=max(dd,.001);vec2 p=wp.xz,r=(texture(nA,p/9.+vec2(time*.012,time*.008)).rg+texture(nA,p/2.7-vec2(time*.03,-time*.02)).rg-1.)*.09*clamp(V.y*7.,.10,1.);float ice=snowy>0.?1.:0.;vec3 n=normalize(vec3(-r.x*(1.-ice),1.,-r.y*(1.-ice)));
 vec3 C=mix(mix(vec3(.070,.085,.046),mix(vec3(.026,.076,.056),vec3(.006,.044,.054),smoothstep(1.6,7.,d)),smoothstep(.1,1.4,d)),mix(vec3(.14,.24,.26),SN,smoothstep(.40,.62,texture(nA,p/38.).r)),ice);float F=.02+.98*pow(1.-clamp(dot(n,V),0.,1.),5.);F*=mix(1.,.35,ice);float al=max((1.-exp(-d*.95))*.985,F)*smoothstep(.004,.12,d);
 vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 c=lit(C,n,vec3(0,1,0),0.,1.,1.);c=mix(c,air_(R),F);if(sunK>0.)c+=sunC*pow(max(dot(R,sunD),0.),220.)*2.*(1.-ice)*sun_(wp,vec3(0,1,0))*sunK;o=vec4(haze(c,V,dd),1.)*al;}`;
  M.ROAD=()=>`${IN}uniform float gold_;
void main(){float s=uv.x,t=uv.y,hw=co.x,e=hw-abs(t),pt=fwidth(uv.y)+1e-4,ps=fwidth(uv.x)+1e-4,al,m=0.;vec3 V=eye-wp,n=normalize(wn),A;float dd=length(V);V/=max(dd,.001);vec2 pw=wp.xz;float nb=texture(nA,pw/5.3).r;bool rail=co.y>.5&&co.y<1.5;vec3 a=texture(tA,vec3(pw/(rail?1.5:3.1),rail?16:17)).rgb;
 if(co.y>2.5){al=1.-smoothstep(1.36,1.42,abs(t));A=mix(vec3(.05),vec3(.44,.42,.39),clamp((max(.045,pt*.55)-abs(abs(t)-.76))/pt+.5,0.,1.));}
 else if(co.y>1.5){al=smoothstep(0.,.05,e)*.8*smoothstep(.25,.5,nb+.1);A=vec3(.60,.59,.56);}
 else if(rail){if(hw>3.)t=abs(t)-2.10;al=smoothstep(0.,.5,e+(nb-.35)*.5);A=a*vec3(.30,.275,.245)*1.5;float q=(1.-smoothstep(.13-ps*.5,.13+ps*.5,abs(mod(s,.62)-.31)))*smoothstep(pt,0.,abs(t)-1.26);q=mix(q,.42*smoothstep(pt,0.,abs(t)-1.26),smoothstep(.12,.45,ps));A=mix(A,vec3(.235,.225,.205),q*.8);A=mix(A,vec3(.20,.185,.17),clamp((.0375-abs(abs(t)-.76))/pt+.5,0.,1.)*min(1.,.12/pt));}
 else{al=smoothstep(-.04,.10,e-(nb-.45)*.3);A=a*vec3(.19,.194,.203);float tr=exp(-pow((abs(abs(t)-(hw>3.?hw*.5:0.))-.82)/.36,2.));A*=1.-.10*tr;if(hw>3.&&co.y<.15){float da=clamp((.065-abs(t))/pt+.5,0.,1.)*min(1.,.2/pt)*mix(smoothstep(0.,ps,1.5-abs(mod(s,7.5)-3.75)),.4,smoothstep(1.,5.,ps));m=max(da,clamp((.07-abs(e-.36))/pt+.5,0.,1.)*min(1.,.22/pt))*step(.98,co.z)*smoothstep(.45,.75,min(co.w,1.))*(.55+.45*smoothstep(.3,.6,nb));A=mix(A,vec3(.58),m*.85);}
  A=mix(A,vec3(.17,.14,.10),.4*(1.-smoothstep(0.,.42,e)));}
 if(snowy>0.)A=mix(A,SN*.92,(1.-.6*m)*smoothstep(.35,.75,.25+.5*snA+(nb-.5)*.7+.4*(1.-smoothstep(.15,1.5,e))));A*=mix(1.,.62,wet);al*=clamp(co.z,0.,1.);if(al<.004)discard;
 o=vec4(haze(lit(A,n,n,0.,1.,1.),V,dd),1.)*al;}`;
  M.BERM=()=>`${IN}uniform vec4 bC;
void main(){if(co.z>1.5&&(co.w>.001||co.y<.012)||uv.x>2.35)discard;vec3 V=eye-wp,n=co.z>.5?normalize(wn):vec3(0,1,0);float dd=length(V),b=texture(nA,wp.xz/1.7).r;V/=max(dd,.001);if(n.y<0.)n=-n;vec3 A=bC.w>1.5&&bC.w<2.5?vec3(.105,.073,.045)*(.6+.75*b):bC.w>2.5?bC.rgb*(.86+.24*b):SN*(.90+.14*b);o=vec4(haze(lit(A,n,n,0.,1.,1.),V,dd),0.);}`;
  M.IMP=f=>`in vec3 wp;in float mS_;in vec2 uv;in vec4 co,ti;flat in vec3 bR,bU,bV,hd;flat in vec4 im;uniform sampler2DArray iA,iN;uniform float edge;
#define FTH ${/#define FTH ([\d.]+)/.exec(f)[1]}
${FTG}
void main(){int f_=int(im.x+.5);vec3 X,Y,Z;ftWay(f_,floor(im.y+.5),im.z,X,Y,Z);float t_=floor(im.y+.5);vec2 gx=dFdx(uv)*FTH/vec2(8,4),gy=dFdy(uv)*FTH/vec2(8,4);vec3 p_=bR*uv.x*hd.x+bU*uv.y*hd.z;float cf=cos(FE[f_]),sf=sin(FE[f_]);vec2 q=vec2(dot(p_,X),dot(p_,Y))/vec2(hd.x,hd.y*.5*cf+hd.x*sf);if(max(abs(q.x),abs(q.y))>1.04)discard;
 vec3 at_=vec3(ftAt(f_,t_,q),im.w);vec4 a=textureGrad(iA,at_,gx,gy),b=textureGrad(iN,at_,gx,gy);float z=b.a/max(a.a,.02),fo=smoothstep(.05,.55,z),al=min(1.,a.a*mix(1.4,1.12,fo));if(edge<.5?al<.62:al>=.62||al<.05)discard;
 vec3 A=a.rgb/max(a.a,.02),V=eye-wp;A*=A;float dd=length(V);V/=max(dd,.001);vec2 u=b.xy/max(a.a,.02)*2.-1.;vec3 n=normalize(X*u.x+Y*u.y+Z*sqrt(max(.06,1.-dot(u,u))));if(ti.a>0.)A=mix(A,dot(A,vec3(.32,.56,.12))*ti.rgb*3.,ti.a*fo);A*=.86+.28*fract(co.x*5.7);A*=mix(vec3(1),co.w<.5?mix(vec3(1),vec3(.84,.78,.66),nat_)*vec3(.84,.78,.74):vec3(.86),fo)*mix(1.,.74,wet);
 if(snowy>0.)A=mix(A,SN,snowy*fo*(.13+.35*smoothstep(-.1,.7,n.y)));vec3 c=haze(lit(A,n,sunD,.5*co.w*fo,(fo>.5?clamp(z*2.-1.,.4,1.):1.)*mix(.50,1.,smoothstep(0.,.72,co.y)),mix(.34,.96,smoothstep(.10,.78,co.y))),V,dd);o=edge<.5?vec4(c,0.):vec4(c,1.)*al;}`;
  const kind=f=>{const h=f.slice(0,260),d=k=>h.includes('#define '+k+'\n');return d('WATER')?'WATER':d('ROAD')?'ROAD':d('BERM')?'BERM':d('IMP')?'IMP':d('GRS')?'GRS':d('FAR')?'FAR':d('GROUND')?'GROUND':d('FOL')?'FOL':d('LINK')?'LINK':d('STD')?'STD':''};
  LITE.make=f=>{const k=f.includes('uniform float snowy,snA;uniform vec2 mdA')?kind(f):'';return k?HEAD()+(k==='IMP'?M.IMP(f).replace('void main(){',()=>BODY()+'void main(){'):k==='FAR'||k==='GROUND'?M.GROUND(k==='FAR').replace('void main(){',()=>BODY()+'void main(){'):M[k]().replace('void main(){',()=>BODY()+'void main(){')):null};
  const R=Renderer.prototype,{prog,ready,noSun}=R;
  R.prog=function(v,f){const l=LITE.on?LITE.make(f):null;if(!l)return prog.call(this,v,f);const q=prog.call(this,v,l);q.lt=[v,f];return q};
  // should a card not accept a light shader, the one of the full picture takes its place
  R.ready=function(q){try{return ready.call(this,q)}catch(e){if(!q?.lt)throw e;const[v,f]=q.lt;q.lt=null;gpuPhase('a light shader was not made: '+e.message);const n=prog.call(this,v,f);q.p=n.p;q.sh=n.sh;q.u={};q.ok=false;return false}};
  R.noSun=function(){return LITE.on>1||noSun.call(this)};
  /* pictures put together from several ones: not here */const{filmWant}=R;if(filmWant)R.filmWant=function(...a){return LITE.on?false:filmWant.apply(this,a)};
  const H=Horizon.prototype,{draw}=H;H.draw=function(...a){if(LITE.on>1)return;return draw.apply(this,a)}}
