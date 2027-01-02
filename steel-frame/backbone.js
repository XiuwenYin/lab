// 只有PDF也能搭3D：Backbone Steel的布置图按颜色分开画。红和蓝0.6是承重墙和非承重墙，洋红是砖墙，灰双线是梁，红0.72是屋架弦杆，橙1.44是斜椽
// 位置和长度从图上的线量，墙高和梁高读图上写的数字。屋架只画位置，不画三角形
const is=(s,c,w)=>c.includes(s[4])&&Math.abs(s[5]-w)<.05,RED='255,0,0',BLU='0,0,255',MAG='255,0,255',GRY='219,219,219',BM=['196,196,196'],ORG=['255,127,0','255,153,0'];
const k=i=>i.s.replace(/\s+/g,'').toUpperCase(),med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
export const isBackbone=P=>P.some(p=>p.bb)&&P.some(p=>p.bb==='beam'||p.bb==='truss');
export function kindOf(it){const J=it.map(k).join('\n');if(!/BACKBONE|MCCO/.test(J))return'';return/WALLANDBEAMLAYOUT/.test(J)?'beam':/TRUSSLAYOUT/.test(J)?'truss':/RAFTERLAYOUT/.test(J)?'rafter':/WALLSETOUT/.test(J)?'setout':''}
// 同一直线上首尾相接的线段并起来。o=0横线，o=1竖线
function lines(S,tol=.35,gap=.8){const R=[[],[]];for(const s of S){const dx=Math.abs(s[0]-s[2]),dy=Math.abs(s[1]-s[3]);if(dx<.1&&dy<.1)continue;const o=dy<=.15?0:dx<=.15?1:-1;if(o<0)continue;R[o].push(o?[s[0],Math.min(s[1],s[3]),Math.max(s[1],s[3])]:[s[1],Math.min(s[0],s[2]),Math.max(s[0],s[2])])}
 return R.map(L=>{L.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const G=[];for(const l of L){const g=G.at(-1);if(g&&l[0]-g.c<tol)g.l.push(l);else G.push({c:l[0],l:[l]})}
  return G.flatMap(g=>{const o=[];for(const l of g.l.sort((a,b)=>a[1]-b[1])){const q=o.at(-1);if(q&&l[1]-q[2]<gap)q[2]=Math.max(q[2],l[2]);else o.push([g.c,l[1],l[2]])}return o})})}
// 隔着固定宽度的两条平行线配成一面墙
function pairs(L,lo,hi,min){const out=[];L.forEach((A,o)=>{for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const d=A[j][0]-A[i][0];if(d>hi)break;if(d<lo)continue;const a=Math.max(A[i][1],A[j][1]),b=Math.min(A[i][2],A[j][2]);if(b-a>min)out.push({o,c0:A[i][0],c1:A[j][0],a:Math.min(A[i][1],A[j][1])>a-hi*1.3?Math.min(A[i][1],A[j][1]):a,b:Math.max(A[i][2],A[j][2])<b+hi*1.3?Math.max(A[i][2],A[j][2]):b})}});return out}
const box=(a,b)=>{const v=[];for(const y of[a[1],b[1]])for(const[x,z]of[[a[0],a[2]],[b[0],a[2]],[b[0],b[2]],[a[0],b[2]]])v.push([x,y,z]);return{v,f:[[0,1,2],[0,2,3],[4,6,5],[4,7,6],[0,5,1],[0,4,5],[1,6,2],[1,5,6],[2,7,3],[2,6,7],[3,4,0],[3,7,4]]}};
const bar=(A,B,w,y0,y1)=>{const l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,n=[-(B[1]-A[1])/l*w/2,(B[0]-A[0])/l*w/2],q=[[A[0]+n[0],A[1]+n[1]],[B[0]+n[0],B[1]+n[1]],[B[0]-n[0],B[1]-n[1]],[A[0]-n[0],A[1]-n[1]]],r=box([0,y0,0],[1,y1,1]);r.v=[y0,y1].flatMap(y=>q.map(p=>[p[0],y,p[1]]));return r};
// X：{页号:{L:readLines结果,it:文字}}
export function assemble(P,X){const pg=t=>P.find(p=>p.bb===t),Q=t=>{const p=pg(t);return p&&X[p.n]},ref=t=>{const b=[1e9,1e9,-1e9,-1e9];let n=0;for(const s of Q(t).L.S)if(is(s,GRY,.72)&&s[1]<1070){n++;b[0]=Math.min(b[0],s[0],s[2]);b[1]=Math.min(b[1],s[1],s[3]);b[2]=Math.max(b[2],s[0],s[2]);b[3]=Math.max(b[3],s[1],s[3])}return{b,n}};
 const tag=(t,l)=>{const p=pg(t);p.labels=(p.labels||[]).filter(q=>!/^[WRH]\d/.test(q[0])).concat(l.map(([n,i])=>[n,Math.round(i.x),Math.round(i.y),Math.round(i.w),Math.round(i.h),i.vt?1:0]))};
 // 比例：尺寸数字除以两头斜短线的距离，取中位数
 const scale=t=>{const{L,it}=Q(t),tk=[];for(const s of L.S)if(s[4]===RED&&s[5]<.6){const dx=Math.abs(s[0]-s[2]),dy=Math.abs(s[1]-s[3]);if(dx>1&&dy>1&&Math.abs(dx-dy)<1&&dx<9)tk.push([(s[0]+s[2])/2,(s[1]+s[3])/2])}
  const r=[];for(const i of it){const v=+k(i);if(!/^\d{3,5}$/.test(k(i))||v<300)continue;const a=i.vt?1:0,c=i.vt?i.y-i.h/2:i.x+i.w/2,e=i.vt?i.x+i.w/2:i.y-i.h/2,T=tk.filter(q=>Math.abs(q[1-a]-e)<i[i.vt?'w':'h']*1.9).map(q=>q[a]),u=T.filter(q=>q<c),w=T.filter(q=>q>c);if(!u.length||!w.length)continue;const p=Math.max(...u),q=Math.min(...w);if(Math.abs((p+q)/2-c)<3)r.push(v/(q-p))}
  const m=med(r);return{m,n:r.filter(v=>Math.abs(v/m-1)<.012).length,all:r.length}};
 const has=['beam','truss','rafter','setout'].filter(t=>pg(t)),sc=has.map(t=>({t,...scale(t)})).filter(s=>s.n>3).sort((a,b)=>b.n-a.n)[0];if(!sc)return null;
 // 各页用同一张灰色底图对齐
 const R0=ref(sc.t),fr={};for(const t of has){const r=ref(t),q=(R0.b[2]-R0.b[0])/(r.b[2]-r.b[0]),m=sc.m*q;fr[t]={m,x:r.b[0],y:r.b[1],f:(x,y)=>[(x-r.b[0])*m,(y-r.b[1])*m]}}
 const mem=[],add=(n,kind,g,i={})=>{const id='#p'+mem.length,lo=[0,1,2].map(a=>Math.min(...g.v.map(v=>v[a]))),hi=[0,1,2].map(a=>Math.max(...g.v.map(v=>v[a])));mem.push({e:kind==='wall'?'WALL':'BEAM',d:'',n,t:'',len:Math.round(Math.max(hi[0]-lo[0],hi[2]-lo[2])),v:g.v,f:g.f,dk:g.f.map(()=>0),c:false,open:null,axis:null,lo,hi,x:i,g:{id,t:kind==='wall'?'WALL':'BEAM',n,tag:'',o:''},id,k:kind})};
 const it=t=>Q(t)?Q(t).it:[],num=(t,re)=>{const a=it(t).filter(i=>re.test(k(i)));return a};
 // 墙高写在图框里：上面一行承重墙，下面一行非承重墙
 let hL=0,hN=0,hp=0;for(const t of has){const w=num(t,/WALLHEIGHT/).sort((a,b)=>a.y-b.y);const v=w.map(i=>+(k(it(t).find(j=>Math.abs(j.y-i.y)<4&&j.x>i.x+i.w&&/^\d{4}$/.test(k(j)))||{s:'0'}))).filter(Boolean);if(v.length){hL=v[0];hN=v[1]||v[0];hp=pg(t).n;break}}
 const H=hL||2450,HN=hN||H,wt=pg('beam')?'beam':pg('setout')?'setout':'truss',F=fr[wt],S=Q(wt).L.S.filter(s=>s[1]<1070),mm=v=>v/F.m,W=[];
 for(const[c,w,h,q]of[[RED,.6,H,'L'],[BLU,.6,HN,'N'],[MAG,.72,H,'B']]){const s0=S.filter(s=>is(s,c,w)),L=lines(s0);for(const p of pairs(L,mm(60),mm(125),mm(200))){
  // 首尾相接的几面墙，中间有一条横过来的短线，从那里断开
  const x=s0.map(s=>p.o?[s[1],s[3],Math.min(s[0],s[2]),Math.max(s[0],s[2])]:[s[0],s[2],Math.min(s[1],s[3]),Math.max(s[1],s[3])]).filter(s=>Math.abs(s[0]-s[1])<.15&&Math.abs(s[2]-p.c0)<.4&&Math.abs(s[3]-p.c1)<.4&&s[0]>p.a+mm(150)&&s[0]<p.b-mm(150)).map(s=>s[0]).sort((a,b)=>a-b).filter((v,i,a)=>(a[i+1]-v<.4||v-a[i-1]<.4)&&(!i||v-a[i-1]>mm(150)));
  [p.a,...x].forEach((v,i)=>W.push({...p,a:v,b:x[i]??p.b,h,q}))}}
 if(!W.length&&pg('truss')&&wt!=='truss'){const f=fr.truss,z=v=>v/f.m,B=lines(Q('truss').L.S.filter(s=>is(s,MAG,.72)&&s[1]<1070));for(const p of pairs(B,z(60),z(260),z(200))){const r=f.m/F.m,X0=v=>(v-f.x)*r+F.x,Y0=v=>(v-f.y)*r+F.y;W.push(p.o?{o:1,c0:X0(p.c0),c1:X0(p.c1),a:Y0(p.a),b:Y0(p.b),h:H,q:'B'}:{o:0,c0:Y0(p.c0),c1:Y0(p.c1),a:X0(p.a),b:X0(p.b),h:H,q:'B'})}}
 // 同一处配出两份时留长的
 W.sort((a,b)=>(b.b-b.a)-(a.b-a.a));const keep=[];for(const w of W)if(!keep.some(q=>q.o===w.o&&Math.min(q.c1,w.c1)-Math.max(q.c0,w.c0)>mm(15)&&Math.min(q.b,w.b)-Math.max(q.a,w.a)>(w.b-w.a)*.5))keep.push(w);
 const nums=wt==='beam'?it('beam').filter(i=>/^[1-9]\d?$|^1\d\d$/.test(k(i))&&!i.bad&&i.y<1070):[],n90=nums.filter(i=>k(i)==='90').length,sz=nums.length?med(nums.map(i=>i.vt?i.w:i.h)):0,cand=[];
 for(const i of nums){if(Math.abs((i.vt?i.w:i.h)/sz-1)>.2||(n90>1&&k(i)==='90'))continue;const x=i.x+i.w/2,y=i.y-i.h/2;for(const w of keep){if(w.q==='B')continue;const along=w.o?y:x,ac=w.o?x:y,d=Math.max(0,w.c0-ac,ac-w.c1),e=Math.max(0,w.a-along,along-w.b);if(d<mm(420)&&e<mm(60)&&(!!i.vt===!!w.o||i.vt===undefined||w.b-w.a<mm(700)))cand.push({i,w,d:d+e+Math.abs(along-(w.a+w.b)/2)*.05+(!!i.vt===!!w.o?0:mm(150))})}}
 cand.sort((a,b)=>a.d-b.d);const lab=[];for(const c of cand)if(!c.w.n&&!c.i.used&&!lab.some(l=>l[0]==='W'+ +k(c.i))){c.w.n='W'+ +k(c.i);c.i.used=1;lab.push([c.w.n,c.i])}
 // 房子范围内有号、但没配上墙的，列出来
 const bx=keep.reduce((b,w)=>{const r=w.o?[w.c0,w.a,w.c1,w.b]:[w.a,w.c0,w.b,w.c1];return[Math.min(b[0],r[0]),Math.min(b[1],r[1]),Math.max(b[2],r[2]),Math.max(b[3],r[3])]},[1e9,1e9,-1e9,-1e9]),mw=!keep.some(w=>w.q!=='B')?[]:nums.filter(i=>!i.used&&Math.abs((i.vt?i.w:i.h)/sz-1)<.2&&!(n90>1&&k(i)==='90')&&i.x>bx[0]-mm(300)&&i.x<bx[2]+mm(300)&&i.y>bx[1]-mm(300)&&i.y<bx[3]+mm(300)&&!lab.some(l=>l[0]==='W'+ +k(i))),missW=[...new Set(mw.map(i=>'W'+ +k(i)))];
 for(const w of keep){const[p,q]=w.o?[F.f(w.c0,w.a),F.f(w.c1,w.b)]:[F.f(w.a,w.c0),F.f(w.b,w.c1)];add(w.n||(w.q==='B'?'砖墙 Brick':'墙 Wall'),w.q==='B'?'brick':'wall',box([p[0],0,p[1]],[q[0],w.h,q[1]]),{lb:w.q==='L'?1:w.q==='N'?0:-1,hp:w.q==='L'?hL&&hp:w.q==='N'?hN&&hp:0,pg:pg(wt).n})}
 // 梁：先读表，再按长度去找灰色双线
 const tab={};if(pg('beam')){const I=it('beam');for(const b of I.filter(i=>/^B\d{3}$/.test(k(i))&&i.x>560&&i.y<220)){const row=I.filter(j=>Math.abs(j.y-b.y)<3&&j.x>b.x+b.w).sort((a,c)=>a.x-c.x),nn=row.filter(j=>/^\d{3,5}$/.test(k(j))&&j.x>715);if(nn.length>1)tab[k(b)]={off:+k(nn[0]),len:+k(nn[1]),desc:row.filter(j=>j.x<725&&j!==nn[0]).map(j=>j.s.replace(/ (\d)$/,'.$1')).join(' ').trim()}}
  const BL=pairs(lines(S.filter(s=>is(s,BM,.72)||is(s,['0,0,0'],.72)||is(s,[RED],.72)),.35,mm(130)),mm(35),mm(160),mm(300));
  // 梁的两头各有一条灰色短线。两条短线的距离等于表上的长度，才是这根梁；几根首尾相接的也能分开，梁头也不会画进柱子里
  const ends=new Map(BL.map(q=>[q,[...new Set(S.filter(s=>is(s,BM,.72)).map(s=>q.o?[s[1],s[3],Math.min(s[0],s[2]),Math.max(s[0],s[2])]:[s[0],s[2],Math.min(s[1],s[3]),Math.max(s[1],s[3])]).filter(s=>Math.abs(s[0]-s[1])<.15&&s[2]<q.c0+.5&&s[3]>q.c1-.5&&s[3]-s[2]<(q.c1-q.c0)*1.6&&s[0]>q.a-.5&&s[0]<q.b+.5).map(s=>s[0]))].sort((a,b)=>a-b)])),got=[];
  const cut=(t,x,y)=>{let r=null;for(const[q,e]of ends){const al=q.o?y:x,ac=q.o?x:y,d=Math.max(0,q.c0-ac,ac-q.c1)*F.m;if(d>=900)continue;for(const a of e)for(const b of e){const v=Math.abs((b-a)*F.m-t.len);if(b<=a||v>12||al<a-mm(60)||al>b+mm(60)||got.some(g=>g.o===q.o&&Math.abs(g.c0-q.c0)<1&&Math.min(g.b,b)-Math.max(g.a,a)>mm(60)))continue;if(!r||d+v*2<r.s)r={s:d+v*2,p:{...q,a,b}}}}if(r)got.push(r.p);return r};
  for(const b of I.filter(i=>/^B\d{3}$/.test(k(i))&&!(i.x>560&&i.y<220)&&tab[k(i)])){const t=tab[k(b)],x=b.x+b.w/2,y=b.y-b.h/2,c=cut(t,x,y)||BL.map(p=>{const L=(p.b-p.a)*F.m,al=p.o?y:x,ac=p.o?x:y;return{p,e:Math.abs(L-t.len),d:Math.max(0,p.c0-ac,ac-p.c1)*F.m+Math.max(0,p.a-al,al-p.b)*F.m}}).filter(q=>q.e<160&&q.d<900).sort((a,b)=>a.d+a.e*2-b.d-b.e*2)[0];if(!c)continue;const w=c.p,[p,q]=w.o?[F.f(w.c0,w.a),F.f(w.c1,w.b)]:[F.f(w.a,w.c0),F.f(w.b,w.c1)],dp=+(t.desc.match(/C(\d{3})\d\d/)?.[1]||t.desc.match(/(\d{2,3})X/)?.[1]||(t.desc.match(/C75/)?75:100));add(k(b),'joist',box([p[0],t.off,p[1]],[q[0],t.off+dp,q[1]]),{beam:t,pg:pg('beam').n})}}
 // 屋架
 const miss={T:[]};if(pg('truss')){const f=fr.truss,L=Q('truss').L.S.filter(s=>s[1]<1070),A=lines(L.filter(s=>is(s,RED,.72)),.35,1.2),dm=it('truss').filter(i=>/^\d{2,4}$/.test(k(i))&&i.y<1070).map(i=>({v:+k(i),o:i.vt?0:1,c:i.vt?i.y-i.h/2:i.x+i.w/2})),BB=lines(L.filter(s=>is(s,BLU,.72)),.35,1.2),tr=[],used=new Set();
  const lb=it('truss').filter(i=>/^T\d{3}$/.test(k(i))&&!i.bad),cd=[];for(const i of lb){const x=i.x+i.w/2,y=i.y-i.h/2;A.forEach((q,o)=>q.forEach((l,j)=>{if((l[2]-l[1])*f.m<900)return;const al=o?y:x,ac=o?x:y,d=Math.abs(l[0]-ac)*f.m,e=Math.max(0,l[1]-al,al-l[2])*f.m;if(d<700&&e<300)cd.push({i,o,l,d:d+e,id:o+','+j})}))}
  cd.sort((a,b)=>a.d-b.d);for(const c of cd){if(c.i.used||used.has(c.id))continue;c.i.used=1;used.add(c.id);
    // 弦杆画成两条线，取另一条，免得被别的编号占用
    let c0=c.l[0],c1=c.l[0];A[c.o].forEach((l,j)=>{if(Math.abs(l[0]-c.l[0])*f.m<75&&Math.min(l[2],c.l[2])-Math.max(l[1],c.l[1])>(c.l[2]-c.l[1])*.5){used.add(c.o+','+j);c0=Math.min(c0,l[0]);c1=Math.max(c1,l[0])}});
    // 腹杆（蓝）在哪一侧，闭口面就是挨着蓝线的那条边
    let u=0,w=0;for(const l of BB[c.o]){const v=Math.min(l[2],c.l[2])-Math.max(l[1],c.l[1]);if(v<=0)continue;if(l[0]<c0-.2&&(c0-l[0])*f.m<75)u+=v;if(l[0]>c1+.2&&(l[0]-c1)*f.m<75)w+=v}tr.push({n:k(c.i),o:c.o,c0,c1,a:c.l[1],b:c.l[2],face:u>=w?c0:c1})}
  miss.T=lb.filter(i=>!i.used).map(k);const nn=tr.map(t=>+t.n.slice(1)),mx=Math.max(0,...nn);for(let i=1;i<=mx;i++)if(!nn.includes(i)&&!miss.T.includes('T'+String(i).padStart(3,'0')))miss.T.push('T'+String(i).padStart(3,'0'));
  for(const t of tr){const[p,q]=t.o?[f.f(t.c0,t.a),f.f(t.c1,t.b)]:[f.f(t.a,t.c0),f.f(t.b,t.c1)];if(t.o){if(q[0]-p[0]<35)q[0]=p[0]+38}else if(q[1]-p[1]<35)q[1]=p[1]+38;add(t.n,'truss',box([p[0],H,p[1]],[q[0],H+90,q[1]]),t.x={pg:pg('truss').n,sp:[]})}
  // 间距：相邻两榀同一侧面之间，和图上写的尺寸对上就用图上的数
  tr.sort((a,b)=>a.o-b.o||a.c0-b.c0);tr.forEach((t,i)=>{let b=null;for(let j=i-1;j>=0;j--){const u=tr[j];if(u.o===t.o&&Math.min(u.b,t.b)-Math.max(u.a,t.a)>(Math.min(u.b-u.a,t.b-t.a))*.3&&t.c0-u.c0>.5){b=u;break}}if(b){const m=(t.face-b.face)*f.m,mid=(t.face+b.face)/2,g=dm.filter(q=>q.o===t.o&&Math.abs(q.v-m)<14&&Math.abs(q.c-mid)*f.m<140).sort((x,y)=>Math.abs(x.v-m)-Math.abs(y.v-m))[0]?.v;t.x.sp.push({n:b.n,v:g||Math.round(m/5)*5,d:!!g});(b.x.nx=b.x.nx||[]).push({n:t.n,v:g||Math.round(m/5)*5,d:!!g})}})}
 // 斜椽：橙色线，方向随意，编号就近
 if(pg('rafter')){const f=fr.rafter,L=Q('rafter').L.S.filter(s=>ORG.includes(s[4])&&s[5]>1.2&&s[1]<1070).map(s=>s.slice(0,4)),G=[];
  for(const s of L){const l=Math.hypot(s[2]-s[0],s[3]-s[1]);if(l<.3)continue;let a=Math.atan2(s[3]-s[1],s[2]-s[0]);if(a<0)a+=Math.PI;if(a>Math.PI-.01)a-=Math.PI;const n=[-Math.sin(a),Math.cos(a)],u=[Math.cos(a),Math.sin(a)],c=n[0]*s[0]+n[1]*s[1],p=[u[0]*s[0]+u[1]*s[1],u[0]*s[2]+u[1]*s[3]].sort((x,y)=>x-y);let g=G.find(g=>Math.abs(g.a-a)<(l<3?.12:.03)&&Math.abs(g.n[0]*s[0]+g.n[1]*s[1]-g.c)<1.3&&p[0]<g.p[1]+2.5&&p[1]>g.p[0]-2.5);if(g){g.p=[Math.min(g.p[0],p[0]),Math.max(g.p[1],p[1])];if(l>g.l){g.l=l}}else if(l>4)G.push({a,n,u,c,p,l})}
  const R=G.filter(g=>(g.p[1]-g.p[0])*f.m>350).sort((a,b)=>b.p[1]-b.p[0]-a.p[1]+a.p[0]),ok=[];for(const g of R){const e=g.p.map(t=>[g.u[0]*t+g.n[0]*g.c,g.u[1]*t+g.n[1]*g.c]);if(!ok.some(q=>Math.abs(q.g.a-g.a)<.04&&Math.abs(q.g.n[0]*e[0][0]+q.g.n[1]*e[0][1]-q.g.c)*f.m<110&&Math.min(q.g.p[1],g.p[1])-Math.max(q.g.p[0],g.p[0])>(g.p[1]-g.p[0])*.6))ok.push({g,e})}
  // 斜脊只配斜着写的100、101这种号，短椽只配横竖写的号，免得串
  const dia=o=>Math.min(Math.abs(Math.sin(o.g.a)),Math.abs(Math.cos(o.g.a)))>.2,mx=i=>[i.x+i.w/2,i.y-i.h/2],near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])*f.m,rl=[],hips=ok.filter(dia),jk=ok.filter(o=>!dia(o));
  const give=(L,O,max,set)=>{const cd=[];for(const i of L)for(const o of O)for(const z of o.e){const d=near(z,mx(i));if(d<max)cd.push({i,o,d})}cd.sort((a,b)=>a.d-b.d);for(const c of cd)if(!c.i.used&&set(c.o,c.i))c.i.used=1};
  give(it('rafter').filter(i=>/^\d{3}$/.test(k(i))&&!i.bad&&i.y<1070),jk,700,(o,i)=>o.no?0:(o.no=k(i),o.li=[i],1));
  give(Q('rafter').dg||[],hips,900,(o,i)=>{o.li=o.li||[];if(o.li.length>1||o.li.some(q=>q.s===i.s))return 0;o.li.push(i);o.no=o.li.map(q=>q.s).sort().join('/');return 1});
  // 分组：短椽的一头搭在斜脊上，斜脊两两在顶上碰头，连成一片的是一组，再配最近的红字Hip 00n
  // 先把在顶上碰头的斜脊连成一组，配红字；短椽再看搭在哪组的斜脊上。两头搭在不同组的，用“同组不重号”排除，排除不了就空着
  const on=(p,o)=>{const t=o.g.u[0]*p[0]+o.g.u[1]*p[1];return Math.abs(o.g.n[0]*p[0]+o.g.n[1]*p[1]-o.g.c)*f.m<110&&t>o.g.p[0]+150/f.m&&t<o.g.p[1]-150/f.m},G2=[];
  // 离得最近的先连；连上会出现重号的不连，那是另一组
  {const gp=new Map(hips.map(o=>[o,[o]])),E=[];hips.forEach((a,i)=>hips.forEach((b,j)=>{if(j>i)E.push({a,b,d:Math.min(...a.e.flatMap(p=>b.e.map(q=>near(p,q))))})}));E.sort((x,y)=>x.d-y.d);
   for(const e of E){if(e.d>160)break;const A=gp.get(e.a),B=gp.get(e.b);if(A===B||A.some(p=>p.no&&B.some(q=>q.no===p.no)))continue;const n=[...A,...B];for(const o of n)gp.set(o,n)}G2.push(...new Set(gp.values()))}
  // 组号和组一一配，总距离最小的那种配法。第二好的配法差不多时说明分不清，那几组不写
  const hl=Q('rafter').hip||[],D=hl.map(h=>G2.map(g=>Math.min(...g.map(o=>{const c=[h.x,h.y-h.h/2],t=Math.max(o.g.p[0],Math.min(o.g.p[1],o.g.u[0]*c[0]+o.g.u[1]*c[1]));return near([o.g.u[0]*t+o.g.n[0]*o.g.c,o.g.u[1]*t+o.g.n[1]*o.g.c],c)})))),pick=ban=>{let best={c:1e12,m:[]};const go=(i,c,u,m)=>{if(c>=best.c)return;if(i===hl.length){best={c,m:[...m]};return}for(let g=0;g<G2.length;g++)if(!u.has(g)&&!(ban&&ban[0]===i&&ban[1]===g)){u.add(g);m.push(g);go(i+1,c+D[i][g],u,m);m.pop();u.delete(g)}m.push(-1);go(i+1,c+9000,u,m);m.pop()};go(0,0,new Set(),[]);return best};
  if(hl.length&&hl.length<9&&G2.length<12){const b=pick();b.m.forEach((g,i)=>{if(g<0)return;const s=pick([i,g]);if(s.c-b.c<900)return;G2[g].h='H'+hl[i].s;hl[i].used=1})}
  const at=jk.map(o=>({o,g:G2.filter(g=>g.h&&!g.dup&&g.some(h=>o.e.some(a=>on(a,h))))}));for(const g of G2)if(g.h&&!g.dup)for(const o of g)o.h=g.h;
  for(const a of at)if(a.g.length===1)a.o.h=a.g[0].h;for(const a of at)if(a.g.length>1){const r=a.g.filter(g=>!at.some(b=>b.o.h===g.h&&b.o.no===a.o.no));if(r.length===1)a.o.h=r[0].h}
  // 同组还有重号，说明分错了，这几根都不写组
  for(const g of G2){const l=jk.filter(o=>o.h===g.h&&g.h&&o.no),c={};for(const o of l)c[o.no]=(c[o.no]||0)+1;for(const o of l)if(c[o.no]>1)o.h=''}
  miss.H=hl.filter(h=>!h.used).map(h=>'H'+h.s);
  for(const o of ok){o.n=o.no?(o.h?o.h+'-':'R')+o.no:o.h?o.h+(dia(o)?' 斜脊 Hip':' 斜椽 Rafter'):dia(o)?'斜脊 Hip':'斜椽 Rafter';if(o.no)for(const i of o.li)rl.push([o.n,i]);add(o.n,'rafter',bar(f.f(...o.e[0]),f.f(...o.e[1]),45,H+100,H+190),{pg:pg('rafter').n,hip:dia(o)?1:0,hg:o.h||'',no:o.no||''})}tag('rafter',rl)}
 // 墙号在图上只是两位数字，补成W开头，方便找
 if(pg('beam')){tag('beam',lab.concat(mw.map(i=>['W'+ +k(i),i])));
  // 梁号在表里和平面上各写一次，找编号先到平面上
  const t=q=>q[1]>560&&q[2]<220?1:0,p=pg('beam');p.labels.sort((a,b)=>t(a)-t(b))}
 return{members:mem,project:'',app:'',src:'backbone',q:{scale:sc,hL,hN,hp,missT:miss.T,unW:keep.filter(w=>!w.n&&w.q!=='B').length,missW,missH:miss.H||[],noH:mem.filter(m=>m.k==='rafter'&&!m.x.hg).length,noR:mem.filter(m=>m.k==='rafter'&&!m.x.no).length,nW:keep.filter(w=>w.q!=='B').length,tab:Object.keys(tab).filter(n=>!mem.some(m=>m.n===n)),pages:Object.fromEntries(has.map(t=>[t,pg(t).n]))}}}
