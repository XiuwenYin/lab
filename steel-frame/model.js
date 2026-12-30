// 把杆件归成一件件（墙、桁架、楼梯板……），配上图纸页码，算相邻、齐平、错开，找出容易忽略的地方
const near=(a,b,t=2)=>Math.abs(a-b)<=t,sum=o=>Object.values(o).reduce((a,b)=>a+b,0),mid=(m,i)=>(m.lo[i]+m.hi[i])/2;
export const base=n=>n.split('#')[0];
const boxOf=l=>[0,1,2].map(i=>Math.min(...l.map(m=>m.lo[i]))).concat([0,1,2].map(i=>Math.max(...l.map(m=>m.hi[i]))));
// 连续的一段杆件长度和料单一致就算同一件，长度允许差1 mm
const fits=(l,cut)=>{const c=Object.entries(cut).map(([k,v])=>[+k,v]);for(const m of l){const q=c.filter(a=>a[1]>0&&near(a[0],m.len,1)).sort((a,b)=>Math.abs(a[0]-m.len)-Math.abs(b[0]-m.len))[0];if(!q)return false;q[1]--}return c.every(a=>!a[1])};
const cutOf=p=>{const c={};for(const k in p.cut)c[k]=p.cut[k]/p.q;return c};
// 别的软件导出的IFC：有装配件按装配件归，没有就一个构件一件。名字能和图纸编号对上就用编号
const clean=s=>String(s).replace(/[<>&"'#]/g,' ').replace(/\s+/g,' ').trim();
const KW=[[/truss|rafter|屋架/i,'truss'],[/stair|楼梯/i,'stair'],[/joist|bearer|搁栅/i,'joist'],[/wall|panel|frame|墙/i,'wall']];
// 斜放的三角网，外框是空的，不能拿来判断贴着没有
const boxy=m=>{let t=0,s=0;for(const f of m.f){const[a,b,c]=f.map(i=>m.v[i]),u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n);t+=l;if(Math.max(...n.map(Math.abs))>l*.999)s+=l}return s>t*.6};
function generic(ms,pages){const G=new Map();for(const m of ms){if(!m.axis)m.bad=!boxy(m);const k=m.g?.id||m.id;if(!G.has(k))G.set(k,[]);G.get(k).push(m)}
 const by=new Map();for(const l of G.values()){const m=l[0],g=m.g||{},own=[g.n,g.tag,m.d,g.o].map(clean).filter(Boolean),tok=own.flatMap(s=>s.split(/[\s:,/_]+/)),pg=tok.find(t=>pages[t]);let n=pg||own.find(s=>/^[A-Z]{1,3}-?\d{1,4}$/.test(s));
   if(!n){n=own[0]||m.e;const q=n.split(':');if(q.length>1&&/^\d+$/.test(q.at(-1)))q.pop();n=q.at(-1).trim()||m.e}n=n.slice(0,40);if(n[0]==='?')n='_'+n;
   const b=boxOf(l),d=[b[3]-b[0],b[4]-b[1],b[5]-b[2]],th=Math.min(d[0],d[2]),len=Math.max(d[0],d[2]),T=g.t||m.e;
   const k=m.k?m.k:T.startsWith('WALL')?'wall':/^STAIR|RAIL/.test(T)?'stair':KW.find(q=>q[0].test(own.join(' ')))?.[1]||(l.length===1&&/^COLUMN/.test(m.e)||(d[1]>1500&&len<500)?'col':l.length>2&&d[1]>1200&&th<400?'wall':/^(BEAM|MEMBER)/.test(m.e)||(len>1000&&th<400&&d[1]<900)?'joist':'other');
   if(!by.has(n))by.set(n,[]);by.get(n).push({l,k,b})}
 const out=[];for(const[n,a]of by){a.sort((p,q)=>Math.abs(p.b[1]-q.b[1])>50?p.b[1]-q.b[1]:Math.abs(p.b[2]-q.b[2])>5?p.b[2]-q.b[2]:p.b[0]-q.b[0]);a.forEach((x,i)=>out.push({n:a.length>1?n+'#'+(i+1):n,l:x.l,k0:x.k,x:x.l[0].x}))}return out}
export function build(ifc,plan){const fc=ifc.app==='FRAMECAD';
 const pages={},P=plan||[];P.forEach(p=>{if(p.mark&&!pages[p.mark])pages[p.mark]=p});
 const named={},loose=[],cols=[];
 for(const m of fc?ifc.members:[]){const a=m.d.match(/^([A-Z][A-Za-z]{0,2}\d+)(?:-|$)/);
  if(/^SHS|^RHS|^\d*\s*UB|^PFC/i.test(m.d)||(!m.c&&/Column/i.test(m.n)))cols.push(m);else if(a)(named[a[1]]=named[a[1]]||[]).push(m);else if(m.c)loose.push(m)}
 const parts=fc?[]:generic(ifc.members,pages);const add=(n,l)=>parts.push({n,l});
 for(const n in named){const l=named[n],p=pages[n],k=p&&p.q>1?l.length/p.q:0;if(k&&Number.isInteger(k))for(let i=0;i<p.q;i++)add(n+'#'+(i+1),l.slice(i*k,i*k+k));else add(n,l)}
 // 没写编号的：桁架和楼梯板。按文件里的先后切段，和每张单件图的料单对
 const T=Object.values(pages).filter(p=>!named[p.mark]&&p.cut&&Object.keys(p.cut).length).map(p=>({p,c:cutOf(p),k:Math.round(sum(p.cut)/p.q)})).sort((a,b)=>b.k-a.k),hit=[];let un=[];
 for(let i=0;i<loose.length;){let t=null;for(const c of T){const w=loose.slice(i,i+c.k);if(w.length===c.k&&fits(w,c.c)){t=c;break}}if(t){hit.push({t,l:loose.slice(i,i+t.k)});i+=t.k}else un.push(loose[i++])}
 // 料单相同的几块（踏步板）用图上的标高分
 const byName={};for(const h of hit){const same=T.filter(c=>c.k===h.t.k&&JSON.stringify(c.c)===JSON.stringify(h.t.c)),y=boxOf(h.l)[1];const b=same.length>1?same.sort((a,b)=>Math.abs((a.p.rl??1e9)-y)-Math.abs((b.p.rl??1e9)-y))[0]:h.t;(byName[b.p.mark]=byName[b.p.mark]||[]).push(h.l)}
 for(const n in byName){const g=byName[n];if(g.length===1&&pages[n].q===1)add(n,g[0]);else g.sort((a,b)=>{const p=boxOf(a),q=boxOf(b);return Math.abs(p[2]-q[2])>5?p[2]-q[2]:p[0]-q[0]}).forEach((l,i)=>add(n+'#'+(i+1),l))}
 // 还认不出的，挨着的归到一起，标成“？”
 while(un.length){const g=[un.shift()];for(let i=0;i<g.length;i++)un=un.filter(m=>{const t=[0,1,2].every(a=>m.lo[a]<=g[i].hi[a]+3&&m.hi[a]>=g[i].lo[a]-3);if(t)g.push(m);return!t});add('?'+(parts.filter(p=>p.n[0]==='?').length+1),g)}
 const post=cols.filter(m=>m.hi[1]-m.lo[1]>1000),pc={};post.sort((a,b)=>a.lo[2]-b.lo[2]||a.lo[0]-b.lo[0]).forEach((m,i)=>add('SHS#'+(i+1),[m]));
 for(const p of parts){const b=base(p.n);p.page=pages[b]||null;p.kind=p.k0?p.k0:/^SHS/.test(b)?'col':b[0]==='?'?'other':/^J/.test(b)?'joist':/^Tr/.test(b)?'truss':p.page?({FLOOR:'joist',TRUSS:'truss',STAIRS:'stair'}[p.page.sheet]||(/^C/.test(b)?'stair':'wall')):/^W/.test(b)?'wall':'stair';p.b=boxOf(p.l)}
 for(const m of cols)if(!post.includes(m)){const q=post.map((c,i)=>[Math.hypot(mid(c,0)-mid(m,0),mid(c,2)-mid(m,2)),i]).sort((a,b)=>a[0]-b[0])[0];if(q&&q[0]<600)parts.find(p=>p.n==='SHS#'+(q[1]+1)).l.push(m)}
 // 立放的大梁：导出时常是躺着的，转回竖直
 if(fc)for(const p of parts)if(p.kind==='wall')for(const m of p.l)if(m.t==='BEAM'&&m.c){const a=p.b,ns=(p.l.filter(x=>x.t!=='BEAM'));if(!ns.length)continue;const w=boxOf(ns),i=w[3]-w[0]>w[5]-w[2]?2:0,H=m.hi[i]-m.lo[i],th=w[i+3]-w[i];if(H>th+30){const c=(m.lo[i]+m.hi[i])/2,y=(m.lo[1]+m.hi[1])/2,cw=(w[i]+w[i+3])/2,near0=Math.abs(m.lo[i]-w[i])<Math.abs(m.hi[i]-w[i+3]);m.v=m.v.map(v=>{const q=[...v];q[i]=cw+(v[1]-y);q[1]=m.lo[1]+(v[i]-m.lo[i]);return q});m.lo=[0,1,2].map(k=>Math.min(...m.v.map(v=>v[k])));m.hi=[0,1,2].map(k=>Math.max(...m.v.map(v=>v[k])));p.b=boxOf(p.l)}}
 // 分栋：平面上离得远的算另一栋，各自从0起算坐标
 const f=parts.map((_,i)=>i),find=i=>f[i]===i?i:f[i]=find(f[i]);
 for(let i=0;i<parts.length;i++)for(let j=0;j<i;j++){const a=parts[i].b,b=parts[j].b;if(!fc||Math.max(a[0],b[0])-Math.min(a[3],b[3])<1200&&Math.max(a[2],b[2])-Math.min(a[5],b[5])<1200)f[find(i)]=find(j)}
 const g={};parts.forEach((p,i)=>(g[find(i)]=g[find(i)]||[]).push(p));const blds=Object.values(g).sort((a,b)=>b.length-a.length);
 // 布置图：每个编号在哪一页、属于哪个标题
 const where={};for(const p of P)if(p.labels&&p.titles)for(const[n,x,y,w,h]of p.labels){if(where[n])continue;const t=p.titles.filter(t=>/FRAME|TRUSS/.test(t[0])&&!/BRACING/.test(t[0]));if(t.length)where[n]={p:p.n,t:t.sort((a,b)=>Math.abs(a[1]-x)-Math.abs(b[1]-x))[0][0]}}
 for(const p of P)if(p.labels&&!p.titles)for(const[n]of p.labels)if(!where[n])where[n]={p:p.n,t:''};
 const jt=parts.filter(p=>p.kind==='joist').map(p=>p.b[4]),lim=jt.length?Math.max(...jt)-100:2900;
 const B=blds.map((l,i)=>{const a=boxOf(l.flatMap(p=>p.l)),t=l.map(p=>where[base(p.n)]?.t||'');const gar=t.filter(x=>/GARAGE/.test(x)).length>l.length/4;
  // 整块平移到从0开始，y不动
  for(const p of l){for(const m of p.l){m.v=m.v.map(v=>[v[0]-a[0],v[1],v[2]-a[2]]);m.lo=[m.lo[0]-a[0],m.lo[1],m.lo[2]-a[2]];m.hi=[m.hi[0]-a[0],m.hi[1],m.hi[2]-a[2]]}p.b=boxOf(p.kind==='col'?p.l.slice(0,1):p.l);p.bd=i}
  return{gar,W:a[3]-a[0],D:a[5]-a[2],H:a[4]}});
 for(const p of parts){const q=p.page,b=p.b;p.up=!fc?false:p.kind==='truss'||(p.kind!=='joist'&&b[1]>=lim);p.lay=p.x?.pg||where[base(p.n)]?.p||0;p.kg=q?.kg||0;
  p.o=b[3]-b[0]>=b[5]-b[2]?0:2;
  if(p.kind==='wall'&&q){p.dir=q.dir||'';if(p.dir)p.o=/[NS]-/.test(p.dir)?2:0;p.L=q.L;p.h=q.h;if(near(b[1]+q.h,b[4],6))b[4]=b[1]+q.h;if(near(b[1],Math.round(b[1]),1))b[1]=Math.round(b[1])}
  else{p.dir=p.kind==='joist'||p.kind==='truss'?(p.o===0?'W-E':'N-S'):q?.dir||'';p.L=Math.round(b[p.o+3]-b[p.o]);p.h=p.kind==='joist'&&q&&fc?345:Math.round(b[4]-b[1])}
  if(p.kind==='joist'){const ch=p.l.filter(m=>m.hi[1]-m.lo[1]<60&&m.len>300);if(ch.length){b[1]=Math.min(...ch.map(m=>m.lo[1]));b[4]=Math.max(...ch.map(m=>m.hi[1]))}p.h=Math.round(b[4]-b[1])}
  if(p.x?.beam)p.L=p.x.beam.len;
  p.rev=p.dir==='S-N'||p.dir==='E-W';
  p.al=p.l.filter(m=>!m.axis?!m.bad:(Math.max(...m.axis.map(Math.abs))>.9995&&(!m.open||Math.max(...m.open.map(Math.abs))>.9995)));
  if(q&&q.cut){const c=cutOf(q),miss=[];for(const m of p.l.filter(m=>m.t!=='BEAM')){const k=Object.keys(c).filter(k=>c[k]>0&&near(+k,m.len,1))[0];if(k)c[k]--;else miss.push(m.len)}if(miss.length<p.l.length/3){p.ok=!miss.length;p.miss=miss}}}
 parts.sort((a,b)=>{const A=base(a.n),C=base(b.n);return A===C?a.n.localeCompare(b.n,'en',{numeric:true}):A.localeCompare(C,'en',{numeric:true})});
 const cnt={};parts.forEach(p=>{const k=base(p.n);cnt[k]=(cnt[k]||0)+1;p.i=0});
 const K=relate(parts);return{parts,cnt,B,K,P,fc,src:ifc.src||'',q:ifc.q,un:parts.filter(p=>p.kind==='other').length,project:ifc.project}}
// 相邻关系：[甲序号,乙序号,法向轴,间隙,乙在哪侧,接触范围,[[轴,低0高1,乙减甲]]]
function relate(ps){const out=[],isT=p=>p.kind==='joist'||p.kind==='truss';ps=ps.map(p=>p.kind==='rafter'?{...p,bd:-1-Math.random()}:p);
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const A=ps[i],B=ps[j];if(A.bd!==B.bd||(isT(A)&&A.kind===B.kind))continue;let far=false;for(let x=0;x<3;x++)if(Math.max(A.b[x],B.b[x])-Math.min(A.b[x+3],B.b[x+3])>80)far=true;if(far)continue;
  const H=[[],[],[]];for(const m of A.al)for(const n of B.al){const ov=[0,1,2].map(x=>Math.min(m.hi[x],n.hi[x])-Math.max(m.lo[x],n.lo[x]));if(Math.min(...ov)<-30)continue;for(let x=0;x<3;x++){const y=(x+1)%3,z=(x+2)%3;if(ov[y]>12&&ov[z]>12&&ov[x]>-30&&ov[x]<8)H[x].push([-ov[x],ov[y]*ov[z],m,n])}}
  for(let x=0;x<3;x++){if(!H[x].length)continue;const g0=Math.min(...H[x].map(h=>h[0])),h=H[x].filter(q=>q[0]<g0+8);if(h.reduce((a,q)=>a+q[1],0)<1500)continue;
   const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let sd=0;for(const[,,m,n]of h){for(let a=0;a<3;a++){const l=Math.max(m.lo[a],n.lo[a]),u=Math.min(m.hi[a],n.hi[a]);lo[a]=Math.min(lo[a],l,u);hi[a]=Math.max(hi[a],l,u)}sd+=mid(n,x)-mid(m,x)}
   const gs=h.map(q=>q[0]).sort((a,b)=>a-b),gap=Math.round(gs[gs.length>>1]),jt=isT(A)||isT(B),y1=x===0?[2]:x===2?[0]:[];
   if(jt&&x!==1&&y1.length&&hi[y1[0]]-lo[y1[0]]<40)continue;
   const loc=p=>{if(!isT(p)||x===1)return p.b;const m=p.al.filter(m=>m.hi[0]>lo[0]-90&&m.lo[0]<hi[0]+90&&m.hi[2]>lo[2]-90&&m.lo[2]<hi[2]+90),b=[...p.b];if(m.length){b[4]=Math.max(...m.map(q=>q.hi[1]));if(near(b[4],p.b[4],5))b[4]=p.b[4]}return b};
   const a=loc(A),b=loc(B),fl=[];for(let o=0;o<3;o++){if(o===x||(jt&&o!==1))continue;for(const s of[0,1]){const d=b[o+3*s]-a[o+3*s];if(Math.abs(d)<=5)fl.push([o,s,0]);else if(Math.abs(d)<=(o===1?60:30)&&!(o===1&&(!s||A.kind==='col'||B.kind==='col')))fl.push([o,s,Math.round(d)])}}
   out.push([i,j,x,gap,sd>0?1:-1,[...lo,...hi].map(Math.round),fl])}}
 return out}
// 墙上的位置：离左端多少。左右按单件图的方向
export const span=(p,b)=>{let a=b[p.o]-p.b[p.o],c=b[p.o+3]-p.b[p.o];if(p.rev)[a,c]=[p.L-c,p.L-a];return[Math.max(0,Math.round(a)),Math.min(p.L,Math.round(c))]};
// 立杆开口：[中心离左端, 朝右1朝左0]，只列落地的
export const studs=p=>p.l.filter(m=>m.c&&m.t!=='BEAM'&&Math.abs(m.axis[1])>.999&&m.len>300&&m.lo[1]<p.b[1]+100&&Math.abs(m.open[p.o])>.9).map(m=>{let u=mid(m,p.o)-p.b[p.o];if(p.rev)u=p.L-u;return[Math.round(u),(m.open[p.o]>0)!==p.rev?1:0]}).sort((a,b)=>a[0]-b[0]);
// 容易忽略的地方。k是类型，rows里每条：n涉及的件，v数值，b位置，r相邻关系序号
export function details(M){const{parts:p,K}=M,D={gap:[],step:[],low:[],site:[],lift:[],off:[],asym:[],drop:[],diff:[],heavy:[]},g=q=>!q.up,has=new Set();
 K.forEach((r,i)=>{const[a,b,x,gap,,bx,f]=r,A=p[a],B=p[b];if(!g(A)||!g(B))return;const ww=A.kind==='wall'&&B.kind==='wall';
  if(ww&&x!==1&&gap>5&&A.o===B.o)D.gap.push({n:[A.n,B.n],v:gap,b:bx,r:i});
  if(x===1&&gap>5&&(A.kind==='joist')!==(B.kind==='joist')){const j=A.kind==='joist'?A:B,w=j===A?B:A,v=Math.round(j.b[1]-w.b[4]);if(w.kind==='wall'&&v>5&&!D.low.find(q=>q.n[0]===w.n))D.low.push({n:[w.n],v,b:[w.b[0],w.b[4],w.b[2],w.b[3],w.b[4]+gap,w.b[5]],r:i})}
  for(const[o,s,d]of f){if(!d)continue;if(ww&&o===1&&s===1&&Math.abs(d)>=8)D.step.push({n:d>0?[A.n,B.n]:[B.n,A.n],v:Math.abs(d),b:bx,r:i});
   if(o!==1&&Math.abs(d)>=6&&!(x===1&&ww)){const st=A.kind==='stair'||B.kind==='stair',key=[A.n,B.n].sort().join();if((st||(ww&&A.o===B.o&&x!==1))&&!has.has(key)&&!(st&&A.kind!==B.kind&&x!==1&&o!==x&&(A.kind==='wall'?A:B).L>1600)){has.add(key);D.off.push({n:[A.n,B.n],v:Math.abs(d),b:bx,r:i,o,s,d})}}}});
 // 双层墙那几对已经算在缝里，错位不重复列
 const gp=new Set(D.gap.flatMap(q=>q.n));D.off=D.off.filter(q=>!(q.n.every(n=>/^W/.test(n))&&q.n.some(n=>gp.has(n))));
 const seen=new Set();for(const q of p){const k=base(q.n);
  if(q.page?.notes&&g(q)&&!seen.has('s'+k)){seen.add('s'+k);D.site.push({n:[q.n],t:q.page.notes,b:q.b,pg:q.page.n})}
  if(q.kind==='wall'&&g(q)){const v=q.al.filter(m=>m.hi[1]-m.lo[1]<60&&m.len>150&&m.lo[1]>q.b[1]+20&&m.lo[1]<q.b[1]+150);for(const m of v.filter(m=>!q.al.some(k=>k!==m&&k.hi[1]<q.b[1]+60&&k.len>150&&Math.min(k.hi[q.o],m.hi[q.o])-Math.max(k.lo[q.o],m.lo[q.o])>50)))D.lift.push({n:[q.n],v:Math.round(m.lo[1]-q.b[1]),w:m.len,b:[...m.lo,...m.hi].map(Math.round)})}
  if(q.kind==='wall'&&q.kg>=80&&g(q))D.heavy.push({n:[q.n],v:q.kg,b:q.b});
  if(q.ok===false&&!seen.has('d'+k)){seen.add('d'+k);D.diff.push({n:[q.n],t:q.miss.slice(0,4),b:q.b})}
  if(q.kind==='joist'&&q.L>1500&&!seen.has('j'+k)){seen.add('j'+k);const v=q.al.filter(m=>m.hi[1]-m.lo[1]>150&&m.hi[0]-m.lo[0]<90&&m.hi[2]-m.lo[2]<90).map(m=>Math.round(mid(m,q.o)-q.b[q.o])).filter(u=>u>150&&u<q.L-150).sort((a,b)=>a-b),un=v.filter((u,i)=>!i||u-v[i-1]>60);
   const top=q.al.filter(m=>m.hi[1]-m.lo[1]<60&&m.hi[1]>q.b[1]+200),low=top.filter(m=>m.hi[1]<q.b[4]-20);
   const all=p.filter(z=>base(z.n)===k).map(z=>z.n);
   if(low.length){const hiT=top.filter(m=>m.hi[1]>=q.b[4]-20).map(m=>[m.lo[q.o]-q.b[q.o],m.hi[q.o]-q.b[q.o]]);let seg=[[0,q.L]];for(const[a,b]of hiT)seg=seg.flatMap(([c,d])=>[[c,Math.min(d,a)],[Math.max(c,b),d]].filter(s=>s[1]-s[0]>120));const v0=Math.round(q.b[4]-Math.max(...low.map(m=>m.hi[1])));if(seg.length)D.drop.push({n:all,v:v0,seg:seg.map(s=>s.map(Math.round)),L:q.L,b:q.b})}
   if(un.length&&un.some(u=>!un.some(w=>near(w,q.L-u,40))))D.asym.push({n:all,t:un,b:q.b,L:q.L,on:K.filter(r=>r[2]===1&&(p[r[0]]===q||p[r[1]]===q)).map(r=>p[r[0]]===q?p[r[1]]:p[r[0]]).filter(w=>w.kind==='wall'&&w.b[4]<=q.b[1]+30&&un.some(u=>Math.abs(q.b[q.o]+u-(w.b[q.o]+w.b[q.o+3])/2)<60)).map(w=>w.n)})}}
 // 矮的那面墙，楼上的墙如果也从低处起，多半是故意的
 const ub=p.filter(q=>q.up&&q.kind==='wall').map(q=>Math.round(q.b[1])).sort((a,b)=>a-b),um=ub[ub.length>>1];for(const q of D.step){const w=p.find(x=>x.n===q.n[0]);q.up=p.filter(u=>u.up&&u.kind==='wall'&&u.bd===w.bd&&u.b[1]<um-15&&u.o===w.o&&Math.min(u.b[u.o+3],w.b[w.o+3])-Math.max(u.b[u.o],w.b[w.o])>200&&Math.abs(u.b[2-u.o]-w.b[2-w.o])<60).map(u=>u.n)}
 return D}
// 两套图比较
export const digest=M=>{const o={};for(const q of M.parts){const k=base(q.n);if(o[k]||k[0]==='?'||k==='SHS')continue;o[k]={L:q.L,h:q.h,kg:q.kg,p:q.page?.n||0,q:M.cnt[k],k:q.kind,x:Math.round(q.b[0]),z:Math.round(q.b[2]),bd:q.bd,c:q.page?.cut&&Object.keys(q.page.cut).length?JSON.stringify(q.page.cut):q.l.map(m=>m.len).sort().join()}}return o};
export function compare(a,b){const r={add:[],del:[],chg:[],ren:[]},A=Object.keys(a),B=Object.keys(b),J=n=>/^(J|Tr)/.test(n);
 for(const n of B)if(J(n)&&!(a[n]&&a[n].c===b[n].c)){const m=A.find(x=>J(x)&&a[x].c===b[n].c);if(m&&m!==n)r.ren.push([m,n])}
 for(const n of B)if(!a[n]){if(!r.ren.some(q=>q[1]===n))r.add.push(n)}else if(!r.ren.some(q=>q[1]===n)&&(Math.abs(a[n].L-b[n].L)>3||Math.abs(a[n].h-b[n].h)>3||a[n].c!==b[n].c)&&!(J(n)&&r.ren.some(q=>q[0]===n)))r.chg.push(n);
 for(const n of A)if(!b[n]&&!r.ren.some(q=>q[0]===n))r.del.push(n);
 const d={};for(const n of A)if(b[n]&&a[n].p&&b[n].p&&/^W/.test(n)){const k=b[n].p-+n.slice(1);d[k]=(d[k]||0)+1}return r}
