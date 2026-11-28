/* Minimal AE-style timeline engine. Units match After Effects:
   position px, scale %, rotation deg, opacity 0-100, trim end %, wipe completion %. */
(function(){
function bez(x1,y1,x2,y2){
  const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
  const X=t=>((ax*t+bx)*t+cx)*t, Y=t=>((ay*t+by)*t+cy)*t, dX=t=>(3*ax*t+2*bx)*t+cx;
  return p=>{ if(p<=0)return 0; if(p>=1)return 1; let t=p; for(let i=0;i<8;i++){const e=X(t)-p,d=dX(t); if(Math.abs(e)<1e-6)break; if(Math.abs(d)<1e-6)break; t-=e/d;} return Y(Math.min(1,Math.max(0,t))); };
}
// io = Easy Ease both (high influence); out = decelerate into 2nd key; in = accelerate out of 1st key
const EASE={io:bez(0.66,0,0.34,1),out:bez(0.12,0.8,0.25,1),in:bez(0.7,0,0.9,0.4),lin:p=>p,hold:p=>0};
const lerp=(a,b,p)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*p):a+(b-a)*p;
function sample(keys,t){
  if(t<=keys[0][0])return keys[0][1];
  for(let i=0;i<keys.length-1;i++){const k0=keys[i],k1=keys[i+1]; if(t<k1[0]){const p=(t-k0[0])/(k1[0]-k0[0]); return lerp(k0[1],k1[1],EASE[k0[2]||'io'](p));}}
  return keys[keys.length-1][1];
}
function noise(t,seed){return Math.sin(t*7.3+seed)*0.5+Math.sin(t*13.1+seed*2.1)*0.3+Math.sin(t*23.7+seed*0.7)*0.2;}
window.Engine={sample,EASE,build,seek};
let P,els={},stage;
function build(project,root){
  P=project; stage=root;
  for(const L of P.layers){
    let el;
    if(L.type==='group'){el=document.createElement('div');}
    else if(L.type==='img'){el=document.createElement('img'); el.src=L.src; el.style.width=L.w+'px'; el.style.height=L.h+'px';}
    else if(L.type==='text'){el=document.createElement('div'); el.className='t';
      const s=el.style; s.fontFamily=`'${L.font}'`; s.fontWeight=L.weight||400; s.fontStyle=L.italic?'italic':'normal'; s.fontSize=L.size+'px'; s.color=L.color; s.letterSpacing=(L.tracking||0)/1000*L.size+'px'; s.lineHeight=(L.lh||1.1); s.textAlign=L.align||'center';
      el.textContent=L.counter? (L.prefix||'')+Math.round(L.counter[L.counter.length-1][1])+(L.suffix||'') : L.text;}
    else { // shapes
      el=document.createElementNS('http://www.w3.org/2000/svg','svg'); const w=L.w,h=L.h; el.setAttribute('width',w); el.setAttribute('height',h); el.style.overflow='visible';
      if(L.vb) el.setAttribute('viewBox',`0 0 ${L.vb[0]} ${L.vb[1]}`);
      let sh; const NS='http://www.w3.org/2000/svg';
      if(L.type==='rect'){sh=document.createElementNS(NS,'rect'); const sw=L.sw||0; sh.setAttribute('x',sw/2);sh.setAttribute('y',sw/2);sh.setAttribute('width',w-sw);sh.setAttribute('height',h-sw);sh.setAttribute('rx',L.r||0);}
      else if(L.type==='ellipse'){sh=document.createElementNS(NS,'ellipse'); sh.setAttribute('cx',w/2);sh.setAttribute('cy',h/2);sh.setAttribute('rx',w/2-(L.sw||0)/2);sh.setAttribute('ry',h/2-(L.sw||0)/2);}
      else if(L.type==='path'){sh=document.createElementNS(NS,'path'); sh.setAttribute('d',L.d); sh.setAttribute('pathLength','100');}
      sh.setAttribute('fill',L.fill||'none'); if(L.stroke){sh.setAttribute('stroke',L.stroke);sh.setAttribute('stroke-width',L.sw||2);sh.setAttribute('stroke-linecap',L.cap||'round');sh.setAttribute('stroke-linejoin','round'); if(L.vb) sh.setAttribute('vector-effect','non-scaling-stroke');}
      if(L.dash){sh.setAttribute('stroke-dasharray',L.dash);} 
      el.appendChild(sh); el._sh=sh;
    }
    el.style.position='absolute'; el.style.left='0'; el.style.top='0'; el.style.transformOrigin='0 0';
    if(L.blend) el.style.mixBlendMode=L.blend;
    els[L.id]=el; (L.parent?els[L.parent]:stage).appendChild(el);
  }
  // measure text
  for(const L of P.layers){ const el=els[L.id];
    let w=L.w||0,h=L.h||0;
    if(L.type==='text'){ el.style.display='block'; const r=el.getBoundingClientRect(); w=el.offsetWidth; h=el.offsetHeight; el.style.width=w+'px'; L._w=w; L._h=h; }
    if(L.type==='group') L.anchor=L.anchor||[0,0];
    else if(!L.anchor){ const al=L.align||'center'; L.anchor=[al==='left'?0:al==='right'?w:w/2,h/2]; }
  }
}
function oscVal(o,t){ // additive looping motion (AE: one expression per property)
  if(t<o.t0||t>o.t1+ (o.ramp||0.25)) return 0;
  const r=o.ramp??0.25; let g=1; if(r>0){ g=Math.min(1,(t-o.t0)/r, Math.max(0,(o.t1+r-t)/r)); g=g*g*(3-2*g); }
  const ph=(t-o.t0)*o.f+(o.ph||0)/(2*Math.PI);
  let w= o.type==='saw'? (ph-Math.floor(ph)) : o.type==='abs'? Math.abs(Math.sin(ph*Math.PI*2)) : Math.sin(ph*Math.PI*2);
  if(o.type==='saw') g=1;
  return w*g;
}
function prop(L,name,t,def){ const k=L.k&&L.k[name]; let v=k?sample(k,t):def;
  if(L.osc) for(const o of L.osc){ if(o.p!==name) continue; const w=oscVal(o,t); if(!w) continue;
    v=Array.isArray(v)? v.map((x,i)=>x+(Array.isArray(o.amp)?o.amp[i]:o.amp)*w) : v+o.amp*w; }
  return v; }
function seek(t){
  for(const L of P.layers){ const el=els[L.id];
    const vis = t>=L.in && t<L.out; el.style.display=vis?'block':'none'; if(!vis)continue;
    const pos=prop(L,'position',t,[L.x||0,L.y||0]); let sc=prop(L,'scale',t,L.scale||[100,100]); if(!Array.isArray(sc))sc=[sc,sc];
    let rot=prop(L,'rotation',t,L.rotation||0); if(L.wiggle){const w=L.wiggle; if(t>w[0]) rot+=noise(t*w[3],w[4]||1)*w[2]*Math.min(1,(t-w[0])/0.3)*(t<w[1]?1:Math.max(0,1-(t-w[1])/0.3));}
    const op=Math.max(0,Math.min(100,prop(L,'opacity',t,L.opacity??100)));
    el.style.transform=`translate(${pos[0]}px,${pos[1]}px) rotate(${rot}deg) scale(${sc[0]/100},${sc[1]/100}) translate(${-L.anchor[0]}px,${-L.anchor[1]}px)`;
    if(L.type!=='group') el.style.opacity=op/100;
    if(L.k&&L.k.wipe || L.wipe!=null){ const v=prop(L,'wipe',t,L.wipe??100); const r=100-v; const d=L.wipeDir||'l';
      el.style.clipPath= d==='l'?`inset(-50% ${r}% -50% -50%)`: d==='r'?`inset(-50% -50% -50% ${r}%)`: d==='t'?`inset(-50% -50% ${r}% -50%)`:`inset(${r}% -50% -50% -50%)`; }
    if(L.type==='path'){ const tr=prop(L,'trim',t,100); el._sh.setAttribute('stroke-dasharray', L.dash? L.dash : `${tr} 200`); if(!L.dash) el._sh.style.display=tr<=0.01?'none':''; }
    if(L.counter){ el.textContent=(L.prefix||'')+Math.round(sample(L.counter,t))+(L.suffix||''); }
  }
}
})();
