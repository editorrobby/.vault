// Pure-math copy of the engine's transform evaluation (used to size image exports and to verify the AE build).
const EASEDEF={io:[0.66,0,0.34,1],out:[0.12,0.8,0.25,1],in:[0.7,0,0.9,0.4]};
function bez(x1,y1,x2,y2){const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
  const X=t=>((ax*t+bx)*t+cx)*t,Y=t=>((ay*t+by)*t+cy)*t,dX=t=>(3*ax*t+2*bx)*t+cx;
  return p=>{if(p<=0)return 0;if(p>=1)return 1;let t=p;for(let i=0;i<8;i++){const e=X(t)-p,d=dX(t);if(Math.abs(e)<1e-6||Math.abs(d)<1e-6)break;t-=e/d;}return Y(Math.min(1,Math.max(0,t)));};}
const EASE={io:bez(...EASEDEF.io),out:bez(...EASEDEF.out),in:bez(...EASEDEF.in),lin:p=>p,hold:p=>0};
const lerp=(a,b,p)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*p):a+(b-a)*p;
function sample(keys,t,linear){ if(t<=keys[0][0])return keys[0][1];
  for(let i=0;i<keys.length-1;i++){const k0=keys[i],k1=keys[i+1]; if(t<k1[0]){const p=(t-k0[0])/(k1[0]-k0[0]); const e=k0[2]||'io'; return lerp(k0[1],k1[1],linear&&e!=='hold'?p:EASE[e](p));}}
  return keys[keys.length-1][1]; }
function oscVal(o,t){ if(t<o.t0||t>o.t1+(o.ramp||0.25)) return 0; const r=o.ramp??0.25; let g=1;
  if(r>0){ g=Math.min(1,(t-o.t0)/r,Math.max(0,(o.t1+r-t)/r)); g=g*g*(3-2*g); }
  const ph=(t-o.t0)*o.f+(o.ph||0)/(2*Math.PI);
  let w=o.type==='saw'?(ph-Math.floor(ph)):o.type==='abs'?Math.abs(Math.sin(ph*Math.PI*2)):Math.sin(ph*Math.PI*2);
  if(o.type==='saw') g=1; return w*g; }
function noise(t,seed){return Math.sin(t*7.3+seed)*0.5+Math.sin(t*13.1+seed*2.1)*0.3+Math.sin(t*23.7+seed*0.7)*0.2;}
function prop(L,name,t,def,linear){ const k=L.k&&L.k[name]; let v=k?sample(k,t,linear):def;
  if(L.osc) for(const o of L.osc){ if(o.p!==name) continue; const w=oscVal(o,t); if(!w) continue;
    v=Array.isArray(v)?v.map((x,i)=>x+(Array.isArray(o.amp)?o.amp[i]:o.amp)*w):v+o.amp*w; }
  return v; }
function local(L,t,linear){ const pos=prop(L,'position',t,[L.x||0,L.y||0],linear); let sc=prop(L,'scale',t,L.scale||[100,100],linear); if(!Array.isArray(sc))sc=[sc,sc];
  let rot=prop(L,'rotation',t,L.rotation||0,linear);
  if(L.wiggle){const w=L.wiggle; if(t>w[0]) rot+=noise(t*w[3],w[4]||1)*w[2]*Math.min(1,(t-w[0])/0.3)*(t<w[1]?1:Math.max(0,1-(t-w[1])/0.3));}
  return {pos,sc,rot,anchor:L.anchor||[0,0]}; }
// 2D affine [a,b,c,d,e,f]: x'=a x + c y + e, y'= b x + d y + f
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
function mat(tr){ const r=tr.rot*Math.PI/180,c=Math.cos(r),s=Math.sin(r),sx=tr.sc[0]/100,sy=tr.sc[1]/100;
  const M=[c*sx,s*sx,-s*sy,c*sy,tr.pos[0],tr.pos[1]]; return mul(M,[1,0,0,1,-tr.anchor[0],-tr.anchor[1]]); }
function index(P){ const by={}; P.layers.forEach(l=>by[l.id]=l); return by; }
function world(by,L,t,linear){ let M=mat(local(L,t,linear)); let p=L.parent&&by[L.parent]; while(p){ M=mul(mat(local(p,t,linear)),M); p=p.parent&&by[p.parent]; } return M; }
module.exports={sample,oscVal,noise,prop,local,mat,mul,world,index,EASEDEF};
