// ---------- easing + 2-keyframe helpers (every motion = 2 keyframes + an ease) ----------
const E={
  lin:x=>x,
  outExpo:x=>x>=1?1:1-Math.pow(2,-10*x),
  inExpo:x=>x<=0?0:Math.pow(2,10*x-10),
  inOutCubic:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,
  outCubic:x=>1-Math.pow(1-x,3),
  outBack:x=>{const c1=1.9,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)},
  inOutExpo:x=>x<=0?0:x>=1?1:x<.5?Math.pow(2,20*x-10)/2:(2-Math.pow(2,-20*x+10))/2,
};
function k(t,t0,t1,v0,v1,e='outExpo'){if(t<=t0)return v0;if(t>=t1)return v1;return v0+(v1-v0)*E[e]((t-t0)/(t1-t0));}
const $=id=>document.getElementById(id);
function st(el,{o=1,x=0,y=0,s=1,sx=null,sy=null,r=0,b=0,vis=true}={}){
  if(!vis||o<=0.001){el.style.display='none';return}
  el.style.display='';el.style.opacity=o;
  el.style.transform=`translate(${x}px,${y}px) scale(${sx??s},${sy??s}) rotate(${r}deg)`;
  el.style.filter=b>0.05?`blur(${b}px)`:'';
}
const W=1080,H=1920,FPS=30,TOTAL=59.7;
const CUTS=[0,1.267,6.2,11.9,15.167,20.067,21.867,24.9,30.133,35.7,38.6,40.633,43.2,45.6,47.4,54.233];
const BASE=[1,1.0,1.12,1.0,1.1,1.0,1.12,1.14,1.12,1.0,1,1.0,1.1,1.0,1.0,1.0];
// full-screen graphic windows (footage hidden)
const FULL=[[0,1.30],[10.28,11.9],[16.22,20.067],[25.8,27.86],[38.6,40.633],[47.36,49.98],[58.55,99]];
const inFull=t=>FULL.some(([a,b])=>t>=a&&t<b);
// footage "card" windows: [in, out, scale, yOffset]
const CARD=[[4.25,6.2,.60,-130],[32.42,35.7,.55,30],[40.633,43.2,.56,36],[56.85,58.6,.58,-82]];

// ---------- build static DOM ----------
// wordmark letters
(()=>{const wm=$('wm');'MediaKey'.split('').forEach((c,i)=>{const s=document.createElement('span');s.textContent=c;s.style.display='inline-block';if(i>=5){s.style.color='#FF6A1F';s.className='tglow'}wm.appendChild(s)});})();
// bars
const BARS=[.22,.34,.46,.62,.8,1];
BARS.forEach((h,i)=>{const d=document.createElement('div');d.className='bar glow';d.style.left=(i*96+10)+'px';d.style.width='70px';d.style.height=(h*230)+'px';d.style.bottom='0';$('chart').insertBefore(d,$('arrow'))});
// bubble dots
document.querySelectorAll('#bDots i').forEach(i=>{i.style.cssText='width:16px;height:16px;border-radius:50%;background:#8c847c;display:block'});
// BEST rows
(()=>{const b=$('best');for(let i=0;i<9;i++){const d=document.createElement('div');d.className='word';d.style.cssText=`top:${-40+i*230}px;font-weight:900;font-size:250px;letter-spacing:-8px;color:transparent;-webkit-text-stroke:2px rgba(255,106,31,.28);width:3000px;left:-960px`;d.textContent='BEST BEST BEST BEST BEST';d.dataset.row=i;b.appendChild(d)}
 const mk=(id,css,txt)=>{const d=document.createElement('div');d.id=id;d.className='word';d.style.cssText=css;d.innerHTML=txt;b.appendChild(d)};
 mk('b1','top:650px;font-weight:900;font-size:180px;letter-spacing:-7px','THE BEST');
 mk('b2','top:850px;font-family:Caladea;font-style:italic;font-size:110px;color:#FFB240','of the');
 mk('b3','top:960px;font-weight:900;font-size:300px;letter-spacing:-12px;color:#FF6A1F','BEST.');$('b3').classList.add('tglow');})();
// pills
const PILLS=[['01','Task',21.26,22.04],['02','Experience',22.04,24.36],['03','Skills',24.36,30]];
PILLS.forEach(([n,l])=>{const d=document.createElement('div');d.className='pill';d.style.cssText+='position:relative;padding:22px 34px;gap:16px;border-radius:26px;border:2px solid rgba(255,255,255,.14);background:rgba(20,15,12,.78)';d.innerHTML=`<span class="mono" style="font-size:22px;opacity:.7">${n}</span><span style="font-size:44px;font-weight:800;letter-spacing:-1px">${l}</span>`;$('pills').appendChild(d)});
// avatars
const AV=['#3a302a','#4a3a30','#2f2925','#55433a','#3d332d','YOU'];
AV.forEach((c,i)=>{const d=document.createElement('div');const you=c==='YOU';d.style.cssText=`width:130px;height:130px;border-radius:50%;margin-left:${i?-26:0}px;border:5px solid ${you?'#FF6A1F':'#0b0908'};background:${you?'linear-gradient(135deg,#FFB240,#FF6A1F)':`linear-gradient(160deg,${c},#141110)`};display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;${you?'box-shadow:0 0 30px #FF6A1F,0 0 70px rgba(255,106,31,.5)':''}`;
 d.innerHTML=you?'<span style="font-weight:900;font-size:40px;color:#120A05;letter-spacing:-1px">YOU</span>':'<svg width="90" height="90" viewBox="0 0 24 24" style="margin-top:24px"><circle cx="12" cy="8" r="4.2" fill="#8c847c"/><path d="M3 24c0-5 4-8.5 9-8.5s9 3.5 9 8.5z" fill="#8c847c"/></svg>';$('avs').appendChild(d)});
// tags
const TAGS=[['t01','01','EDIT','REELS',30.2,35.7],['t02','02','TIGHT','DEADLINES',37.24,38.6],['t03','03','MULTIPLE','STYLES',38.6,40.633],['t04','04','MULTIPLE','PROJECTS',41.0,43.2],['t05','05','SOFTWARE','SKILLS',43.5,46.3],['t06','06','DESIGN','+ STORY',47.36,49.98]];
TAGS.forEach(([id,n,a,b])=>{const d=document.createElement('div');d.id=id;d.className='tag';d.innerHTML=`<div class="n tglow">${n}</div><div class="l"><div class="k">REQUIREMENT</div><div><span>${a}</span></div><div><span>${b}</span></div></div>`;$('tags').appendChild(d)});
// styles variants
const STV=[
 'font-weight:900;font-size:210px;letter-spacing:-9px;color:#F6EEE3',
 'font-family:Caladea;font-style:italic;font-weight:700;font-size:240px;color:#FF6A1F;text-shadow:0 0 30px rgba(255,106,31,.7)',
 'font-family:JetBrains Mono;font-weight:800;font-size:170px;color:#FFB240;text-transform:uppercase',
 'font-weight:900;font-size:210px;letter-spacing:-8px;color:transparent;-webkit-text-stroke:3px #F6EEE3',
 'font-family:Liberation Serif;font-weight:700;font-size:170px;letter-spacing:22px;text-transform:uppercase;color:#F6EEE3',
 'font-weight:200;font-size:230px;letter-spacing:-6px;color:#F6EEE3',
 'font-weight:900;font-size:190px;letter-spacing:-7px;color:#120A05;background:#FF6A1F;padding:0 40px;border-radius:30px;box-shadow:0 0 60px rgba(255,106,31,.7)',
 'font-family:Caladea;font-style:italic;font-size:240px;color:#F6EEE3;text-decoration:underline;text-decoration-color:#FF6A1F;text-decoration-thickness:10px;text-underline-offset:18px',
 'font-weight:900;font-size:210px;letter-spacing:-9px;color:#FF6A1F;text-shadow:0 0 30px rgba(255,106,31,.8)'];
STV.forEach(css=>{const w=document.createElement('div');w.style.cssText='position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center';const d=document.createElement('span');d.style.cssText=css;d.textContent='styles';w.appendChild(d);$('stWord').appendChild(w)});
['stGhostA','stGhostB'].forEach((id,j)=>{const g=document.createElement('div');g.id=id;g.className='word';g.style.cssText=`top:${j?1230:420}px;font-weight:900;font-size:150px;letter-spacing:-6px;color:transparent;-webkit-text-stroke:2px rgba(255,106,31,.35)`;g.textContent='styles';$('styles').appendChild(g)});
// project cards
const PC=[[-300,-14,'#2a1709','PROJECT_02'],[300,14,'#1a1714','PROJECT_03'],[-140,-5,'#1f120a','PROJECT_04'],[140,5,'#14110f','PROJECT_05']];
PC.forEach(([x,r,c,l])=>{const d=document.createElement('div');d.className='card';d.style.cssText+=`width:605px;height:1075px;left:${540-302}px;top:300px;background:linear-gradient(170deg,${c},#0b0908 70%);border:2px solid rgba(255,140,60,.35);box-shadow:0 30px 80px rgba(0,0,0,.6)`;
 let bars='';for(let i=0;i<5;i++)bars+=`<div style="position:absolute;left:${40+(i%2)*60}px;top:${830+i*36}px;width:${220+((i*137)%260)}px;height:22px;border-radius:11px;background:${i%2?'#FFB240':'#FF6A1F'};opacity:.75"></div>`;
 d.innerHTML=`<div class="mono" style="position:absolute;left:40px;top:40px;font-size:26px;color:#FFB240;letter-spacing:4px">${l}</div><div style="position:absolute;left:40px;top:110px;right:40px;height:640px;border-radius:26px;background:linear-gradient(135deg,rgba(255,106,31,.25),rgba(255,255,255,.03))"></div>${bars}`;
 d.dataset.x=x;d.dataset.r=r;$('projCards').appendChild(d)});
// icons
[['Ae',44.62],['Pr',45.62],['Ps',45.85]].forEach(([l])=>{const d=document.createElement('div');d.style.cssText='width:180px;height:180px;border-radius:44px;background:linear-gradient(160deg,#1d130c,#0b0807);border:3px solid #FF6A1F;box-shadow:0 0 30px rgba(255,106,31,.6),inset 0 0 30px rgba(255,106,31,.2);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:84px;letter-spacing:-3px';d.textContent=l;$('icons').appendChild(d)});
// grid lines (title + design)
(()=>{const g=$('grid');for(let i=1;i<6;i++){const d=document.createElement('div');d.className='gridl';d.style.cssText+=`left:${i*180}px;top:0;width:2px;height:1920px;transform-origin:50% 0`;d.dataset.v=1;d.dataset.i=i;g.appendChild(d)}for(let i=1;i<10;i++){const d=document.createElement('div');d.className='gridl';d.style.cssText+=`top:${i*192}px;left:0;height:2px;width:1080px;transform-origin:0 50%`;d.dataset.i=i;g.appendChild(d)}})();
// design box handles
(()=>{const b=$('dBox');[[0,0],[50,0],[100,0],[0,100],[50,100],[100,100],[0,50],[100,50]].forEach(([x,y])=>{const h=document.createElement('div');h.style.cssText=`position:absolute;left:calc(${x}% - 9px);top:calc(${y}% - 9px);width:18px;height:18px;background:#F6EEE3;border:2px solid #FF6A1F`;b.appendChild(h)})})();
// end card sparkles for amazing
(()=>{const a=$('amaze');[[170,830,70],[900,860,90],[820,1120,56],[230,1110,48]].forEach(([x,y,s],i)=>{const d=document.createElementNS('http://www.w3.org/2000/svg','svg');d.setAttribute('viewBox','0 0 24 24');d.setAttribute('width',s);d.setAttribute('height',s);d.classList.add('abs','glow');d.style.left=x+'px';d.style.top=y+'px';d.innerHTML='<path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z" fill="'+(i%2?'#FFB240':'#F6EEE3')+'"/>';d.dataset.i=i;a.appendChild(d)})})();
// captions dom
const capEl=$('caps');
// grain
const GR=[];(()=>{for(let n=0;n<6;n++){const c=document.createElement('canvas');c.width=540;c.height=960;const x=c.getContext('2d');const im=x.createImageData(540,960);let s=1234+n*999;for(let i=0;i<im.data.length;i+=4){s=(s*16807)%2147483647;const v=s%256;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}x.putImageData(im,0,0);GR.push(c.toDataURL())}})();

// ---------- per-frame render ----------
function cardP(t){for(const [a,b,s,y] of CARD){if(t>=a&&t<b){return {p:k(t,a,a+0.38,0,1,'outExpo'),s,y,a,b}}}return null}
function tagRender(id,t,a,b){const el=$(id);if(t<a||t>=b){el.style.display='none';return}
  el.style.display='flex';const n=el.querySelector('.n');st(n,{y:k(t,a,a+.4,80,0),o:k(t,a,a+.2,0,1,'lin'),b:k(t,a,a+.3,10,0)});
  const sp=el.querySelectorAll('.l div span');sp.forEach((s,i)=>{s.style.transform=`translateY(${k(t,a+.06+i*.06,a+.46+i*.06,70,0)}px)`});
  st(el.querySelector('.k'),{o:k(t,a+.15,a+.4,0,1,'lin')});
  el.style.transform=`scale(${k(t,b-.12,b,1,.96,'inExpo')})`;el.style.opacity=k(t,b-.12,b,1,0,'lin')}

window.renderAt=function(t){
  const full=inFull(t);
  // ----- background -----
  st($('bgGlow'),{o:full||cardP(t)?k(Math.sin(t*2.2),-1,1,.55,.9,'lin'):0,s:1+0.08*Math.sin(t*1.3)});
  // ----- footage -----
  let seg=0;for(let i=0;i<CUTS.length;i++)if(t>=CUTS[i])seg=i;
  const sStart=CUTS[seg],sEnd=CUTS[seg+1]??59.7;
  let s=BASE[seg]*k(t,sStart,sEnd,1,1.035,'lin');
  // re-entry punch after a full-screen graphic
  for(const [a,b] of FULL){if(t>=b&&t<b+.35)s*=k(t,b,b+.35,1.09,1)}
  // hook zoom-through
  if(t<1.7)s*=k(t,1.2,1.62,1.3,1);
  // word punches
  if(t>=13.96&&t<15.167)s*=k(t,13.96,14.1,1,1.14);
  if(t>=51.46&&t<53.98)s*=k(t,51.46,51.6,1,1.12);
  if(t>=56.06&&t<56.85)s*=k(t,56.06,56.2,1,1.1);
  let fx=0,fy=0,fr=0,shadow='none',blur=t<1.62?k(t,1.2,1.62,14,0):0;
  const c=cardP(t);
  if(c){s=s+(c.s-s)*c.p;fy=c.y*c.p;fr=56*c.p/s;shadow=`0 0 0 ${3/s}px rgba(255,140,60,${.9*c.p}), 0 0 ${60/s}px rgba(255,106,31,${.5*c.p})`}
  if(t>=58.3&&t<58.55){/* end: card flies out */const q=k(t,58.3,58.55,0,1,'inExpo');s*=1-q*.4;blur=q*12}
  const fw=$('footWrap');
  if(full&&!(t<1.62&&t>=1.2)){fw.style.display='none'}else{fw.style.display='';fw.style.opacity=t<1.27?k(t,1.2,1.3,0,1,'lin'):(t>=58.3?k(t,58.3,58.55,1,0,'lin'):1);
    fw.style.transform=`translate(${fx}px,${fy}px) scale(${s}) rotate(${fr?0:0}deg)`;fw.style.borderRadius=fr+'px';fw.style.boxShadow=shadow;fw.style.filter=blur>.05?`blur(${blur}px)`:''}
  // phone bezel (T12)
  const bz=$('bezel');if(t>=32.42&&t<35.7){const cc=cardP(t);const sc=s;const w=W*sc,h=H*sc;bz.style.display='';bz.style.left=(540-w/2-14)+'px';bz.style.top=(600-600*sc+cc.y-14)+'px';bz.style.width=(w+28)+'px';bz.style.height=(h+28)+'px';bz.style.opacity=cc.p;bz.style.borderRadius=(56+14)+'px';
    const il=$('island');il.style.left=((w+28)/2-75-14)+'px';il.style.top='10px'}else bz.style.display='none';
  // project cards behind (T15)
  [...$('projCards').children].forEach((d,i)=>{if(t>=40.633&&t<43.2){const a=41.32+(i>1?0:0)+(i%2)*.04+(i>1?.1:0);const p=k(t,a,a+.5,0,1,'outBack');const pulse=t>=42.44?k(t,42.44,42.7,1.04,1):1;
      d.style.display='';d.style.opacity=k(t,a,a+.12,0,1,'lin');d.style.transform=`translate(${d.dataset.x*p}px,${(i>1?20:50)*p}px) rotate(${d.dataset.r*p}deg) scale(${(i>1?.97:.93)*pulse})`}else d.style.display='none'});
  // ----- HOOK -----
  const hk=$('hook');if(t<1.45){hk.style.display='';hk.style.opacity=k(t,1.22,1.45,1,0,'lin');hk.style.transform=`scale(${k(t,1.22,1.45,1,1.35,'inExpo')})`;
    const C=2*Math.PI*330;$('ringC').setAttribute('stroke-dasharray',C);$('ringC').setAttribute('stroke-dashoffset',k(t,0,.85,C,0));
    $('orb').setAttribute('transform',`rotate(${k(t,0,1.45,-40,80,'lin')} 540 900)`);$('orb').style.opacity=k(t,.3,.5,0,1,'lin');
    [...$('wm').children].forEach((sp,i)=>{const a=.08+i*.035;st(sp,{y:k(t,a,a+.45,90,0),o:k(t,a,a+.15,0,1,'lin'),b:k(t,a,a+.35,12,0)})});
    st($('wmSub'),{o:k(t,.5,.75,0,1,'lin'),y:k(t,.5,.9,20,0)});
  }else hk.style.display='none';
  // ----- T1 pill -----
  {const p=$('p1');const w=520;if(t>=1.64&&t<4.3){st(p,{x:540-w/2,y:k(t,1.64,2.05,90,175,'outBack'),o:Math.min(k(t,1.64,1.8,0,1,'lin'),k(t,4.1,4.3,1,0,'lin')),s:k(t,1.64,2.05,.85,1)});p.style.width=w+'px';p.style.justifyContent='center'}else p.style.display='none'}
  // ----- T2 chart -----
  {const ch=$('chart');if(t>=4.32&&t<6.2){ch.style.display='';ch.style.opacity=1;
    [...ch.querySelectorAll('.bar')].forEach((b,i)=>{const a=4.38+i*.06;b.style.transform=`scaleY(${k(t,a,a+.5,0,1)})`;b.style.opacity=k(t,a,a+.1,0,1,'lin')});
    const L=700;const ap=$('arrowP');ap.setAttribute('stroke-dasharray',L);ap.setAttribute('stroke-dashoffset',k(t,4.7,5.3,L,0,'inOutCubic'));$('arrowH').style.opacity=k(t,5.2,5.3,0,1,'lin')}else ch.style.display='none'}
  // ----- T3 search -----
  {const se=$('search');if(t>=6.92&&t<9.8){const w=k(t,6.92,7.35,124,860);se.style.display='';se.style.width=w+'px';se.style.left=(540-w/2)+'px';
    se.style.opacity=Math.min(k(t,6.92,7.0,0,1,'lin'),k(t,9.55,9.8,1,0,'lin'));se.style.transform=`scale(${k(t,9.55,9.8,1,.9,'inExpo')})`;
    se.style.boxShadow=`0 0 40px rgba(255,106,31,.55)`;$('searchBorder').style.transform=`rotate(${k(t,6.92,9.8,0,300,'lin')}deg)`;
    const txt='full-time editors';const n=Math.floor(k(t,7.56,8.9,0,txt.length,'lin'));const caret=(Math.floor(t*3.3)%2===0)?'<span style="color:#FF6A1F">|</span>':'<span style="opacity:0">|</span>';
    $('sText').innerHTML=n===0&&t<7.56?`<span style="color:#6d655e">Search talent…</span>`:`${txt.slice(0,n)}${caret}`}else se.style.display='none'}
  // ----- T4 BEST -----
  {const b=$('best');if(t>=10.28&&t<11.9){b.style.display='';b.style.transform=`scale(${k(t,10.28,11.9,1,1.07,'lin')})`;
    [...b.children].forEach(d=>{if(d.dataset.row!==undefined){const r=+d.dataset.row;d.style.transform=`translateX(${k(t,10.28,11.9,0,(r%2?1:-1)*220,'lin')}px)`;d.style.opacity=k(t,10.28,10.5,0,1,'lin')}});
    st($('b1'),{s:k(t,10.3,10.6,1.35,1),o:k(t,10.3,10.4,0,1,'lin'),b:k(t,10.3,10.55,16,0)});
    st($('b2'),{y:k(t,10.94,11.25,40,0),o:k(t,10.94,11.05,0,1,'lin'),vis:t>=10.94});
    st($('b3'),{s:k(t,11.42,11.72,1.7,1),o:k(t,11.42,11.5,0,1,'lin'),b:k(t,11.42,11.65,20,0),vis:t>=11.42});
  }else b.style.display='none'}
  // ----- T5 bubble -----
  {const bb=$('bubble');if(t>=14.0&&t<15.167){st(bb,{s:k(t,14.0,14.35,.4,1,'outBack'),o:k(t,14.0,14.1,0,1,'lin')});const typing=t<14.62;$('bDots').style.display=typing?'flex':'none';$('bText').style.display=typing?'none':'block';
    [...$('bDots').children].forEach((d,i)=>d.style.opacity=.35+.65*Math.max(0,Math.sin((t*9)-i*1.1)))}else bb.style.display='none'}
  // ----- T7 money -----
  {const m=$('money');if(t>=16.22&&t<20.067){m.style.display='';const a=16.22;m.style.opacity=k(t,a,a+.12,0,1,'lin');m.style.transform=`scale(${k(t,a,a+.4,.92,1)})`;
    let v=t<17.12?k(t,16.44,17.12,0,500,'outCubic'):k(t,18.74,19.36,500,2000,'outExpo');if(t>=17.12&&t<18.74)v=500;
    v=Math.round(v/ (v<500?10:50))*(v<500?10:50);const pulse=k(t,17.12,17.45,1.12,1)*k(t,19.36,19.7,t>=19.36?1.1:1,1);
    $('mNum').innerHTML=`<span style="color:#FF6A1F" class="tglow">$</span>${v.toLocaleString('en-US')}`;st($('mNum'),{s:pulse});
    st($('mLabel'),{o:k(t,a+.05,a+.3,0,1,'lin'),y:k(t,a+.05,a+.4,20,0)});st($('mPer'),{o:k(t,17.2,17.5,0,1,'lin'),y:k(t,17.2,17.6,20,0)});
    const X=v2=>160+760*v2/2500;const v1=500;const vx=t<17.12?k(t,16.44,17.12,0,500,'outCubic'):Math.max(500,v);
    const showK=k(t,16.6,16.8,0,1,'lin');$('track').style.opacity=showK;
    $('fill').style.left=X(t<17.12?0:v1)+'px';$('fill').style.width=Math.max(0,X(vx)-X(t<17.12?0:v1))+'px';$('fill').style.opacity=showK;
    st($('k1'),{x:X(t<17.12?0:v1)-28,o:showK,s:t<17.12?1:k(t,17.12,17.4,1.4,1)});st($('k2'),{x:X(vx)-28,o:k(t,17.12,17.2,0,1,'lin'),s:t>=19.36?k(t,19.36,19.6,1.4,1):1});
    st($('l1'),{x:X(500)-50,o:k(t,17.15,17.4,0,1,'lin'),y:k(t,17.15,17.5,20,0)});st($('l2'),{x:X(2000)-62,o:k(t,19.3,19.55,0,1,'lin'),y:k(t,19.3,19.6,20,0)});
  }else m.style.display='none'}
  // ----- T8 pills -----
  {const ps=$('pills');if(t>=20.15&&t<24.9){ps.style.display='flex';ps.style.opacity=k(t,24.72,24.9,1,0,'lin');
    [...ps.children].forEach((d,i)=>{const a=20.2+i*.08;d.style.transform=`translateY(${k(t,a,a+.45,-70,0)}px)`;d.style.opacity=k(t,a,a+.12,0,1,'lin');
      const [,, s0,s1]=PILLS[i];const on=t>=s0&&t<s1;const p=on?k(t,s0,s0+.25,0,1):0;
      d.style.background=on?`linear-gradient(135deg,rgba(255,178,64,${p}),rgba(255,106,31,${p}))`:'rgba(20,15,12,.78)';d.style.color=on&&p>.5?'#120A05':'#F6EEE3';
      d.style.boxShadow=on?`0 0 ${36*p}px rgba(255,106,31,.8)`:'none';d.style.borderColor=on?'#FFB240':'rgba(255,255,255,.14)';d.style.transform+=` scale(${on?k(t,s0,s0+.3,1.12,1):1})`})}else ps.style.display='none'}
  // ----- T9 title -----
  {const ti=$('title');if(t>=25.8&&t<27.86){ti.style.display='';const a=25.8;
    st($('tTag'),{o:k(t,a,a+.2,0,1,'lin'),y:k(t,a,a+.4,20,0)});
    st($('tKey'),{x:k(t,a,a+.45,-260,0),o:k(t,a,a+.1,0,1,'lin'),b:k(t,a,a+.35,24,0)});
    $('tResp').firstChild.style.transform=`translateY(${k(t,26.08,26.5,150,0)}px)`;
    st($('tQual'),{x:k(t,27.36,27.75,300,0),o:k(t,27.36,27.45,0,1,'lin'),b:k(t,27.36,27.6,14,0),vis:t>=27.36});
  }else ti.style.display='none'}
  // grid (title + design + money)
  {const g=$('grid');const win=[[25.8,27.86],[47.36,49.98],[16.22,20.067]].find(([a,b])=>t>=a&&t<b);
    if(win){g.style.display='';[...g.children].forEach(d=>{const a=win[0]+(+d.dataset.i)*.03;const p=k(t,a,a+.6,0,1);d.style.transform=d.dataset.v?`scaleY(${p})`:`scaleX(${p})`})}else g.style.display='none'}
  // ----- T10 avatars -----
  {const av=$('avs');if(t>=28.45&&t<30.133){av.style.display='flex';[...av.children].forEach((d,i)=>{const you=i===5;const a=you?29.4:28.5+i*.06;
      d.style.transform=`scale(${k(t,a,a+.4,0,1,'outBack')})`;d.style.opacity=t>=a?1:0;d.style.display=(you&&t<29.4)?'none':'flex'})}else av.style.display='none'}
  // ----- tags -----
  TAGS.forEach(([id,,,,a,b])=>tagRender(id,t,a,b));
  // ----- T12 timecode -----
  {const tc=$('tc');if(t>=32.48&&t<35.7){tc.style.display='';let sec=t<33.38?k(t,32.6,33.38,0,10,'outCubic'):k(t,34.7,35.1,10,120,'outExpo');sec=Math.round(sec);
    $('tcNum').innerHTML=`${Math.floor(sec/60)}<span style="color:#FF6A1F">:</span>${String(sec%60).padStart(2,'0')}`;
    st($('tcNum'),{o:k(t,32.48,32.65,0,1,'lin'),y:k(t,32.48,32.85,40,0),s:t>=35.1?k(t,35.1,35.35,1.12,1):(t>=33.38?k(t,33.38,33.6,1.1,1):1)});st($('tcLab'),{o:k(t,32.6,32.85,0,1,'lin')});
    const c=cardP(t);const sc=0.55;const w=W*sc*1.0;const left=540-w/2+30,top=600-600*sc+(c?c.y:0)+H*sc-60;const pr=$('prog');pr.style.left=left+'px';pr.style.top=top+'px';pr.style.width=((w-60)*sec/120)+'px';pr.style.opacity=c?c.p:0;
  }else tc.style.display='none'}
  // ----- T13 timer -----
  {const tm=$('timer');if(t>=37.24&&t<38.6){st(tm,{s:k(t,37.24,37.6,.3,1,'outBack'),o:k(t,37.24,37.32,0,1,'lin')});const C=2*Math.PI*92;const p=k(t,37.3,38.6,1,0.06,'lin');$('tmC').setAttribute('stroke-dasharray',C);$('tmC').setAttribute('stroke-dashoffset',C*(1-p));
    $('tmN').textContent=Math.ceil(k(t,37.3,38.6,10,1,'lin'))}else tm.style.display='none'}
  // ----- T14 styles -----
  {const sy=$('styles');if(t>=38.6&&t<40.633){sy.style.display='';const idx=Math.min(STV.length-1,Math.floor((t-38.6)/0.21));
    [...$('stWord').children].forEach((d,i)=>{d.style.display=i===idx?'':'none'});const a=38.6+idx*.21;st($('stWord'),{s:k(t,a,a+.18,1.08,1)});
    st($('stGhostA'),{x:k(t,38.6,40.633,-120,120,'lin'),o:k(t,38.6,38.9,0,1,'lin')});st($('stGhostB'),{x:k(t,38.6,40.633,120,-120,'lin'),o:k(t,38.6,38.9,0,1,'lin')});st($('stTop'),{o:k(t,38.6,38.8,0,1,'lin'),y:k(t,38.6,39,20,0)});st($('stBot'),{o:k(t,39.54,39.8,0,1,'lin'),y:k(t,39.54,39.9,20,0)})}else sy.style.display='none'}
  // ----- T16 icons -----
  {const ic=$('icons');if(t>=44.62&&t<46.45){ic.style.display='flex';const T=[44.62,45.62,45.85];[...ic.children].forEach((d,i)=>{const a=T[i];d.style.opacity=t>=a?k(t,46.25,46.45,1,0,'lin'):0;d.style.transform=`translateY(${k(t,a,a+.4,80,0)}px) scale(${k(t,a,a+.45,.3,1,'outBack')*k(t,46.25,46.45,1,.6,'inExpo')}) rotate(${k(t,a,a+.45,(i-1)*14,0)}deg)`})}else ic.style.display='none'}
  // ----- T17 design -----
  {const d=$('design');if(t>=47.36&&t<49.98){d.style.display='';const a=47.36;
    st($('dGraphic'),{y:k(t,a,a+.4,60,0),o:k(t,a,a+.12,0,1,'lin'),b:k(t,a,a+.3,14,0)});
    st($('dDesign'),{y:k(t,47.64,48.04,60,0),o:k(t,47.64,47.75,0,1,'lin'),b:k(t,47.64,47.9,14,0),vis:t>=47.64});
    const bx=$('dBox');const bw=k(t,47.95,48.25,0,820,'outExpo');bx.style.display=t>=47.95?'':'none';bx.style.left=(540-410)+'px';bx.style.top='880px';bx.style.width=bw+'px';bx.style.height='190px';
    st($('cursor'),{x:k(t,47.4,47.95,980,950,'outCubic'),y:k(t,47.4,47.95,1650,1060,'outCubic'),s:t>=47.95?k(t,47.95,48.15,.8,1):1,o:k(t,47.4,47.5,0,1,'lin')*k(t,49.6,49.8,1,0,'lin')});
    st($('dAmp'),{s:k(t,48.22,48.5,.4,1,'outBack'),o:k(t,48.22,48.3,0,1,'lin'),vis:t>=48.22});
    st($('dStory'),{y:k(t,48.88,49.3,70,0),o:k(t,48.88,49.0,0,1,'lin'),b:k(t,48.88,49.15,16,0),vis:t>=48.88});
  }else d.style.display='none'}
  // ----- T19 amazing -----
  {const am=$('amaze');if(t>=56.06&&t<56.9){am.style.display='';st($('amW'),{s:k(t,56.06,56.35,1.5,1),o:k(t,56.06,56.14,0,1,'lin'),b:k(t,56.06,56.3,18,0)});
    [...am.querySelectorAll('svg')].forEach(sv=>{const i=+sv.dataset.i;const a=56.15+i*.06;sv.style.opacity=t>=a?1:0;sv.style.transform=`scale(${k(t,a,a+.35,0,1,'outBack')}) rotate(${k(t,a,a+.8,-90,0)}deg)`})}else am.style.display='none'}
  // ----- END card (reuses hook wordmark + ring) -----
  if(t>=58.55){hk.style.display='';hk.style.opacity=1;hk.style.transform=`scale(${k(t,58.55,59.7,1.08,1,'outCubic')})`;const a=58.55;const C=2*Math.PI*330;$('ringC').setAttribute('stroke-dasharray',C);$('ringC').setAttribute('stroke-dashoffset',k(t,a,a+.8,C,0));
    $('orb').setAttribute('transform',`rotate(${k(t,a,59.7,80,160,'lin')} 540 900)`);$('orb').style.opacity=k(t,a+.3,a+.5,0,1,'lin');
    [...$('wm').children].forEach((sp,i)=>{const b=a+.05+i*.03;st(sp,{y:k(t,b,b+.4,90,0),o:k(t,b,b+.12,0,1,'lin'),b:k(t,b,b+.3,12,0)})});st($('wmSub'),{o:0});
    const e=$('eHire');e.style.display='flex';st(e,{x:540-268,y:k(t,a+.35,a+.75,60,0),o:k(t,a+.35,a+.45,0,1,'lin'),s:k(t,a+.35,a+.75,.8,1,'outBack')});
  }else $('eHire').style.display='none';
  // ----- captions -----
  const hideCap=full||(t>=32.48&&t<35.7)||(t>=56.06&&t<56.9);
  const ch=CAPS.find(c=>t>=c.s-0.03&&t<c.e);
  if(!ch||hideCap){capEl.style.display='none'}else{
    capEl.style.display='';const cy=cardP(t)?1655:1420;capEl.style.top=cy+'px';
    if(capEl.dataset.k!=ch.s){capEl.dataset.k=ch.s;capEl.innerHTML=ch.w.map(([w,,c])=>`<span class="${c||''}">${w}</span>`).join('')}
    [...capEl.children].forEach((sp,i)=>{const ws=ch.w[i][1]-0.03;const p=k(t,ws,ws+.22,0,1);sp.style.opacity=t>=ws?Math.min(1,p*2.5):0;sp.style.transform=`translateY(${(1-p)*28}px) scale(${.82+.18*p})`;sp.style.filter=p<.95?`blur(${(1-p)*8}px)`:''})}
  // light hits on transitions
  {let f=0;for(const a of [1.27,6.2,10.28,11.9,16.22,17.12,19.36,20.067,25.8,27.86,32.48,38.6,40.633,47.36,49.98,56.06,58.55]){if(t>=a&&t<a+.3)f=Math.max(f,k(t,a,a+.3,.55,0,'outCubic'))}const lf=$('flash');lf.style.display=f>0?'':'none';lf.style.opacity=f}
  // grain
  $('grain').style.backgroundImage=`url(${GR[Math.floor(t*FPS)%6]})`;
};
window.setFrame=async function(f){const t=f/FPS;const img=$('foot');const n=Math.min(1754,Math.max(1,Math.floor(t*FPS+1e-6)+1));const src='ff/'+String(n).padStart(5,'0')+'.jpg';if(img.dataset.src!==src){img.src=src;img.dataset.src=src;await img.decode().catch(()=>{})}renderAt(t)};
