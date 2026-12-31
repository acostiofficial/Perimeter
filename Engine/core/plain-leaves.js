"use strict";
// LEAVES WITH DIRECTX. On DirectX bushes and leaf trees were seen as closed sheets: the holes between the leaves were not cut out, while the shadows of the same leaves were right. So the
// leaves are cut out there in the same plain way as for the shadows: one look at the picture, one comparison. And their picture is laid ready once more right before they are drawn, leaves first, branches of firs after them
{const R=Renderer.prototype,{prog,lots}=R,LOOK='vec4 a=texture(tA,vec3(uv_,ly),lb_);',CUT='{float av_=a.a+',END='discard;}';
  const plain=f=>{if(!f.includes('#define FOL\n')||f.includes('#define GRS\n')||!f.includes(LOOK))return f;const i=f.indexOf(CUT),j=f.indexOf(END,i);if(i<0||j<0)return f;
    return(f.slice(0,i)+'if(a.a<(pk?mix(.42,.22,smoothstep(8.,55.,dd)):mix(.42,.28,smoothstep(20.,90.,dd))))discard;'+f.slice(j+END.length)).replace(LOOK,'vec4 a=texture(tA,vec3(uv_,float(ly)));')};
  R.prog=function(v,f){return prog.call(this,v,dxWay()?plain(f):f)};
  R.lots=function(L,n){if(n==='trees'&&dxWay()){L=[...L.filter(m=>!m.pk),...L.filter(m=>m.pk)];const gl=this.gl,A=gl.TEXTURE_2D_ARRAY;if(this.tbU){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(A,this.tB)}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(A,this.tA)}return lots.call(this,L,n)}}
