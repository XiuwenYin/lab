// 读IFC（2x3和4）。FRAMECAD的C型钢逐根处理开口；别的软件导出的读梁、柱、板、墙，认拉伸体、三角网和面片体，不挖门窗洞。单位换成毫米。
// 坐标换成 x向东、y向上、z向南。每根杆件：{d描述, n型号, t类型, len长度, v顶点, f三角面, dk内侧面, open开口方向, box}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const I={o:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]};
const rot=(m,p)=>[0,1,2].map(i=>m.x[i]*p[0]+m.y[i]*p[1]+m.z[i]*p[2]),pt=(m,p)=>rot(m,p).map((v,i)=>v+m.o[i]);
const mul=(a,b)=>({o:pt(a,b.o),x:rot(a,b.x),y:rot(a,b.y),z:rot(a,b.z)});
const inv=m=>{const r={x:[m.x[0],m.y[0],m.z[0]],y:[m.x[1],m.y[1],m.z[1]],z:[m.x[2],m.y[2],m.z[2]],o:[0,0,0]};r.o=rot(r,m.o).map(v=>-v);return r};
function args(s){let i=0;const list=()=>{const a=[];for(;;){while(s[i]===' '||s[i]===','||s[i]==='\n'||s[i]==='\r')i++;if(i>=s.length||s[i]===')'){i++;return a}a.push(val())}};
 const val=()=>{const c=s[i];if(c==='('){i++;return list()}
  if(c==="'"){let r='';i++;for(;;){if(i>=s.length)return r;if(s[i]==="'"){if(s[i+1]==="'"){r+="'";i+=2;continue}i++;return r}r+=s[i++]}}
  let j=i;while(j<s.length&&s[j]!==','&&s[j]!==')'&&s[j]!=='(')j++;const w=s.slice(i,j).trim();if(s[j]==='('){i=j+1;return list()[0]}i=j;
  return w==='$'||w==='*'?null:w[0]==='#'?w:w[0]==='.'?w:+w};
 return list()}
// 平面多边形切三角，凹的也行
function ears(P){const n=P.length,ix=[...Array(n).keys()],T=[];let ar=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];ar+=a[0]*b[1]-a[1]*b[0]}if(ar<0)ix.reverse();
 const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let guard=n*n;
 while(ix.length>3&&guard-->0){let cut=false;for(let i=0;i<ix.length;i++){const m=ix.length,a=ix[(i+m-1)%m],b=ix[i],c=ix[(i+1)%m],k=cr(P[a],P[b],P[c]);if(k<=0){if(Math.abs(k)<1e-9){ix.splice(i,1);cut=true;break}continue}
   if(ix.some(q=>q!==a&&q!==b&&q!==c&&cr(P[a],P[b],P[q])>=0&&cr(P[b],P[c],P[q])>=0&&cr(P[c],P[a],P[q])>=0))continue;T.push([a,b,c]);ix.splice(i,1);cut=true;break}if(!cut)break}
 for(let i=1;i<ix.length-1;i++)T.push([ix[0],ix[i],ix[i+1]]);return T}
const flat=V=>{let n=[0,0,0];for(let i=0;i<V.length;i++){const a=V[i],b=V[(i+1)%V.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}const k=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));return V.map(v=>[v[(k+1)%3],v[(k+2)%3]])};
const uni=s=>String(s).replace(/\\X2\\([0-9A-F]+)\\X0\\/g,(_,h)=>h.match(/.{4}/g).map(c=>String.fromCharCode(parseInt(c,16))).join('')).replace(/\\X\\([0-9A-F]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));
export function readIFC(text){
 if(!/ISO-10303-21/.test(text.slice(0,200)))throw Error('not-ifc');
 if(text.includes('/*'))text=text.replace(/(^|\n)\s*\/\*[\s\S]*?\*\//g,'$1');
 const E=new Map(),re=/#(\d+)\s*=\s*(IFC\w+)\s*\(([\s\S]*?)\)\s*;(?=\s*(?:#|ENDSEC))/g;let m;while(m=re.exec(text))E.set('#'+m[1],{t:m[2],s:m[3],a:null});
 const A=id=>{const e=E.get(id);return e?e.a||(e.a=args(e.s)):[]},T=id=>E.get(id)?.t;
 const fc=/FRAMECAD/i.test(text.slice(0,3000));let scale=1;
 // 长度单位以IFCUNITASSIGNMENT里的为准，英尺英寸要查换算
 const si=k=>{const a=A(k);return a[2]==='.MILLI.'?1:a[2]==='.CENTI.'?10:a[2]==='.DECI.'?100:1000},us=[...E].filter(([,e])=>e.t==='IFCUNITASSIGNMENT').flatMap(([k])=>A(k)[0]||[]);
 for(const k of us){const a=A(k);if(a[1]!=='.LENGTHUNIT.')continue;if(T(k)==='IFCSIUNIT')scale=si(k);else if(T(k)==='IFCCONVERSIONBASEDUNIT'){const q=A(a[3]);scale=q[0]*si(q[1])}break}
 const memo=new Map(),axis=id=>{if(!id)return I;if(memo.has(id))return memo.get(id);const[p,z,x]=A(id),o=[...A(p)[0],0].slice(0,3);let Z=[0,0,1],X=[1,0,0];
  if(T(id)==='IFCAXIS2PLACEMENT2D'){if(z)X=[...A(z)[0],0]}else{if(z)Z=unit(A(z)[0]);if(x)X=A(x)[0]}
  const k=dot(X,Z);X=unit(X.map((v,i)=>v-k*Z[i]));const r={o,x:X,y:cross(Z,X),z:Z};memo.set(id,r);return r};
 const place=id=>{if(!id)return I;const key='P'+id;if(memo.has(key))return memo.get(key);const[p,a]=A(id),r=p?mul(place(p),axis(a)):axis(a);memo.set(key,r);return r};
 // 曲线取成折线，圆弧取几个点
 const curve=id=>{const q=T(id),a=A(id);if(q==='IFCPOLYLINE')return a[0].map(p=>A(p)[0].slice(0,2));
  if(q==='IFCINDEXEDPOLYCURVE'){const L=A(a[0])[0];if(!a[1])return L.map(p=>p.slice(0,2));const r=[];for(const g of a[1])for(const i of Array.isArray(g)?g:[g]){const p=L[i-1];if(p&&r.at(-1)!==p)r.push(p)}return r.map(p=>p.slice(0,2))}
  if(q==='IFCCIRCLE'||q==='IFCELLIPSE'){const M=axis(a[0]),u=a[1],v=q==='IFCCIRCLE'?u:a[2];return[...Array(16)].map((_,i)=>pt(M,[u*Math.cos(i*Math.PI/8),v*Math.sin(i*Math.PI/8),0]).slice(0,2))}
  if(q==='IFCTRIMMEDCURVE'){const e=l=>{const p=(Array.isArray(l)?l:[l]).find(x=>typeof x==='string'&&x[0]==='#');return p&&A(p)[0].slice(0,2)},u=e(a[1]),v=e(a[2]);if(T(a[0])==='IFCLINE'&&u&&v)return[u,v];
   if(T(a[0])==='IFCCIRCLE'||T(a[0])==='IFCELLIPSE'){const c=A(a[0]),M=axis(c[0]),r=c[1],r2=T(a[0])==='IFCCIRCLE'?r:c[2],an=l=>{const n=(Array.isArray(l)?l:[l]).find(x=>typeof x==='number');if(n!==undefined)return n>6.2832?n*Math.PI/180:n*(deg?Math.PI/180:1);const p=e(l),d=[p[0]-M.o[0],p[1]-M.o[1]];return Math.atan2((d[0]*M.y[0]+d[1]*M.y[1])/r2,(d[0]*M.x[0]+d[1]*M.x[1])/r)};let s=an(a[1]),t=an(a[2]);if(a[3]==='.T.'){if(t<=s)t+=2*Math.PI}else if(t>=s)t-=2*Math.PI;const n=Math.max(2,Math.ceil(Math.abs(t-s)/.4));return[...Array(n+1)].map((_,i)=>{const w=s+(t-s)*i/n;return pt(M,[r*Math.cos(w),r2*Math.sin(w),0]).slice(0,2)})}return null}
  if(q==='IFCCOMPOSITECURVE'){const r=[];for(const g of a[0]){const b=A(g),l=curve(b[2]);if(!l)return null;const c=b[1]==='.F.'?[...l].reverse():l;for(const p of c)if(!r.length||Math.hypot(p[0]-r.at(-1)[0],p[1]-r.at(-1)[1])>1e-7)r.push(p)}return r}
  return null};
 const deg=us.some(k=>T(k)==='IFCCONVERSIONBASEDUNIT'&&A(k)[1]==='.PLANEANGLEUNIT.');
 const profile=id=>{const a=A(id),q=T(id);let P,c=false,d2=null;
  if(q==='IFCCSHAPEPROFILEDEF'){const[,,pos,h,b,t,g]=a,H=h/2,B=b/2;c=true;P=[[-B,-H],[B,-H],[B,-H+g],[B-t,-H+g],[B-t,-H+t],[-B+t,-H+t],[-B+t,H-t],[B-t,H-t],[B-t,H-g],[B,H-g],[B,H],[-B,H]];d2=axis(pos)}
  else if(/^IFCRECTANGLE(HOLLOW)?PROFILEDEF$/.test(q)){const[,,pos,x,y]=a;P=[[-x/2,-y/2],[x/2,-y/2],[x/2,y/2],[-x/2,y/2]];d2=axis(pos)}
  else if(q==='IFCCIRCLEPROFILEDEF'){const r=a[3];P=[...Array(10)].map((_,i)=>[r*Math.cos(i*.6283),r*Math.sin(i*.6283)]);d2=axis(a[2])}
  else if(q==='IFCISHAPEPROFILEDEF'||q==='IFCASYMMETRICISHAPEPROFILEDEF'){const as=q[3]==='A',b=a[3]/2,h=a[4]/2,w=a[5]/2,f=a[6],b2=as?a[8]/2:b,f2=as&&a[9]?a[9]:f;P=[[-b,-h],[b,-h],[b,-h+f],[w,-h+f],[w,h-f2],[b2,h-f2],[b2,h],[-b2,h],[-b2,h-f2],[-w,h-f2],[-w,-h+f],[-b,-h+f]];d2=axis(a[2])}
  else if(q==='IFCLSHAPEPROFILEDEF'){const h=a[3]/2,b=(a[4]||a[3])/2,t=a[5];P=[[-b,-h],[b,-h],[b,-h+t],[-b+t,-h+t],[-b+t,h],[-b,h]];d2=axis(a[2])}
  else if(q==='IFCUSHAPEPROFILEDEF'){const h=a[3]/2,b=a[4]/2,w=a[5],f=a[6];P=[[-b,-h],[b,-h],[b,-h+f],[-b+w,-h+f],[-b+w,h-f],[b,h-f],[b,h],[-b,h]];d2=axis(a[2])}
  else if(q==='IFCTSHAPEPROFILEDEF'){const h=a[3]/2,b=a[4]/2,w=a[5]/2,f=a[6];P=[[-w,-h],[w,-h],[w,h-f],[b,h-f],[b,h],[-b,h],[-b,h-f],[-w,h-f]];d2=axis(a[2])}
  else if(q==='IFCZSHAPEPROFILEDEF'){const h=a[3]/2,b=a[4],w=a[5]/2,f=a[6];P=[[-w,-h],[b-w,-h],[b-w,-h+f],[w,-h+f],[w,h],[-b+w,h],[-b+w,h-f],[-w,h-f]];d2=axis(a[2])}
  else if(q==='IFCROUNDEDRECTANGLEPROFILEDEF'){const x=a[3]/2,y=a[4]/2;P=[[-x,-y],[x,-y],[x,y],[-x,y]];d2=axis(a[2])}
  else if(q==='IFCCIRCLEHOLLOWPROFILEDEF'||q==='IFCELLIPSEPROFILEDEF'){const r=a[3],r2=q[3]==='E'?a[4]:r;P=[...Array(12)].map((_,i)=>[r*Math.cos(i*Math.PI/6),r2*Math.sin(i*Math.PI/6)]);d2=axis(a[2])}
  else if(q==='IFCDERIVEDPROFILEDEF'||q==='IFCMIRROREDPROFILEDEF'){const p=profile(a[2]);if(!p)return null;const o=A(a[3]);if(!o.length)return p;const X=o[0]?A(o[0])[0]:[1,0],Y=o[1]?A(o[1])[0]:[-X[1],X[0]],O=A(o[2])[0],k=o[3]||1;p.P=p.P.map(v=>[0,1].map(i=>O[i]+k*(X[i]*v[0]+Y[i]*v[1])));p.c=false;return p}
  else if(q==='IFCCENTERLINEPROFILEDEF'){if(fc)return null;const l=curve(a[2]),t=a[3]/2;if(!l)return null;const o=s=>l.map((p,i)=>{const u=l[Math.max(0,i-1)],w=l[Math.min(l.length-1,i+1)],n=(e,f)=>{const L=Math.hypot(f[0]-e[0],f[1]-e[1])||1;return[-(f[1]-e[1])/L,(f[0]-e[0])/L]},m=i?n(u,p):n(p,w),k=i<l.length-1?n(p,w):m,c=1+m[0]*k[0]+m[1]*k[1];return[p[0]+s*t*(m[0]+k[0])/c,p[1]+s*t*(m[1]+k[1])/c]});P=[...o(1),...o(-1).reverse()]}
  else if(/^IFCARBITRARY/.test(q)){P=curve(a[2]);if(!P||P.length<3)return null;if(Math.hypot(P[0][0]-P.at(-1)[0],P[0][1]-P.at(-1)[1])<1e-6)P.pop()}
  else return null;
  if(d2)P=P.map(p=>pt(d2,[p[0],p[1],0]).slice(0,2));return{P,c,ox:d2?rot(d2,[1,0,0]):[1,0,0]}};
 const solids=(id,M,out)=>{const q=T(id),a=A(id);
  if(q==='IFCMAPPEDITEM'){const[src,op]=a,[org,rep]=A(src),o=A(op),X=o[0]?unit(A(o[0])[0]):[1,0,0],Y=o[1]?unit(A(o[1])[0]):null,Z=o[4]?unit(A(o[4])[0]):Y?cross(X,Y):[0,0,1],k=o[3]||1,sc=(v,q)=>v.map(e=>e*q),t={o:A(o[2])[0],x:sc(X,k),y:sc(Y||cross(Z,X),o[5]||k),z:sc(Z,o[6]||k)};for(const i of A(rep)[3])solids(i,mul(mul(M,t),inv(axis(org))),out)}
  else if(q==='IFCEXTRUDEDAREASOLID'){const p=profile(a[0]);if(!p)return;const F=mul(M,axis(a[1])),dir=unit(A(a[2])[0]),L=a[3];if(!(L>0))return;const n=p.P.length,v=[];for(const e of[0,1])for(const c of p.P)v.push(pt(F,[c[0]+dir[0]*L*e,c[1]+dir[1]*L*e,dir[2]*L*e]));
   const f=[],dk=[];for(let i=0;i<n;i++){const j=(i+1)%n,d=p.c&&i>=3&&i<=7?1:0;f.push([i,j,n+j],[i,n+j,n+i]);dk.push(d,d)}
   const cap=p.c?[[0,1,4],[0,4,5],[1,2,3],[1,3,4],[0,5,6],[0,6,11],[6,7,10],[6,10,11],[7,8,9],[7,9,10]]:ears(p.P);
   cap.forEach(c=>{f.push([c[0],c[2],c[1]],c.map(k=>k+n));dk.push(0,0)});const ax=rot(F,dir),k=Math.hypot(...ax);out.push({v,f,dk,c:p.c,len:L*k,open:p.c?rot(F,p.ox):null,axis:Math.abs(k-1)<1e-6?ax:unit(ax)})}
  else if(q==='IFCBOOLEANCLIPPINGRESULT'||q==='IFCBOOLEANRESULT'){const n0=out.length;solids(a[1],M,out);
   // 半空间切割：把切掉那一侧的顶点沿杆件方向推回切面
   if(a[0]==='.DIFFERENCE.'&&T(a[2])==='IFCHALFSPACESOLID'){const h=A(a[2]),F=mul(M,axis(A(h[0])[0])),n=h[1]==='.T.'?F.z:F.z.map(v=>-v);for(const o of out.slice(n0)){if(!o.axis)continue;const k=dot(n,o.axis);if(Math.abs(k)<.2)continue;o.v=o.v.map(p=>{const d=dot(n,sub(F.o,p));return d>0?p.map((v,i)=>v+o.axis[i]*d/k):p})}}}
  else if(/^IFC(FACETED|ADVANCED)BREP(WITHVOIDS)?$/.test(q))mesh(A(a[0])[0],M,out);
  else if(q==='IFCSHELLBASEDSURFACEMODEL'||q==='IFCFACEBASEDSURFACEMODEL')mesh(a[0].flatMap(h=>A(h)[0]),M,out);
  else if(q==='IFCTRIANGULATEDFACESET'||q==='IFCPOLYGONALFACESET'){const L=A(a[0])[0],f=[];if(q==='IFCTRIANGULATEDFACESET')for(const t of a[3])f.push(t.map(i=>i-1));else for(const k of a[2]){const l=A(k)[0].map(i=>i-1);for(const t of ears(flat(l.map(i=>L[i]))))f.push(t.map(i=>l[i]))}const v=L.map(p=>pt(M,p));out.push({v,f,dk:f.map(()=>0),c:false,len:0,open:null})}};
 // 一组面。带曲面的只取边线上的点，圆柱会变成多边形
 const mesh=(faces,M,out)=>{const v=[],f=[],ix=new Map(),P=p=>{if(T(p)==='IFCVERTEXPOINT')p=A(p)[0];if(!ix.has(p)){ix.set(p,v.length);v.push(pt(M,A(p)[0]))}return ix.get(p)};
  for(const k of faces){const bs=A(k)[0]||[],b=bs.find(x=>T(x)==='IFCFACEOUTERBOUND')||bs[0];if(!b)continue;const lp=A(b)[0];let l;if(T(lp)==='IFCPOLYLOOP')l=A(lp)[0].map(P);else if(T(lp)==='IFCEDGELOOP')l=A(lp)[0].map(o=>{const e=A(o),d=A(e[2]);return P(e[3]==='.F.'?d[1]:d[0])});else continue;if(l.length<3)continue;for(const t of ears(flat(l.map(i=>v[i]))))f.push(t.map(i=>l[i]))}
  if(f.length)out.push({v,f,dk:f.map(()=>0),c:false,len:0,open:null})};
 const S=v=>[v[0]*scale,v[2]*scale,-v[1]*scale],D=v=>v&&[v[0],v[2],-v[1]],list=[];
 // 属于哪一组：装配件，或者由小件拼成的墙、屋架
 const up=new Map();if(!fc)for(const[k,e]of E)if(e.t==='IFCRELAGGREGATES'){const a=A(k);if(/^IFC(ELEMENTASSEMBLY|WALL|WALLSTANDARDCASE|WALLELEMENTEDCASE|ROOF|STAIR|SLABELEMENTEDCASE|CURTAINWALL)$/.test(T(a[4])))for(const c of a[5]||[])up.set(c,a[4])}
 const WANT=fc?/^IFC(BEAM|COLUMN|MEMBER|PLATE|BUILDINGELEMENTPROXY|MECHANICALFASTENER)$/:/^IFC(BEAM|COLUMN|MEMBER|PLATE|WALL|SLAB)(STANDARDCASE|ELEMENTEDCASE)?$|^IFC(BUILDINGELEMENTPROXY|ELEMENTASSEMBLY|BUILDINGELEMENTPART|FOOTING|PILE|ROOF|STAIR|STAIRFLIGHT|RAILING|CURTAINWALL)$/;
 for(const[id,e]of E){if(!WANT.test(e.t))continue;const a=A(id),out=[];if(!a[6]||(fc&&/Strap/i.test(a[2]||'')))continue;const M=place(a[5]);
  for(const r of A(a[6])[2]||[])for(const i of A(r)[3]||[])try{solids(i,M,out)}catch(x){if(fc)throw x}
  let g=null;if(!fc){let k=id;while(up.has(k))k=up.get(k);const b=A(k);g={id:k,t:T(k).slice(3),n:uni(b[2]||''),tag:uni(b[7]||''),o:uni(b[4]||'')}}
  for(const o of out){const v=o.v.map(S);if(!v.length)continue;const lo=[0,1,2].map(i=>v.reduce((q,p)=>Math.min(q,p[i]),1/0)),hi=[0,1,2].map(i=>v.reduce((q,p)=>Math.max(q,p[i]),-1/0));if(!lo.every(isFinite))continue;list.push({e:e.t.slice(3),d:uni(a[3]||''),n:uni(a[2]||''),t:a[4]||'',len:Math.round(o.len*scale),v,f:o.f,dk:o.dk,c:o.c,open:D(o.open),axis:D(o.axis),lo,hi,g,id})}}
 const pj=[...E].find(([,e])=>e.t==='IFCPROJECT');
 return{members:list,project:pj?A(pj[0])[2]||'':'',app:fc?'FRAMECAD':''}}
