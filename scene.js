// 签筒和签子。draw(毫秒, 待机时间) 画出那一刻的画面；动作都由时间算出来，所以能直接跳到结尾。
window.SCENE=(()=>{let last="",lastGold=0;const make=()=>{
// 3D：旧竹签筒和竹签，直接用 WebGL 画，不用外部库
const D=1000,R=47,H=205,SL=212,SW=15,ST=3.2;
const mul=(a,b)=>{const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];r[i*4+j]=s}return r};
const tl=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
const rx=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
const ry=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
const rz=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])};
const all=(...m)=>m.reduce(mul),rad=Math.PI/180;
const cv=document.querySelector('#gl'),dpr=Math.min(3,Math.max(2,devicePixelRatio||2));cv.width=590*dpr;cv.height=844*dpr;
const gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
let draw=()=>{},label=()=>{},gold=0;
if(gl)try{
 const VS=`attribute vec3 p;attribute vec3 n;attribute vec2 u;attribute float m;uniform mat4 M;varying vec3 P,N;varying vec2 U;varying float K;
 void main(){vec4 w=M*vec4(p,1.);P=p;N=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;U=u;K=m;float d=${D}.-w.z;gl_Position=vec4(w.x*${D}./295.,w.y*${D}./422.,1.0690*d-206.9,d);}`;
 const FS=`precision highp float;varying vec3 P,N;varying vec2 U;varying float K;uniform sampler2D tx;uniform float A,ao,sd,gd;
 float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
 float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 n=normalize(N),L=normalize(vec3(-.55,.62,.62));float l=dot(n,L)*.5+.5;l=l*l;vec3 c;float a=A;
 if(K>5.5){float d=length(max(abs(P.xy)-vec2(ao,sd),0.));a=A*exp(-d*d/ (2.*P.z*P.z));gl_FragColor=vec4(vec3(.24,.13,.08)*a,a);return;}
 if(K<.5){ // 筒身：老竹，竖纹、竹节、包浆
  float g=ns(vec2(U.x*150.,P.y*.035))*.6+ns(vec2(U.x*420.,P.y*.06))*.4;
  c=mix(vec3(.66,.42,.17),vec3(.86,.62,.30),g);
  c*=.93+.1*ns(vec2(U.x*9.,P.y*.025));
  float k1=abs(P.y+34.),k2=abs(P.y-62.);float k=min(k1,k2);c*=1.-.42*exp(-k*k/3.)+.10*exp(-(k-5.)*(k-5.)/9.);
  c*=mix(.84,1.,smoothstep(-102.,-70.,P.y));
 }else if(K<1.5){ // 签子
  float g=ns(vec2(P.x*2.2+sd*17.,P.y*.05))*.6+ns(vec2(P.x*5.+sd*9.,P.y*.09))*.4;
  c=mix(vec3(.84,.64,.36),vec3(.95,.79,.52),g)*(.95+.07*h(vec2(sd,3.)));
  float e=70.;float w=ns(vec2(P.x*1.3+sd*7.,P.y*.16));
  c=mix(c,mix(vec3(.50,.115,.075),vec3(.60,.18,.115),w),smoothstep(e-.6,e+.6,P.y));
  if(abs(sd-.5)<.0001)c=mix(c,vec3(.98,.76,.30),gd*smoothstep(e-22.,e+4.,P.y));
  c*=1.-.32*smoothstep(${(SW/2).toFixed(2)}-1.6,${(SW/2).toFixed(2)},abs(P.x)+.0);
  if(U.x>=0.&&abs(sd-.5)<.0001)c=mix(c,vec3(.08,.03,.02),texture2D(tx,vec2(U.x*.5,U.y)).a);
  c*=mix(.42,1.,smoothstep(ao-8.,ao+34.,P.y));
 }else if(K<2.5){ // 红纸签条：褪色、起毛边
  float g=ns(U*vec2(14.,26.))*.5+ns(U*vec2(70.,110.))*.5;c=mix(vec3(.55,.15,.10),vec3(.72,.29,.21),g);
  vec2 b=min(U,1.-U)*vec2(46.,104.);float eg=min(b.x,b.y);if(eg<0.)discard;
  float ln=min(b.x,b.y);c=mix(c,vec3(.17,.07,.05),.75*smoothstep(.9,.3,abs(ln-5.)));
  c=mix(c,vec3(.08,.03,.02),texture2D(tx,vec2(.5+U.x*.5,U.y)).a);
 }else if(K<3.5){float g=ns(vec2(U.x*160.,P.y*.05));c=mix(vec3(.34,.19,.08),vec3(.50,.31,.14),g)*mix(.18,1.,smoothstep(-20.,102.,P.y));} // 筒内
 else{float g=ns(P.xz*vec2(1.1,1.1));c=mix(vec3(.86,.68,.40),vec3(.96,.81,.54),g);} // 筒口切面
 vec3 col=c*(.50+.72*l)*mix(vec3(.96,.90,.88),vec3(1.05,1.01,.94),l);
 gl_FragColor=vec4(col*a,a);}`;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
 const un=k=>gl.getUniformLocation(pr,k),uM=un('M'),uA=un('A'),uO=un('ao'),uS=un('sd'),uG=un('gd');
 // 几何
 const V=[];const tri=(...v)=>v.forEach(x=>V.push(...x));const quad=(a,b,c,d)=>tri(a,b,c,a,c,d);
 function lathe(pf,m,a0=0,a1=2*Math.PI,seg=72,uv){for(let i=0;i<pf.length-1;i++){const[r0,y0]=pf[i],[r1,y1]=pf[i+1],q=Math.hypot(y1-y0,r0-r1)||1,nr=(y1-y0)/q,ny=(r0-r1)/q;
  for(let s=0;s<seg;s++){const v=(r,y,k)=>{const f=k/seg,a=a0+(a1-a0)*f,S=Math.sin(a),C=Math.cos(a);return[r*S,y,r*C,nr*S,ny,nr*C,uv?f:a/(2*Math.PI),uv?(y-uv[0])/(uv[1]-uv[0]):y,m]};
   quad(v(r0,y0,s),v(r0,y0,s+1),v(r1,y1,s+1),v(r1,y1,s))}}}
 const top=H/2,bot=-H/2,pf=[[0,bot],[R-5,bot],[R-1,bot+2],[R,bot+6]];for(let y=bot+10;y<top-1;y+=4){const k=Math.min(Math.abs(y+34),Math.abs(y-62));pf.push([R+2.2*Math.exp(-k*k/20),y])}pf.push([R,top-1.5],[R-1.2,top]);
 lathe(pf,0);lathe([[R-1.2,top],[R-6.5,top]],4);lathe([[R-6.5,top],[R-6.5,bot+6],[0,bot+6]],3);
 const la=.52;lathe([[R+2.7,-60],[R+2.7,44]],2,-la,la,20,[-60,44]);
 const tubeN=V.length/9;
 {const w=SW/2,t=ST/2,h=SL/2,sg=10,pts=[[-w,-h+2],[-w+2,-h],[w-2,-h],[w,-h+2]];for(let i=0;i<=sg;i++){const a=Math.PI*i/sg;pts.push([w*Math.cos(a),h-w+w*Math.sin(a)])}
  const f=(p,z,nz,tx)=>[p[0],p[1],z,0,0,nz,tx?(p[0]+w)/SW:-1,(p[1]+h)/SL,1];
  for(let i=1;i<pts.length-1;i++){tri(f(pts[0],t,1,1),f(pts[i],t,1,1),f(pts[i+1],t,1,1));tri(f(pts[0],-t,-1),f(pts[i+1],-t,-1),f(pts[i],-t,-1))}
  pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=(q[1]-p[1])/l,ny=-(q[0]-p[0])/l,g=(p,z)=>[p[0],p[1],z,nx,ny,0,-1,0,1];quad(g(p,t),g(p,-t),g(q,-t),g(q,t))})}
 const stN=V.length/9-tubeN;
 const shAt=V.length/9;
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());const base=new Float32Array(V);gl.bufferData(gl.ARRAY_BUFFER,(base.length+54)*4,gl.DYNAMIC_DRAW);gl.bufferSubData(gl.ARRAY_BUFFER,0,base);
 [['p',3,0],['n',3,3],['u',2,6],['m',1,8]].forEach(([k,s,o])=>{const l=gl.getAttribLocation(pr,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,36,o*4)});
 // 字的贴图：左半是签上的「第一签」，右半是筒上的「签」
 const tc=document.createElement('canvas');tc.width=512;tc.height=1024;
 let word='';const paint=()=>{const g=tc.getContext('2d');g.clearRect(0,0,512,1024);g.textAlign='center';g.textBaseline='middle';
  g.save();g.scale(256/SW,1024/SL);g.font='11.5px Kai';[...word].forEach((c,i)=>g.fillText(c,SW/2,56+i*16.5));g.restore();
  g.save();g.translate(256,0);g.scale(256/50,1024/104);g.font='40px Brush';g.fillText('签',25,53);g.restore();
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)};
 const tex=gl.createTexture();paint();label=w=>{word=w;paint()};
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 // 21 支签在筒里的位置：固定随机数，每次一样
 let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let i=0;i<9;i++)rnd();
 const S=[];for(let i=0;i<21;i++){const a=i*2.4,r=31*Math.sqrt((i+.5)/21),b=a+rnd()-.5,r2=33*Math.sqrt(rnd());S.push({x:r*Math.sin(a),z:r*Math.cos(a),bx:r2*Math.sin(b),bz:r2*Math.cos(b),y:36+rnd()*20,s:rnd()*2.6-1.3,k:rnd(),lag:30+rnd()*110})}
 const lerp=(a,b,f)=>a+(b-a)*f,cl=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),sm=f=>f*f*(3-2*f);
 const T0=380,PD=230; // 从 T0 开始摇，每 PD 毫秒一下
 const env=t=>sm(cl(t,300,480))*(1-sm(cl(t,2400,2760)));
 const jk=t=>env(t)*Math.sin((t-T0)/PD*2*Math.PI);
 function tubeM(t,idle){const out=sm(cl(t,3700,4220));
  const tilt=lerp(27,122,sm(cl(t,0,430)))+8*sm(cl(t,430,1700))+6*jk(t-50)+idle*1.1-out*20,ax=17*jk(t);
  const a=tilt*rad,cx=88+14*sm(cl(t,0,430))+out*330,cy=176+44*sm(cl(t,0,430))+out*150;
  return all(tl(cx-Math.sin(a)*ax,cy+Math.cos(a)*ax,0),rz(a),rx(27*rad),ry((8+9*jk(t-90))*rad))}
 const localS=(s,out,w=0)=>{const yy=(s.bx-s.x)/SL+w,zz=(s.bz-s.z)/SL;return all(tl((s.x+s.bx)/2,s.y+out,(s.z+s.bz)/2),rz(yy),rx(-zz),ry(s.s))};
 const hero={x:-10,z:14,bx:-4,bz:16,y:44,s:Math.PI+.25,k:.5,lag:20};
 const STEP=[6,8,10,13,16,20,24];
 function heroOut(t){let o=0;STEP.forEach((d,k)=>{const a=T0+k*PD;o+=d*sm(cl(t,a+.22*PD,a+.55*PD))-.3*d*sm(cl(t,a+.68*PD,a+PD))}); // 甩出一截，又缩回一点
  return o+105*Math.pow(cl(t,LOOSE,REL),2)} // 松了，自己往下滑
 const LOOSE=T0+7.2*PD,REL=LOOSE+230,LAND=REL+540,REST={x:-4,y:-74,z:470,a:14*rad};
 const m0=mul(tubeM(REL,0),localS(hero,heroOut(REL),.035*jk(REL-70))),a0=Math.atan2(-m0[4],m0[5]);
 const hm3=(a,b,u,v,f)=>{const g=f*f,h=g*f;return(2*h-3*g+1)*a+(h-2*g+f)*u+(3*g-2*h)*b+(h-g)*v};
 function heroM(t,idle){if(t<REL)return mul(tubeM(t,idle),localS(hero,heroOut(t),.035*jk(t-70)));
  const f=cl(t,REL,LAND),b1=cl(t,LAND,LAND+190),b2=cl(t,LAND+190,LAND+300),roll=sm(cl(t,3270,3680)),go=cl(t,4180,4430);
  const x=hm3(m0[12],REST.x,-190,70,f)+10*Math.sin(Math.PI*roll),y=hm3(m0[13],REST.y,-170,-300,f)+88*b1*(1-b1)+26*b2*(1-b2)+16*Math.sin(Math.PI*roll)-go*go*60,z=lerp(m0[14],REST.z,f*f*(1.6-.6*f));
  const ang=lerp(a0,REST.a+2*Math.PI,f)+.07*Math.sin(Math.PI*b1)*(1-b1);
  return all(tl(x,y,z),rz(ang),rx(lerp(27,-6,f)*rad+.12*Math.sin(Math.PI*b1)),ry(lerp(Math.PI+.25,Math.PI,sm(f))+Math.PI*roll))}
 function shadow(M,hw,hh,soft,a){const e=soft*3,q=[[-hw-e,-hh-e],[hw+e,-hh-e],[hw+e,hh+e],[-hw-e,-hh-e],[hw+e,hh+e],[-hw-e,hh+e]],v=[];q.forEach(([x,y])=>v.push(x,y,soft,0,0,1,0,0,6));
  gl.bufferSubData(gl.ARRAY_BUFFER,base.length*4,new Float32Array(v));gl.uniformMatrix4fv(uM,false,M);gl.uniform1f(uA,a);gl.uniform1f(uO,hw);gl.uniform1f(uS,hh);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,shAt,6);gl.depthMask(true)}
 const stick=(M,ao,s,a=1)=>{gl.uniformMatrix4fv(uM,false,M);gl.uniform1f(uA,a);gl.uniform1f(uO,ao);gl.uniform1f(uS,s);gl.drawArrays(gl.TRIANGLES,tubeN,stN)};
 draw=(t,idleT=0)=>{gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(t>=4430)return;gl.uniform1f(uG,gold*sm(cl(t,900,1700)));
  const idle=Math.sin(idleT/1400),M=tubeM(t,idle),fade=1-sm(cl(t,4180,4430));
  if(t<4220){const sM=mul(tl(26,-44,-130),M);sM[14]=-130;const f=new Float32Array(sM);const an=Math.atan2(-M[4],M[5]);shadow(all(tl(M[12]+20,M[13]-46,-140),rz(an)),R-32,H/2-42,25,.24);
   gl.uniformMatrix4fv(uM,false,M);gl.uniform1f(uA,1);gl.uniform1f(uO,0);gl.uniform1f(uS,0);gl.drawArrays(gl.TRIANGLES,0,tubeN);
   S.forEach((s,i)=>{const sl=(6+24*s.k)*sm(cl(t,300+s.lag*3,1900)),tw=t==0?6*Math.pow(Math.max(0,Math.sin(idleT/900+i*1.7)),24)*(i%4==0):0,o=sl+tw+11*jk(t-40-s.lag)*(.4+s.k);stick(mul(M,localS(s,o,.05*jk(t-60-s.lag)*(s.k-.5))),H/2-s.y-o,s.k)})}
  const hm=heroM(t,idle);
  if(t>=REL){const an=Math.atan2(-hm[4],hm[5]),near=cl(t,REL+250,LAND),lift=Math.max(0,hm[13]-REST.y);
   const w=SW/2*Math.max(.25,Math.abs(hm[0]*Math.cos(an)+hm[1]*Math.sin(an)));
   shadow(all(tl(REST.x+5+lift*.05,REST.y-7-Math.min(0,REST.y-hm[13])*-.1,REST.z-8),rz(an)),w,SL/2-4,3+Math.min(16,lift*.12),.34*near*near*fade)}
  stick(hm,t<REL?H/2-hero.y-heroOut(t):-999,.5,t<REL?1:fade)};
}catch(e){draw=()=>{}} // 不支持 3D 时，照样能抽签看签
return{draw:(t,i)=>draw(t,i),label:w=>label(w),gold:v=>{gold=v},cv};
};
let now=make();
// 切去聊天再回来，手机可能把 3D 画面回收掉：换一块新画布重画
const guard=()=>now.cv.addEventListener('webglcontextlost',()=>{const again=()=>{if(document.hidden)return;document.removeEventListener('visibilitychange',again);
 const c=document.createElement('canvas');c.id='gl';c.setAttribute('aria-hidden','true');now.cv.replaceWith(c);now=make();guard();now.gold(lastGold);now.label(last)};
 document.addEventListener('visibilitychange',again);setTimeout(again,60)});
guard();
return{draw:(t,i)=>now.draw(t,i),label:w=>{last=w;now.label(w)},gold:v=>{lastGold=v;now.gold(v)}};
})();
