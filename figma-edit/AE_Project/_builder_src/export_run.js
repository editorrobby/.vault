const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{const out=process.argv[2];fs.mkdirSync(path.join(out,'images'),{recursive:true});
 const br=await chromium.launch();const pg=await br.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:2});
 pg.on('pageerror',e=>console.error('PAGEERR',e.message));
 await pg.goto('file://'+path.resolve('edit.html'));await pg.waitForFunction('window.READY===true');
 await pg.addScriptTag({path:path.resolve('export.js')});
 await pg.evaluate(()=>window.render(0));
 const data=await pg.evaluate(()=>window.EXPORT());
 fs.writeFileSync(path.join(out,'export.json'),JSON.stringify(data));
 await pg.addStyleTag({content:'html,body{background:transparent!important} #stage,#stage *{visibility:hidden!important}'});
 for(const im of data.images){
   await pg.evaluate(id=>{let s=document.getElementById('vis');if(!s){s=document.createElement('style');s.id='vis';document.head.appendChild(s);} s.textContent=`#stage [data-rid="${id}"],#stage [data-rid="${id}"] *{visibility:visible!important}`;},im.id);
   const r=await pg.evaluate(id=>{const b=document.querySelector(`[data-rid="${id}"]`).getBoundingClientRect();return {x:b.left,y:b.top,width:b.width,height:b.height};},im.id);
   if(r.width<1||r.x<0||r.y<0||r.x+r.width>1080||r.y+r.height>1920)console.error('IMG OOB',im.id,JSON.stringify(r));
   await pg.screenshot({path:path.join(out,'images',im.id+'.png'),omitBackground:true,clip:r});
 }
 console.log('layers',data.layers.length,'images',data.images.length);
 await br.close();})();
