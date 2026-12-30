// 把PDF一页里的线和填充取出来，坐标换成页面坐标（y向下）。颜色写成'r,g,b'
export async function readLines(page){const O=pdfjsLib.OPS,vp=page.getViewport({scale:1}),ol=await page.getOperatorList(),S=[],F=[];
 const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
 let m=vp.transform,s='0,0,0',f='0,0,0',w=1,st=[],P=[];const col=a=>[a[0],a[1],a[2]].map(Math.round).join(),flush=(S1,F1)=>{const k=Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]));for(const p of P){if(p.length<4)continue;if(S1)for(let i=0;i+3<p.length;i+=2)S.push([p[i],p[i+1],p[i+2],p[i+3],s,w*k]);if(F1)F.push([f,p])}P=[]};
 const path=([ops,c])=>{let i=0,p=null,x=0,y=0;const pt=(a,b)=>{x=a;y=b;p.push(m[0]*a+m[2]*b+m[4],m[1]*a+m[3]*b+m[5])};
  for(const o of ops){if(o===O.moveTo){p=[];P.push(p);pt(c[i++],c[i++])}else if(o===O.lineTo){if(!p){p=[];P.push(p)}pt(c[i++],c[i++])}
   else if(o===O.rectangle){const[a,b,u,v]=[c[i++],c[i++],c[i++],c[i++]];p=[];P.push(p);pt(a,b);pt(a+u,b);pt(a+u,b+v);pt(a,b+v);pt(a,b)}
   else if(o===O.curveTo||o===O.curveTo2||o===O.curveTo3){const q=o===O.curveTo?[c[i++],c[i++],c[i++],c[i++],c[i++],c[i++]]:o===O.curveTo2?[x,y,c[i++],c[i++],c[i++],c[i++]]:(z=>[z[0],z[1],z[2],z[3],z[2],z[3]])([c[i++],c[i++],c[i++],c[i++]]),x0=x,y0=y;for(let t=.25;t<=1;t+=.25){const r=1-t;pt(r*r*r*x0+3*r*r*t*q[0]+3*r*t*t*q[2]+t*t*t*q[4],r*r*r*y0+3*r*r*t*q[1]+3*r*t*t*q[3]+t*t*t*q[5])}}
   else if(o===O.closePath&&p?.length>3){p.push(p[0],p[1])}}};
 for(let i=0;i<ol.fnArray.length;i++){const o=ol.fnArray[i],a=ol.argsArray[i];
  if(o===O.save)st.push([m,s,f,w]);else if(o===O.restore){if(st.length)[m,s,f,w]=st.pop()}else if(o===O.transform)m=mul(m,a);
  else if(o===O.paintFormXObjectBegin){st.push([m,s,f,w]);if(a[0])m=mul(m,a[0])}else if(o===O.paintFormXObjectEnd){if(st.length)[m,s,f,w]=st.pop()}
  else if(o===O.setStrokeRGBColor)s=col(a);else if(o===O.setFillRGBColor)f=col(a);else if(o===O.setLineWidth)w=a[0];
  else if(o===O.constructPath)path(a);else if(o===O.stroke||o===O.closeStroke)flush(1,0);else if(o===O.fill||o===O.eoFill)flush(0,1);else if(o===O.fillStroke||o===O.eoFillStroke||o===O.closeFillStroke||o===O.closeEOFillStroke)flush(1,1);else if(o===O.endPath)P=[]}
 return{S,F,W:vp.width,H:vp.height}}
