"use strict";
// THE FINE LAND AMONG THE MOUNTAINS IN ONE ORDER: its squares were sent to the card one after the other, twice in every picture. They now lie side by side in one
// large buffer, so that all the visible ones go out in a single order
Object.assign(Horizon.prototype,{
  tileRow(T){const gl=this.R.gl,Z=this.tz||(this.tz={V:0,vb:null,vao:null,cap:0,free:[],own:new Map(),src:null});if(Z.src===T)return Z;Z.src=T;let V=0;for(const m of T)V=Math.max(V,m.n);if(!V){Z.own.clear();return Z}
    let all=false;if(V>Z.V||T.length>Z.cap){all=true;Z.V=Math.max(V,Z.V);Z.cap=Math.max(16,Math.ceil(T.length*1.4));if(!Z.vao){Z.vao=gl.createVertexArray();Z.vb=gl.createBuffer()}gl.bindVertexArray(Z.vao);gl.bindBuffer(gl.ARRAY_BUFFER,Z.vb);gl.bufferData(gl.ARRAY_BUFFER,Z.cap*Z.V*36,gl.STATIC_DRAW);for(const[l,s,y,nm,of]of[[0,3,gl.FLOAT,false,0],[1,4,gl.FLOAT,false,12],[2,1,gl.FLOAT,false,28],[3,4,gl.UNSIGNED_BYTE,true,32]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,y,nm,36,of)}gl.bindVertexArray(null)}
    const live=new Set(T);if(all){Z.own.clear();Z.free=Array.from({length:Z.cap},(_,i)=>Z.cap-1-i)}else for(const[m,s]of Z.own)if(!live.has(m)){Z.own.delete(m);Z.free.push(s)}
    gl.bindBuffer(gl.COPY_WRITE_BUFFER,Z.vb);for(const m of T){if(Z.own.has(m))continue;const s=Z.free.pop();Z.own.set(m,s);if(m.n){gl.bindBuffer(gl.COPY_READ_BUFFER,m.vb);gl.copyBufferSubData(gl.COPY_READ_BUFFER,gl.COPY_WRITE_BUFFER,0,s*Z.V*36,m.n*36)}}gl.bindBuffer(gl.COPY_WRITE_BUFFER,null);gl.bindBuffer(gl.COPY_READ_BUFFER,null);return Z}
});
// balls round six rings at a time: most of the far land is settled with a few of them
Horizon.prototype.blocks=function(B){if(B.ZB)return B.ZB;const{K,P,Z}=B,m=Math.ceil((K-1)/6),O=new Float32Array(m*P*4);for(let b=0;b<m;b++)for(let q=0;q<P;q++){let x=0,y=0,z=0,n=0;for(let j=b*6;j<Math.min(K-1,b*6+6);j++){const k=(j*P+q)*4;x+=Z[k];y+=Z[k+1];z+=Z[k+2];n++}x/=n;y/=n;z/=n;let r=0;for(let j=b*6;j<Math.min(K-1,b*6+6);j++){const k=(j*P+q)*4;r=Math.max(r,Math.hypot(Z[k]-x,Z[k+1]-y,Z[k+2]-z)+Z[k+3])}O.set([x,y,z,r*1.0001],(b*P+q)*4)}return B.ZB=O};
