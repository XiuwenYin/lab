// 图纸只存在这台设备的浏览器里（IndexedDB），不上传
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('steel-frame',1);r.onupgradeneeded=()=>r.result.createObjectStore('jobs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const run=async(mode,f)=>{const db=await open();return new Promise((ok,no)=>{const t=db.transaction('jobs',mode),q=f(t.objectStore('jobs'));t.oncomplete=()=>{db.close();ok(q.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}})};
export const all=async()=>{try{return(await run('readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at)}catch{return[]}};
export const put=async j=>{try{await run('readwrite',s=>s.put(j));navigator.storage?.persist?.();return true}catch{return false}};
// 已装记录单独存，标一件不用重写整套图。{编号:[时间,x,y,z]}，位置用来核对换了图纸以后还是不是同一件
export const done=id=>{try{return JSON.parse(localStorage['sf-done-'+id]||'{}')}catch{return{}}};
export const setDone=(id,o)=>{try{if(o&&Object.keys(o).length)localStorage['sf-done-'+id]=JSON.stringify(o);else localStorage.removeItem('sf-done-'+id);return true}catch{return false}};
export const del=id=>{setDone(id);return run('readwrite',s=>s.delete(id)).catch(()=>{})};
