// usage: node tools/render.js <outDir> [times...]  (times => stills) | --all <workers>
const {chromium}=require('playwright'); const path=require('path'); const fs=require('fs');
(async()=>{
  const out=process.argv[2]; fs.mkdirSync(out,{recursive:true});
  const url='file://'+path.resolve(__dirname,'../engine/index.html');
  const b=await chromium.launch();
  const mk=async()=>{const p=await b.newPage({viewport:{width:1920,height:1080}}); p.on('pageerror',e=>console.error('PAGEERR',e.message)); p.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text())}); await p.goto(url); await p.waitForFunction('window.READY===true',null,{timeout:60000}); return p;};
  if(process.argv[3]==='--all'){
    const N=parseInt(process.argv[4]||'4'); const fps=30; const total=process.argv[6]?Math.floor(parseFloat(process.argv[6])*fps):Math.floor(88.77*fps);
    const pages=await Promise.all(Array.from({length:N},mk)); let next=process.argv[5]?Math.floor(parseFloat(process.argv[5])*fps):0, done=0; const t0=Date.now();
    await Promise.all(pages.map(async p=>{ while(true){ const f=next++; if(f>=total)break;
      await p.evaluate(t=>Engine.seek(t),f/fps); await p.screenshot({path:`${out}/f_${String(f).padStart(5,'0')}.png`,clip:{x:0,y:0,width:1920,height:1080}});
      if(++done%150===0) console.log(done,'/',total, ((Date.now()-t0)/1000).toFixed(0)+'s'); }}));
  } else {
    const p=await mk();
    for(const t of process.argv.slice(3)){ await p.evaluate(t=>Engine.seek(t),parseFloat(t)); await p.screenshot({path:`${out}/still_${t}.png`}); }
  }
  await b.close();
})();
