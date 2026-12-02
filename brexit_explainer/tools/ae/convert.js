// Converts a measured engine project into After Effects-ready data (comps, layers, 2-keyframe moves,
// one expression per looping property). Consumed by the generic builder in ae_builder.jsx.
const SVG=require('./svgpath'); const {EASEDEF}=require('./model');
const r3=v=>Math.round(v*1000)/1000, r2=v=>Math.round(v*100)/100;
const S=v=>Array.isArray(v)?v:[v,v];
function hex(c){ if(!c||c==='none') return null; let m=c.match(/^#([0-9a-f]{6})$/i); if(m){const n=parseInt(m[1],16); return {c:[r3((n>>16&255)/255),r3((n>>8&255)/255),r3((n&255)/255)],a:100};}
  m=c.match(/rgba?\(([^)]+)\)/); if(m){const p=m[1].split(',').map(parseFloat); return {c:[r3(p[0]/255),r3(p[1]/255),r3(p[2]/255)],a:p.length>3?p[3]*100:100};}
  throw new Error('colour '+c); }
const FONTS={
 'Barlow Condensed|600|0':['BarlowCondensed-SemiBold'],'Barlow Condensed|500|0':['BarlowCondensed-Medium'],
 'Oswald|600|0':['Oswald-SemiBold'],'Oswald|500|0':['Oswald-Medium'],
 'Libre Caslon Display|400|0':['LibreCaslonDisplay-Regular'],
 'Libre Baskerville|700|0':['LibreBaskerville-Bold'],'Libre Baskerville|400|1':['LibreBaskerville-Italic'],'Libre Baskerville|700|1':['LibreBaskerville-BoldItalic','LibreBaskerville-Italic'],
 'Playfair Display|700|0':['PlayfairDisplay-Bold','PlayfairDisplayRoman-Bold'],'Playfair Display|400|1':['PlayfairDisplay-Italic','PlayfairDisplayItalic-Italic'],'Playfair Display|700|1':['PlayfairDisplay-BoldItalic','PlayfairDisplayItalic-BoldItalic','PlayfairDisplay-Italic'],
 'Pinyon Script|400|0':['PinyonScript-Regular'],'Parisienne|400|0':['Parisienne-Regular']};

/* ---- keyframes: engine [t,v,ease] -> AE [t, v, inType, outType, inEase, outEase]
   type 0 linear, 1 bezier, 2 hold; ease = [speeds[], influence%] ---- */
function aeKeys(keys,off,kind,map){
  // collapse keys at identical times (keep the later value, like the engine)
  const ks=[]; for(const k of keys){ const t=r3(k[0]-off); const v=map?map(k[1]):k[1]; if(ks.length&&Math.abs(ks[ks.length-1].t-t)<1e-4){ ks[ks.length-1].v=v; ks[ks.length-1].e=k[2]; } else ks.push({t,v,e:k[2]}); }
  const n=ks.length; const out=ks.map(k=>({t:k.t,v:k.v,inT:0,outT:0,inE:null,outE:null}));
  const dims=v=>Array.isArray(v)?v.length:1;
  for(let i=0;i<n-1;i++){ const a=ks[i],b=ks[i+1],e=a.e||'io',dt=b.t-a.t;
    if(e==='lin'){ out[i].outT=0; out[i+1].inT=0; continue; }
    if(e==='hold'){ out[i].outT=2; out[i+1].inT=0; continue; }
    const [x1,y1,x2,y2]=EASEDEF[e]; let dv;
    if(kind==='shape') dv=[0];
    else if(kind==='spatial') dv=[Math.hypot(b.v[0]-a.v[0],b.v[1]-a.v[1])];
    else dv=Array.isArray(a.v)?a.v.map((v,j)=>b.v[j]-v):[b.v-a.v];
    out[i].outT=1; out[i].outE=[dv.map(d=>r2(x1>0?d/dt*(y1/x1):0)),r2(Math.max(0.1,Math.min(100,x1*100)))];
    out[i+1].inT=1; out[i+1].inE=[dv.map(d=>r2(x2<1?d/dt*((1-y2)/(1-x2)):0)),r2(Math.max(0.1,Math.min(100,(1-x2)*100)))];
  }
  // open ends: mirror the other side so the key has a sensible handle
  if(n){ const f=out[0],l=out[n-1]; if(f.outT===1){f.inT=1; f.inE=[f.outE[0].map(()=>0),33.33];} else f.inT=f.outT===2?0:f.outT;
    if(l.inT===1){l.outT=1; l.outE=[l.inE[0].map(()=>0),33.33];} else l.outT=l.inT; }
  return out.map(k=>{ const v=Array.isArray(k.v)?k.v.map(r3):(typeof k.v==='number'?r3(k.v):k.v); const row=[k.t,v,k.inT,k.outT]; if(k.inT===1||k.outT===1){ row.push(k.inE||[[0],33.33], k.outE||[[0],33.33]); } return row; });
}

/* ---- loop motion -> one readable expression ---- */
function oscExpr(oscs,off,dims,mult){
  const rows=oscs.map(o=>{ let a=o.amp; if(dims>1) a=Array.isArray(a)?a.map(x=>r3(x*mult)):[r3(a*mult),r3(a*mult)]; else a=r3(a*mult);
    const ramp=o.ramp??0.25; return `  [${r3(o.t0-off)}, ${r3(o.t1-off)}, ${JSON.stringify(a)}, ${r3(o.f)}, ${r3(o.ph||0)}, ${r3(ramp)}, ${o.type==='saw'?1:o.type==='abs'?2:0}]`; });
  const add= dims>1? 'v[0]+=a[0]*w*g; v[1]+=a[1]*w*g;' : 'v+=a*w*g;';
  return ['// LOOP MOTION: one expression, no keyframes. Edit the numbers to taste.',
    '// row = [start s, end s, amplitude, cycles per second, phase, ramp in/out s, wave: 0 sine | 1 saw | 2 bounce]',
    'var loops = [', rows.join(',\n'), '];',
    'var v = value;',
    'for (var i = 0; i < loops.length; i++) {',
    '  var q = loops[i], a = q[2], r = q[5];',
    '  if (time < q[0] || time > q[1] + (r || 0.25)) continue;',
    '  var g = 1; if (r > 0) { g = Math.min(1, (time - q[0]) / r, Math.max(0, (q[1] + r - time) / r)); g = g * g * (3 - 2 * g); }',
    '  var p = (time - q[0]) * q[3] + q[4] / (2 * Math.PI);',
    '  var w = q[6] == 1 ? p - Math.floor(p) : (q[6] == 2 ? Math.abs(Math.sin(p * 2 * Math.PI)) : Math.sin(p * 2 * Math.PI));',
    '  if (q[6] == 1) g = 1;',
    '  '+add, '}', 'v;'].join('\n');
}
function wiggleExpr(w,off){ return ['// SHAKE: smooth noise wobble (no keyframes)',
  `var t0 = ${r3(w[0]-off)}, t1 = ${r3(w[1]-off)}, amp = ${w[2]}, speed = ${w[3]}, seed = ${w[4]||1}, offset = ${r3(off)};`,
  'function n(t, s) { return Math.sin(t * 7.3 + s) * 0.5 + Math.sin(t * 13.1 + s * 2.1) * 0.3 + Math.sin(t * 23.7 + s * 0.7) * 0.2; }',
  'var v = value;',
  'if (time > t0) v += n((time + offset) * speed, seed) * amp * Math.min(1, (time - t0) / 0.3) * (time < t1 ? 1 : Math.max(0, 1 - (time - t1) / 0.3));',
  'v;'].join('\n'); }

function niceName(L){ if(L.name) return L.name; if(L.type==='text') return '"'+L.text.replace(/\n/g,' ').slice(0,40)+'"'; if(L.type==='img') return L.src.split('/').pop(); return L.type+' '+L.id; }

function convertLayer(L,off,plan,fps){
  const o={id:L.id,n:niceName(L),ip:r3(L.in-off),op:r3(L.out-off)};
  const anchor=L.anchor||[0,0]; let m=1, A=anchor.slice(); let box=[0,0,L.w||0,L.h||0];
  if(L.type==='group') o.ty='null';
  else if(L.type==='img'){ const pl=plan.layers[L.id]; o.ty='img'; o.f=pl.item; m=pl.m; A=[anchor[0]/m,anchor[1]/m]; box=[0,0,L.w/m,L.h/m]; if(Math.abs(m-1)>0.001) o.cm='Artwork is a '+(1/m).toFixed(2)+'x resolution PNG for sharp camera pushes: scale '+r2(100*m)+'% = original size.'; }
  else if(L.type==='text'){ o.ty='text'; const al=L.align||'center'; const ax=al==='left'?0:al==='right'?L._w:L._w/2;
    A=[anchor[0]-ax,anchor[1]-L._base]; box=[-ax,-L._base,L._w,L._h];
    const key=L.font+'|'+(L.weight||400)+'|'+(L.italic?1:0); if(!FONTS[key]) throw new Error('font '+key);
    const txt=L.counter?(L.prefix||'')+Math.round(L.counter[L.counter.length-1][1])+(L.suffix||''):L.text;
    o.tx={s:txt.replace(/\n/g,'\r'),font:FONTS[key],size:L.size,col:hex(L.color||'#0B1430').c,tr:L.tracking||0,j:al[0],lead:r2(L._lineH)};
    if(L.counter) o.cnt={k:aeKeys(L.counter,off,'1d'),x:'// number counter: animate the "Counter" slider (2 keyframes)\n'+JSON.stringify(L.prefix||'')+' + Math.round(effect("Counter")("ADBE Slider Control-0001")) + '+JSON.stringify(L.suffix||'')+';'}; }
  else { o.ty='shape'; const sw=L.sw||0; const sh={};
    if(L.type==='rect'){ sh.kind='rect'; sh.size=[r3(L.w-sw),r3(L.h-sw)]; sh.pos=[r3(L.w/2),r3(L.h/2)]; sh.round=L.r||0; }
    else if(L.type==='ellipse'){ sh.kind='ell'; sh.size=[r3(L.w-sw),r3(L.h-sw)]; sh.pos=[r3(L.w/2),r3(L.h/2)]; }
    else { sh.kind='path'; const sx=L.vb?L.w/L.vb[0]:1, sy=L.vb?L.h/L.vb[1]:1; sh.paths=SVG.parse(L.d,sx,sy);
      if(L.dash){ const d=String(L.dash).split(/[ ,]+/).map(parseFloat); const len=L._len*sx/100; sh.dash=[r2(d[0]*len),r2((d[1]??d[0])*len)]; }
      if(L.k.trim) sh.trim=aeKeys(L.k.trim,off,'1d'); }
    const f=hex(L.fill); if(f) sh.fill=[f.c,r2(f.a)];
    if(L.stroke){ const s=hex(L.stroke); sh.stroke=[s.c,L.sw||2,r2(s.a),{butt:1,round:2,square:3}[L.cap||'round']]; }
    o.sh=sh; }
  // transform
  const pos=[L.x||0,L.y||0], sc=S(L.scale||[100,100]).map(v=>v*m);
  o.a=A.map(r3); o.p=pos.map(r3); o.s=sc.map(r3); o.r=r3(L.rotation||0); o.o=o.ty==='null'?100:r2(L.opacity??100);
  o.k={}; o.x={};
  if(L.k.position) o.k.p=aeKeys(L.k.position,off,'spatial');
  if(L.k.scale) o.k.s=aeKeys(L.k.scale,off,'multi',v=>S(v).map(x=>x*m));
  if(L.k.rotation) o.k.r=aeKeys(L.k.rotation,off,'1d');
  if(L.k.opacity&&o.ty!=='null') o.k.o=aeKeys(L.k.opacity,off,'1d',v=>Math.max(0,Math.min(100,v)));
  const byP={}; (L.osc||[]).forEach(q=>(byP[q.p]=byP[q.p]||[]).push(q));
  if(byP.position) o.x.p=oscExpr(byP.position,off,2,1);
  if(byP.scale) o.x.s=oscExpr(byP.scale,off,2,m);
  if(byP.rotation) o.x.r=oscExpr(byP.rotation,off,1,1);
  if(byP.opacity&&o.ty!=='null') o.x.o=oscExpr(byP.opacity,off,1,1);
  for(const p in byP) if(!['position','scale','rotation','opacity'].includes(p)) throw new Error('osc on '+p);
  if(L.wiggle) o.x.r=wiggleExpr(L.wiggle,off);
  // wipe -> animated rectangle mask (2 keyframes), same geometry as the engine's clip
  if(L.k.wipe||L.wipe!=null){ if(o.ty==='null') throw new Error('wipe on group');
    const [bx,by,bw,bh]=box, dir=L.wipeDir||'l';
    const rect=v=>{ const r=(100-v)/100; let x0=bx-0.5*bw,x1=bx+1.5*bw,y0=by-0.5*bh,y1=by+1.5*bh;
      if(dir==='l') x1=bx+bw-r*bw; else if(dir==='r') x0=bx+r*bw; else if(dir==='t') y1=by+bh-r*bh; else y0=by+r*bh;
      return [x0,y0,x1,y1].map(r2); };
    o.mask={dir, k: L.k.wipe? aeKeys(L.k.wipe,off,'shape',rect) : [[0,rect(L.wipe),0,0]]}; }
  if(L.blend) o.bm=L.blend;
  return o;
}

function convert(P,plan,opt){
  const by={}; P.layers.forEach(l=>by[l.id]=l);
  const kids={}; P.layers.forEach(L=>(kids[L.parent||'']=kids[L.parent||'']||[]).push(L));
  const dfs=[]; (function w(id){ for(const L of (kids[id]||[])){ dfs.push(L); if(L.type==='group') w(L.id);} })('');
  const rootOf=l=>{ while(l.parent&&by[l.parent]) l=by[l.parent]; return l; };
  const comps={}; const order=[];
  const getComp=(key,mk)=>{ if(!comps[key]){ comps[key]=Object.assign({key,layers:[],t0:1e9,t1:-1e9},mk()); order.push(key);} return comps[key]; };
  const main=[];
  for(const L of dfs){
    let c;
    if(L.scene){ const sc=P.scenes.find(s=>s.id===L.scene); c=getComp(L.scene,()=>({kind:'scene',name:opt.tag+' '+L.scene.replace('_',' ').replace(/_/g,' '),theme:sc.theme,s0:sc.t0,s1:sc.t1})); c.t0=Math.min(c.t0,sc.t0); c.t1=Math.max(c.t1,sc.t1); }
    else { const R=rootOf(L); if(/^G_/.test(R.id)){ main.push(L); continue; }
      const tm=(R.id.match(/(\d+\.\d\d)/)||[])[1]; const nm=(by[R.id].name||'Transition').replace(/\s*\(null\)/,'');
      c=getComp('TR'+tm,()=>({kind:'trans',name:opt.tag+' TR '+(opt.trName||nm.replace(/^Transition\s*/,''))+' '+tm+'s'})); }
    c.t0=Math.min(c.t0,L.in); c.t1=Math.max(c.t1,L.out); c.layers.push(L);
  }
  const out={tag:opt.tag,label:opt.label,dur:P.duration,fps:P.fps,bg:hex(opt.bg).c,comps:[],main:[]};
  for(const key of order){ const c=comps[key]; const off=c.t0; const idx={}; c.layers.forEach((L,i)=>idx[L.id]=i);
    const layers=c.layers.map(L=>{ const o=convertLayer(L,off,plan,P.fps); o.par=L.parent&&idx[L.parent]!=null?idx[L.parent]:-1; if(L.parent&&idx[L.parent]==null) throw new Error('parent outside comp '+L.id); return o; });
    out.comps.push({kind:c.kind,name:c.name,start:r3(c.t0),dur:r3(c.t1-c.t0),bg:hex(c.theme==='dark'?'#0A1633':'#F8F9FB').c,layers}); }
  out.main=main.map(L=>{ const o=convertLayer(L,0,plan,P.fps); o.par=-1; return o; });
  out.footage=plan.items.map(it=>({id:it.id,file:opt.footDir+'/'+it.file.replace(/\\/g,'/')}));
  out.sfx=P.sfx.map(s=>({t:s.t,f:'sfx_'+s.name+'.wav',db:r2(20*Math.log10(s.gain*0.55*0.25))}));
  out.music=opt.music; out.vo=opt.vo;
  return out;
}
module.exports={convert};
