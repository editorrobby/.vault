const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{let [mode,a,b,out]=process.argv.slice(2);if(mode==='times')out=b;fs.mkdirSync(out,{recursive:true});
 const br=await chromium.launch();const pg=await br.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 pg.on('pageerror',e=>console.error('PAGEERR',e.message));pg.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text())});
 await pg.goto('file://'+path.resolve('edit.html'));await pg.waitForFunction('window.READY===true');
 let frames=[];if(mode==='times')frames=a.split(',').map(t=>Math.round(parseFloat(t)*30));else for(let i=+a;i<+b;i++)frames.push(i);
 for(const f of frames){await pg.evaluate(i=>window.renderFrame(i),Math.min(f,1349));
  const name=mode==='times'?`t${(f/30).toFixed(2)}.jpg`:String(f+1).padStart(4,'0')+'.jpg';
  await pg.screenshot({path:path.join(out,name),type:'jpeg',quality:93});}
 await br.close();})();
