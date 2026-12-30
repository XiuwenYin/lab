// 读FRAMECAD导出的IFC2x3。只处理它用到的几何：C型截面和多边形截面拉伸、面片体。单位换成毫米。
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
export function readIFC(text){
 if(!/ISO-10303-21/.test(text.slice(0,200)))throw Error('not-ifc');
 const E=new Map(),re=/#(\d+)\s*=\s*(IFC\w+)\s*\(([\s\S]*?)\)\s*;(?=\s*(?:#|ENDSEC))/g;let m;while(m=re.exec(text))E.set('#'+m[1],{t:m[2],s:m[3],a:null});
 const A=id=>{const e=E.get(id);return e?e.a||(e.a=args(e.s)):[]},T=id=>E.get(id)?.t;
 let scale=1;for(const[k,e]of E)if(e.t==='IFCSIUNIT'){const a=A(k);if(a[1]==='.LENGTHUNIT.'){scale=a[2]==='.MILLI.'?1:a[2]==='.CENTI.'?10:1000;break}}
 const memo=new Map(),axis=id=>{if(!id)return I;if(memo.has(id))return memo.get(id);const[p,z,x]=A(id),o=[...A(p)[0],0].slice(0,3);let Z=[0,0,1],X=[1,0,0];
  if(T(id)==='IFCAXIS2PLACEMENT2D'){if(z)X=[...A(z)[0],0]}else{if(z)Z=unit(A(z)[0]);if(x)X=A(x)[0]}
  const k=dot(X,Z);X=unit(X.map((v,i)=>v-k*Z[i]));const r={o,x:X,y:cross(Z,X),z:Z};memo.set(id,r);return r};
 const place=id=>{if(!id)return I;const key='P'+id;if(memo.has(key))return memo.get(key);const[p,a]=A(id),r=p?mul(place(p),axis(a)):axis(a);memo.set(key,r);return r};
 const profile=id=>{const a=A(id),q=T(id);let P,c=false,d2=null;
  if(q==='IFCCSHAPEPROFILEDEF'){const[,,pos,h,b,t,g]=a,H=h/2,B=b/2;c=true;P=[[-B,-H],[B,-H],[B,-H+g],[B-t,-H+g],[B-t,-H+t],[-B+t,-H+t],[-B+t,H-t],[B-t,H-t],[B-t,H-g],[B,H-g],[B,H],[-B,H]];d2=axis(pos)}
  else if(/^IFCRECTANGLE(HOLLOW)?PROFILEDEF$/.test(q)){const[,,pos,x,y]=a;P=[[-x/2,-y/2],[x/2,-y/2],[x/2,y/2],[-x/2,y/2]];d2=axis(pos)}
  else if(q==='IFCCIRCLEPROFILEDEF'){const r=a[3];P=[...Array(10)].map((_,i)=>[r*Math.cos(i*.6283),r*Math.sin(i*.6283)]);d2=axis(a[2])}
  else if(/^IFCARBITRARY/.test(q)&&T(a[2])==='IFCPOLYLINE'){P=A(a[2])[0].map(p=>A(p)[0].slice(0,2));if(Math.hypot(P[0][0]-P.at(-1)[0],P[0][1]-P.at(-1)[1])<1e-6)P.pop()}
  else return null;
  if(d2)P=P.map(p=>pt(d2,[p[0],p[1],0]).slice(0,2));return{P,c,ox:d2?rot(d2,[1,0,0]):[1,0,0]}};
 const solids=(id,M,out)=>{const q=T(id),a=A(id);
  if(q==='IFCMAPPEDITEM'){const[src,op]=a,[org,rep]=A(src),o=A(op),X=o[0]?unit(A(o[0])[0]):[1,0,0],Y=o[1]?unit(A(o[1])[0]):null,Z=o[4]?unit(A(o[4])[0]):Y?cross(X,Y):[0,0,1],t={o:A(o[2])[0],x:X,y:Y||cross(Z,X),z:Z};for(const i of A(rep)[3])solids(i,mul(mul(M,t),inv(axis(org))),out)}
  else if(q==='IFCEXTRUDEDAREASOLID'){const p=profile(a[0]);if(!p)return;const F=mul(M,axis(a[1])),dir=unit(A(a[2])[0]),L=a[3];if(!(L>0))return;const n=p.P.length,v=[];for(const e of[0,1])for(const c of p.P)v.push(pt(F,[c[0]+dir[0]*L*e,c[1]+dir[1]*L*e,dir[2]*L*e]));
   const f=[],dk=[];for(let i=0;i<n;i++){const j=(i+1)%n,d=p.c&&i>=3&&i<=7?1:0;f.push([i,j,n+j],[i,n+j,n+i]);dk.push(d,d)}
   const cap=p.c?[[0,1,4],[0,4,5],[1,2,3],[1,3,4],[0,5,6],[0,6,11],[6,7,10],[6,10,11],[7,8,9],[7,9,10]]:[...Array(n-2)].map((_,i)=>[0,i+1,i+2]);
   cap.forEach(c=>{f.push([c[0],c[2],c[1]],c.map(k=>k+n));dk.push(0,0)});out.push({v,f,dk,c:p.c,len:L,open:p.c?rot(F,p.ox):null,axis:rot(F,dir)})}
  else if(q==='IFCBOOLEANCLIPPINGRESULT'||q==='IFCBOOLEANRESULT'){const n0=out.length;solids(a[1],M,out);
   // 半空间切割：把切掉那一侧的顶点沿杆件方向推回切面
   if(a[0]==='.DIFFERENCE.'&&T(a[2])==='IFCHALFSPACESOLID'){const h=A(a[2]),F=mul(M,axis(A(h[0])[0])),n=h[1]==='.T.'?F.z:F.z.map(v=>-v);for(const o of out.slice(n0)){if(!o.axis)continue;const k=dot(n,o.axis);if(Math.abs(k)<.2)continue;o.v=o.v.map(p=>{const d=dot(n,sub(F.o,p));return d>0?p.map((v,i)=>v+o.axis[i]*d/k):p})}}}
  else if(q==='IFCFACETEDBREP'){const v=[],f=[],ix=new Map();for(const fc of A(a[0])[0]){const loop=A(A(A(fc)[0][0])[0])[0].map(p=>{if(!ix.has(p)){ix.set(p,v.length);v.push(pt(M,A(p)[0]))}return ix.get(p)});for(let i=1;i<loop.length-1;i++)f.push([loop[0],loop[i],loop[i+1]])}out.push({v,f,dk:f.map(()=>0),c:false,len:0,open:null})}};
 const S=v=>[v[0]*scale,v[2]*scale,-v[1]*scale],D=v=>v&&[v[0],v[2],-v[1]],list=[];
 for(const[id,e]of E){if(!/^IFC(BEAM|COLUMN|MEMBER|PLATE|BUILDINGELEMENTPROXY|MECHANICALFASTENER)$/.test(e.t))continue;const a=A(id),out=[];if(!a[6])continue;const M=place(a[5]);
  for(const r of A(a[6])[2]||[])for(const i of A(r)[3]||[])solids(i,M,out);
  for(const o of out){const v=o.v.map(S);if(!v.length)continue;const lo=[0,1,2].map(i=>Math.min(...v.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...v.map(p=>p[i])));list.push({e:e.t.slice(3),d:a[3]||'',n:a[2]||'',t:a[4]||'',len:Math.round(o.len*scale),v,f:o.f,dk:o.dk,c:o.c,open:D(o.open),axis:D(o.axis),lo,hi})}}
 const pj=[...E].find(([,e])=>e.t==='IFCPROJECT');
 return{members:list,project:pj?A(pj[0])[2]||'':'',app:/FRAMECAD/i.test(text.slice(0,3000))?'FRAMECAD':''}}
