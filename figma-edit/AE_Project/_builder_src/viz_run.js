// Measures, frame by frame, when every layer (and the footage, and each caption word) is actually seen.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{const br=await chromium.launch();const pg=await br.newPage({viewport:{width:1080,height:1920}});
 pg.on('pageerror',e=>console.error('PAGEERR',e.message));
 await pg.goto('file://'+path.resolve('edit.html'));await pg.waitForFunction('window.READY===true');
 const res=await pg.evaluate(()=>{
  const N=1350, top=o=>{let p=o;while(p.parent)p=p.parent;return p;};
  const tops=LAYERS.filter(o=>!o.parent); const tIdx=new Map(tops.map((o,i)=>[o,i]));
  const lay=LAYERS.map(o=>({frames:[]})); const foot=[]; const words={};
  const pc=s=>{const m=(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return 0;const v=m[1].split(',').map(parseFloat);return v.length>3?v[3]:1;};
  const opac=el=>{let a=1;while(el&&el.id!=='stage'){a*=parseFloat(getComputedStyle(el).opacity);el=el.parentElement;}return a;};
  for(let f=0;f<N;f++){const t=f/30;window.render(t);
    // full-frame opaque covers
    let coverTop=-1;
    LAYERS.forEach(o=>{const el=o.el;if(!el.getClientRects().length)return;const cs=getComputedStyle(el);
      const op=pc(cs.backgroundColor)>=0.999||/gradient/.test(cs.backgroundImage);if(!op)return;
      if(cs.filter!=='none'||cs.clipPath!=='none')return;if((val(o.r,t)||0)!==0)return;if(opac(el)<0.999)return;
      const r=el.getBoundingClientRect(),rad=parseFloat(cs.borderTopLeftRadius)||0;
      if(r.left<=-rad&&r.top<=-rad&&r.right>=1080+rad&&r.bottom>=1920+rad)coverTop=Math.max(coverTop,tIdx.get(top(o)));});
    if(coverTop<0)foot.push(f);
    LAYERS.forEach((o,i)=>{const el=o.el;if(!el.getClientRects().length)return;if(tIdx.get(top(o))<coverTop)return;
      const a=opac(el);if(a<0.004)return;
      let L=1e9,T=1e9,R=-1e9,B=-1e9;[el,...el.querySelectorAll('*')].forEach(e=>{const r=e.getBoundingClientRect();if(r.width<0.3&&r.height<0.3)return;L=Math.min(L,r.left);T=Math.min(T,r.top);R=Math.max(R,r.right);B=Math.max(B,r.bottom);});
      if(R<-60||B<-60||L>1140||T>1980||R-L<0.3||B-T<0.3)return;
      lay[i].frames.push(f);
      if(el.classList.contains('cap'))[...el.children].forEach((sp,j)=>{if(parseFloat(sp.style.opacity||'1')>0.004){const k=i+':'+j;(words[k]=words[k]||[]).push(f);}});});
  }
  const rng=a=>a.length?[a[0],a[a.length-1]+1,a.length]:null;
  return {layers:lay.map(l=>rng(l.frames)),foot:rng(foot),footGaps:foot,words:Object.fromEntries(Object.entries(words).map(([k,v])=>[k,rng(v)]))};
 });
 fs.writeFileSync('aeexport/visibility.json',JSON.stringify(res));
 const fr=res.footGaps;let runs=[],s=fr[0];for(let i=1;i<=fr.length;i++){if(fr[i]!==fr[i-1]+1){runs.push([s/30,(fr[i-1]+1)/30]);s=fr[i];}}
 console.log('footage visible runs',JSON.stringify(runs));console.log('never visible layers',res.layers.map((r,i)=>r?null:i).filter(x=>x!==null));
 await br.close();})();
