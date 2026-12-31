"use strict";
// THE GROUND WITH DIRECTX. In the builder DirectX 11 drew it without a fault, in play the card stopped in it after a few seconds. What only the ground uses, and only in play,
// is the soft shade under people and vehicles: a loop with jumps inside that runs as often as things are near. For DirectX it is written out here without a loop, by the same rule
const UNDER1=`float under1(vec3 P,vec4 a,vec4 b,vec4 c){vec2 d=P.xz-a.xz;float s=0.,q=dot(d,d);
  if(a.w>0.){float R=a.w+b.z+1.,al=dot(d,b.xy),g=a.y+c.y*al-P.y;if(q<=R*R&&g>=-.35&&g<=4.){g=max(g,.03);vec2 l=abs(vec2(d.x*b.y-d.y*b.x,al));float w=.16+g*.62,up=max(g-b.w,0.);vec2 e=1.-smoothstep(vec2(-w),vec2(w),l-vec2(a.w,b.z));s=e.x*e.y*.74/(1.+up*up*2.2+up*.9);
      s+=(1.-s)*.42*(1.-smoothstep(.06,.42,abs(l.x-a.w*.80)))*(1.-smoothstep(b.z*.80,b.z*.80+.5,l.y))*exp(-up*7.);}}
  else if(q<=3.&&P.y<=a.y+.1){if(c.w>.5){float g=a.y-P.y;s=.62*exp(-q*2.4)*exp(-max(g-.25,0.)*3.);}
    else{vec2 u=P.xz-b.xy,v=P.xz-b.zw;s=.58*exp(-dot(u,u)*34.)*exp(-max(c.y-.09-P.y,0.)*9.);s=max(s,.58*exp(-dot(v,v)*34.)*exp(-max(c.z-.09-P.y,0.)*9.));s+=(1.-s)*.24*exp(-q*7.)*exp(-max(a.y-.95-P.y,0.)*3.);}}
  return 1.-s*c.x;}
`;
{const R=Renderer.prototype,{prog,uni}=R,A0='float under(vec3 P){',Z0='k=min(k,1.-s*c.x);}return k;}';
  const flatUnder=s=>{const i=s.indexOf(A0);if(i<0)return s;const j=s.indexOf(Z0,i);if(j<0)return s;return s.slice(0,i)+UNDER1+A0+'float k=1.;'+Array.from({length:12},(_,n)=>`if(cN>${n})k=min(k,under1(P,cA[${n}],cB[${n}],cC[${n}]));`).join('')+'return k;}'+s.slice(j+Z0.length)};
  // ---- LOOPS WRITTEN OUT. The first stop was in that loop of the ground, the next one in the loop for grass that people and vehicles press down. Both run as often as a number says that
  // changes in play, look into a list with it and jump out early. DirectX gets every loop of that kind written out: the same lines one after the other, each with its fixed place in the list
  const close=(s,i)=>{const o=s[i],c=o==='('?')':'}';let d=0;for(;i<s.length;i++){if(s[i]===o)d++;else if(s[i]===c&&!--d)return i}return-1};
  // the end of one instruction that begins at i
  const one=(s,i)=>{while(/\s/.test(s[i]))i++;if(s[i]==='{')return close(s,i)+1;if(/^(if|for)\s*\(/.test(s.slice(i,i+6))){let e=one(s,close(s,s.indexOf('(',i))+1);if(s[i]==='i'){const m=/^\s*else\b/.exec(s.slice(e));if(m)e=one(s,e+m[0].length)}return e}let d=0;for(;i<s.length;i++){if('({['.includes(s[i]))d++;else if(')}]'.includes(s[i]))d--;else if(s[i]===';'&&!d)return i+1}return i};
  // jumps become conditions round the rest. Null when a jump lies deeper than that
  const calm=(b,flag)=>{let d=0;for(let i=0;i<b.length;i++){const c=b[i];if(c==='{'||c==='(')d++;else if(c==='}'||c===')')d--;else if(!d&&b.startsWith('if(',i)&&!/\w/.test(b[i-1]||' ')){const e=close(b,i+2),r=b.slice(e+1),m=/^\s*(continue|break);/.exec(r);if(m){const rest=calm(r.slice(m[0].length),flag);if(rest===null||/\b(continue|break)\b/.test(b.slice(0,i)))return null;return b.slice(0,i)+(m[1]==='break'?'if('+b.slice(i+3,e)+')'+flag+'=true;else{'+rest+'}':'if(!('+b.slice(i+3,e)+')){'+rest+'}')}i=e;}}return/\b(continue|break)\b/.test(b)?null:b};
  let nr=0;const writeOut=s=>{const low=/const float qual=0\.;/.test(s),high=/const float qual=2\.;/.test(s),H=/for\(int (\w+)=0;\1<([^;]+);\1\+\+\)/g;let m,out='',at=0;while(m=H.exec(s)){const v=m[1],B=m[2].trim(),i=m.index+m[0].length,e=one(s,i);let b=s.slice(i,e).trim();if(b[0]==='{')b=b.slice(1,-1);let n=0,g='';
      const lead=/^if\((\w+)>=(\w+)\)break;/.exec(b);if(B==='nL')n=low?4:8;else if(B==='hN'||B==='n_'||B==='int(zU.z)')n=4;else if(B==='N'&&b.startsWith('if(h<=a)break;')){n=high?12:5}else if(/^\d+$/.test(B)&&lead&&lead[1]===v&&+B<=32){n=+B;g=lead[2];b=b.slice(lead[0].length)}if(!n)continue;if(!g&&!/^\d+$/.test(B))g=B;
      const flag='bk'+(++nr)+'_',br=/\bbreak\b/.test(b),q=calm(b,flag);if(q===null)continue;let t='{'+(br?'bool '+flag+'=false;':'');for(let k=0;k<n;k++){let x=q.replace(new RegExp('\\b'+v+'\\b','g'),k);if(k>3)x=x.replace(/\bLF\[\d\]/g,'0.').replace(/\blampSh\(\d,/g,'lampSh(3,');t+='if('+k+'<'+g+(br?'&&!'+flag:'')+'){'+x+'}\n'}out+=s.slice(at,m.index)+t+'}';at=e;H.lastIndex=e}return out+s.slice(at)};
  R.prog=function(v,f){return dxWay()?prog.call(this,writeOut(flatUnder(v)),writeOut(flatUnder(f))):prog.call(this,v,f)};
  // ---- a second safety: what the ground gets only in play is switched on one after the other, for eight seconds each. When the card stops, the one on trial is noted and stays off
  const PARTS_=['pressed grass','shade under things','lamps','open sky'],key='dxground',get=()=>{const q=LS.get(key);return q&&q.v===VER?q:{v:VER,ok:[],off:[]}};let st=null,cur='',t=0;
  const has=k=>(st||(st=get())).ok.includes(k)||cur===k;
  R.uni=function(p,S,...a){const r=uni.call(this,p,S,...a);if(p===this.pr.GROUND&&dxWay()&&!LITE.on&&S.fill&&!S.bg){const u=p.u,gl=this.gl;if(u.cN&&!has(PARTS_[1]))gl.uniform1i(u.cN,0);if(u.nL&&!has(PARTS_[2]))gl.uniform1i(u.nL,0);if(u.onS&&!has(PARTS_[3]))gl.uniform3f(u.onS,1-(this.wide||0),1,0)}return r};
  const{turf}=R;R.turf=function(S){if(this.tf_?.dents&&dxWay()&&S.fill&&!has(PARTS_[0]))this.tf_.dents=null;return turf.call(this,S)};
  const left=()=>PARTS_.find(k=>!st.ok.includes(k)&&!st.off.includes(k));
  globalThis.groundReady=()=>!dxWay()||(st||(st=get()),!cur&&!left());
  // true when the part on trial is to blame: then the whole way does not have to go a step back
  globalThis.groundBlame=()=>{if(!dxWay()||!cur)return false;st.off.push(cur);LS.set(key,st);gpuPhase('ground: '+cur+' stays off, the card stopped with it');cur='';return true};
  let n0=0;setInterval(()=>{const X=typeof A!=='undefined'?A:null;if(!X||X.lost||!dxWay()||!X.play||X.paused||document.hidden||LITE.on)return;const n=X.R.submitted||0;if(n===n0)return;n0=n;st=st||get();if(!cur&&!left())return;if(++t<(cur?8:6))return;t=0;if(cur){st.ok.push(cur);LS.set(key,st);gpuPhase('ground: '+cur+' works')}cur=left()||'';if(cur)gpuPhase('ground: trying '+cur)},1000)}
