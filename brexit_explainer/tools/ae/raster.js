// Plans and renders PNG versions of the SVG artwork for After Effects (AE has no reliable SVG import).
// One PNG per (artwork, size cluster). Resolution is raised (x2/x3) only for artwork that gets
// scaled up on screen (camera pushes), so most image layers sit at a clean 100% scale.
// usage: node tools/ae/raster.js <measured.json> <versionRoot> <outFootageDir> <plan.json>
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'); const M=require('./model');
(async()=>{
  const [,,pj,root0,outDir0,planOut]=process.argv; const root=path.resolve(root0), outDir=path.resolve(outDir0); const P=JSON.parse(fs.readFileSync(pj)); const by=M.index(P);
  const imgs=P.layers.filter(l=>l.type==='img');
  for(const L of imgs){ let mx=0; for(let t=L.in;t<L.out;t+=1/15){ const W=M.world(by,L,t); mx=Math.max(mx,Math.hypot(W[0],W[1]),Math.hypot(W[2],W[3])); }
    L._f= mx<=1.25?1: mx<=2.25?2:3; }
  const groups={}; for(const L of imgs){ const key=L.src+'|'+(L.w/L.h).toFixed(3); (groups[key]=groups[key]||[]).push(L); }
  const items=[]; const layerMap={}; const used=new Set();
  for(const key in groups){ const ls=groups[key].sort((a,b)=>a.w-b.w); const clusters=[]; for(const L of ls){ const c=clusters[clusters.length-1]; if(c&&L.w<=c.min*2.01) c.ls.push(L); else clusters.push({min:L.w,ls:[L]}); }
    clusters.forEach((c,ci)=>{ const src=c.ls[0].src.replace('../assets/',''); const isPng=/\.png$/.test(src);
      let W=Math.max(...c.ls.map(L=>L.w*L._f)); if(W>4000) W=4000; W=Math.round(W); const H=Math.round(W*c.ls[0].h/c.ls[0].w);
      const base=path.basename(src).replace(/\.(svg|png)$/,''); let name=base+(clusters.length>1&&ci<clusters.length-1?'_'+W+'w':'')+'.png'; if(used.has(path.dirname(src)+'/'+name)) name=base+'_'+W+'x'+H+'.png'; used.add(path.dirname(src)+'/'+name);
      const item={id:'F'+items.length, src, file:path.join(path.dirname(src),name), W, H, png:isPng}; items.push(item);
      c.ls.forEach(L=>layerMap[L.id]={item:item.id,m:L.w/W}); }); }
  // render
  const b=await chromium.launch(); const page=await b.newPage({viewport:{width:1000,height:1000}});
  for(const it of items){ const dst=path.join(outDir,it.file); fs.mkdirSync(path.dirname(dst),{recursive:true});
    if(it.png){ fs.copyFileSync(path.join(root,'assets',it.src),dst); continue; }
    await page.setViewportSize({width:Math.max(16,it.W),height:Math.max(16,it.H)});
    const html=path.join(outDir,'_raster.html');
    fs.writeFileSync(html,`<html><body style="margin:0;background:transparent"><img id=i src="file://${path.join(root,'assets',it.src)}" style="display:block;width:${it.W}px;height:${it.H}px"></body></html>`);
    await page.goto('file://'+html);
    await page.waitForFunction(()=>document.getElementById('i').complete);
    const ok=await page.evaluate(()=>document.getElementById('i').naturalWidth>0); if(!ok) throw new Error('image failed to load: '+it.src);
    await page.screenshot({path:dst,omitBackground:true,clip:{x:0,y:0,width:it.W,height:it.H}});
  }
  await b.close(); try{fs.unlinkSync(path.join(outDir,'_raster.html'));}catch(e){}
  fs.writeFileSync(planOut,JSON.stringify({items,layers:layerMap},null,1));
  console.log('footage items',items.length,'upscaled',items.filter(i=>!i.png).length, 'layers not at 100%:',Object.values(layerMap).filter(x=>Math.abs(x.m-1)>0.001).length);
})();
