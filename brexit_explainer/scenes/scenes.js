/* ============================================================
   BRITAIN: WHY THE INSTABILITY?  — scene/timeline description
   1920x1080 @ 30fps. Times in seconds (aligned to voiceover words).
   Every animated move = exactly 2 keyframes (ease is set per pair;
   final smoothness is meant to be tuned in the AE speed graph).
   ============================================================ */
(function(){
const A='../assets/';
const C={ink:'#0B1430',navy:'#13224A',bgDark:'#0D1733',blue:'#1F3F8F',blue2:'#2E5BBA',blueL:'#6E93E6',red:'#D7263D',redL:'#EF4B5F',
  paper:'#ECEEF2',paper2:'#DDE2EA',gray:'#5A6683',silver:'#B9C3D3',mist:'#C9D1DE',white:'#F7F8FA'};
const F={head:'Playfair Display',cond:'Oswald',label:'Barlow Condensed',script:'Parisienne'};
const LAYERS=[], SFX=[], SCENES=[]; let SC=null, uid=0;
const DUR=88.77;

/* ---------- core helpers ---------- */
function add(o){ o.id=o.id||('L'+(++uid)); if(SC){ o.scene=SC.id; if(o.in==null)o.in=SC.t0; if(o.out==null)o.out=SC.t1; if(o.parent===undefined)o.parent=SC.cam; } else { if(o.in==null)o.in=0; if(o.out==null)o.out=DUR; }
  o.k=o.k||{}; LAYERS.push(o); return o; }
function key(L,prop,t,v,e){ (L.k[prop]=L.k[prop]||[]).push([+t.toFixed(3),v,e]); L.k[prop].sort((a,b)=>a[0]-b[0]); return L; }
function cur(L,prop,t){ const k=L.k[prop]; const def= prop==='position'?[L.x||0,L.y||0]: prop==='scale'?(L.scale||[100,100]): prop==='rotation'?(L.rotation||0): prop==='opacity'?(L.opacity??100):0; return k? Engine.sample(k,t):def; }
function sfx(t,name,gain=1){ SFX.push({t:+t.toFixed(3),name,gain}); }
const S=v=>Array.isArray(v)?v:[v,v];
// entrances
function enter(L,t,kind='rise',o={}){
  const d=o.d||0.6, x=L.x||0, y=L.y||0, e=o.e||'out';
  const fade=()=>{ key(L,'opacity',t,0,e); key(L,'opacity',t+Math.min(d,o.fd||d),L.opacity??100); };
  switch(kind){
    case 'fade': fade(); break;
    case 'rise': fade(); key(L,'position',t,[x,y+(o.dy??50)],e); key(L,'position',t+d,[x,y]); break;
    case 'drop': fade(); key(L,'position',t,[x,y-(o.dy??50)],e); key(L,'position',t+d,[x,y]); break;
    case 'left': fade(); key(L,'position',t,[x-(o.dx??120),y],e); key(L,'position',t+d,[x,y]); break;
    case 'right': fade(); key(L,'position',t,[x+(o.dx??120),y],e); key(L,'position',t+d,[x,y]); break;
    case 'slideL': key(L,'position',t,[x-(o.dx??1920),y],e); key(L,'position',t+d,[x,y]); break; // no fade
    case 'slideR': key(L,'position',t,[x+(o.dx??1920),y],e); key(L,'position',t+d,[x,y]); break;
    case 'slideU': key(L,'position',t,[x,y+(o.dy??1080)],e); key(L,'position',t+d,[x,y]); break;
    case 'pop': key(L,'scale',t,[0,0],e); key(L,'scale',t+d,S(L.scale||100)); break;
    case 'grow': fade(); key(L,'scale',t,S(o.s0??80),e); key(L,'scale',t+d,S(L.scale||100)); break;
    case 'wipe': key(L,'wipe',t,0,o.e||'io'); key(L,'wipe',t+d,100); L.wipeDir=o.dir||'l'; break;
    case 'draw': key(L,'trim',t,0,o.e||'io'); key(L,'trim',t+d,100); break;
    case 'scaleX': key(L,'scale',t,[0,S(L.scale||100)[1]],e); key(L,'scale',t+d,S(L.scale||100)); break;
  }
  if(o.sfx) sfx(t+(o.sfxOff||0),o.sfx,o.gain||1);
  return L;
}
function leave(L,t,kind='fade',o={}){
  const d=o.d||0.35, e='in';
  const p0=cur(L,'position',t);
  if(kind==='fade'||kind==='up'||kind==='down'){ key(L,'opacity',t,cur(L,'opacity',t),e); key(L,'opacity',t+d,0); }
  if(kind==='up'){ key(L,'position',t,p0,e); key(L,'position',t+d,[p0[0],p0[1]-(o.dy??40)]); }
  if(kind==='down'){ key(L,'position',t,p0,e); key(L,'position',t+d,[p0[0],p0[1]+(o.dy??40)]); }
  if(kind==='shrink'){ key(L,'scale',t,cur(L,'scale',t),e); key(L,'scale',t+d,[0,0]); }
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

function scene(id,t0,t1,theme){
  SC={id,t0,t1,theme,cam:id+'_cam'}; SCENES.push({id,t0,t1,theme});
  const dark=theme==='dark';
  add({id:id+'_bg',type:'rect',x:960,y:540,w:1920,h:1080,fill:dark?C.bgDark:C.paper,parent:null,name:'BG solid'});
  add({id:id+'_pattern',type:'img',src:A+(dark?'decor/pattern_fleur_dark.svg':'decor/pattern_fleur_light.svg'),x:960,y:540,w:1920,h:1080,parent:null,name:'BG fleur-de-lis pattern'});
  const cam=add({id:SC.cam,type:'group',x:960,y:540,anchor:[960,540],parent:null,name:'CAMERA (null)'});
  key(cam,'scale',t0,[100,100],'lin'); key(cam,'scale',t1,[104,104]);
  return SC;
}
function corners(dark,op=70){
  const src=dark?'decor/nouveau_corner_dark.svg':'decor/nouveau_corner_light.svg';
  [[90,90,[100,100]],[1830,90,[-100,100]],[90,990,[100,-100]],[1830,990,[-100,-100]]].forEach(([x,y,s])=>{
    const L=IMG(src,x,y,140,140,{scale:s,opacity:op,parent:null,name:'Decor art-nouveau corner'}); enter(L,SC.t0+0.1,'fade',{d:0.6}); });
}
function rose(dark,x=960,y=540,size=1250,op=22){
  const L=IMG(dark?'decor/rose_window_dark.svg':'decor/rose_window_light.svg',x,y,size,size,{opacity:op,parent:null,name:'Decor gothic rose window'});
  key(L,'rotation',SC.t0,0,'lin'); key(L,'rotation',SC.t1,12); return L;
}
function chapter(text,dark,t){
  const g=GROUP(SC.id+'_chapter',96,72,{parent:null,name:'Chapter label (null)'});
  const bars=[C.blue2,C.white,C.red];
  bars.forEach((c,i)=>{ const r=RECT(i*9,0,8,26,{fill:c,parent:g.id,name:'Chapter tricolore'}); enter(r,t+i*0.05,'fade',{d:0.3}); });
  const L=T(text,40,0,{parent:g.id,align:'left',font:F.label,weight:600,size:24,tracking:180,color:dark?C.silver:C.gray,name:'Chapter text'});
  enter(L,t+0.1,'wipe',{d:0.5});
}
function tricoloreRule(x,y,t,parent,w=60){
  [C.blue2,C.white,C.red].forEach((c,i)=>{ const r=RECT(x+(i-1)*w,y,w,6,{fill:c,parent}); enter(r,t+i*0.06,'scaleX',{d:0.45}); });
}
function pill(id,label,x,y,t,o={}){
  const w=o.w||420,h=o.h||92,col=o.color||C.red;
  const g=GROUP(id,x,y,{name:'Pill '+label+' (null)'});
  RECT(0,0,w,h,{parent:g.id,fill:col,r:h/2,name:'Pill bg'});
  if(o.icon){ ELL(-w/2+h/2,0,h-16,h-16,{parent:g.id,fill:'rgba(255,255,255,0.16)',name:'Icon disc'}); IMG(o.icon,-w/2+h/2,0,h-34,h-34,{parent:g.id,name:'ICON '+o.icon}); }
  T(label,o.icon?(-w/2+h+18):0,2,{parent:g.id,align:o.icon?'left':'center',font:F.cond,weight:500,size:o.size||40,tracking:40,color:C.white,name:'Pill label'});
  key(g,'scale',t,[0,0],'out'); key(g,'scale',t+0.45,[100,100]); sfx(t,'pop',0.8);
  return g;
}
function stamp(id,label,x,y,t,rot,col){
  const g=GROUP(id,x,y,{rotation:rot,name:'Stamp '+label+' (null)'});
  const w=label.length*34+70;
  RECT(0,0,w,96,{parent:g.id,fill:'none',stroke:col,sw:7,r:8,name:'Stamp border'});
  T(label,0,3,{parent:g.id,font:F.cond,weight:600,size:62,tracking:120,color:col,name:'Stamp text'});
  key(g,'scale',t,[170,170],'out'); key(g,'scale',t+0.25,[100,100]);
  key(g,'opacity',t,0,'out'); key(g,'opacity',t+0.12,100);
  // children opacity (AE nulls do not pass opacity) -> fade children too
  LAYERS.filter(l=>l.parent===g.id).forEach(l=>{ key(l,'opacity',t,0,'out'); key(l,'opacity',t+0.12,100); });
  sfx(t,'stamp',1); return g;
}
function fadeGroupChildren(gid,t,d=0.35){ LAYERS.filter(l=>l.parent===gid).forEach(l=>{ if(l.type==='group') fadeGroupChildren(l.id,t,d); else leave(l,t,'fade',{d}); }); }
function transition(t,dir=1){
  // French tricolore wipe: blue, white, red bands sweep across; cut happens under the red band
  const save=SC; SC=null;
  const cols=[C.blue,C.white,C.red], W=2700;
  cols.forEach((c,i)=>{
    const lag=(2-i)*0.07; // blue leads
    const r=add({id:'TR_'+t.toFixed(2)+'_'+i,type:'rect',x:0,y:540,w:W,h:1700,fill:c,rotation:dir*12,in:t-0.8,out:t+0.8,name:'Transition tricolore band',parent:null});
    const from=dir>0? -W/2-200 : 1920+W/2+200, to=dir>0? 1920+W/2+200 : -W/2-200;
    // red band centre reaches 960 at time t
    const tot=1.0, start=t-0.5-(2-i)*0.07; // blue starts earliest, red centred at t
    key(r,'position',start,[from,540],'io'); key(r,'position',start+tot,[to,540]);
  });
  sfx(t-0.35,'whoosh',0.9);
  SC=save;
}

/* =================== SCENE 1 (0 – 6.7) DARK =================== */
scene('S01_intro',0,6.7,'dark');
rose(true,960,600,1300,26);
{ const rail=IMG('decor/haussmann_rail_dark.svg',960,1035,1920,170,{opacity:30,parent:null,name:'Decor Haussmann iron rail'}); enter(rail,0.2,'fade',{d:1}); }
const westA=IMG('illustrations/westminster_light.svg',960,655,1260,540,{name:'IMG Westminster (Parliament)'});
enter(westA,0.0,'rise',{d:1.2,dy:80});
const t1a=T("ONE OF THE WORLD'S",960,170,{font:F.label,weight:600,size:36,tracking:400,color:C.silver,name:'Title small'}); enter(t1a,1.2,'wipe',{d:0.6,sfx:'click'});
const t1b=T('OLDEST DEMOCRACIES',960,248,{font:F.head,weight:700,size:96,color:C.paper,name:'Title big'}); enter(t1b,2.1,'rise',{d:0.7,dy:40,sfx:'swoosh'});
tricoloreRule(960,322,2.6,SC.cam,70);
const t1c=T('POLITICAL',935,995,{align:'right',font:F.cond,weight:600,size:70,tracking:60,color:C.paper,name:'Text POLITICAL'});
const t1d=T('INSTABILITY?',975,995,{align:'left',font:F.cond,weight:600,size:70,tracking:60,color:C.redL,name:'Text INSTABILITY'});
enter(t1c,4.2,'rise',{d:0.5,dy:30}); enter(t1d,5.15,'rise',{d:0.5,dy:30,sfx:'boom'});
move(westA,5.15,0.9,{r:-3});
westA.wiggle=[5.2,6.4,1.4,1.0,3];
move(t1b,5.2,0.9,{r:-2});
{ const crack=PATH('M0,0 L40,90 L-18,170 L52,270 L4,360 L70,470',930,420,80,480,{stroke:C.redL,sw:7,name:'SHAPE crack line'}); enter(crack,5.25,'draw',{d:0.45,sfx:'crack'}); }
transition(6.7,1);

/* =================== SCENE 2 (6.7 – 16.4) LIGHT: Brexit + referendum =================== */
scene('S02_referendum',6.7,16.4,'light');
corners(false);
chapter('01 · THE REFERENDUM',false,8.8);
const t2a=T('IT STARTED WITH',960,410,{font:F.label,weight:600,size:44,tracking:400,color:C.gray}); enter(t2a,6.95,'fade',{d:0.5}); leave(t2a,8.6,'up');
const brexG=GROUP('brexit_grp',960,560,{name:'BREXIT title (null)'});
const t2b=T('BREXIT',0,0,{parent:brexG.id,font:F.head,weight:700,size:230,color:C.ink,tracking:20,name:'Text BREXIT'}); enter(t2b,7.7,'rise',{d:0.6,dy:60,sfx:'swoosh'});
tricoloreRule(0,150,7.95,brexG.id,110);
fadeGroupChildren(brexG.id,8.6,0.3); move(brexG,8.6,0.35,{s:92});
// 2016 medallion
const medG=GROUP('med2016',960,540,{name:'2016 medallion (null)'});
const lau=IMG('decor/laurel_frame_light.svg',0,0,470,470,{parent:medG.id,name:'Decor laurel frame'}); enter(lau,8.86,'grow',{d:0.6,s0:70});
const y16=T('2016',0,6,{parent:medG.id,font:F.head,weight:700,size:150,color:C.blue,name:'Text 2016'}); enter(y16,8.9,'rise',{d:0.6,dy:30,sfx:'pop'});
move(medG,10.0,0.7,{x:300,y:255,s:56});
// UK map
const ukm=IMG('maps/uk_closeup.svg',430,700,450,540,{name:'MAP United Kingdom'}); enter(ukm,10.02,'rise',{d:0.8,dy:60,sfx:'swoosh'});
const ukl=T('UNITED KINGDOM',430,1000,{font:F.label,weight:600,size:28,tracking:300,color:C.gray}); enter(ukl,10.3,'fade',{d:0.5});
// ballot
const balG=GROUP('ballot_grp',1270,580,{name:'Ballot paper (null)'});
key(balG,'position',10.6,[2400,640],'out'); key(balG,'position',11.4,[1270,580]);
key(balG,'rotation',10.6,10,'out'); key(balG,'rotation',11.4,-2); sfx(10.6,'paper',1);
IMG('illustrations/ballot_paper.svg',0,0,760,500,{parent:balG.id,name:'IMG ballot paper'});
T("REFERENDUM ON THE UNITED KINGDOM'S MEMBERSHIP\nOF THE EUROPEAN UNION",-10,-207,{parent:balG.id,font:F.label,weight:600,size:24,tracking:80,lh:1.15,color:C.white,name:'Ballot header'});
const q=T('Should the United Kingdom remain a member of the\nEuropean Union or leave the European Union?',-10,-120,{parent:balG.id,font:F.head,weight:700,size:27,lh:1.3,color:C.ink,name:'Ballot question'}); enter(q,13.18,'wipe',{d:1.2,sfx:'type'});
const o1=T('Remain a member of the European Union',-350,60,{parent:balG.id,align:'left',font:F.head,weight:700,size:28,color:C.blue,name:'Ballot option Remain'}); enter(o1,13.74,'left',{d:0.5,dx:40});
const o2=T('Leave the European Union',-350,175,{parent:balG.id,align:'left',font:F.head,weight:700,size:28,color:C.red,name:'Ballot option Leave'}); enter(o2,15.6,'left',{d:0.5,dx:40});
const hl1=RECT(-10,60,700,104,{parent:balG.id,fill:C.blue2,opacity:14,name:'Highlight Remain'}); enter(hl1,13.74,'wipe',{d:0.5});
const hl2=RECT(-10,175,700,104,{parent:balG.id,fill:C.red,opacity:14,name:'Highlight Leave'}); enter(hl2,15.6,'wipe',{d:0.5});
const xm=PATH('M0,0 L56,56 M56,0 L0,56',232,147,56,56,{parent:balG.id,stroke:C.red,sw:9,name:'SHAPE X mark'}); enter(xm,15.95,'draw',{d:0.35,sfx:'scribble'});
transition(16.4,-1);

/* =================== SCENE 3 (16.4 – 21.0) DARK: 52 / 48 =================== */
scene('S03_result',16.4,21.0,'dark');
rose(true,960,540,1200,14);
chapter('THE RESULT',true,16.6);
const base=IMG('icons/pawn_grid_base.svg',960,800,1200,370,{name:'ICON pawn grid (base)'}); enter(base,16.45,'fade',{d:0.5});
const gl=IMG('icons/pawn_grid_leave52.svg',960,800,1200,370,{name:'ICON pawn grid LEAVE 52'}); enter(gl,16.6,'wipe',{d:1.3,dir:'l'});
const gr=IMG('icons/pawn_grid_remain48.svg',960,800,1200,370,{name:'ICON pawn grid REMAIN 48'}); enter(gr,18.66,'wipe',{d:1.2,dir:'r'});
const n52=T('52%',560,340,{font:F.cond,weight:600,size:220,color:C.redL,counter:[[16.6,0,'out'],[17.5,52]],suffix:'%',name:'Counter 52% (slider)'}); enter(n52,16.6,'fade',{d:0.2,sfx:'tick'});
const l52=T('VOTED LEAVE',560,490,{font:F.label,weight:600,size:44,tracking:400,color:C.paper}); enter(l52,17.48,'rise',{d:0.5,dy:30,sfx:'click'});
const n48=T('48%',1360,340,{font:F.cond,weight:600,size:220,color:C.blueL,counter:[[18.66,0,'out'],[19.5,48]],suffix:'%',name:'Counter 48% (slider)'}); enter(n48,18.66,'fade',{d:0.2,sfx:'tick'});
const l48=T('VOTED REMAIN',1360,490,{font:F.label,weight:600,size:44,tracking:400,color:C.paper}); enter(l48,19.62,'rise',{d:0.5,dy:30,sfx:'click'});
{ const vl=RECT(960,380,4,260,{fill:C.silver,opacity:40,name:'Divider'}); key(vl,'scale',16.7,[100,0],'out'); key(vl,'scale',17.1,[100,100]); }
transition(21.0,1);

/* =================== SCENE 4 (21.0 – 34.6) LIGHT + DARK split =================== */
scene('S04_motives',21.0,34.6,'light');
corners(false,50);
const ring=IMG('icons/eu_star_ring_blue.svg',960,540,760,760,{opacity:22,name:'ICON EU star ring'}); enter(ring,22.6,'grow',{d:0.9,s0:70}); key(ring,'rotation',22.6,-20,'out'); key(ring,'rotation',23.6,0); leave(ring,23.55,'fade',{d:0.3});
const t4a=T("THIS WASN'T JUST",960,450,{font:F.label,weight:600,size:46,tracking:400,color:C.gray}); enter(t4a,21.3,'fade',{d:0.5,sfx:'click'}); leave(t4a,23.5,'up');
const t4b=T('A VOTE ABOUT EUROPE',960,560,{font:F.head,weight:700,size:104,color:C.ink}); enter(t4b,22.3,'rise',{d:0.6,dy:40,sfx:'swoosh'}); leave(t4b,23.5,'up');
const strike=PATH('M0,0 L560,0',980,560,560,10,{stroke:C.red,sw:10,name:'SHAPE strike-through EUROPE'}); enter(strike,22.95,'draw',{d:0.35,sfx:'scribble'}); leave(strike,23.5,'fade');
// dark half
const darkHalf=RECT(480,540,960,1080,{fill:C.bgDark,name:'Dark half panel'}); enter(darkHalf,23.7,'slideL',{d:0.6,dx:960,sfx:'whoosh'});
const darkPat=IMG('decor/pattern_fleur_dark.svg',480,540,960,1080,{name:'Dark half pattern'}); enter(darkPat,23.7,'slideL',{d:0.6,dx:960});
const edge=RECT(960,540,8,1080,{fill:C.red}); enter(edge,23.7,'slideL',{d:0.6,dx:960});
const lh=T('LEAVE SUPPORTERS',480,150,{font:F.cond,weight:600,size:60,tracking:60,color:C.redL}); enter(lh,23.85,'rise',{d:0.5,dy:30});
const ls=T('wanted greater control over',480,222,{font:F.head,italic:true,weight:400,size:36,color:C.silver}); enter(ls,24.6,'wipe',{d:0.7});
[['fig_worker_light.svg',140,0.62],['fig_woman_light.svg',225,0.58],['fig_man_light.svg',305,0.64]].forEach(([f,x,s],i)=>{
  const L=IMG('illustrations/'+f,x,1000-600*s/2,200*s,600*s,{name:'IMG figure '+f}); enter(L,24.0+i*0.12,'rise',{d:0.6,dy:40}); });
pill('p_immig','IMMIGRATION',655,350,26.24,{icon:'icons/icon_passport.svg',w:470});
pill('p_laws','LAWS',655,490,27.24,{icon:'icons/icon_gavel.svg',w:470});
pill('p_money','MONEY',655,630,27.9,{icon:'icons/icon_coin.svg',w:470});
pill('p_border','BORDERS',655,770,28.52,{icon:'icons/icon_border.svg',w:470});
// light half (remain)
const rh=T('REMAIN SUPPORTERS',1440,150,{font:F.cond,weight:600,size:60,tracking:60,color:C.blue}); enter(rh,28.9,'rise',{d:0.5,dy:30,sfx:'click'});
const rs=T('feared losing',1440,222,{font:F.head,italic:true,weight:400,size:36,color:C.gray}); enter(rs,30.4,'wipe',{d:0.6});
[['fig_suit_ink.svg',1640,0.64],['fig_young_ink.svg',1720,0.56],['fig_woman_ink.svg',1800,0.6]].forEach(([f,x,s],i)=>{
  const L=IMG('illustrations/'+f,x,1000-600*s/2,200*s,600*s,{name:'IMG figure '+f}); enter(L,29.0+i*0.12,'rise',{d:0.6,dy:40}); });
pill('p_trade','TRADE ACCESS',1290,350,31.18,{icon:'icons/icon_ship.svg',w:500,color:C.blue2});
pill('p_invest','INVESTMENT',1290,490,32.32,{icon:'icons/icon_chart.svg',w:500,color:C.blue2});
pill('p_stab','ECONOMIC STABILITY',1290,630,33.2,{icon:'icons/icon_shield.svg',w:500,color:C.blue2,size:36});
transition(34.6,-1);

/* =================== SCENE 5 (34.6 – 39.9) DARK: fractured parties =================== */
scene('S05_fracture',34.6,39.9,'dark');
rose(true,1350,560,1100,16);
chapter('02 · A DIVIDED PARTY',true,34.8);
const uk5=IMG('maps/uk_closeup_light.svg',1350,560,620,744,{name:'MAP United Kingdom (light)'}); enter(uk5,34.75,'rise',{d:0.8,dy:60});
const cr5=PATH('M0,0 L60,120 L-10,230 L90,360 L20,480 L110,620 L60,744',1290,190,120,744,{stroke:C.redL,sw:8,name:'SHAPE crack across map'}); enter(cr5,35.3,'draw',{d:0.5,sfx:'crack'});
const f1=T('THE RESULT',470,400,{align:'center',font:F.label,weight:600,size:44,tracking:400,color:C.silver}); enter(f1,34.94,'fade',{d:0.4});
const f2=T('FRACTURED',470,500,{font:F.head,weight:700,size:112,color:C.redL}); enter(f2,35.34,'rise',{d:0.5,dy:40,sfx:'swoosh'});
const f3=T("BRITAIN'S POLITICAL PARTIES",470,600,{font:F.label,weight:600,size:40,tracking:200,color:C.paper}); enter(f3,36.0,'wipe',{d:0.6});
[uk5,cr5,f1,f2,f3].forEach(l=>leave(l,37.55,'fade',{d:0.3}));
LAYERS.filter(l=>l.scene==='S05_fracture'&&l.name==='Decor gothic rose window').forEach(l=>move(l,37.55,0.5,{x:960}));
// Conservative rosette splitting
const rosL=IMG('illustrations/rosette_blue.svg',960,470,300,375,{wipe:50,wipeDir:'l',name:'IMG Conservative rosette (left half)'});
const rosR=IMG('illustrations/rosette_blue.svg',960,470,300,375,{wipe:50,wipeDir:'r',name:'IMG Conservative rosette (right half)'});
[rosL,rosR].forEach(l=>enter(l,38.0,'pop',{d:0.5}));
sfx(38.0,'pop',1);
const conT=T('CON',960,415,{font:F.cond,weight:600,size:46,tracking:80,color:C.blue,name:'Rosette label'}); enter(conT,38.2,'fade',{d:0.3});
const conN=T('THE CONSERVATIVES',960,770,{font:F.cond,weight:600,size:64,tracking:80,color:C.paper}); enter(conN,38.24,'rise',{d:0.5,dy:30});
move(rosL,39.15,0.5,{x:820,r:-10}); move(rosR,39.15,0.5,{x:1100,r:10}); leave(conT,39.1,'fade',{d:0.2}); sfx(39.15,'crack',0.8);
const div5=T('WERE DIVIDED',960,850,{font:F.head,italic:true,weight:700,size:48,color:C.redL}); enter(div5,39.2,'fade',{d:0.3});
transition(39.9,1);

/* =================== SCENE 6 (39.9 – 49.9) LIGHT: Cameron vs Johnson & Gove =================== */
scene('S06_tories',39.9,49.9,'light');
corners(false,45);
chapter('02 · A DIVIDED PARTY',false,40.0);
function medallion(id,img,x,y,size,t,name,role,nameT){
  const g=GROUP(id,x,y,{name:'Medallion '+name+' (null)'});
  const lf=IMG('decor/laurel_frame_light.svg',0,0,size*1.25,size*1.25,{parent:g.id,name:'Decor laurel frame'});
  const pf=IMG('illustrations/'+img,0,0,size,size,{parent:g.id,name:'IMG portrait '+name+' (placeholder)'});
  enter(lf,t,'grow',{d:0.6,s0:60}); enter(pf,t,'pop',{d:0.5,sfx:'pop'});
  const r=T(role,0,size*0.72,{parent:g.id,font:F.label,weight:600,size:26,tracking:300,color:C.gray,name:'Role'}); enter(r,t+0.2,'fade',{d:0.4});
  const n=T(name,0,size*0.72+62,{parent:g.id,font:F.script,size:64,color:C.ink,name:'Name (script)'}); enter(n,nameT,'wipe',{d:0.7});
  return g;
}
const mc=medallion('m_cameron','portrait_cameron.svg',430,400,320,40.2,'David Cameron','PRIME MINISTER',40.68);
const mj=medallion('m_johnson','portrait_johnson.svg',1170,400,270,43.2,'Boris Johnson','SENIOR CONSERVATIVE',44.2);
const mg=medallion('m_gove','portrait_gove.svg',1580,400,270,43.35,'Michael Gove','SENIOR CONSERVATIVE',45.26);
{ const dl=PATH('M0,0 L0,760',800,160,4,760,{stroke:C.silver,sw:3,dash:'2 14',name:'Divider dotted'}); enter(dl,42.7,'fade',{d:0.5}); }
pill('pl_remain','REMAIN',430,890,42.38,{color:C.blue2,w:300});
const pLeave=pill('pl_leave','LEAVE',1375,890,46.7,{color:C.red,w:300});
const won=T('WON',1375,965,{font:F.head,italic:true,weight:700,size:46,color:C.red}); enter(won,48.0,'rise',{d:0.4,dy:20});
move(pLeave,47.6,0.4,{s:112});
// Cameron resigns
LAYERS.filter(l=>l.parent==='m_cameron'||l.parent==='pl_remain').forEach(l=>move(l,48.7,0.5,{o:35}));
move(mc,48.7,0.5,{y:420});
stamp('st_resigned','RESIGNED',430,420,49.0,-10,C.red);
transition(49.9,-1);

/* =================== SCENE 7 (49.9 – 63.5) DARK: Labour =================== */
scene('S07_labour',49.9,63.5,'dark');
rose(true,960,540,1200,14);
chapter('03 · LABOUR',true,50.1);
const labG=GROUP('lab_grp',960,420,{name:'Labour rosette (null)'});
const labR=IMG('illustrations/rosette_red.svg',0,0,280,350,{parent:labG.id,name:'IMG Labour rosette'}); enter(labR,50.2,'pop',{d:0.5,sfx:'pop'});
const labT=T('LAB',0,-52,{parent:labG.id,font:F.cond,weight:600,size:46,tracking:80,color:C.red,name:'Rosette label'}); enter(labT,50.4,'fade',{d:0.3});
const lab1=T('LABOUR',960,680,{font:F.cond,weight:600,size:72,tracking:100,color:C.paper}); enter(lab1,50.3,'rise',{d:0.5,dy:30});
const lab2=T('faced its own problem',960,760,{font:F.head,italic:true,weight:400,size:46,color:C.silver}); enter(lab2,50.9,'wipe',{d:0.6});
leave(lab1,52.1,'up'); leave(lab2,52.1,'up');
move(labG,52.1,0.7,{y:240,s:62});
// left: working-class leave
const town=IMG('illustrations/industrial_town_light.svg',430,765,760,319,{opacity:45,name:'IMG industrial town'}); enter(town,54.0,'rise',{d:0.8,dy:40,sfx:'swoosh'});
[['fig_worker_light.svg',300,0.55],['fig_worker_light.svg',380,0.6],['fig_woman_light.svg',460,0.55],['fig_man_light.svg',540,0.58]].forEach(([f,x,s],i)=>{
  const L=IMG('illustrations/'+f,x,925-600*s/2,200*s,600*s,{name:'IMG figure '+f}); enter(L,52.45+i*0.1,'rise',{d:0.6,dy:40}); });
const w1=T('WORKING-CLASS VOTERS',430,455,{font:F.label,weight:600,size:40,tracking:200,color:C.paper}); enter(w1,52.5,'wipe',{d:0.6,sfx:'click'});
const w2=T('in former industrial towns',430,510,{font:F.head,italic:true,size:34,color:C.silver}); enter(w2,53.7,'wipe',{d:0.6});
pill('lb_leave','BACKED BREXIT',430,995,55.1,{color:C.red,w:380,size:36});
// right: MPs + young remain
const wm=IMG('illustrations/westminster_light.svg',1490,780,700,300,{opacity:40,name:'IMG Westminster (small)'}); enter(wm,56.6,'rise',{d:0.8,dy:40});
[['fig_suit_light.svg',1340,0.6],['fig_suit_light.svg',1420,0.58],['fig_young_light.svg',1560,0.52],['fig_young_light.svg',1640,0.55]].forEach(([f,x,s],i)=>{
  const L=IMG('illustrations/'+f,x,925-600*s/2,200*s,600*s,{name:'IMG figure '+f}); enter(L,(i<2?56.8:57.8)+(i%2)*0.1,'rise',{d:0.6,dy:40}); });
const m1=T('LABOUR MPs',1490,455,{font:F.label,weight:600,size:40,tracking:200,color:C.paper}); enter(m1,56.75,'wipe',{d:0.5,sfx:'click'});
const m2=T('& younger voters',1490,510,{font:F.head,italic:true,size:34,color:C.silver}); enter(m2,57.8,'wipe',{d:0.5});
pill('lb_remain','WANTED REMAIN',1490,995,59.05,{color:C.blue2,w:380,size:36});
// caught between
const arL=PATH('M0,0 L-170,80 M-170,80 L-150,46 M-170,80 L-132,84',840,300,10,10,{stroke:C.redL,sw:6,name:'SHAPE arrow left'}); enter(arL,60.6,'draw',{d:0.45,sfx:'swoosh'});
const arR=PATH('M0,0 L170,80 M170,80 L150,46 M170,80 L132,84',1080,300,10,10,{stroke:C.blueL,sw:6,name:'SHAPE arrow right'}); enter(arR,60.9,'draw',{d:0.45});
move(labG,60.6,0.5,{r:-7}); move(labG,61.2,0.6,{r:7}); move(labG,61.9,0.6,{r:0});
const cb=T('CAUGHT BETWEEN',960,430,{font:F.cond,weight:600,size:46,tracking:150,color:C.paper}); enter(cb,60.66,'fade',{d:0.4});
const cb2=T('two sides of its own electorate',960,490,{font:F.head,italic:true,size:32,color:C.silver}); enter(cb2,61.4,'wipe',{d:0.8});
transition(63.5,1);

/* =================== SCENE 8 (63.5 – 75.6) LIGHT: the bigger problem =================== */
scene('S08_how',63.5,75.6,'light');
corners(false,50);
chapter('04 · THE DEADLOCK',false,63.7);
const b1=T('THEN CAME',960,430,{font:F.label,weight:600,size:46,tracking:400,color:C.gray}); enter(b1,63.66,'fade',{d:0.4,sfx:'click'});
const b2=T('THE BIGGER PROBLEM',960,540,{font:F.head,weight:700,size:112,color:C.ink}); enter(b2,64.4,'rise',{d:0.6,dy:40,sfx:'swoosh'});
tricoloreRule(960,630,64.8,SC.cam,80);
LAYERS.filter(l=>l.scene==='S08_how'&&l.type==='rect'&&l.h===6).forEach(l=>leave(l,65.5,'fade',{d:0.3}));
leave(b1,65.5,'up'); leave(b2,65.5,'up');
const chk=PATH('M0,22 L18,40 L52,0',560,175,52,40,{stroke:C.blue2,sw:9,name:'SHAPE check mark'}); enter(chk,65.8,'draw',{d:0.4,sfx:'scribble'});
const ag=T('BRITAIN AGREED TO LEAVE',1000,195,{font:F.cond,weight:600,size:60,tracking:60,color:C.blue}); enter(ag,65.85,'wipe',{d:0.6});
const west8=IMG('illustrations/westminster_ink.svg',960,700,1120,480,{name:'IMG Westminster (ink)'}); enter(west8,67.25,'rise',{d:0.8,dy:60});
const pl=T('PARLIAMENT COULDN\'T AGREE ON',960,330,{font:F.label,weight:600,size:44,tracking:250,color:C.gray}); enter(pl,67.4,'wipe',{d:0.7});
const how=T('HOW?',960,440,{font:F.head,weight:700,size:150,color:C.red}); enter(how,68.7,'grow',{d:0.4,s0:140,sfx:'boom'});
[chk,ag,west8,pl,how].forEach(l=>leave(l,69.3,'fade',{d:0.3}));
function qcard(id,x,t,num,lines,icon,isMap){
  const g=GROUP(id,x,600,{name:'Question card '+num+' (null)'});
  key(g,'position',t,[x,700],'out'); key(g,'position',t+0.6,[x,600]);
  const sh=RECT(12,14,480,620,{parent:g.id,fill:C.ink,opacity:0,r:18,name:'Card shadow'}); key(sh,'opacity',t,0,'out'); key(sh,'opacity',t+0.6,18);
  const cd=RECT(0,0,480,620,{parent:g.id,fill:C.white,r:18,opacity:0,name:'Card'}); key(cd,'opacity',t,0,'out'); key(cd,'opacity',t+0.4,100);
  const top=RECT(0,-302,480,16,{parent:g.id,fill:num==='03'?C.red:C.blue2,opacity:0,name:'Card top bar'}); key(top,'opacity',t,0,'out'); key(top,'opacity',t+0.4,100);
  const n=T(num,-200,-250,{parent:g.id,align:'left',font:F.cond,weight:600,size:34,tracking:100,color:C.silver,opacity:0,name:'Card number'}); key(n,'opacity',t+0.1,0,'out'); key(n,'opacity',t+0.5,100);
  if(!isMap){ const disc=ELL(0,-90,190,190,{parent:g.id,fill:C.navy,name:'Icon disc'}); enter(disc,t+0.15,'pop',{d:0.45});
    const ic=IMG(icon,0,-90,110,110,{parent:g.id,name:'ICON '+icon}); enter(ic,t+0.25,'pop',{d:0.45}); }
  const qt=T(lines,0,165,{parent:g.id,font:F.head,weight:700,size:36,lh:1.25,color:C.ink,name:'Question text'}); enter(qt,t+0.3,'wipe',{d:0.6,dir:'l'});
  sfx(t,'paper',0.8); return g;
}
qcard('q1',420,69.6,'01','Maintain close\ntrade ties\nwith Europe?','icons/icon_handshake.svg');
qcard('q2',960,72.1,'02','Restrict\nimmigration?','icons/icon_passport.svg');
const q3=qcard('q3',1500,73.55,'03','How should\nNorthern Ireland\'s\nborder work?',null,true);
const irl=IMG('maps/ireland_republic.svg',0,-95,220,264,{parent:'q3',name:'MAP Republic of Ireland'}); enter(irl,73.8,'fade',{d:0.4});
const nir=IMG('maps/northern_ireland.svg',0,-95,220,264,{parent:'q3',name:'MAP Northern Ireland'}); enter(nir,73.95,'fade',{d:0.4});
const bd=PATH(NI_BORDER,-110,-227,220,264,{parent:'q3',vb:[1000,1200],stroke:C.ink,sw:5,name:'SHAPE NI border line'}); enter(bd,74.8,'draw',{d:0.6,sfx:'scribble'});
const bl=T('THE BORDER',62,-150,{parent:'q3',align:'left',font:F.label,weight:600,size:22,tracking:200,color:C.red,name:'Label border'}); enter(bl,75.0,'fade',{d:0.3});
transition(75.6,-1);

/* =================== SCENE 9 (75.6 – 81.7) DARK: years, leaders, frustration =================== */
scene('S09_years',75.6,81.7,'dark');
rose(true,960,540,1250,12);
chapter('04 · THE DEADLOCK',true,75.75);
const h9=T('YEARS OF DEADLOCK',960,135,{font:F.head,weight:700,size:72,color:C.paper}); enter(h9,75.9,'rise',{d:0.6,dy:30,sfx:'swoosh'});
const tl=PATH('M0,0 L1400,0',260,330,1400,4,{stroke:C.silver,sw:4,opacity:60,name:'SHAPE timeline base'}); enter(tl,76.0,'draw',{d:0.8});
const tlr=PATH('M0,0 L1400,0',260,330,1400,4,{stroke:C.redL,sw:7,name:'SHAPE timeline progress'}); enter(tlr,76.45,'draw',{d:1.4,e:'io'});
['2016','2017','2018','2019','2020'].forEach((y,i)=>{ const x=260+i*350;
  const dot=ELL(x,330,22,22,{fill:C.paper,name:'Timeline dot'}); enter(dot,76.45+i*0.28,'pop',{d:0.3});
  const yt=T(y,x,280,{font:F.cond,weight:500,size:40,tracking:60,color:C.paper,name:'Year '+y}); enter(yt,76.45+i*0.28,'rise',{d:0.4,dy:20,sfx:i%2?null:'tick'}); });
[['portrait_cameron.svg',260,'CAMERON',77.95,true],['portrait_may.svg',490,'MAY',78.3],['portrait_johnson.svg',1370,'JOHNSON',78.7]].forEach(([img,x,n,t,dim])=>{
  const g=GROUP('pm_'+n,x,470,{name:'PM '+n+' (null)'});
  const r=ELL(0,0,150,150,{parent:g.id,fill:'none',stroke:dim?C.silver:C.redL,sw:4,name:'Ring'}); enter(r,t,'pop',{d:0.4});
  const p=IMG('illustrations/'+img,0,0,136,136,{parent:g.id,opacity:dim?45:100,name:'IMG portrait '+n+' (placeholder)'}); enter(p,t,'pop',{d:0.4,sfx:'pop'});
  const nt=T(n,0,108,{parent:g.id,font:F.label,weight:600,size:26,tracking:250,color:dim?C.silver:C.paper,name:'PM name'}); enter(nt,t+0.15,'fade',{d:0.3});
  const st=PATH('M0,0 L0,62',0,-138,4,62,{parent:g.id,stroke:C.silver,sw:3,dash:'3 8',name:'Connector'}); enter(st,t,'fade',{d:0.3});
});
const lc=T('LEADERSHIP CHANGES',930,475,{font:F.label,weight:600,size:34,tracking:300,color:C.silver}); enter(lc,78.6,'wipe',{d:0.6});
[['JUST DECIDE!',330],['WHAT NOW?',650],['ENOUGH!',970],['GET IT DONE',1290],['STOP THE CHAOS',1610]].forEach(([s,x],i)=>{
  const g=GROUP('prot'+i,x,868,{scale:[58,58],name:'Protester '+(i+1)+' (null)'});
  key(g,'position',79.9+i*0.12,[x,1000],'out'); key(g,'position',80.5+i*0.12,[x,868]);
  const im=IMG('illustrations/fig_protester_light.svg',0,0,260,710,{parent:g.id,name:'IMG protester figure'}); enter(im,79.9+i*0.12,'fade',{d:0.3});
  const tx=T(s,0,-300,{parent:g.id,font:F.cond,weight:600,size:s.length>11?28:36,tracking:20,color:C.ink,name:'Protest sign text'}); enter(tx,80.1+i*0.12,'fade',{d:0.3});
});
sfx(79.9,'crowd',0.7);
transition(81.7,1);

/* =================== SCENE 10 (81.7 – end) LIGHT -> DARK: crisis =================== */
scene('S10_crisis',81.7,DUR,'light');
const mapG=GROUP('map_grp',760,560,{anchor:[787,500],scale:[160,160],name:'Europe map (null)'});
key(mapG,'scale',81.7,[175,175],'out'); key(mapG,'scale',84.0,[150,150]);
IMG('maps/europe_context.svg',960,540,1920,1080,{parent:mapG.id,name:'MAP Europe (non-EU)'});
IMG('maps/eu27.svg',960,540,1920,1080,{parent:mapG.id,name:'MAP EU27'});
const ukE=IMG('maps/uk_europe.svg',960,540,1920,1080,{parent:mapG.id,name:'MAP UK (in Europe map)',anchor:[787,500]});
ukE.x=787; ukE.y=500; move(ukE,83.3,0.9,{x:640,y:520,r:-8}); sfx(83.3,'whoosh',0.6);
const card10=RECT(500,868,880,240,{fill:C.paper,opacity:94,r:6,name:'Text backing card'}); enter(card10,81.95,'left',{d:0.5,dx:60});
const cbar=RECT(66,868,10,240,{fill:C.red,name:'Card accent bar'}); enter(cbar,82.0,'fade',{d:0.4});
const c1=T("BRITAIN DIDN'T JUST VOTE",90,820,{align:'left',font:F.label,weight:600,size:44,tracking:250,color:C.gray}); enter(c1,82.1,'wipe',{d:0.6,sfx:'click'});
const c2=T('TO LEAVE EUROPE',90,905,{align:'left',font:F.head,weight:700,size:84,color:C.ink}); enter(c2,83.3,'rise',{d:0.5,dy:30});
// dark finale panel
const fin=RECT(960,540,1920,1080,{fill:C.bgDark,name:'Dark finale panel'}); enter(fin,84.0,'slideU',{d:0.6,sfx:'whoosh'});
const finP=IMG('decor/pattern_fleur_dark.svg',960,540,1920,1080,{name:'Finale pattern'}); enter(finP,84.0,'slideU',{d:0.6});
const finR=IMG('decor/rose_window_dark.svg',620,560,1150,1150,{opacity:22,name:'Decor rose window (finale)'}); enter(finR,84.3,'fade',{d:1}); key(finR,'rotation',84.3,0,'lin'); key(finR,'rotation',DUR,10);
const ukF=IMG('maps/uk_closeup_light.svg',620,570,640,768,{name:'MAP United Kingdom (finale)'}); enter(ukF,84.5,'rise',{d:0.8,dy:60});
const crF=PATH('M0,0 L50,110 L-20,220 L80,350 L10,470 L100,600 L40,760',570,200,120,760,{stroke:C.redL,sw:8,name:'SHAPE crack finale'}); enter(crF,85.15,'draw',{d:0.5,sfx:'crack'});
const e1=T('IT TRIGGERED',1360,330,{font:F.label,weight:600,size:44,tracking:400,color:C.silver}); enter(e1,84.6,'fade',{d:0.4});
const e2=T('A POLITICAL CRISIS',1360,430,{font:F.cond,weight:600,size:100,tracking:40,color:C.redL}); enter(e2,85.15,'rise',{d:0.5,dy:40,sfx:'boom'});
const e3=T('OVER WHAT THE COUNTRY',1360,560,{font:F.label,weight:600,size:44,tracking:300,color:C.paper}); enter(e3,86.2,'wipe',{d:0.6});
const e4=T('wanted to become.',1360,650,{font:F.head,italic:true,weight:700,size:80,color:C.paper}); enter(e4,87.0,'rise',{d:0.6,dy:30});
tricoloreRule(1360,740,87.6,SC.cam,80);
SC=null;

/* =================== GLOBAL OVERLAYS =================== */
add({id:'G_vignette',type:'img',src:A+'decor/vignette.png',x:960,y:540,w:1920,h:1080,in:0,out:DUR,parent:null,name:'Overlay vignette',opacity:60});
add({id:'G_grain',type:'img',src:A+'decor/paper_grain.png',x:960,y:540,w:1920,h:1080,in:0,out:DUR,parent:null,name:'Overlay paper grain',blend:'overlay',opacity:80});

/* transition bands must sit above scene content but below overlays */
const trs=LAYERS.filter(l=>l.id.startsWith('TR_')), rest=LAYERS.filter(l=>!l.id.startsWith('TR_'));
const ov=rest.filter(l=>l.id.startsWith('G_')), body=rest.filter(l=>!l.id.startsWith('G_'));
window.PROJECT={fps:30,width:1920,height:1080,duration:DUR,colors:C,fonts:F,scenes:SCENES,layers:[...body,...trs,...ov],sfx:SFX.sort((a,b)=>a.t-b.t)};
})();
