// 图纸查看：直接用PDF重画眼前这一块，放多大都是矢量清晰度
const $=i=>document.getElementById(i);
export function sheet(L,onMark,in3d,to3d){let pdf=null,plan=[],pg=1,vp=null,s=1,x=0,y=0,task=null,tm=0,drawn=null,mark='',seq=0;
 const box=$('sbox'),cv=$('scv'),fit=()=>Math.min(box.clientWidth/vp.width,box.clientHeight/vp.height),dpr=()=>Math.min(window.devicePixelRatio||1,3);
 const info=()=>plan[pg-1]||{},clamp=()=>{const W=vp.width*s,H=vp.height*s,w=box.clientWidth,h=box.clientHeight;x=W<w?(w-W)/2:Math.min(0,Math.max(w-W,x));y=H<h?(h-H)/2:Math.min(0,Math.max(h-H,y))};
 const show=()=>{if(!drawn)return;const k=s/drawn.s;cv.style.transform=`translate(${x-drawn.x*k}px,${y-drawn.y*k}px) scale(${k})`;clearTimeout(tm);tm=setTimeout(paint,110)};
 const paint=async()=>{if(!vp)return;const me=++seq;if(task){task.cancel();try{await task.promise}catch{}}if(me!==seq)return;const w=box.clientWidth,h=box.clientHeight,d=dpr(),off=document.createElement('canvas');off.width=w*d;off.height=h*d;const st={s,x,y},p=await pdf.getPage(pg);if(me!==seq)return;
  const c=off.getContext('2d',{alpha:false});c.fillStyle='#fff';c.fillRect(0,0,off.width,off.height);task=p.render({canvasContext:c,viewport:p.getViewport({scale:s*d,offsetX:x*d,offsetY:y*d})});try{await task.promise}catch(e){return}finally{task=null}if(me!==seq)return;
  if(mark&&info().labels){c.lineWidth=Math.max(2,1.4*s)*d;c.strokeStyle='#d1301f';for(const[n,a,b,u,v]of info().labels)if(n===mark||mark[0]==='*'&&n.replace(/^H\d+-|^R(?=\d)/,'').split('/').includes(mark.slice(1))){const m=3;c.strokeRect((a-m)*s*d+x*d,(info().labels.find(l=>l[0]===n&&l[1]===a&&l[2]===b)[5]?b-v-m:b-v-m)*s*d+y*d,(u+2*m)*s*d,(v+2*m)*s*d)}}
  cv.width=off.width;cv.height=off.height;cv.style.width=w+'px';cv.style.height=h+'px';cv.getContext('2d').drawImage(off,0,0);cv.style.transform='none';drawn=st;box.dataset.ready=pg+'@'+s.toFixed(2)};
 const go=async(n,m='')=>{pg=Math.max(1,Math.min(pdf.numPages,n));mark=m;const p=await pdf.getPage(pg);vp=p.getViewport({scale:1});if(!$('sheet').open)$('sheet').showModal();title();s=fit();x=y=0;
  const l=m&&(info().labels||[]).find(q=>q[0]===m);if(l){s=fit()*(box.clientWidth<700?3.2:1.8);x=box.clientWidth/2-(l[1]+l[3]/2)*s;y=box.clientHeight/2-l[2]*s}clamp();drawn=null;cv.style.transform='none';paint()};
 // 没有单件图的编号，跳到布置图上圈出来
 // 图上只写数字的，先当墙号，再当斜椽号；同号有几处就都圈出来
 const find=v=>{if(/^\d+$/.test(v)){for(const p of plan){const l=(p.labels||[]).find(l=>l[0]==='W'+ +v);if(l){go(p.n,l[0]);return true}}for(const p of plan)if((p.labels||[]).some(l=>/^[HR]\d/.test(l[0])&&l[0].replace(/^H\d+-|^R(?=\d)/,'').split('/').includes(v))){go(p.n,'*'+v);return true}return false}
  if(/^H\d+$/.test(v))for(const p of plan){const l=(p.labels||[]).find(l=>l[0].startsWith(v+'-'));if(l){go(p.n,l[0]);return true}}
  const n=v.replace(/^([A-Z]+)0*(\d+)$/i,'$1$2'),k=l=>l.replace(/^([A-Za-z]+)0*(\d+)$/,'$1$2').toUpperCase()===n.toUpperCase();for(const p of plan){const l=(p.labels||[]).find(l=>k(l[0]));if(l){go(p.n,l[0]);return true}}return false};
 const title=()=>{const i=info();$('snum').value=pg;$('sof').textContent='/ '+pdf.numPages;const n=i.mark||mark.replace('*','')||'';$('sname').textContent=n;$('s3').hidden=!(n&&in3d(n))};
 const zoom=(k,cx=box.clientWidth/2,cy=box.clientHeight/2)=>{const n=Math.max(fit()*.9,Math.min(40,s*k));x=cx-(cx-x)*n/s;y=cy-(cy-y)*n/s;s=n;clamp();show()};
 // 手势：一指拖，两指放大，双击放大，单击编号跳到那一页
 const P=new Map();let g=null,dn=null,last=0;const rel=e=>{const b=box.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 const base=()=>{const a=[...P.values()];g=a.length>1?{d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),c:[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],s,x,y}:a.length?{c:a[0],s,x,y}:null};
 box.addEventListener('pointerdown',e=>{box.setPointerCapture(e.pointerId);P.set(e.pointerId,rel(e));dn=P.size===1?[...rel(e),Date.now()]:null;base()});
 box.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;if(e.pointerType==='mouse'&&!e.buttons){P.delete(e.pointerId);return base()}P.set(e.pointerId,rel(e));const a=[...P.values()];if(a.length>1&&g.d){const c=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],n=Math.max(fit()*.9,Math.min(40,g.s*Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])/g.d));x=c[0]-(g.c[0]-g.x)*n/g.s;y=c[1]-(g.c[1]-g.y)*n/g.s;s=n}else if(g){x=g.x+a[0][0]-g.c[0];y=g.y+a[0][1]-g.c[1]}clamp();show()});
 const end=e=>{if(!P.delete(e.pointerId))return;base();if(e.type!=='pointerup'||!dn)return;const[a,b]=rel(e);if(Math.hypot(a-dn[0],b-dn[1])>8)return;const u=(a-x)/s,v=(b-y)/s,l=(info().labels||[]).find(q=>u>q[1]-7&&u<q[1]+q[3]+7&&v>q[2]-q[4]-7&&v<q[2]+7);if(l)return onMark(l[0]);if(Date.now()-last<320){last=0;s>fit()*1.6?(s=fit(),clamp(),show()):zoom(3,a,b)}else last=Date.now()};
 for(const t of['pointerup','pointercancel','lostpointercapture'])box.addEventListener(t,end);
 box.addEventListener('wheel',e=>{e.preventDefault();const[a,b]=rel(e);zoom(Math.exp(-e.deltaY*.002),a,b)},{passive:false});
 $('sbar').addEventListener('click',e=>{const k=e.target.closest('button')?.dataset.k;if(k==='x')$('sheet').close();else if(k==='+')zoom(1.6);else if(k==='-')zoom(1/1.6);else if(k)go(pg+ +k)});
 $('s3').addEventListener('click',()=>{const n=$('sname').textContent;$('sheet').close();to3d(n)});
 $('snum').addEventListener('change',e=>{const v=e.target.value.trim().toUpperCase().replace(/^TR/,'Tr').replace(/\s/g,''),q=plan.find(p=>p.mark===v);q?go(q.n):+v?go(+v):find(v)||title()});$('snum').addEventListener('focus',e=>e.target.select());
 new ResizeObserver(()=>{if($('sheet').open&&vp){s=Math.max(s,fit()*.9);clamp();drawn=null;paint()}}).observe(box);
 $('sheet').addEventListener('close',()=>{seq++;task?.cancel()});
 return{set:(d,p)=>{pdf=d;plan=p},go,find:v=>{v=v.trim().toUpperCase().replace(/^TR/,'Tr').replace(/\s/g,'');const q=plan.find(p=>p.mark===v);if(q){go(q.n);return true}return find(v)},get page(){return pg}}}
