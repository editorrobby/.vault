const {chromium}=require('playwright');
(async()=>{
  const [,,from,to,outdir,step]=process.argv; const st=+(step||1);
  const b=await chromium.launch({args:['--allow-file-access-from-files']});
  const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  p.on('pageerror',e=>console.error('PAGEERR',e.message));
  await p.goto('file:///tmp/claude-0/s/960139938442/scratchpad/gfx/index.html');
  await p.evaluate(()=>document.fonts.ready);
  for(let f=+from;f<+to;f+=st){
    await p.evaluate(f=>setFrame(f),f);
    await p.screenshot({path:`${outdir}/${String(f).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});
  }
  await b.close();
})();
