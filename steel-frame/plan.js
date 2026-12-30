import{readLines}from'./lines.js';import{readGlyphs,readDiag}from'./glyphs.js';import{kindOf}from'./backbone.js';
// 从图纸PDF里读：每页编号、单件图的尺寸、重量、数量、方向、相接、料单、现场说明，以及布置图上每个编号的位置
// pdf.js常在大写字母后多出空格（“R equired”“S -N”），匹配一律用去掉空格的文字k
const MARK=/Markas([A-Z][A-Za-z]{0,2})(\d+)/,NAME=/^(W|J|C|S|BH|Tr)\s?(\d{1,3})$/,fix=s=>s.replace(/([A-Z]) (?=[a-z-])/g,'$1');
// 图名：LAYOUT、PLAN、ELEVATION这类，给没有单件图的图纸做目录
const TITLE=/(LAYOUTS?|PLANS?|ELEVATIONS?|DETAILS?|SECTIONS?|SETOUT|SCHEDULE)$/i,ANY=/^\*?([A-Z]{1,3}|Tr)\s?(\d{1,3})$/;
export async function readPage(page,n,X){const vp=page.getViewport({scale:1}),tc=await page.getTextContent(),it=[];
 for(const i of tc.items){const s=i.str.trim();if(!s)continue;const m=i.transform,p=vp.convertToViewportPoint(m[4],m[5]),h=Math.hypot(m[2],m[3]),vt=Math.abs(m[1])>Math.abs(m[0]),w=i.width;it.push({s,x:p[0],y:p[1],w:vt?h:w,h:vt?w:h,vt})}
 // 几乎没有文字的页：字可能是画出来的，从图形里认
 let bb='',scan=0;if(it.length<30&&X){const L=await readLines(page);if(L.F.length>800){const g=readGlyphs(L.F,'0,0,0').map(i=>({...i,s:/^[A-Z]{0,3}[\d ]+$/.test(i.s)?i.s.replace(/ /g,''):i.s}));bb=kindOf(g);if(bb)X[n]={L,it:g};if(bb==='rafter'){X[n].dg=readDiag(L.F,'0,0,0');X[n].hip=readGlyphs(L.F,'255,0,0',30).filter(i=>/^00\d$/.test(i.s)).map(i=>({...i}))}it.push(...g)}else if(L.S.length<50&&!it.length)scan=1}
 const r=parsePage(it,n,vp.width,vp.height);if(bb)r.bb=bb;if(scan)r.scan=1;return r}
export function parsePage(it,n,W,H){
 // 同一行挨得近的字拼起来，“J” “10”这种被拆开的编号也能认出
 const ln=[];[...it].filter(i=>!i.vt).sort((a,b)=>Math.abs(a.y-b.y)>2?a.y-b.y:a.x-b.x).forEach(i=>{const l=ln.at(-1);if(l&&Math.abs(l.y-i.y)<=2&&i.x-(l.x+l.w)<Math.max(3,i.h*.6)&&i.x>=l.x){l.s+=(i.x-(l.x+l.w)>i.h*.18?' ':'')+i.s;l.w=i.x+i.w-l.x}else ln.push({...i})});
 const all=ln.concat(it.filter(i=>i.vt)).map(i=>({...i,k:i.s.replace(/\s+/g,'')})),J=all.map(i=>i.k).join('\n'),r={n,W:Math.round(W),H:Math.round(H)};
 const m=J.match(MARK);if(m)r.mark=m[1]+m[2];
 const env=J.match(/(\d+)hx(\d+)w/),near=(k,re)=>{for(const a of all){const p=a.k.search(k);if(p<0)continue;const same=a.k.slice(p).replace(k,'').match(re);if(same)return same;let b=null;for(const i of it)if(!i.vt&&Math.abs(i.y-a.y)<3&&i.x>a.x+a.w*(p?0:1)-2&&(!b||i.x<b.x))b=i;const q=b&&b.s.replace(/\s+/g,'').match(re);if(q)return q}return null};
 if(env){r.h=+env[1];r.L=+env[2]}
 const kg=near(/AssemblyWeight/,/^([\d.]+)kg/)||J.match(/(?:^|\n)([\d.]+)kg/);if(kg)r.kg=Math.round(+kg[1]);
 const q=J.match(/QuantityRequired=(\d+)/);r.q=q?+q[1]:1;
 const sh=J.match(/WorkingSheet:?([^\n]{1,40})/);if(sh)r.sheet=/TRUSS/i.test(sh[1])?'TRUSS':/^FLOOR|JOIST/i.test(sh[1])?'FLOOR':/STAIR/i.test(sh[1])?'STAIRS':'WALL';
 const rl=near(/PanelRL:/,/^(-?\d+)$/);if(rl)r.rl=+rl[1];
 const dr=near(/Direction:/,/^([NSEW]-[NSEW])$/)||J.match(/(?:^|\n)([NSEW]-[NSEW])(?=\n|$)/);if(dr)r.dir=dr[1];
 const jo=[...J.matchAll(/Joins([A-Z]+)(\d+)/g)].map(a=>a[1]+a[2]);if(jo.length)r.joins=[...new Set(jo)];
 const nt=[...new Set(all.filter(i=>/on-?site/i.test(i.k)&&i.s.length<80).map(i=>fix(i.s)))];if(nt.length)r.notes=nt;
 if(r.mark){ // 料单：N根 × 长度
  const c={};for(const i of it){if(i.vt)continue;let a=i.s.match(/^(\d+)\s+(\d+)mm$/);if(!a&&/^\d+mm$/.test(i.s)){let b=null;for(const k of it)if(!k.vt&&Math.abs(k.y-i.y)<2&&/^\d+$/.test(k.s)&&k.x<i.x&&i.x-k.x<70&&(!b||k.x>b.x))b=k;if(b)a=[0,b.s,i.s.slice(0,-2)]}
   if(a)c[+a[2]]=(c[+a[2]]||0)+ +a[1]}
  r.cut=c}
 else{const L=[];for(const i of all){const a=i.s.match(ANY);if(a)L.push([a[1]+a[2],Math.round(i.x),Math.round(i.y),Math.round(i.w),Math.round(i.h),i.vt?1:0])}if(L.length)r.labels=L;
  // 图名取字最大的那一行
  const nt=all.filter(i=>!i.vt&&TITLE.test(i.k)&&i.k.length>6&&i.k.length<46&&!/\d{3}/.test(i.k)).sort((a,b)=>b.h-a.h)[0];if(nt)r.name=fix(nt.s).replace(/\s+/g,' ').trim();
  const t=all.filter(i=>/LAYOUTS?$/.test(i.k)&&i.k.length<40).map(i=>[i.k.replace(/LAYOUTS?/,''),Math.round(i.x+i.w/2),Math.round(i.y)]);if(t.length)r.titles=t}
 if(!r.mark&&/SHS/.test(J)&&/BASEPLATE|BasePlate|M16/i.test(J))r.col=1;
 return r}
export async function readPlan(pdf,tick,X){const P=[];for(let n=1;n<=pdf.numPages;n++){const p=await pdf.getPage(n);P.push(await readPage(p,n,X));p.cleanup();tick&&tick(n,pdf.numPages)}return keep(P)}
// 布置图上哪些字算编号：有单件图的一定算；写着LAYOUT的页上，同一个字头出现3个以上不同号码的也算（别家的L、N、T、HN）；其余当成规格、风级丢掉
const keep=P=>{const M=new Set(P.filter(p=>p.mark).map(p=>p.mark));for(const p of P)if(p.labels){const c={};for(const[n]of p.labels){const k=n.replace(/\d+$/,'');(c[k]=c[k]||new Set()).add(n)}const lay=!!p.titles;p.labels=p.labels.filter(([n])=>M.has(n)&&(lay||p.labels.length>3)||NAME.test(n)&&p.labels.length>3||lay&&c[n.replace(/\d+$/,'')].size>2);if(!p.labels.length)delete p.labels}return P};
