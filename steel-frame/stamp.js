// 导出：每页右上角印大字页码和编号，布置图上的编号加跳转。只用英文字体，避免中文排版问题
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
export async function stamp(buf,plan){if(!window.PDFLib)await script('lib/pdf-lib.min.js');const{PDFDocument,StandardFonts,rgb,PDFName,PDFString}=PDFLib,d=await PDFDocument.load(buf,{ignoreEncryption:true}),f=await d.embedFont(StandardFonts.HelveticaBold),pg=d.getPages(),blue=rgb(.09,.45,.68),at={};plan.forEach(p=>{if(p.mark&&!at[p.mark])at[p.mark]=p.n});
 const link=(p,r,n)=>{const a=d.context.register(d.context.obj({Type:'Annot',Subtype:'Link',Rect:r,Border:[0,0,0],Dest:[pg[n-1].ref,'Fit']}));p.node.addAnnot(a)};const home={};
 for(const p of plan)if(p.labels){const q=pg[p.n-1],H=q.getHeight();for(const[n,x,y,w,h]of p.labels)if(at[n]){home[n]=home[n]||p.n;q.drawRectangle({x:x-1.5,y:H-y-1.5,width:w+3,height:h+3,borderColor:blue,borderWidth:.6});link(q,[x-7,H-y-7,x+w+7,H-y+h+7],at[n])}}
 for(const p of plan){const q=pg[p.n-1],W=q.getWidth(),H=q.getHeight(),k=W/842,z=18*k,t='p.'+p.n+(p.mark?'  '+p.mark:''),w=f.widthOfTextAtSize(t,z);q.drawRectangle({x:W-w-24*k,y:H-30*k,width:w+16*k,height:26*k,color:blue});q.drawText(t,{x:W-w-16*k,y:H-23*k,size:z,font:f,color:rgb(1,1,1)});
  if(p.mark&&home[p.mark]){const b='< p.'+home[p.mark],v=f.widthOfTextAtSize(b,13*k);q.drawRectangle({x:8*k,y:H-28*k,width:v+16*k,height:24*k,color:rgb(1,1,1),borderColor:blue,borderWidth:1});q.drawText(b,{x:16*k,y:H-21*k,size:13*k,font:f,color:blue});link(q,[4*k,H-32*k,v+30*k,H],home[p.mark])}}
 return d.save()}
