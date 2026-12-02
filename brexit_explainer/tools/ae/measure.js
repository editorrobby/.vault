// Loads a version's timeline in Chromium and saves the project with browser measurements
// (text box size + first-line baseline, path lengths) needed for exact AE text/shape placement.
// usage: node tools/ae/measure.js <versionRoot> <out.json>
const {chromium}=require('playwright'); const path=require('path'); const fs=require('fs');
(async()=>{
  const root=path.resolve(process.argv[2]), out=process.argv[3];
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1920,height:1080}});
  await p.goto('file://'+path.join(root,'engine/index.html')+'?t=0'); await p.waitForFunction('window.READY===true',null,{timeout:60000});
  const P=await p.evaluate(()=>{
    const stage=document.getElementById('stage'); const els=[...stage.querySelectorAll('*')];
    // engine keeps elements private: rebuild a map by DOM order == layer order of creation
    const P=window.PROJECT; const map={};
    // walk the DOM tree in creation order: each layer created one element (svg has a child shape)
    const top=[]; (function walk(n){ for(const c of n.children){ if(c.namespaceURI==='http://www.w3.org/2000/svg' && c.tagName!=='svg') continue; top.push(c); if(c.tagName==='DIV' && !c.classList.contains('t')) walk(c);} })(stage);
    // order of top[] is DFS; build layer DFS order
    const kids={}; P.layers.forEach(L=>{ (kids[L.parent||'']=kids[L.parent||'']||[]).push(L); });
    const dfs=[]; (function w(id){ for(const L of (kids[id]||[])){ dfs.push(L); if(L.type==='group') w(L.id);} })('');
    if(dfs.length!==top.length) throw new Error('dom/layer mismatch '+dfs.length+' '+top.length);
    top.forEach(el=>el.style.display='block');
    dfs.forEach((L,i)=>{ const el=top[i]; map[L.id]=el;
      if(L.type==='text'){ const s=document.createElement('span'); s.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline';
        el.insertBefore(s,el.firstChild); L._base=s.offsetTop; s.remove(); L._w=el.offsetWidth; L._h=el.offsetHeight;
        const cs=getComputedStyle(el); L._lineH=parseFloat(cs.lineHeight)||L.size*(L.lh||1.1); }
      if(L.type==='path'){ const sh=el.querySelector('path'); L._len=sh.getTotalLength(); }
    });
    return P;
  });
  fs.writeFileSync(out,JSON.stringify(P));
  console.log(path.basename(root),'layers',P.layers.length,'texts',P.layers.filter(l=>l.type==='text').length);
  await b.close();
})();
