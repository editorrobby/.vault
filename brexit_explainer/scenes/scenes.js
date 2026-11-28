/* ============================================================
   BRITAIN: WHY THE INSTABILITY?  (v2: British look, rigged characters)
   1920x1080 @ 30fps. Times in seconds, aligned to the voiceover.
   - Every keyed move = exactly 2 keyframes (smooth it in the speed graph).
   - Looping secondary motion (walk cycles, breathing, waving, bobbing,
     rain) uses an oscillator = ONE expression per property in AE.
   ============================================================ */
(function(){
const A='../assets/';
const C={ink:'#0B1430',bg:'#F8F9FB',bgDark:'#0A1633',navy:'#012169',blue2:'#2D56B3',blueL:'#7096E8',red:'#C8102E',redL:'#EE4057',
  paper2:'#DDE2EA',slate:'#5B6B82',silver:'#B9C3D3',mist:'#C9D1DE',white:'#FFFFFF',green:'#2E5E4E',greenL:'#3F7A66'};
const F={head:'Libre Caslon Display',serif:'Libre Baskerville',cond:'Oswald',label:'Barlow Condensed',script:'Pinyon Script'};
const LAYERS=[], SFX=[], SCENES=[]; let SC=null, uid=0;
const DUR=88.77;
let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };

/* ---------- core helpers ---------- */
function add(o){ o.id=o.id||('L'+(++uid)); if(SC){ o.scene=SC.id; if(o.in==null)o.in=SC.t0; if(o.out==null)o.out=SC.t1; if(o.parent===undefined)o.parent=SC.cam; } else { if(o.in==null)o.in=0; if(o.out==null)o.out=DUR; }
  o.k=o.k||{}; LAYERS.push(o); return o; }
function key(L,prop,t,v,e){ (L.k[prop]=L.k[prop]||[]).push([+t.toFixed(3),v,e]); L.k[prop].sort((a,b)=>a[0]-b[0]); return L; }
function cur(L,prop,t){ const k=L.k[prop]; const def= prop==='position'?[L.x||0,L.y||0]: prop==='scale'?S(L.scale||[100,100]): prop==='rotation'?(L.rotation||0): prop==='opacity'?(L.opacity??100): prop==='wipe'?(L.wipe??100):0; return k? Engine.sample(k,t):def; }
function osc(L,p,t0,t1,amp,f,ph=0,type='sin',ramp=0.25){ (L.osc=L.osc||[]).push({p,t0:+t0.toFixed(3),t1:+t1.toFixed(3),amp,f,ph,type,ramp}); return L; }
function sfx(t,name,gain=1){ SFX.push({t:+t.toFixed(3),name,gain}); }
const S=v=>Array.isArray(v)?v:[v,v];
function kids(id){ const out=[]; for(const l of LAYERS) if(l.parent===id){ out.push(l); if(l.type==='group') out.push(...kids(l.id)); } return out; }
function fadeTree(id,t,d=0.35,dir='out'){ kids(id).forEach(l=>{ if(l.type==='group')return; const v=l.opacity??100;
  if(dir==='out'){ key(l,'opacity',t,cur(l,'opacity',t),'in'); key(l,'opacity',t+d,0); } else { key(l,'opacity',t,0,'out'); key(l,'opacity',t+d,v); } }); }
function enter(L,t,kind='rise',o={}){
  const d=o.d||0.6, x=L.x||0, y=L.y||0, e=o.e||'out';
  const fade=()=>{ key(L,'opacity',t,0,e); key(L,'opacity',t+Math.min(d,o.fd||d),L.opacity??100); };
  switch(kind){
    case 'fade': fade(); break;
    case 'rise': fade(); key(L,'position',t,[x,y+(o.dy??50)],e); key(L,'position',t+d,[x,y]); break;
    case 'drop': fade(); key(L,'position',t,[x,y-(o.dy??50)],e); key(L,'position',t+d,[x,y]); break;
    case 'left': fade(); key(L,'position',t,[x-(o.dx??120),y],e); key(L,'position',t+d,[x,y]); break;
    case 'right': fade(); key(L,'position',t,[x+(o.dx??120),y],e); key(L,'position',t+d,[x,y]); break;
    case 'slideL': key(L,'position',t,[x-(o.dx??1920),y],e); key(L,'position',t+d,[x,y]); break;
    case 'slideR': key(L,'position',t,[x+(o.dx??1920),y],e); key(L,'position',t+d,[x,y]); break;
    case 'slideU': key(L,'position',t,[x,y+(o.dy??1080)],e); key(L,'position',t+d,[x,y]); break;
    case 'pop': key(L,'scale',t,[0,0],e); key(L,'scale',t+d,S(L.scale||100)); break;
    case 'slam': key(L,'scale',t,S(L.scale||100).map(v=>v*1.6),e); key(L,'scale',t+d,S(L.scale||100)); fade(); break;
    case 'grow': fade(); key(L,'scale',t,S(L.scale||100).map(v=>v*(o.s0??80)/100),e); key(L,'scale',t+d,S(L.scale||100)); break;
    case 'spin': key(L,'scale',t,[0,0],e); key(L,'scale',t+d,S(L.scale||100)); key(L,'rotation',t,(L.rotation||0)+(o.r??-360),e); key(L,'rotation',t+d,L.rotation||0); break;
    case 'wipe': key(L,'wipe',t,0,o.e||'io'); key(L,'wipe',t+d,100); L.wipeDir=o.dir||'l'; break;
    case 'draw': key(L,'trim',t,0,o.e||'io'); key(L,'trim',t+d,100); break;
    case 'scaleX': key(L,'scale',t,[0,S(L.scale||100)[1]],e); key(L,'scale',t+d,S(L.scale||100)); break;
    case 'scaleY': key(L,'scale',t,[S(L.scale||100)[0],0],e); key(L,'scale',t+d,S(L.scale||100)); break;
  }
  if(o.sfx) sfx(t+(o.sfxOff||0),o.sfx,o.gain||1);
  return L;
}
function leave(L,t,kind='fade',o={}){
  const d=o.d||0.35, e='in'; const p0=cur(L,'position',t);
  if(kind==='fade'||kind==='up'||kind==='down'){ key(L,'opacity',t,cur(L,'opacity',t),e); key(L,'opacity',t+d,0); }
  if(kind==='up'){ key(L,'position',t,p0,e); key(L,'position',t+d,[p0[0],p0[1]-(o.dy??40)]); }
  if(kind==='down'){ key(L,'position',t,p0,e); key(L,'position',t+d,[p0[0],p0[1]+(o.dy??40)]); }
  if(o.sfx) sfx(t,o.sfx,o.gain||1);
  return L;
}
function move(L,t,d,to,e='io'){
  if(to.x!=null||to.y!=null){ const p=cur(L,'position',t); key(L,'position',t,p,e); key(L,'position',t+d,[to.x??p[0],to.y??p[1]]); }
  if(to.s!=null){ key(L,'scale',t,S(cur(L,'scale',t)),e); key(L,'scale',t+d,S(to.s)); }
  if(to.r!=null){ key(L,'rotation',t,cur(L,'rotation',t),e); key(L,'rotation',t+d,to.r); }
  if(to.o!=null){ key(L,'opacity',t,cur(L,'opacity',t),e); key(L,'opacity',t+d,to.o); }
  return L;
}
/* ---------- builders ---------- */
const T=(text,x,y,o={})=>add(Object.assign({type:'text',text,x,y,font:F.label,size:40,color:C.ink,align:'center'},o));
const IMG=(src,x,y,w,h,o={})=>add(Object.assign({type:'img',src:A+src,x,y,w,h},o));
const RECT=(x,y,w,h,o={})=>add(Object.assign({type:'rect',x,y,w,h},o));
const ELL=(x,y,w,h,o={})=>add(Object.assign({type:'ellipse',x,y,w,h},o));
const PATH=(d,x,y,w,h,o={})=>add(Object.assign({type:'path',d,x,y,w,h,anchor:o.anchor||[0,0]},o));
const GROUP=(id,x,y,o={})=>add(Object.assign({id,type:'group',x,y},o));

function scene(id,t0,t1,theme,o={}){
  SC={id,t0,t1,theme,cam:id+'_cam',dark:theme==='dark'}; SCENES.push({id,t0,t1,theme});
  const dark=SC.dark;
  add({id:id+'_bg',type:'rect',x:960,y:540,w:1920,h:1080,fill:dark?C.bgDark:C.bg,parent:null,name:'BG solid'});
  add({id:id+'_pattern',type:'img',src:A+(dark?'decor/pattern_tudor_dark.svg':'decor/pattern_check_light.svg'),x:960,y:540,w:1920,h:1080,parent:null,name:dark?'BG Tudor-rose damask':'BG Prince-of-Wales check'});
  if(!dark) add({id:id+'_frame',type:'rect',x:960,y:540,w:1840,h:1000,fill:'none',stroke:C.slate,sw:2,opacity:22,parent:null,name:'Decor inset rule'});
  const cam=add({id:SC.cam,type:'group',x:960,y:540,anchor:[960,540],parent:null,name:'CAMERA (null)'});
  if(o.cam!==false){ const c=o.cam||{}; key(cam,'scale',t0,[c.s0||100,c.s0||100],'lin'); key(cam,'scale',t1,[c.s1||104,c.s1||104]);
    if(c.p1){ key(cam,'position',t0,c.p0||[960,540],'io'); key(cam,'position',t1,c.p1); } }
  return cam;
}
function chapter(text,t){
  const g=GROUP(SC.id+'_chapter',96,72,{parent:null,name:'Chapter label (null)'});
  const b=IMG('decor/roundel_badge.svg',22,0,50,36,{parent:g.id,name:'Roundel badge'}); enter(b,t,'spin',{d:0.5,r:-180});
  const L=T(text,62,1,{parent:g.id,align:'left',font:F.label,weight:600,size:24,tracking:180,color:SC.dark?C.silver:C.slate,name:'Chapter text'});
  enter(L,t+0.15,'wipe',{d:0.5});
}
function unionRule(x,y,t,parent,w=60){ [C.navy,C.white,C.red].forEach((c,i)=>{ const r=RECT(x+(i-1)*w,y,w,6,{fill:c,parent,stroke:i==1?C.silver:null,sw:i==1?1:0,name:'Union rule bar'}); enter(r,t+i*0.06,'scaleX',{d:0.45}); }); }
function pill(id,label,x,y,t,o={}){
  const w=o.w||420,h=o.h||92,col=o.color||C.red;
  const g=GROUP(id,x,y,{name:'Pill '+label+' (null)',parent:o.parent});
  RECT(0,0,w,h,{parent:g.id,fill:col,r:h/2,name:'Pill bg'});
  if(o.icon){ ELL(-w/2+h/2,0,h-16,h-16,{parent:g.id,fill:'rgba(255,255,255,0.18)',name:'Icon disc'});
    const ic=IMG(o.icon,-w/2+h/2,0,h-34,h-34,{parent:g.id,name:'ICON '+o.icon}); osc(ic,'rotation',t+0.5,t+30,7,0.45,rnd()*6); }
  T(label,o.icon?(-w/2+h+18):0,2,{parent:g.id,align:o.icon?'left':'center',font:F.cond,weight:500,size:o.size||40,tracking:40,color:C.white,name:'Pill label'});
  key(g,'scale',t,[0,0],'out'); key(g,'scale',t+0.45,[100,100]); sfx(t,'pop',0.8);
  osc(g,'position',t+0.5,t+30,[0,5],0.35,rnd()*6);
  return g;
}
function bubble(id,label,x,y,t,o={}){
  const g=GROUP(id,x,y,{name:'Speech bubble '+label+' (null)',rotation:o.r||0});
  const w=label.length*30+70;
  PATH(`M-20,40 L-36,78 L8,40 Z`,0,0,10,10,{parent:g.id,fill:C.white,stroke:C.ink,sw:4,name:'Bubble tail'});
  ELL(0,0,w,96,{parent:g.id,fill:C.white,stroke:C.ink,sw:4,name:'Bubble'});
  T(label,0,3,{parent:g.id,font:F.cond,weight:600,size:44,tracking:40,color:o.color||C.ink,name:'Bubble text'});
  key(g,'scale',t,[0,0],'out'); key(g,'scale',t+0.3,[100,100]); sfx(t,'pop',0.6);
  return g;
}
/* ---------- CHARACTER RIG ----------
   root (null, at feet) > legs, upper-body (null @ waist) > torso, neck, head (null @ neck), arms (null @ shoulder) > hand items */
function char(id,x,y,o={}){
  const s=o.s||0.5, flip=o.flip?-1:1, kind=o.kind||'man';
  const col=o.col||(SC&&SC.dark?C.paper2:C.ink), acc=o.acc||C.red;
  const root=GROUP(id,x,y,{scale:[s*100*flip,s*100],name:'CHAR '+id+' (root null)',parent:o.parent});
  ELL(0,0,120,14,{parent:id,fill:col,opacity:16,name:'ground shadow'});
  const legL=RECT(-9,-345,11,345,{parent:id,fill:col,r:5.5,anchor:[5.5,0],name:'leg L'});
  const legR=RECT(9,-345,11,345,{parent:id,fill:col,r:5.5,anchor:[5.5,0],name:'leg R'});
  const up=GROUP(id+'_up',0,-345,{parent:id,name:'upper body (null)'});
  const tD= kind==='woman'?'M-26,-152 Q0,-162 26,-152 L21,-40 L46,92 L-46,92 L-21,-40 Z': kind==='worker'?'M-36,-152 Q0,-164 36,-152 L28,6 L-28,6 Z':'M-30,-152 Q0,-162 30,-152 L24,6 L-24,6 Z';
  PATH(tD,0,0,10,10,{parent:up.id,fill:col,name:'torso'});
  if(kind==='suit') PATH('M0,-150 L-6,-140 L0,-76 L6,-140 Z',0,0,10,10,{parent:up.id,fill:acc,name:'tie'});
  if(kind==='young') PATH('M-22,-150 L-17,-40 M22,-150 L17,-40',0,0,10,10,{parent:up.id,stroke:acc,sw:5,name:'backpack straps'});
  if(o.badge) ELL(-14,-116,18,18,{parent:up.id,fill:o.badge,name:'rosette badge'});
  RECT(0,-160,10,24,{parent:up.id,fill:col,name:'neck'});
  const hd=GROUP(id+'_head',0,-168,{parent:up.id,name:'head (null)'});
  ELL(0,-22,36,40,{parent:hd.id,fill:col,name:'head'});
  const hat=o.hat||(kind==='worker'?'hardhat':kind==='young'?'beanie':kind==='woman'?'bun':null);
  if(hat==='bowler') PATH('M-28,-34 L28,-34 L28,-29 L-28,-29 Z M-18,-34 Q-18,-66 0,-66 Q18,-66 18,-34 Z',0,0,10,10,{parent:hd.id,fill:col,name:'bowler hat'});
  if(hat==='cap') PATH('M-20,-30 Q-20,-54 2,-52 Q22,-50 32,-35 L19,-31 Z',0,0,10,10,{parent:hd.id,fill:col,name:'flat cap'});
  if(hat==='hardhat'){ PATH('M-21,-34 Q0,-70 21,-34 Z',0,0,10,10,{parent:hd.id,fill:acc,name:'hard hat'}); PATH('M-27,-35 L27,-35',0,0,10,10,{parent:hd.id,stroke:acc,sw:6,name:'hard hat brim'}); }
  if(hat==='beanie'){ PATH('M-20,-30 Q-20,-60 0,-60 Q20,-60 20,-30 Z',0,0,10,10,{parent:hd.id,fill:acc,name:'beanie'}); ELL(0,-62,12,12,{parent:hd.id,fill:acc,name:'pom'}); }
  if(hat==='bun'){ ELL(13,-44,20,20,{parent:hd.id,fill:col,name:'hair bun'}); PATH('M-19,-24 Q-21,4 -27,14 L-12,10 Z',0,0,10,10,{parent:hd.id,fill:col,name:'hair'}); }
  const aL=GROUP(id+'_armL',-30,-146,{parent:up.id,name:'arm L (null @ shoulder)'}); RECT(0,72,9,152,{parent:aL.id,fill:col,r:4.5,name:'arm L'});
  const aR=GROUP(id+'_armR',30,-146,{parent:up.id,name:'arm R (null @ shoulder)'}); RECT(0,72,9,152,{parent:aR.id,fill:col,r:4.5,name:'arm R'});
  const hand=GROUP(id+'_hand',0,148,{parent:aR.id,name:'hand R (null)'});
  if(o.item==='briefcase'){ RECT(0,24,40,30,{parent:hand.id,fill:col,r:3,name:'briefcase'}); PATH('M-8,9 L-8,3 L8,3 L8,9',0,0,10,10,{parent:hand.id,stroke:col,sw:4,name:'briefcase handle'}); }
  if(o.item==='umbrella'){ PATH('M0,-6 L0,205',0,0,10,10,{parent:hand.id,stroke:col,sw:5,name:'umbrella shaft'});
    PATH('M-100,200 Q-92,296 0,306 Q92,296 100,200 Q76,216 50,200 Q25,216 0,200 Q-25,216 -50,200 Q-76,216 -100,200 Z',0,0,10,10,{parent:hand.id,fill:o.itemCol||C.navy,name:'umbrella canopy'}); }
  if(o.item==='flag'){ PATH('M0,-10 L0,190',0,0,10,10,{parent:hand.id,stroke:col,sw:5,name:'flag pole'});
    const fl=IMG('icons/union_flag.svg',-52,160,96,48,{parent:hand.id,rotation:180,name:'IMG Union Flag (handheld)'}); osc(fl,'scale',SC.t0,SC.t1,[8,0],1.6,rnd()*6,'sin',0); }
  if(o.item==='sign'){ PATH('M0,-10 L0,240',0,0,10,10,{parent:hand.id,stroke:col,sw:6,name:'sign pole'});
    const sg=GROUP(id+'_sign',0,315,{parent:hand.id,rotation:180,name:'sign board (null)'});
    RECT(0,0,330,160,{parent:sg.id,fill:C.white,stroke:col,sw:8,r:8,name:'sign board'});
    T(o.signText||'',0,4,{parent:sg.id,font:F.cond,weight:600,size:o.signSize||40,lh:1.0,color:C.ink,name:'SIGN TEXT'}); }
  return {id,root,legL,legR,up,hd,aL,aR,hand,s,x,y,flip};
}
// --- character motions (keys = 2 per move; loops = oscillators) ---
function walk(ch,t0,t1,x0,x1,f=1.8){ key(ch.root,'position',t0,[x0,ch.y],'lin'); key(ch.root,'position',t1,[x1,ch.y]);
  osc(ch.legL,'rotation',t0,t1,22,f,0); osc(ch.legR,'rotation',t0,t1,22,f,Math.PI);
  osc(ch.aL,'rotation',t0,t1,16,f,Math.PI); osc(ch.aR,'rotation',t0,t1,16,f,0); osc(ch.up,'position',t0,t1,[0,-7],f,0,'abs'); }
function idle(ch,t0,t1){ const p=rnd()*6; osc(ch.up,'rotation',t0,t1,1.6,0.32,p); osc(ch.hd,'rotation',t0,t1,4,0.27,p+1); osc(ch.aL,'rotation',t0,t1,4,0.4,p+2); osc(ch.aR,'rotation',t0,t1,4,0.43,p+3); osc(ch.up,'scale',t0,t1,[0,1.2],0.5,p); }
function armsTo(ch,t,d,l,r,e='io'){ if(l!=null){ key(ch.aL,'rotation',t,cur(ch.aL,'rotation',t),e); key(ch.aL,'rotation',t+d,l);} if(r!=null){ key(ch.aR,'rotation',t,cur(ch.aR,'rotation',t),e); key(ch.aR,'rotation',t+d,r);} }
function cheer(ch,t,d=1.2){ armsTo(ch,t,0.3,150,-150,'out'); osc(ch.aL,'rotation',t+0.3,t+d,12,2.2,0); osc(ch.aR,'rotation',t+0.3,t+d,12,2.2,Math.PI); osc(ch.root,'position',t,t+d,[0,-26],1.7,0,'abs'); armsTo(ch,t+d,0.4,0,0); }
function wave(ch,t,d=1.2){ armsTo(ch,t,0.3,null,-150,'out'); osc(ch.aR,'rotation',t+0.3,t+d,20,2.4); armsTo(ch,t+d,0.4,null,0); }
function nod(ch,t,d=0.9){ osc(ch.hd,'rotation',t,t+d,9,2.6,0,'sin',0.1); }
function headDown(ch,t){ key(ch.hd,'rotation',t,0,'io'); key(ch.hd,'rotation',t+0.5,16); key(ch.up,'rotation',t,0,'io'); key(ch.up,'rotation',t+0.5,4); armsTo(ch,t,0.5,-8,8); }
function lookUp(ch,t){ key(ch.hd,'rotation',t,0,'io'); key(ch.hd,'rotation',t+0.4,-14); }
function shrug(ch,t,d=0.8){ armsTo(ch,t,0.25,40,-40,'out'); key(ch.up,'position',t,[0,-345],'out'); key(ch.up,'position',t+0.25,[0,-355]); armsTo(ch,t+d,0.3,0,0); key(ch.up,'position',t+d,[0,-355],'io'); key(ch.up,'position',t+d+0.3,[0,-345]); }
function turn(ch,t){ const sc=cur(ch.root,'scale',t); key(ch.root,'scale',t,sc,'io'); key(ch.root,'scale',t+0.2,[-sc[0],sc[1]]); }

/* ---------- transitions ---------- */
function unionSweep(t,dir=1){
  const save=SC; SC=null;
  const r=add({id:'TR_union_'+t.toFixed(2),type:'img',src:A+'icons/union_flag.svg',x:0,y:540,w:3400,h:1700,rotation:dir*7,in:t-0.7,out:t+0.7,parent:null,name:'Transition Union Flag sweep'});
  const from=dir>0?-1900:3820, to=dir>0?3820:-1900;
  key(r,'position',t-0.55,[from,540],'io'); key(r,'position',t+0.55,[to,540]);
  sfx(t-0.4,'whoosh',0.9); SC=save;
}
function busWipe(t,nextBg){
  const save=SC; SC=null; const id='TR_bus_'+t.toFixed(2);
  const g=add({id,type:'group',x:0,y:760,in:t-1.1,out:t,parent:null,name:'Transition bus wipe (null)'});
  key(g,'position',t-1.05,[-560,760],'in'); key(g,'position',t,[2400,760]);
  add({type:'rect',x:300-1700,y:-220,w:3400,h:1800,fill:nextBg,parent:id,in:t-1.1,out:t,name:'Bus wipe panel (next BG colour)'});
  add({type:'img',src:A+'illustrations/bus_body.svg',x:0,y:0,w:960,h:420,parent:id,in:t-1.1,out:t,name:'IMG double-decker bus'});
  [[-290,182],[290,182]].forEach(([wx,wy])=>{ const w=add({type:'img',src:A+'illustrations/bus_wheel.svg',x:wx,y:wy,w:116,h:116,parent:id,in:t-1.1,out:t,name:'IMG bus wheel'}); key(w,'rotation',t-1.05,0,'in'); key(w,'rotation',t,2600); });
  sfx(t-1.0,'bus',0.9); SC=save;
}

/* ====== SCENE 1 (0 – 6.7) DARK: oldest democracy, instability ====== */
scene('S01_intro',0,6.7,'dark',{cam:{s0:100,s1:106,p0:[960,540],p1:[960,520]}});
{ const dial=IMG('decor/bigben_dial_dark.svg',960,470,1000,1000,{opacity:14,parent:null,name:'Decor Big Ben clock dial'}); enter(dial,0,'grow',{d:1.6,s0:85});
  const hh=IMG('decor/bigben_hand_hour.svg',960,470,56,520,{anchor:[28,436],opacity:20,parent:null,name:'Clock hour hand'}); key(hh,'rotation',0,-40,'lin'); key(hh,'rotation',6.7,10);
  const mh=IMG('decor/bigben_hand_minute.svg',960,470,56,520,{anchor:[28,436],opacity:20,parent:null,name:'Clock minute hand'}); key(mh,'rotation',0,0,'lin'); key(mh,'rotation',6.7,600); }
const westA=IMG('illustrations/westminster_light.svg',960,620,1260,540,{name:'IMG Westminster (Parliament)'}); enter(westA,0.0,'rise',{d:1.3,dy:90});
const phone=IMG('illustrations/phone_box.svg',1790,862,110,260,{name:'IMG red telephone box'}); enter(phone,0.5,'rise',{d:0.8,dy:40});
const railA=IMG('decor/railings_dark.svg',960,955,1920,220,{opacity:80,name:'Decor iron railings'}); enter(railA,0.2,'rise',{d:1.0,dy:40});
RECT(960,1052,1920,56,{fill:'#11204A',name:'Pavement'});
const p1=char('ped1',-100,1060,{s:0.33,hat:'bowler',item:'umbrella',itemCol:C.ink});
const p2=char('ped2',2000,1060,{s:0.31,kind:'woman',flip:true});
const p3=char('ped3',-300,1060,{s:0.34,kind:'suit',item:'briefcase'});
const p4=char('ped4',2150,1060,{s:0.3,kind:'young'});
key(p1.aR,'rotation',0,-172);
walk(p1,0.2,5.1,-100,640,1.5); walk(p2,0.5,5.1,2000,1290,1.6); walk(p3,1.3,5.1,-300,420,1.7); walk(p4,0.9,5.1,2150,1500,1.8);
sfx(0.3,'steps',0.35);
[p1,p2,p3,p4].forEach(p=>{ lookUp(p,5.2); idle(p,5.3,6.7); }); shrug(p3,5.6,0.6);
const t1a=T("ONE OF THE WORLD'S",960,150,{font:F.label,weight:600,size:36,tracking:400,color:C.silver,name:'Title small'}); enter(t1a,1.2,'wipe',{d:0.6,sfx:'click'});
const t1b=T('OLDEST DEMOCRACIES',960,232,{font:F.head,size:110,color:C.white,name:'Title big'}); enter(t1b,2.1,'rise',{d:0.7,dy:40,sfx:'swoosh'});
unionRule(960,305,2.6,SC.cam,70);
const t1c=T('POLITICAL',935,385,{align:'right',font:F.cond,weight:600,size:64,tracking:60,color:C.white,name:'Text POLITICAL'}); enter(t1c,4.2,'rise',{d:0.5,dy:30});
const t1d=T('INSTABILITY?',975,385,{align:'left',font:F.cond,weight:600,size:64,tracking:60,color:C.redL,name:'Text INSTABILITY'}); enter(t1d,5.15,'slam',{d:0.35});
const cloudG=GROUP('storm',-400,330,{name:'Storm cloud (null)'}); key(cloudG,'position',3.3,[-400,330],'io'); key(cloudG,'position',4.6,[480,330]); osc(cloudG,'position',4.6,6.7,[18,4],0.3);
IMG('illustrations/rain_cloud_dark.svg',0,0,520,240,{parent:cloudG.id,name:'IMG rain cloud'});
for(let i=0;i<14;i++){ const d=PATH('M0,0 L-7,26',-200+i*30,60,10,30,{parent:cloudG.id,stroke:'#9FB1D6',sw:3,opacity:80,name:'rain drop'}); osc(d,'position',4.2,6.7,[-60,520],1.3+rnd()*0.6,rnd()*6,'saw'); }
sfx(4.0,'rain',0.7);
const flash=RECT(960,540,1920,1080,{fill:'#DCE6FF',opacity:0,parent:null,name:'Lightning flash'}); key(flash,'opacity',5.12,0,'out'); key(flash,'opacity',5.18,45); key(flash,'opacity',5.2,45,'in'); key(flash,'opacity',5.55,0);
sfx(5.15,'thunder',1);
move(westA,5.15,0.9,{r:-3}); osc(westA,'rotation',5.2,6.4,1.4,1.1);
move(t1b,5.2,0.9,{r:-2});
{ const crack=PATH('M0,0 L40,90 L-18,170 L52,270 L4,360 L70,470',930,400,80,480,{stroke:C.redL,sw:7,name:'SHAPE crack line'}); enter(crack,5.25,'draw',{d:0.45,sfx:'crack'}); }
unionSweep(6.7,1);

/* ====== SCENE 2 (6.7 – 16.4) WHITE: Brexit bus, polling station, ballot ====== */
const cam2=scene('S02_referendum',6.7,16.4,'light',{cam:false});
key(cam2,'scale',6.7,[100,100],'lin'); key(cam2,'scale',12.05,[103,103]);
key(cam2,'scale',12.05,[103,103],'in'); key(cam2,'scale',12.6,[260,260]);
key(cam2,'position',12.05,[960,540],'in'); key(cam2,'position',12.6,[960-2.6*100,540-2.6*290]);
chapter('01 · THE REFERENDUM',8.8);
const t2a=T('IT STARTED WITH',960,230,{font:F.label,weight:600,size:46,tracking:400,color:C.slate}); enter(t2a,6.9,'fade',{d:0.5}); leave(t2a,8.55,'up');
const bus=GROUP('bus_brexit',-700,640,{name:'Brexit bus (null)'});
key(bus,'position',6.75,[-700,640],'out'); key(bus,'position',7.6,[960,640]);
key(bus,'position',8.5,[960,640],'in'); key(bus,'position',9.2,[2700,640]);
osc(bus,'position',6.75,9.2,[0,-3],5,0,'abs');
IMG('illustrations/bus_body.svg',0,0,960,420,{parent:bus.id,name:'IMG double-decker bus'});
[[-290,182],[290,182]].forEach(([wx,wy])=>{ const w=IMG('illustrations/bus_wheel.svg',wx,wy,116,116,{parent:bus.id,name:'IMG bus wheel'}); key(w,'rotation',6.75,0,'out'); key(w,'rotation',7.6,1300); key(w,'rotation',8.5,1300,'in'); key(w,'rotation',9.2,2900); });
T('WESTMINSTER',355,-174,{parent:bus.id,font:F.label,weight:600,size:16,tracking:100,color:C.white,name:'Bus destination'});
const brx=T('BREXIT',-40,6,{parent:bus.id,font:F.serif,weight:700,size:46,tracking:300,color:C.navy,name:'Text BREXIT (bus side)'}); enter(brx,7.7,'wipe',{d:0.5,sfx:'swoosh'});
sfx(6.75,'bus',0.7); sfx(8.2,'horn',0.7);
const pm=GROUP('pm2016',420,250,{scale:[110,110],rotation:-6,name:'2016 postmark (null)'});
IMG('decor/postmark_navy.svg',0,0,540,220,{parent:pm.id,name:'Decor postmark'});
T('2016',-160,8,{parent:pm.id,font:F.head,size:66,color:C.navy,name:'Text 2016'});
T('23 JUNE',-160,-44,{parent:pm.id,font:F.label,weight:600,size:20,tracking:200,color:C.navy,name:'Text date'});
key(pm,'scale',8.86,[180,180],'out'); key(pm,'scale',9.1,[110,110]); fadeTree(pm.id,8.86,0.12,'in'); sfx(8.86,'stamp',1);
const bunt=IMG('decor/bunting.svg',960,95,1920,260,{anchor:[960,20],name:'Decor bunting'}); key(bunt,'position',9.0,[960,-220],'out'); key(bunt,'position',9.6,[960,20]); osc(bunt,'rotation',9.6,16.4,0.8,0.5);
const ps=IMG('illustrations/polling_station.svg',1060,700,684,470,{name:'IMG polling station'}); enter(ps,10.0,'rise',{d:0.7,dy:60,sfx:'swoosh'});
const pole=PATH('M0,0 L0,-210',1060,476,4,210,{stroke:C.ink,sw:5,name:'Flag pole'}); enter(pole,10.1,'draw',{d:0.4});
const flg=IMG('icons/union_flag.svg',1062,292,100,50,{name:'IMG Union Flag (on pole)',anchor:[0,25]}); key(flg,'position',10.3,[1062,450],'out'); key(flg,'position',10.9,[1062,292]); enter(flg,10.3,'fade',{d:0.2}); osc(flg,'scale',10.9,16.4,[7,3],1.8);
const sb=GROUP('poll_sign',560,800,{scale:[80,80],name:'Polling station sign (null)'}); key(sb,'scale',10.66,[0,0],'out'); key(sb,'scale',11.1,[80,80]); sfx(10.66,'pop',0.7);
IMG('illustrations/sign_board.svg',0,0,360,260,{parent:sb.id,name:'IMG sign board'});
T('POLLING\nSTATION',0,-76,{parent:sb.id,font:F.cond,weight:600,size:40,lh:1.0,tracking:60,color:C.ink,name:'Sign text'});
const v1=char('v1',-100,935,{s:0.42,hat:'cap'}); const v2=char('v2',2000,935,{s:0.4,kind:'woman',flip:true});
const v3=char('v3',-300,935,{s:0.44,kind:'suit',item:'briefcase'}); const v4=char('v4',2200,935,{s:0.38,kind:'young',flip:true});
walk(v1,10.2,12.0,-100,880); walk(v2,10.4,12.0,2000,1250); walk(v3,10.8,12.05,-300,760); walk(v4,10.6,12.05,2200,1380);
sfx(10.3,'steps',0.35);
[v1,v2,v3,v4].forEach(v=>idle(v,12.05,12.6));
LAYERS.filter(l=>l.scene==='S02_referendum'&&l.parent==='S02_referendum_cam').forEach(l=>{ if(l.type==='group') fadeTree(l.id,12.3,0.3); else leave(l,12.3,'fade',{d:0.3}); });
const cam2b=GROUP('S02_cam2',960,540,{anchor:[960,540],parent:null,in:12.0,name:'CAMERA 2 (null)'}); key(cam2b,'scale',12.0,[100,100],'lin'); key(cam2b,'scale',16.4,[104,104]);
const balG=GROUP('ballot_grp',960,560,{parent:cam2b.id,scale:[118,118],in:12.0,name:'Ballot paper (null)'});
key(balG,'position',12.25,[960,1500],'out'); key(balG,'position',12.95,[960,560]); key(balG,'rotation',12.25,-8,'out'); key(balG,'rotation',12.95,-1); sfx(12.25,'paper',1);
IMG('illustrations/ballot_paper.svg',0,0,760,500,{parent:balG.id,in:12.0,name:'IMG ballot paper'});
T("REFERENDUM ON THE UNITED KINGDOM'S MEMBERSHIP\nOF THE EUROPEAN UNION",-10,-207,{parent:balG.id,in:12.0,font:F.label,weight:600,size:24,tracking:80,lh:1.15,color:C.white,name:'Ballot header'});
const q=T('Should the United Kingdom remain a member of the\nEuropean Union or leave the European Union?',-10,-120,{parent:balG.id,in:12.0,font:F.serif,weight:700,size:22,lh:1.45,color:C.ink,name:'Ballot question'}); enter(q,13.18,'wipe',{d:1.2,sfx:'type'});
const hl1=RECT(-10,60,700,104,{parent:balG.id,in:12.0,fill:C.blue2,opacity:14,name:'Highlight Remain'}); enter(hl1,13.74,'wipe',{d:0.5});
const hl2=RECT(-10,175,700,104,{parent:balG.id,in:12.0,fill:C.red,opacity:14,name:'Highlight Leave'}); enter(hl2,15.6,'wipe',{d:0.5});
const o1=T('Remain a member of the European Union',-350,60,{parent:balG.id,in:12.0,align:'left',font:F.serif,weight:700,size:23,color:C.blue2,name:'Ballot option Remain'}); enter(o1,13.74,'left',{d:0.5,dx:40});
const o2=T('Leave the European Union',-350,175,{parent:balG.id,in:12.0,align:'left',font:F.serif,weight:700,size:23,color:C.red,name:'Ballot option Leave'}); enter(o2,15.6,'left',{d:0.5,dx:40});
const xm=PATH('M0,0 L56,56 M56,0 L0,56',232,147,56,56,{parent:balG.id,in:12.0,stroke:C.red,sw:9,name:'SHAPE X mark'}); enter(xm,15.95,'draw',{d:0.35,sfx:'scribble'});
const pencil=GROUP('pencil',700,420,{parent:balG.id,in:12.0,rotation:35,name:'Polling pencil (null)'});
RECT(0,-70,16,140,{parent:pencil.id,in:12.0,fill:C.slate,r:3,name:'pencil body'}); PATH('M-8,0 L8,0 L0,22 Z',0,0,10,10,{parent:pencil.id,in:12.0,fill:C.ink,name:'pencil tip'});
PATH('M0,-70 Q40,-160 -30,-260',0,0,10,10,{parent:pencil.id,in:12.0,stroke:C.slate,sw:2,name:'pencil string'});
key(pencil,'position',15.4,[700,420],'out'); key(pencil,'position',15.9,[244,130]); key(pencil,'position',15.95,[244,130],'io'); key(pencil,'position',16.3,[300,190]);
unionSweep(16.4,-1);

/* ====== SCENE 3 (16.4 – 21.0) DARK: 52 / 48 ====== */
scene('S03_result',16.4,21.0,'dark');
chapter('THE RESULT',16.6);
const base=IMG('icons/pawn_grid_base.svg',960,800,1200,370,{name:'ICON pawn grid (base)'}); enter(base,16.45,'fade',{d:0.5});
const gl=IMG('icons/pawn_grid_leave52.svg',960,800,1200,370,{name:'ICON pawn grid LEAVE 52'}); enter(gl,16.6,'wipe',{d:1.3,dir:'l'}); osc(gl,'position',17.9,21,[0,-8],1.3,0,'abs');
const gr=IMG('icons/pawn_grid_remain48.svg',960,800,1200,370,{name:'ICON pawn grid REMAIN 48'}); enter(gr,18.66,'wipe',{d:1.2,dir:'r'}); osc(gr,'position',19.9,21,[0,-8],1.3,1.5,'abs');
const n52=T('52%',560,330,{font:F.cond,weight:600,size:220,color:C.redL,counter:[[16.6,0,'out'],[17.5,52]],suffix:'%',name:'Counter 52% (slider)'}); enter(n52,16.6,'grow',{d:0.5,s0:60,sfx:'tick'});
const l52=T('VOTED LEAVE',560,485,{font:F.label,weight:600,size:44,tracking:400,color:C.white}); enter(l52,17.48,'rise',{d:0.5,dy:30,sfx:'click'});
const n48=T('48%',1360,330,{font:F.cond,weight:600,size:220,color:C.blueL,counter:[[18.66,0,'out'],[19.5,48]],suffix:'%',name:'Counter 48% (slider)'}); enter(n48,18.66,'grow',{d:0.5,s0:60,sfx:'tick'});
const l48=T('VOTED REMAIN',1360,485,{font:F.label,weight:600,size:44,tracking:400,color:C.white}); enter(l48,19.62,'rise',{d:0.5,dy:30,sfx:'click'});
{ const vl=RECT(960,380,4,260,{fill:C.silver,opacity:40,name:'Divider'}); key(vl,'scale',16.7,[100,0],'out'); key(vl,'scale',17.1,[100,100]); }
busWipe(21.0,C.bg);

/* ====== SCENE 4 (21.0 – 34.6) WHITE: not just Europe / Leave vs Remain ====== */
scene('S04_motives',21.0,34.6,'light');
const ring=IMG('icons/eu_star_ring_blue.svg',960,540,760,760,{opacity:22,name:'ICON EU star ring'}); enter(ring,22.6,'grow',{d:0.9,s0:70}); key(ring,'rotation',22.6,-40,'lin'); key(ring,'rotation',23.85,10); leave(ring,23.55,'fade',{d:0.3});
const t4a=T("THIS WASN'T JUST",960,450,{font:F.label,weight:600,size:46,tracking:400,color:C.slate}); enter(t4a,21.3,'fade',{d:0.5,sfx:'click'}); leave(t4a,23.5,'up');
const t4b=T('A VOTE ABOUT EUROPE',960,560,{font:F.head,size:112,color:C.ink}); enter(t4b,22.3,'rise',{d:0.6,dy:40,sfx:'swoosh'}); leave(t4b,23.5,'up');
const strike=PATH('M0,0 L500,0',1010,566,500,10,{stroke:C.red,sw:10,name:'SHAPE strike-through EUROPE'}); enter(strike,22.95,'draw',{d:0.35,sfx:'scribble'}); leave(strike,23.5,'fade');
const div4=RECT(960,560,4,860,{fill:C.slate,opacity:30,name:'Centre divider'}); enter(div4,23.7,'scaleY',{d:0.6,sfx:'whoosh'});
const flagL=IMG('icons/union_flag.svg',480,96,90,45,{name:'IMG mini Union Flag'}); enter(flagL,23.8,'pop',{d:0.4}); osc(flagL,'scale',24.2,34.6,[6,2],1.6);
const lh=T('LEAVE SUPPORTERS',480,160,{font:F.cond,weight:600,size:60,tracking:60,color:C.red}); enter(lh,23.85,'rise',{d:0.5,dy:30});
const ls=T('wanted greater control over',480,228,{font:F.serif,italic:true,size:30,color:C.slate}); enter(ls,24.6,'wipe',{d:0.7});
const L1=char('lv1',120,1010,{s:0.6,kind:'worker'}), L2=char('lv2',215,1010,{s:0.62,hat:'cap',item:'flag'}), L3=char('lv3',305,1010,{s:0.57,kind:'woman'});
walk(L1,23.8,24.9,-150,120); walk(L2,23.9,25.0,-250,215); walk(L3,24.0,25.1,-350,305); sfx(23.9,'steps',0.35);
[L1,L2,L3].forEach(c=>idle(c,25.1,34.6));
armsTo(L2,24.9,0.3,null,-160,'out'); osc(L2.aR,'rotation',25.2,34.6,10,1.4);
nod(L1,26.3); nod(L3,27.3,0.8); cheer(L1,28.5,1.0); nod(L3,28.6);
pill('p_immig','IMMIGRATION',655,350,26.24,{icon:'icons/icon_passport.svg',w:470});
pill('p_laws','LAWS',655,490,27.24,{icon:'icons/icon_gavel.svg',w:470});
pill('p_money','MONEY',655,630,27.9,{icon:'icons/icon_coin.svg',w:470});
pill('p_border','BORDERS',655,770,28.52,{icon:'icons/icon_border.svg',w:470});
const eu4=IMG('icons/eu_star_ring_blue.svg',1440,96,64,64,{name:'ICON mini EU ring'}); enter(eu4,28.95,'spin',{d:0.5});
const rh=T('REMAIN SUPPORTERS',1440,160,{font:F.cond,weight:600,size:60,tracking:60,color:C.blue2}); enter(rh,28.9,'rise',{d:0.5,dy:30,sfx:'click'});
const rs=T('feared losing',1440,228,{font:F.serif,italic:true,size:30,color:C.slate}); enter(rs,30.4,'wipe',{d:0.6});
const R1=char('rm1',1630,1010,{s:0.62,kind:'suit',item:'briefcase',acc:C.blue2}), R2=char('rm2',1715,1010,{s:0.55,kind:'young',acc:C.blue2}), R3=char('rm3',1800,1010,{s:0.58,kind:'woman'});
walk(R1,28.95,30.0,2100,1630); walk(R2,29.05,30.1,2200,1715); walk(R3,29.15,30.2,2300,1800); sfx(29.0,'steps',0.35);
[R1,R2,R3].forEach(c=>{ idle(c,30.2,34.6); headDown(c,30.5); }); shrug(R1,32.4,0.7);
pill('p_trade','TRADE ACCESS',1290,350,31.18,{icon:'icons/icon_ship.svg',w:500,color:C.blue2});
pill('p_invest','INVESTMENT',1290,490,32.32,{icon:'icons/icon_chart.svg',w:500,color:C.blue2});
pill('p_stab','ECONOMIC STABILITY',1290,630,33.2,{icon:'icons/icon_shield.svg',w:500,color:C.blue2,size:36});
unionSweep(34.6,1);

/* ====== SCENE 5 (34.6 – 39.9) WHITE: fracture, Conservatives divided ====== */
scene('S05_fracture',34.6,39.9,'light');
chapter('02 · A DIVIDED PARTY',34.8);
const ukL=IMG('maps/uk_closeup.svg',1350,560,620,744,{wipe:50,wipeDir:'l',name:'MAP UK (left half)'}); enter(ukL,34.75,'rise',{d:0.8,dy:60});
const ukR=IMG('maps/uk_closeup.svg',1350,560,620,744,{wipe:50,wipeDir:'r',name:'MAP UK (right half)'}); enter(ukR,34.75,'rise',{d:0.8,dy:60});
const cr5=PATH('M0,0 L60,120 L-10,230 L90,360 L20,480 L110,620 L60,744',1290,190,120,744,{stroke:C.red,sw:8,name:'SHAPE crack across map'}); enter(cr5,35.3,'draw',{d:0.5,sfx:'crack'});
move(ukL,35.8,0.6,{x:1310,r:-4}); move(ukR,35.8,0.6,{x:1390,r:4});
const f1=T('THE RESULT',490,400,{font:F.label,weight:600,size:44,tracking:400,color:C.slate}); enter(f1,34.94,'fade',{d:0.4});
const f2=T('FRACTURED',490,505,{font:F.head,size:140,color:C.red}); enter(f2,35.34,'slam',{d:0.35,sfx:'swoosh'}); osc(f2,'rotation',35.7,36.3,1.5,7);
const f3=T("BRITAIN'S POLITICAL PARTIES",490,605,{font:F.label,weight:600,size:40,tracking:200,color:C.ink}); enter(f3,36.0,'wipe',{d:0.6});
[ukL,ukR,cr5,f1,f2,f3].forEach(l=>leave(l,37.55,'fade',{d:0.3}));
const rosL=IMG('illustrations/rosette_blue.svg',960,330,220,275,{wipe:50,wipeDir:'l',name:'IMG Conservative rosette (left half)'});
const rosR=IMG('illustrations/rosette_blue.svg',960,330,220,275,{wipe:50,wipeDir:'r',name:'IMG Conservative rosette (right half)'});
[rosL,rosR].forEach(l=>enter(l,37.9,'spin',{d:0.5,r:-200})); sfx(37.9,'pop',1);
const conT=T('CON',960,290,{font:F.cond,weight:600,size:34,tracking:80,color:C.navy,name:'Rosette label'}); enter(conT,38.2,'fade',{d:0.3});
const conN=T('THE CONSERVATIVES',960,520,{font:F.cond,weight:600,size:60,tracking:80,color:C.ink}); enter(conN,38.24,'rise',{d:0.5,dy:30});
const tories=[];
[[780,0.46],[850,0.5],[915,0.47],[1005,0.5],[1070,0.46],[1140,0.49]].forEach(([x,s],i)=>{ const c=char('tory'+i,x,1000,{s,kind:'suit',acc:C.blue2,badge:C.blue2}); key(c.root,'position',37.8+i*0.05,[x,1420],'out'); key(c.root,'position',38.3+i*0.05,[x,1000]); idle(c,38.3,39.9); tories.push(c); });
sfx(37.8,'murmur',0.5);
move(rosL,39.15,0.5,{x:830,r:-12}); move(rosR,39.15,0.5,{x:1090,r:12}); leave(conT,39.1,'fade',{d:0.2}); sfx(39.15,'crack',0.8);
tories.forEach((c,i)=>{ const left=i<3; turn(c,39.15); walk(c,39.3,39.9,c.x,c.x+(left?-200:200),2.0); });
const div5=T('WERE DIVIDED',960,600,{font:F.serif,italic:true,weight:700,size:44,color:C.red}); enter(div5,39.2,'fade',{d:0.3});
busWipe(39.9,C.bg);

/* ====== SCENE 6 (39.9 – 49.9) WHITE: Cameron vs Johnson & Gove (stamps) ====== */
scene('S06_tories',39.9,49.9,'light');
chapter('02 · A DIVIDED PARTY',40.0);
function stamp(id,img,x,y,sc,rot,t,name,role,nameT){
  const g=GROUP(id,x,y,{scale:[sc,sc],rotation:rot,name:'Stamp '+name+' (null)'});
  IMG('decor/stamp_frame.svg',0,0,400,480,{parent:g.id,name:'Decor postage-stamp frame'});
  IMG('illustrations/'+img,0,-40,332,332,{parent:g.id,name:'IMG portrait '+name+' (placeholder)'});
  key(g,'position',t,[x,y-560],'out'); key(g,'position',t+0.55,[x,y]); key(g,'rotation',t,rot-25,'out'); key(g,'rotation',t+0.55,rot); sfx(t,'paper',0.8);
  osc(g,'rotation',t+0.6,49.9,1.2,0.22,rnd()*6); osc(g,'position',t+0.6,49.9,[0,6],0.3,rnd()*6);
  const r=T(role,0,-300,{parent:g.id,font:F.label,weight:600,size:28,tracking:300,color:C.slate,name:'Role'}); enter(r,t+0.3,'fade',{d:0.4});
  const n=T(name,0,310,{parent:g.id,font:F.script,size:72,color:C.ink,name:'Name (script)'}); enter(n,nameT,'wipe',{d:0.7});
  return g;
}
const mc=stamp('s_cameron','portrait_cameron.svg',430,420,80,-3,40.2,'David Cameron','PRIME MINISTER',40.68);
const mj=stamp('s_johnson','portrait_johnson.svg',1170,410,68,3,43.2,'Boris Johnson','SENIOR CONSERVATIVE',44.2);
const mg=stamp('s_gove','portrait_gove.svg',1580,420,68,-2,43.35,'Michael Gove','SENIOR CONSERVATIVE',45.26);
{ const dl=PATH('M0,0 L0,760',800,160,4,760,{stroke:C.silver,sw:3,dash:'2 14',name:'Divider dotted'}); enter(dl,42.7,'fade',{d:0.5}); }
pill('pl_remain','REMAIN',430,910,42.38,{color:C.blue2,w:300});
pill('pl_leave','LEAVE',1375,910,46.7,{color:C.red,w:300});
const np=GROUP('newspaper',1375,500,{scale:[76,76],rotation:4,name:'Newspaper front page (null)'});
key(np,'scale',47.55,[0,0],'out'); key(np,'scale',48.15,[76,76]); key(np,'rotation',47.55,-700,'out'); key(np,'rotation',48.15,4); sfx(47.55,'whoosh',0.7); sfx(48.1,'paper',1);
IMG('illustrations/newspaper.svg',0,0,640,800,{parent:np.id,name:'IMG newspaper'});
T('THE DAILY BRITON',-10,-340,{parent:np.id,font:F.head,size:62,color:C.white,name:'Masthead (fictional)'});
T('24 JUNE 2016',-10,-254,{parent:np.id,font:F.label,weight:600,size:22,tracking:200,color:C.ink,name:'Dateline'});
T('LEAVE\nWINS',-10,-120,{parent:np.id,font:F.cond,weight:600,size:120,lh:0.95,color:C.ink,name:'Headline'});
const npSub=T('Cameron to quit',-10,365,{parent:np.id,font:F.serif,italic:true,weight:700,size:36,color:C.red,name:'Sub-headline'}); enter(npSub,48.76,'wipe',{d:0.5});
kids('s_cameron').concat(kids('pl_remain')).forEach(l=>{ if(l.type!=='group') move(l,48.7,0.5,{o:40}); });
move(mc,48.7,0.6,{y:450,r:-10});
const pmk=GROUP('pm_resign',470,420,{rotation:-10,name:'Postmark RESIGNED (null)'});
IMG('decor/postmark_red.svg',0,0,540,220,{parent:pmk.id,name:'Decor postmark'});
T('24 JUN',-160,-16,{parent:pmk.id,font:F.cond,weight:600,size:30,color:C.red,name:'Postmark date'});
T('2016',-160,22,{parent:pmk.id,font:F.cond,weight:600,size:30,color:C.red,name:'Postmark year'});
RECT(110,0,330,80,{parent:pmk.id,fill:C.bg,name:'Postmark label bg'});
T('RESIGNED',110,3,{parent:pmk.id,font:F.cond,weight:600,size:62,tracking:100,color:C.red,name:'Postmark text'});
key(pmk,'scale',49.0,[170,170],'out'); key(pmk,'scale',49.25,[100,100]); fadeTree(pmk.id,49.0,0.12,'in'); sfx(49.0,'stamp',1);
unionSweep(49.9,-1);

/* ====== SCENE 7 (49.9 – 63.5) WHITE: Labour, tug of war ====== */
scene('S07_labour',49.9,63.5,'light');
chapter('03 · LABOUR',50.1);
const labG=GROUP('lab_grp',960,400,{name:'Labour rosette (null)'});
const labR=IMG('illustrations/rosette_red.svg',0,0,280,350,{parent:labG.id,name:'IMG Labour rosette'}); enter(labR,50.2,'spin',{d:0.55,r:-240,sfx:'pop'});
const labT=T('LAB',0,-52,{parent:labG.id,font:F.cond,weight:600,size:46,tracking:80,color:C.red,name:'Rosette label'}); enter(labT,50.45,'fade',{d:0.3});
const lab1=T('LABOUR',960,660,{font:F.cond,weight:600,size:76,tracking:100,color:C.ink}); enter(lab1,50.3,'rise',{d:0.5,dy:30});
const lab2=T('faced its own problem',960,742,{font:F.serif,italic:true,size:40,color:C.slate}); enter(lab2,50.9,'wipe',{d:0.6});
leave(lab1,52.1,'up'); leave(lab2,52.1,'up');
move(labG,52.1,0.7,{y:230,s:58});
const town=IMG('illustrations/industrial_town_ink.svg',430,770,760,319,{opacity:26,name:'IMG industrial town (terraces + pit head)'}); enter(town,54.0,'rise',{d:0.8,dy:40,sfx:'swoosh'});
for(let i=0;i<3;i++){ const sm=ELL([231,370,510][i],640,40,40,{fill:C.slate,opacity:12,name:'chimney smoke'}); enter(sm,54.3,'fade',{d:0.4}); osc(sm,'position',54.4,63.5,[30,-110],0.45,i*2,'saw',0); osc(sm,'scale',54.4,63.5,[150,150],0.45,i*2,'saw',0); }
const W1=char('wk1',300,930,{s:0.55,kind:'worker'}), W2=char('wk2',385,930,{s:0.58,hat:'cap'}), W3=char('wk3',465,930,{s:0.53,kind:'woman'}), W4=char('wk4',545,930,{s:0.57,hat:'cap'});
[W1,W2,W3,W4].forEach((c,i)=>{ walk(c,52.4+i*0.1,53.5+i*0.1,-200-i*80,c.x); idle(c,53.6+i*0.1,60.3); }); sfx(52.4,'steps',0.35);
[W1,W2,W3,W4].forEach((c,i)=>cheer(c,55.1+i*0.08,1.1)); sfx(55.1,'cheer',0.6);
const w1=T('WORKING-CLASS VOTERS',430,450,{font:F.label,weight:600,size:40,tracking:200,color:C.ink}); enter(w1,52.5,'wipe',{d:0.6,sfx:'click'});
const w2=T('in former industrial towns',430,505,{font:F.serif,italic:true,size:28,color:C.slate}); enter(w2,53.7,'wipe',{d:0.6});
pill('lb_leave','BACKED BREXIT',430,1000,55.1,{color:C.red,w:380,size:36});
const sky=GROUP('skyline',1490,770,{name:'London skyline (null)'}); key(sky,'position',56.6,[1490,820],'out'); key(sky,'position',57.4,[1490,770]);
const skyI=IMG('illustrations/london_skyline_ink.svg',0,0,780,211,{parent:sky.id,opacity:26,name:'IMG London skyline'}); enter(skyI,56.6,'fade',{d:0.6});
const eyeW=IMG('illustrations/london_eye_wheel_ink.svg',295,-10,150,150,{parent:sky.id,opacity:26,name:'IMG London Eye wheel (rotates)'}); enter(eyeW,56.6,'fade',{d:0.6}); key(eyeW,'rotation',56.6,0,'lin'); key(eyeW,'rotation',63.5,70);
const M1=char('mp1',1340,930,{s:0.58,kind:'suit',acc:C.red}), M2=char('mp2',1420,930,{s:0.56,kind:'suit',item:'briefcase',acc:C.red}), Y1=char('yg1',1560,930,{s:0.5,kind:'young',acc:C.blue2}), Y2=char('yg2',1640,930,{s:0.52,kind:'young',acc:C.blue2});
walk(M1,56.75,57.7,2100,1340); walk(M2,56.85,57.8,2200,1420); walk(Y1,57.8,58.7,2100,1560); walk(Y2,57.9,58.8,2200,1640); sfx(56.8,'steps',0.35);
idle(M1,57.7,60.3); idle(M2,57.8,60.3); idle(Y1,58.7,60.3); idle(Y2,58.8,60.3);
wave(Y1,59.1,0.9); wave(Y2,59.2,0.8); nod(M1,59.1); nod(M2,59.3);
const m1=T('LABOUR MPs',1490,450,{font:F.label,weight:600,size:40,tracking:200,color:C.ink}); enter(m1,56.75,'wipe',{d:0.5,sfx:'click'});
const m2=T('& younger voters',1490,505,{font:F.serif,italic:true,size:28,color:C.slate}); enter(m2,57.8,'wipe',{d:0.5});
pill('lb_remain','WANTED REMAIN',1490,1000,59.05,{color:C.blue2,w:380,size:36});
const cb=T('CAUGHT BETWEEN',960,300,{font:F.cond,weight:600,size:50,tracking:150,color:C.ink}); enter(cb,60.66,'rise',{d:0.4,dy:20});
const cb2=T('two sides of its own electorate',960,360,{font:F.serif,italic:true,size:28,color:C.slate}); enter(cb2,61.4,'wipe',{d:0.8});
move(labG,60.1,0.5,{y:678,s:40});
const rope=PATH('M0,0 Q370,22 740,0',590,668,740,30,{stroke:'#6E6A66',sw:6,name:'SHAPE rope'}); enter(rope,60.2,'draw',{d:0.5,sfx:'swoosh'});
const tf=0.9;
osc(rope,'position',60.7,63.5,[22,0],tf); osc(labG,'position',60.7,63.5,[22,0],tf); osc(labG,'rotation',60.7,63.5,10,tf*2);
[W1,W2,W3,W4].forEach(c=>{ armsTo(c,60.3,0.4,-70,-70); key(c.root,'rotation',60.3,0,'io'); key(c.root,'rotation',60.7,-9); osc(c.root,'rotation',60.7,63.5,3,tf,Math.PI); });
[M1,M2,Y1,Y2].forEach(c=>{ armsTo(c,60.3,0.4,70,70); key(c.root,'rotation',60.3,0,'io'); key(c.root,'rotation',60.7,9); osc(c.root,'rotation',60.7,63.5,3,tf,Math.PI); });
sfx(60.7,'strain',0.6);
busWipe(63.5,C.bg);

/* ====== SCENE 8 (63.5 – 75.6) WHITE: the bigger problem, Commons, questions ====== */
const cam8=scene('S08_how',63.5,75.6,'light');
chapter('04 · THE DEADLOCK',63.7);
const b1=T('THEN CAME',960,430,{font:F.label,weight:600,size:46,tracking:400,color:C.slate}); enter(b1,63.66,'fade',{d:0.4,sfx:'click'});
const b2=T('THE BIGGER PROBLEM',960,545,{font:F.head,size:124,color:C.ink}); enter(b2,64.4,'slam',{d:0.4,sfx:'boom'}); osc(b2,'rotation',64.8,65.4,1.2,8);
unionRule(960,640,64.8,SC.cam,80);
LAYERS.filter(l=>l.scene==='S08_how'&&l.name==='Union rule bar').forEach(l=>leave(l,65.5,'fade',{d:0.3}));
leave(b1,65.5,'up'); leave(b2,65.5,'up');
const chk=PATH('M0,22 L18,40 L52,0',560,165,52,40,{stroke:C.blue2,sw:9,name:'SHAPE check mark'}); enter(chk,65.8,'draw',{d:0.4,sfx:'scribble'});
const ag=T('BRITAIN AGREED TO LEAVE',1000,185,{font:F.cond,weight:600,size:60,tracking:60,color:C.navy}); enter(ag,65.85,'wipe',{d:0.6});
const pl=T("PARLIAMENT COULDN'T AGREE ON",960,300,{font:F.label,weight:600,size:44,tracking:250,color:C.slate}); enter(pl,67.4,'wipe',{d:0.7});
const how=T('HOW?',960,425,{font:F.head,size:170,color:C.red}); enter(how,68.7,'slam',{d:0.35,sfx:'boom'});
osc(cam8,'position',68.75,69.2,[8,5],9,0,'sin',0.05);
const mps=[];
[260,380,500,620,1300,1420,1540,1660].forEach((x,n)=>{ const c=char('cmp'+n,x,900,{s:0.48,kind:'suit',acc:n<4?C.blue2:C.red,flip:n>=4}); mps.push(c);
  key(c.root,'position',67.3+n*0.04,[x,1400],'out'); key(c.root,'position',67.8+n*0.04,[x,900]); osc(c.root,'position',67.9,69.4,[0,-48],0.9+rnd()*0.4,rnd()*6,'abs'); osc(c.aR,'rotation',67.9,69.4,-40,1.3,rnd()*6); idle(c,67.9,69.4); });
const benchL=RECT(440,880,620,150,{fill:C.green,r:10,name:'Commons bench (left)'}); enter(benchL,67.25,'slideL',{d:0.5,dx:900});
const benchR=RECT(1480,880,620,150,{fill:C.green,r:10,name:'Commons bench (right)'}); enter(benchR,67.25,'slideR',{d:0.5,dx:900});
const box=RECT(960,900,180,110,{fill:C.navy,r:6,name:'Dispatch box'}); enter(box,67.4,'rise',{d:0.5,dy:120});
sfx(67.4,'murmur',0.8);
bubble('bb1','AYE!',420,600,67.95,{r:-6}); bubble('bb2','NO!',1500,600,68.15,{r:5,color:C.red}); bubble('bb3','NO!',660,670,68.35,{r:4,color:C.red}); bubble('bb4','AYE!',1280,670,68.5,{r:-4});
[chk,ag,pl,how,benchL,benchR,box].forEach(l=>leave(l,69.3,'fade',{d:0.3}));
['bb1','bb2','bb3','bb4'].forEach(b=>fadeTree(b,69.3,0.25)); mps.forEach(c=>fadeTree(c.id,69.3,0.3));
function qcard(id,x,t,num,lines,icon,isMap){
  const g=GROUP(id,x,600,{name:'Question card '+num+' (null)'});
  key(g,'position',t,[x,760],'out'); key(g,'position',t+0.6,[x,600]); key(g,'rotation',t,num==='02'?6:-6,'out'); key(g,'rotation',t+0.6,0);
  osc(g,'position',t+0.7,75.6,[0,7],0.35,rnd()*6); osc(g,'rotation',t+0.7,75.6,0.8,0.25,rnd()*6);
  const sh=RECT(12,14,480,620,{parent:g.id,fill:C.ink,opacity:0,r:18,name:'Card shadow'}); key(sh,'opacity',t,0,'out'); key(sh,'opacity',t+0.6,14);
  const cd=RECT(0,0,480,620,{parent:g.id,fill:C.white,r:18,opacity:0,name:'Card'}); key(cd,'opacity',t,0,'out'); key(cd,'opacity',t+0.4,100);
  const top=RECT(0,-302,480,16,{parent:g.id,fill:num==='03'?C.red:C.navy,opacity:0,name:'Card top bar'}); key(top,'opacity',t,0,'out'); key(top,'opacity',t+0.4,100);
  const n=T(num,-200,-250,{parent:g.id,align:'left',font:F.cond,weight:600,size:34,tracking:100,color:C.silver,opacity:0,name:'Card number'}); key(n,'opacity',t+0.1,0,'out'); key(n,'opacity',t+0.5,100);
  if(!isMap){ const disc=ELL(0,-90,190,190,{parent:g.id,fill:C.navy,name:'Icon disc'}); enter(disc,t+0.15,'pop',{d:0.45});
    const ic=IMG(icon,0,-90,110,110,{parent:g.id,name:'ICON '+icon}); enter(ic,t+0.25,'spin',{d:0.5,r:-90}); osc(ic,'rotation',t+0.8,75.6,6,0.5); }
  const qt=T(lines,0,165,{parent:g.id,font:F.serif,weight:700,size:30,lh:1.4,color:C.ink,name:'Question text'}); enter(qt,t+0.3,'wipe',{d:0.6});
  sfx(t,'paper',0.8); return g;
}
qcard('q1',420,69.6,'01','Maintain close\ntrade ties\nwith Europe?','icons/icon_handshake.svg');
qcard('q2',960,72.1,'02','Restrict\nimmigration?','icons/icon_passport.svg');
qcard('q3',1500,73.55,'03','How should\nNorthern Ireland\'s\nborder work?',null,true);
const irl=IMG('maps/ireland_republic.svg',0,-95,220,264,{parent:'q3',name:'MAP Republic of Ireland'}); enter(irl,73.8,'fade',{d:0.4});
const nir=IMG('maps/northern_ireland.svg',0,-95,220,264,{parent:'q3',name:'MAP Northern Ireland'}); enter(nir,73.95,'grow',{d:0.4,s0:60}); osc(nir,'scale',74.8,75.6,[6,6],2.2,0,'abs');
const bd=PATH(NI_BORDER,-110,-227,220,264,{parent:'q3',vb:[1000,1200],stroke:C.ink,sw:5,name:'SHAPE NI border line'}); enter(bd,74.8,'draw',{d:0.6,sfx:'scribble'});
const bl=T('THE BORDER',62,-150,{parent:'q3',align:'left',font:F.label,weight:600,size:22,tracking:200,color:C.red,name:'Label border'}); enter(bl,75.0,'fade',{d:0.3});
unionSweep(75.6,1);

/* ====== SCENE 9 (75.6 – 81.7) WHITE: years, leaders, frustration ====== */
scene('S09_years',75.6,81.7,'light');
chapter('04 · THE DEADLOCK',75.75);
const h9=T('YEARS OF DEADLOCK',960,130,{font:F.head,size:80,color:C.ink}); enter(h9,75.9,'rise',{d:0.6,dy:30,sfx:'swoosh'});
const dial=IMG('decor/bigben_dial_light.svg',430,390,420,420,{opacity:85,name:'Decor Big Ben clock dial'}); enter(dial,75.95,'spin',{d:0.6,r:-90});
const hh9=IMG('decor/bigben_hand_hour_ink.svg',430,390,24,218,{anchor:[12,183],name:'Clock hour hand'}); enter(hh9,76.1,'fade',{d:0.3}); key(hh9,'rotation',76.2,0,'io'); key(hh9,'rotation',79.2,1080);
const mh9=IMG('decor/bigben_hand_minute_ink.svg',430,390,24,218,{anchor:[12,183],name:'Clock minute hand'}); enter(mh9,76.1,'fade',{d:0.3}); key(mh9,'rotation',76.2,0,'io'); key(mh9,'rotation',79.2,12960);
sfx(76.3,'clock',0.6);
const yr=T('2016',430,655,{font:F.cond,weight:600,size:70,color:C.red,counter:[[76.46,2016,'io'],[78.9,2019]],name:'Year counter (slider)'}); enter(yr,76.4,'rise',{d:0.4,dy:20}); leave(yr,79.4,'fade');
const door=GROUP('no10',1330,400,{scale:[66,66],name:'No.10 door (null)'});
IMG('illustrations/door_no10.svg',0,0,320,540,{parent:door.id,name:'IMG No.10 Downing St door'});
T('10',0,-20,{parent:door.id,font:F.head,size:50,color:C.white,name:'Door number'});
key(door,'position',77.8,[1330,460],'out'); key(door,'position',78.4,[1330,400]); fadeTree(door.id,77.8,0.4,'in');
const lc=T('LEADERSHIP CHANGES',1500,640,{font:F.label,weight:600,size:30,tracking:300,color:C.slate}); enter(lc,78.6,'wipe',{d:0.6}); leave(lc,79.4,'fade',{d:0.3});
[['portrait_cameron.svg','CAMERON',77.95,78.32],['portrait_may.svg','MAY',78.32,78.7],['portrait_johnson.svg','JOHNSON',78.7,99]].forEach(([img,n,t,tOut])=>{
  const g=GROUP('pm_'+n,1640,400,{name:'PM '+n+' (null)'});
  key(g,'position',t,[1330,420],'out'); key(g,'position',t+0.4,[1640,400]); key(g,'scale',t,[30,30],'out'); key(g,'scale',t+0.4,[100,100]);
  ELL(0,0,220,220,{parent:g.id,fill:C.white,stroke:C.red,sw:6,name:'Ring'});
  IMG('illustrations/'+img,0,0,200,200,{parent:g.id,name:'IMG portrait '+n+' (placeholder)'});
  T(n,0,150,{parent:g.id,font:F.label,weight:600,size:30,tracking:250,color:C.ink,name:'PM name'});
  fadeTree(g.id,t,0.2,'in'); sfx(t,'pop',0.8);
  if(tOut<90){ key(g,'position',tOut,[1640,400],'in'); key(g,'position',tOut+0.35,[1900,360]); fadeTree(g.id,tOut,0.3); }
});
const signs=[['JUST\nDECIDE!',330],['WHAT\nNOW?',640],['ENOUGH!',960],['GET ON\nWITH IT',1280],['STOP THE\nCHAOS',1600]];
signs.forEach(([s,x],i)=>{ const c=char('prot'+i,x,1150,{s:0.52,kind:i%2?'woman':'man',hat:i===2?'bowler':(i===4?'cap':undefined),item:'sign',signText:s,signSize:50});
  key(c.aR,'rotation',79.5,-168); key(c.root,'position',79.5+i*0.1,[x,1650],'out'); key(c.root,'position',80.1+i*0.1,[x,1150]);
  osc(c.aR,'rotation',80.1,81.7,9,1.3+i*0.1,i); osc(c.root,'position',80.1,81.7,[0,-14],1.4,i,'abs'); idle(c,80.1,81.7); });
sfx(79.9,'crowd',0.8);
const cloud9=GROUP('cloud9',2300,430,{name:'Rain cloud (null)'}); key(cloud9,'position',80.3,[2300,430],'out'); key(cloud9,'position',81.1,[990,430]); osc(cloud9,'position',81.1,81.7,[14,0],0.4);
IMG('illustrations/rain_cloud_light.svg',0,0,520,240,{parent:cloud9.id,name:'IMG rain cloud'});
for(let i=0;i<14;i++){ const d=PATH('M0,0 L-7,26',-200+i*30,60,10,30,{parent:cloud9.id,stroke:C.blue2,sw:3,opacity:70,name:'rain drop'}); osc(d,'position',80.6,81.7,[-50,420],1.4+rnd()*0.6,rnd()*6,'saw'); }
sfx(80.6,'rain',0.6);
busWipe(81.7,C.bg);

/* ====== SCENE 10 (81.7 – end) WHITE -> DARK: drifting away, the crisis ====== */
scene('S10_crisis',81.7,DUR,'light');
const mapG=GROUP('map_grp',760,560,{anchor:[787,500],scale:[160,160],name:'Europe map (null)'});
key(mapG,'scale',81.7,[175,175],'out'); key(mapG,'scale',84.0,[150,150]);
IMG('maps/europe_context.svg',960,540,1920,1080,{parent:mapG.id,name:'MAP Europe (non-EU)'});
IMG('maps/eu27.svg',960,540,1920,1080,{parent:mapG.id,name:'MAP EU27'});
const ukE=IMG('maps/uk_europe.svg',787,500,1920,1080,{parent:mapG.id,name:'MAP UK (in Europe map)',anchor:[787,500]});
move(ukE,83.3,0.9,{x:640,y:520,r:-8}); osc(ukE,'rotation',84.2,85,2,0.6); sfx(83.3,'whoosh',0.6);
for(let i=0;i<4;i++){ const wv=PATH('M0,0 q10,-6 20,0 t20,0 t20,0',600+i*22,470+i*40,60,10,{parent:mapG.id,stroke:C.blue2,sw:1.5,opacity:0,name:'sea wave'}); key(wv,'opacity',83.5,0,'out'); key(wv,'opacity',83.9,70); osc(wv,'position',83.5,85,[8,0],0.8,i); }
const card10=RECT(500,868,880,240,{fill:C.white,opacity:94,r:6,name:'Text backing card'}); enter(card10,81.95,'left',{d:0.5,dx:60});
const cbar=RECT(66,868,10,240,{fill:C.red,name:'Card accent bar'}); enter(cbar,82.0,'scaleY',{d:0.4});
const c1=T("BRITAIN DIDN'T JUST VOTE",90,820,{align:'left',font:F.label,weight:600,size:44,tracking:250,color:C.slate}); enter(c1,82.1,'wipe',{d:0.6,sfx:'click'});
const c2=T('TO LEAVE EUROPE',90,905,{align:'left',font:F.head,size:90,color:C.ink}); enter(c2,83.3,'rise',{d:0.5,dy:30});
const fin=RECT(960,540,1920,1080,{fill:C.bgDark,name:'Dark finale panel'}); enter(fin,84.0,'slideU',{d:0.6,sfx:'whoosh'});
const finP=IMG('decor/pattern_tudor_dark.svg',960,540,1920,1080,{name:'Finale Tudor damask'}); enter(finP,84.0,'slideU',{d:0.6});
const ukF=IMG('maps/uk_closeup_light.svg',560,560,600,720,{opacity:28,name:'MAP UK (finale backdrop)'}); enter(ukF,84.4,'rise',{d:0.8,dy:60});
const crF=PATH('M0,0 L50,110 L-20,220 L80,350 L10,470 L100,600 L40,720',510,200,120,720,{stroke:C.redL,sw:8,name:'SHAPE crack finale'}); enter(crF,85.15,'draw',{d:0.5,sfx:'crack'});
const post=IMG('illustrations/fingerpost_post.svg',600,600,54,648,{name:'IMG fingerpost (post)'}); enter(post,84.7,'rise',{d:0.6,dy:100});
[['CLOSER TO EUROPE',1,350,86.2],['GO IT ALONE',-1,440,86.6],['SOMEWHERE BETWEEN?',1,530,87.0]].forEach(([s,dir,y,t],i)=>{
  const g=GROUP('arm'+i,600+dir*10,y,{name:'Fingerpost arm '+(i+1)+' (null)'});
  IMG('illustrations/fingerpost_arm.svg',dir*176,0,352,72,{parent:g.id,scale:[dir*100,100],name:'IMG fingerpost arm'});
  T(s,dir*160,2,{parent:g.id,font:F.cond,weight:600,size:s.length>14?24:28,tracking:60,color:C.ink,name:'FINGERPOST TEXT'});
  key(g,'rotation',t,dir*80,'out'); key(g,'rotation',t+0.45,dir*(i===1?3:-3)); fadeTree(g.id,t,0.15,'in'); sfx(t,'pop',0.7);
  osc(g,'rotation',t+0.5,DUR,1.2,0.4,i);
});
const wand=char('wanderer',-120,925,{s:0.46,hat:'bowler',col:C.paper2});
walk(wand,84.9,86.1,-120,470,1.6); sfx(84.9,'steps',0.3); lookUp(wand,86.2); armsTo(wand,86.4,0.35,null,-160); osc(wand.aR,'rotation',86.8,DUR,8,3.2); idle(wand,86.2,DUR);
const e1=T('IT TRIGGERED',1380,330,{font:F.label,weight:600,size:44,tracking:400,color:C.silver}); enter(e1,84.6,'fade',{d:0.4});
const e2=T('A POLITICAL CRISIS',1380,430,{font:F.cond,weight:600,size:100,tracking:40,color:C.redL}); enter(e2,85.15,'slam',{d:0.35,sfx:'boom'});
const e3=T('OVER WHAT THE COUNTRY',1380,560,{font:F.label,weight:600,size:44,tracking:300,color:C.white}); enter(e3,86.2,'wipe',{d:0.6});
const e4=T('wanted to become.',1380,650,{font:F.serif,italic:true,weight:700,size:64,color:C.white}); enter(e4,87.0,'rise',{d:0.6,dy:30});
unionRule(1380,740,87.6,SC.cam,80);
SC=null;

/* =================== GLOBAL OVERLAYS =================== */
add({id:'G_vignette',type:'img',src:A+'decor/vignette.png',x:960,y:540,w:1920,h:1080,in:0,out:DUR,parent:null,name:'Overlay vignette',opacity:30});
add({id:'G_grain',type:'img',src:A+'decor/paper_grain.png',x:960,y:540,w:1920,h:1080,in:0,out:DUR,parent:null,name:'Overlay paper grain',blend:'overlay',opacity:80});

const isTr=l=>l.id.startsWith('TR_')||(l.parent&&l.parent.startsWith('TR_'));
const trs=LAYERS.filter(isTr), rest=LAYERS.filter(l=>!isTr(l));
const ov=rest.filter(l=>l.id.startsWith('G_')), body=rest.filter(l=>!l.id.startsWith('G_'));
window.PROJECT={fps:30,width:1920,height:1080,duration:DUR,colors:C,fonts:F,scenes:SCENES,layers:[...body,...trs,...ov],sfx:SFX.sort((a,b)=>a.t-b.t)};
})();
