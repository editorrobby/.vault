import fs from 'fs';
const C={ink:'#0B1430',navy:'#13224A',navy2:'#1B2D5E',blue:'#1F3F8F',blue2:'#2E5BBA',red:'#D7263D',paper:'#ECEEF2',paper2:'#DDE2EA',gray:'#8A93A6',silver:'#B9C3D3',mist:'#C9D1DE',white:'#F7F8FA'};
const svg=(w,h,b)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${b}</svg>\n`;
const W=(p,s)=>fs.writeFileSync(p,s);

/* ---------- FIGURES (tall thin silhouettes) ---------- */
function figure(kind, col, det){
  let b='';
  const legs = kind==='woman'
    ? `<path d="M92,330 L88,580 M108,330 L114,580" stroke="${col}" stroke-width="9" stroke-linecap="round" fill="none"/>`
    : `<path d="M91,246 L87,420 L84,580 M109,246 L113,420 L117,580" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  b+=`<ellipse cx="100" cy="591" rx="50" ry="5" fill="${col}" opacity="0.18"/>`;
  b+=legs+`<ellipse cx="80" cy="584" rx="14" ry="5" fill="${col}"/><ellipse cx="121" cy="584" rx="14" ry="5" fill="${col}"/>`;
  const armsDown=`<path d="M73,104 L62,180 L66,250 M127,104 L138,180 L134,250" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const armsUp=`<path d="M73,104 L88,40 L96,-4 M127,104 L112,40 L104,-4" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  b+= kind==='protester'?armsUp:armsDown;
  if(kind==='woman') b+=`<path d="M74,98 Q100,90 126,98 L121,200 L142,332 L58,332 L79,200 Z" fill="${col}"/>`;
  else if(kind==='worker') b+=`<path d="M66,98 Q100,88 134,98 L126,250 L74,250 Z" fill="${col}"/>`;
  else b+=`<path d="M70,98 Q100,90 130,98 L124,250 L76,250 Z" fill="${col}"/>`;
  b+=`<rect x="95" y="76" width="10" height="18" fill="${col}"/><circle cx="100" cy="62" r="17" fill="${col}"/>`;
  if(kind==='woman') b+=`<circle cx="114" cy="50" r="9" fill="${col}"/><path d="M83,62 Q84,92 76,100 L90,96 Z" fill="${col}"/>`;
  if(kind==='worker') b+=`<path d="M81,58 Q100,30 119,58 Z" fill="${det}"/><path d="M75,59 L125,59" stroke="${det}" stroke-width="5" stroke-linecap="round"/>`;
  if(kind==='young') b+=`<path d="M82,58 Q100,32 118,58 Z" fill="${det}"/><circle cx="100" cy="38" r="5" fill="${det}"/><path d="M80,100 L84,200 M120,100 L116,200" stroke="${det}" stroke-width="4" stroke-linecap="round"/>`;
  if(kind==='suit') b+=`<path d="M100,96 L94,104 L100,180 L106,104 Z" fill="${det}"/><rect x="128" y="250" width="34" height="26" rx="3" fill="${col}"/><path d="M138,250 L138,244 L152,244 L152,250" stroke="${col}" stroke-width="3" fill="none"/>`;
  if(kind==='protester') b=`<g transform="translate(30,110)">${b}</g><rect x="20" y="0" width="220" height="110" rx="6" fill="${C.white}" stroke="${col}" stroke-width="6"/>`;
  return kind==='protester'? svg(260,710,b) : svg(200,600,b);
}
for(const k of ['man','woman','worker','young','suit','protester']){
  W(`assets/illustrations/fig_${k}_ink.svg`, figure(k,C.ink,C.blue2));
  W(`assets/illustrations/fig_${k}_light.svg`, figure(k,C.paper2,C.red));
}
/* ---------- PAWNS ---------- */
const pawn=c=>svg(60,80,`<circle cx="30" cy="17" r="12" fill="${c}"/><path d="M19,33 Q30,27 41,33 L50,73 Q30,80 10,73 Z" fill="${c}"/>`);
W('assets/icons/pawn_red.svg',pawn(C.red));W('assets/icons/pawn_blue.svg',pawn(C.blue2));W('assets/icons/pawn_gray.svg',pawn('#4A5878'));W('assets/icons/pawn_light.svg',pawn(C.mist));

/* ---------- WESTMINSTER ---------- */
function westminster(main,det){
  let b='';
  // main facade
  b+=`<rect x="200" y="400" width="990" height="200" fill="${main}"/>`;
  for(let x=206;x<1186;x+=28) b+=`<path d="M${x},402 L${x+5},366 L${x+10},402 Z" fill="${main}"/>`;
  for(let x=214;x<1180;x+=28){ for(const y of [430,500]) b+=`<path d="M${x},${y+46} L${x},${y+10} Q${x+6},${y} ${x+12},${y+10} L${x+12},${y+46} Z" fill="${det}"/>`; }
  b+=`<rect x="200" y="560" width="990" height="6" fill="${det}" opacity="0.6"/>`;
  // central tower
  b+=`<rect x="640" y="300" width="60" height="110" fill="${main}"/><path d="M636,302 L670,215 L704,302 Z" fill="${main}"/><rect x="668" y="180" width="4" height="40" fill="${main}"/>`;
  b+=`<path d="M652,390 L652,330 Q658,318 664,330 L664,390 Z M676,390 L676,330 Q682,318 688,330 L688,390 Z" fill="${det}"/>`;
  // Elizabeth tower
  b+=`<rect x="110" y="190" width="90" height="410" fill="${main}"/><rect x="100" y="110" width="110" height="84" fill="${main}"/>`;
  b+=`<circle cx="155" cy="152" r="34" fill="${det}"/><circle cx="155" cy="152" r="28" fill="none" stroke="${main}" stroke-width="2"/>`;
  b+=`<path d="M155,152 L155,130 M155,152 L170,158" stroke="${main}" stroke-width="4" stroke-linecap="round"/>`;
  b+=`<path d="M96,112 L155,30 L214,112 Z" fill="${main}"/><rect x="153" y="0" width="4" height="40" fill="${main}"/>`;
  for(const x of [100,204]) b+=`<path d="M${x-4},112 L${x+1},80 L${x+6},112 Z" fill="${main}"/>`;
  for(let y=220;y<580;y+=60) b+=`<rect x="132" y="${y}" width="10" height="38" rx="5" fill="${det}"/><rect x="168" y="${y}" width="10" height="38" rx="5" fill="${det}"/>`;
  // Victoria tower
  b+=`<rect x="1180" y="120" width="150" height="480" fill="${main}"/>`;
  for(const x of [1176,1214,1252,1296,1322]) b+=`<path d="M${x},122 L${x+6},76 L${x+12},122 Z" fill="${main}"/>`;
  b+=`<rect x="1253" y="20" width="4" height="70" fill="${main}"/><path d="M1257,22 L1300,32 L1257,42 Z" fill="${det}"/>`;
  for(const x of [1205,1243,1281]) b+=`<path d="M${x},560 L${x},170 Q${x+11},150 ${x+22},170 L${x+22},560 Z" fill="${det}"/>`;
  return svg(1400,600,b);
}
W('assets/illustrations/westminster_light.svg', westminster(C.mist,'#7F8BA3'));
W('assets/illustrations/westminster_ink.svg', westminster(C.ink,'#3A4A72'));

/* ---------- BALLOT PAPER (text is separate layers) ---------- */
W('assets/illustrations/ballot_paper.svg', svg(760,500,
 `<rect x="14" y="16" width="740" height="480" rx="6" fill="#0B1430" opacity="0.22"/>
  <rect x="0" y="0" width="740" height="480" rx="6" fill="${C.white}"/>
  <rect x="0" y="0" width="740" height="86" rx="6" fill="${C.navy}"/><rect x="0" y="60" width="740" height="26" fill="${C.navy}"/>
  <rect x="0" y="86" width="740" height="8" fill="${C.blue2}"/>
  <path d="M30,250 L710,250 M30,365 L710,365" stroke="${C.silver}" stroke-width="3"/>
  <rect x="600" y="270" width="80" height="80" rx="4" fill="none" stroke="${C.ink}" stroke-width="5"/>
  <rect x="600" y="385" width="80" height="80" rx="4" fill="none" stroke="${C.ink}" stroke-width="5"/>`));

/* ---------- ICONS (white glyphs) ---------- */
const ic=(b)=>svg(100,100,`<g fill="none" stroke="${C.white}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${b}</g>`);
W('assets/icons/icon_passport.svg',ic(`<rect x="26" y="14" width="48" height="72" rx="6"/><circle cx="50" cy="44" r="13"/><path d="M37,44 L63,44 M50,31 Q42,44 50,57 Q58,44 50,31"/><path d="M38,72 L62,72"/>`));
W('assets/icons/icon_gavel.svg',ic(`<path d="M30,22 L54,46 M44,12 L64,32 M24,28 L48,52 M52,40 L82,70"/><path d="M18,84 L56,84"/>`));
W('assets/icons/icon_coin.svg',ic(`<circle cx="50" cy="50" r="36"/><path d="M60,36 Q56,28 48,30 Q40,32 41,42 L42,64 Q42,68 36,70 L64,70 M34,52 L54,52"/>`));
W('assets/icons/icon_border.svg',ic(`<path d="M20,86 L20,30 M80,86 L80,30 M14,86 L86,86"/><rect x="16" y="40" width="68" height="14" rx="3"/><path d="M30,40 L24,54 M46,40 L40,54 M62,40 L56,54 M78,40 L72,54"/>`));
W('assets/icons/icon_ship.svg',ic(`<path d="M14,60 L86,60 L76,78 L24,78 Z"/><rect x="26" y="44" width="16" height="16"/><rect x="42" y="44" width="16" height="16"/><rect x="58" y="44" width="16" height="16"/><rect x="34" y="28" width="16" height="16"/><path d="M10,90 Q20,84 30,90 Q40,96 50,90 Q60,84 70,90 Q80,96 90,90"/>`));
W('assets/icons/icon_chart.svg',ic(`<path d="M16,16 L16,84 L86,84"/><path d="M26,70 L44,52 L58,62 L82,30"/><path d="M68,30 L82,30 L82,44"/>`));
W('assets/icons/icon_shield.svg',ic(`<path d="M50,12 L82,24 Q82,64 50,88 Q18,64 18,24 Z"/><path d="M36,50 L46,60 L66,38"/>`));
W('assets/icons/icon_handshake.svg',ic(`<path d="M8,40 L24,32 L44,40 L60,34 L92,44 M24,32 L24,66 M76,40 L76,66 M44,40 L34,52 Q40,58 48,50 L64,64 Q68,70 62,72 L54,66 M58,70 L52,76 Q48,78 44,74 M24,66 L40,78"/>`));

/* ---------- PORTRAITS (placeholder busts) ---------- */
function bust(o){
  let b=`<defs><clipPath id="c"><circle cx="200" cy="200" r="196"/></clipPath></defs><g clip-path="url(#c)"><rect width="400" height="400" fill="${o.bg}"/>`;
  b+=`<path d="M40,420 Q50,320 150,300 L250,300 Q350,320 360,420 Z" fill="${o.suit}"/>`;
  b+= o.tie? `<path d="M170,300 L200,350 L230,300 Z" fill="${C.white}"/><path d="M193,312 L207,312 L212,400 L188,400 Z" fill="${o.tie}"/>` : `<path d="M165,300 L200,360 L235,300 Z" fill="${C.white}"/>`;
  b+=`<rect x="178" y="250" width="44" height="58" fill="${o.skin}"/><ellipse cx="138" cy="196" rx="10" ry="18" fill="${o.skin}"/><ellipse cx="262" cy="196" rx="10" ry="18" fill="${o.skin}"/>`;
  b+=`<ellipse cx="200" cy="190" rx="62" ry="80" fill="${o.skin}"/>`+o.hair;
  if(o.glasses) b+=`<g fill="none" stroke="${C.ink}" stroke-width="5"><circle cx="176" cy="192" r="17"/><circle cx="224" cy="192" r="17"/><path d="M193,190 L207,190"/></g>`;
  if(o.necklace) for(let i=0;i<9;i++){const a=Math.PI*(0.15+0.7*i/8); b+=`<circle cx="${200-Math.cos(a)*36}" cy="${300+Math.sin(a)*34}" r="4.5" fill="${C.silver}"/>`;}
  return svg(400,400,b+'</g>');
}
const skin='#C5CCD8';
W('assets/illustrations/portrait_cameron.svg', bust({bg:C.paper2,suit:C.navy,tie:C.blue2,skin,hair:`<path d="M138,180 Q132,104 200,104 Q268,104 262,180 Q252,140 214,132 Q170,130 150,150 Q140,160 138,180 Z" fill="#2A3550"/>`}));
W('assets/illustrations/portrait_johnson.svg', bust({bg:C.paper2,suit:C.navy,tie:C.red,skin,hair:`<g fill="#F4F5F7" stroke="#9AA4B6" stroke-width="3"><path d="M128,190 Q118,96 200,92 Q288,92 274,190 Q268,150 246,140 Q236,170 196,150 Q176,170 150,150 Q136,166 128,190 Z"/><circle cx="168" cy="104" r="22"/><circle cx="214" cy="98" r="24"/><circle cx="252" cy="116" r="20"/><circle cx="142" cy="126" r="18"/></g>`}));
W('assets/illustrations/portrait_gove.svg', bust({bg:C.paper2,suit:C.navy2,tie:C.blue,skin,glasses:true,hair:`<path d="M140,170 Q136,112 172,104 Q150,130 150,150 Z M260,170 Q264,112 228,104 Q250,130 250,150 Z" fill="#3B4560"/>`}));
W('assets/illustrations/portrait_may.svg', bust({bg:C.paper2,suit:C.ink,skin,necklace:true,hair:`<path d="M126,250 Q110,100 200,100 Q290,100 274,250 L256,250 Q262,160 230,140 Q190,150 150,170 Q140,200 144,250 Z" fill="#6B7590"/>`}));

/* ---------- FACTORY TOWN ---------- */
function town(main,det,smoke){
  let b='';
  for(const [x,y,r] of [[250,40,30],[290,20,40],[340,30,28],[470,60,26],[500,40,36],[545,48,24],[700,70,24],[730,52,30]]) b+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${smoke}"/>`;
  b+=`<path d="M560,500 L560,300 L640,250 L640,300 L720,250 L720,300 L800,250 L800,300 L880,250 L880,500 Z" fill="${det}"/>`;
  for(const [x,t] of [[260,80],[480,100],[700,110]]) b+=`<path d="M${x},500 L${x+8},${t} L${x+44},${t} L${x+52},500 Z" fill="${main}"/><rect x="${x+4}" y="${t+20}" width="44" height="6" fill="${det}"/>`;
  // winding tower
  b+=`<path d="M960,500 L1010,180 L1060,500 M975,400 L1045,400 M985,300 L1035,300 M975,400 L1035,300 M1045,400 L985,300" stroke="${main}" stroke-width="8" fill="none"/><circle cx="1010" cy="180" r="30" fill="none" stroke="${main}" stroke-width="8"/>`;
  b+=`<rect x="940" y="440" width="140" height="60" fill="${main}"/>`;
  // terraced houses
  for(let i=0;i<9;i++){const x=20+i*100; b+=`<path d="M${x},500 L${x},400 L${x+50},360 L${x+100},400 L${x+100},500 Z" fill="${main}"/><rect x="${x+70}" y="350" width="14" height="40" fill="${main}"/><rect x="${x+16}" y="440" width="24" height="60" fill="${det}"/><rect x="${x+56}" y="420" width="28" height="28" fill="${det}"/>`;}
  b+=`<rect x="0" y="496" width="1200" height="8" fill="${main}"/>`;
  return svg(1200,504,b);
}
W('assets/illustrations/industrial_town_light.svg', town(C.mist,'#56637F','#3A4870'));
W('assets/illustrations/industrial_town_ink.svg', town(C.ink,'#3A4A72','#AEB8CA'));

/* ---------- No.10 DOOR (number is a text layer) ---------- */
let d=`<rect width="320" height="540" fill="#3A4560"/>`;
for(let y=10;y<540;y+=26) for(let x=(y/26%2)*30-30;x<320;x+=60) d+=`<rect x="${x+2}" y="${y}" width="56" height="22" fill="#33405C"/>`;
d+=`<rect x="40" y="40" width="240" height="500" fill="#E3E7EE"/><path d="M60,180 A100,100 0 0 1 260,180 Z" fill="#E3E7EE"/><path d="M76,180 A84,84 0 0 1 244,180 Z" fill="#5D6C8C"/>`;
for(let i=1;i<6;i++){const a=Math.PI*i/6; d+=`<path d="M160,180 L${160-Math.cos(a)*84},${180-Math.sin(a)*84}" stroke="#E3E7EE" stroke-width="4"/>`;}
d+=`<rect x="70" y="190" width="180" height="350" fill="#0E1220"/>`;
for(const [x,y] of [[88,210],[166,210],[88,320],[166,320],[88,430],[166,430]]) d+=`<rect x="${x}" y="${y}" width="66" height="90" fill="none" stroke="#2A3148" stroke-width="5"/>`;
d+=`<circle cx="160" cy="300" r="14" fill="none" stroke="${C.silver}" stroke-width="5"/><rect x="128" y="380" width="64" height="12" rx="2" fill="${C.silver}"/>`;
W('assets/illustrations/door_no10.svg', svg(320,540,d));

/* ---------- ROSETTES (party label is a text layer) ---------- */
function rosette(c,c2){
  let b=`<path d="M150,230 L110,380 L135,360 L150,390 Z" fill="${c}"/><path d="M170,230 L210,380 L185,360 L170,390 Z" fill="${c2}"/>`;
  for(let i=0;i<40;i++){const a1=i/40*Math.PI*2,a2=(i+0.5)/40*Math.PI*2,a3=(i+1)/40*Math.PI*2; b+=`<path d="M${160+Math.cos(a1)*72},${150+Math.sin(a1)*72} L${160+Math.cos(a2)*118},${150+Math.sin(a2)*118} L${160+Math.cos(a3)*72},${150+Math.sin(a3)*72} Z" fill="${i%2?c:c2}"/>`;}
  b+=`<circle cx="160" cy="150" r="76" fill="${c}"/><circle cx="160" cy="150" r="60" fill="${C.white}"/>`;
  return svg(320,400,b);
}
W('assets/illustrations/rosette_blue.svg', rosette(C.blue,'#3B66C4'));
W('assets/illustrations/rosette_red.svg', rosette(C.red,'#A81A2D'));

/* ---------- EU STAR RING ---------- */
const star=(cx,cy,r,c)=>{let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.4:r;p+=(i?'L':'M')+(cx+Math.cos(a)*rr).toFixed(1)+','+(cy+Math.sin(a)*rr).toFixed(1);}return `<path d="${p}Z" fill="${c}"/>`;};
let s='';for(let i=0;i<12;i++){const a=i/12*Math.PI*2-Math.PI/2;s+=star(150+Math.cos(a)*110,150+Math.sin(a)*110,17,C.white);}
W('assets/icons/eu_star_ring.svg', svg(300,300,s));

/* ---------- FRENCH HERITAGE DECOR ---------- */
const fleur=(c)=>`<g fill="${c}"><path d="M50,5 C62,20 64,40 56,58 L44,58 C36,40 38,20 50,5 Z"/><path d="M56,56 C66,40 82,34 92,42 C98,48 94,58 86,56 C90,50 84,44 76,48 C68,52 64,60 60,64 Z"/><path d="M44,56 C34,40 18,34 8,42 C2,48 6,58 14,56 C10,50 16,44 24,48 C32,52 36,60 40,64 Z"/><rect x="33" y="58" width="34" height="7" rx="2"/><path d="M44,65 L40,82 C46,77 48,79 50,92 C52,79 54,77 60,82 L56,65 Z"/></g>`;
W('assets/decor/fleur_de_lis.svg', svg(100,100,fleur(C.blue)));
function pattern(bg,c,op){
  return svg(1920,1080,`<defs><pattern id="p" width="140" height="140" patternUnits="userSpaceOnUse"><g opacity="${op}"><g transform="translate(55,55) scale(0.3)">${fleur(c)}</g><g transform="translate(125,125) scale(0.3)">${fleur(c)}</g><path d="M70,0 L74,4 L70,8 L66,4 Z M0,70 L4,74 L0,78 L-4,74 Z M140,70 L144,74 L140,78 L136,74 Z M70,140 L74,136 L70,132 L66,136 Z" fill="${c}"/><path d="M0,140 L140,0" stroke="${c}" stroke-width="0.8" opacity="0.5"/></g></pattern></defs><rect width="1920" height="1080" fill="url(#p)"/>`);
}
W('assets/decor/pattern_fleur_light.svg', pattern(null,C.blue,0.07));
W('assets/decor/pattern_fleur_dark.svg', pattern(null,'#9FB4E3',0.06));
// Gothic rose window (Notre-Dame inspired)
function rose(c){
  let b=`<g fill="none" stroke="${c}" stroke-width="3">`;
  for(const r of [490,476,400,300,292,190,90,40]) b+=`<circle cx="500" cy="500" r="${r}"/>`;
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2; b+=`<path d="M${500+Math.cos(a)*90},${500+Math.sin(a)*90} L${500+Math.cos(a)*476},${500+Math.sin(a)*476}"/>`; b+=`<circle cx="${500+Math.cos(a+Math.PI/24)*438}" cy="${500+Math.sin(a+Math.PI/24)*438}" r="30"/>`;}
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2; const cx=500+Math.cos(a)*350,cy=500+Math.sin(a)*350; b+=`<circle cx="${cx}" cy="${cy}" r="44"/>`; for(let k=0;k<4;k++){const q=k*Math.PI/2+a; b+=`<circle cx="${cx+Math.cos(q)*20}" cy="${cy+Math.sin(q)*20}" r="18"/>`;}}
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2; b+=`<circle cx="${500+Math.cos(a)*140}" cy="${500+Math.sin(a)*140}" r="50"/>`;}
  return svg(1000,1000,b+'</g>');
}
W('assets/decor/rose_window_dark.svg', rose('#9FB4E3'));
W('assets/decor/rose_window_light.svg', rose(C.blue));
// Haussmann wrought-iron balcony strip
function rail(c){
  let b=`<g fill="none" stroke="${c}" stroke-width="4"><path d="M0,10 L1920,10 M0,20 L1920,20 M0,150 L1920,150 M0,160 L1920,160"/>`;
  for(let x=0;x<1920;x+=120){ b+=`<path d="M${x},20 L${x},150"/><circle cx="${x+60}" cy="85" r="26"/><circle cx="${x+60}" cy="85" r="9"/>`;
    b+=`<path d="M${x+60},20 Q${x+60},50 ${x+34},70 M${x+60},20 Q${x+60},50 ${x+86},70 M${x+60},150 Q${x+60},120 ${x+34},100 M${x+60},150 Q${x+60},120 ${x+86},100"/>`;
    b+=`<path d="M${x+8},40 Q${x+30},40 ${x+30},60 Q${x+30},74 ${x+18},74 M${x+112},40 Q${x+90},40 ${x+90},60 Q${x+90},74 ${x+102},74 M${x+8},130 Q${x+30},130 ${x+30},110 Q${x+30},96 ${x+18},96 M${x+112},130 Q${x+90},130 ${x+90},110 Q${x+90},96 ${x+102},96"/>`;}
  return svg(1920,170,b+'</g>');
}
W('assets/decor/haussmann_rail_dark.svg', rail('#9FB4E3'));
W('assets/decor/haussmann_rail_light.svg', rail(C.blue));
// Laurel medallion frame
function laurel(c){
  let b=`<g fill="none" stroke="${c}" stroke-width="3"><circle cx="250" cy="250" r="212"/><circle cx="250" cy="250" r="202"/></g>`;
  for(const side of [-1,1]) for(let i=0;i<14;i++){const a=Math.PI/2+side*(0.25+i*0.17); const x=250+Math.cos(a)*228,y=250+Math.sin(a)*228; const deg=a*180/Math.PI+(side>0?-60:60);
    b+=`<ellipse cx="${x}" cy="${y}" rx="18" ry="7" transform="rotate(${deg} ${x} ${y})" fill="${c}"/>`;}
  b+=`<circle cx="250" cy="482" r="8" fill="${c}"/>`;
  return svg(500,500,b);
}
W('assets/decor/laurel_frame_light.svg', laurel('#5E77AE'));
W('assets/decor/laurel_frame_dark.svg', laurel('#9FB4E3'));
// Art-nouveau corner ornament (one corner; mirror via scale in layout)
W('assets/decor/nouveau_corner_light.svg', svg(200,200,`<g fill="none" stroke="${C.blue}" stroke-width="4" stroke-linecap="round"><path d="M10,190 L10,40 Q10,10 40,10 L190,10"/><path d="M24,190 L24,60 Q24,24 60,24 L190,24" opacity="0.6"/><path d="M40,40 Q80,40 80,80 Q80,110 55,110 Q36,110 36,92 Q36,78 52,78"/><path d="M40,40 Q40,80 80,80"/><circle cx="40" cy="40" r="7" fill="${C.red}" stroke="none"/></g>`));
W('assets/decor/nouveau_corner_dark.svg', svg(200,200,`<g fill="none" stroke="#9FB4E3" stroke-width="4" stroke-linecap="round"><path d="M10,190 L10,40 Q10,10 40,10 L190,10"/><path d="M24,190 L24,60 Q24,24 60,24 L190,24" opacity="0.6"/><path d="M40,40 Q80,40 80,80 Q80,110 55,110 Q36,110 36,92 Q36,78 52,78"/><path d="M40,40 Q40,80 80,80"/><circle cx="40" cy="40" r="7" fill="${C.red}" stroke="none"/></g>`));
console.log('art done');

/* ---------- extras ---------- */
{
  const uk = fs.readFileSync('assets/maps/uk_closeup.svg','utf8');
  W('assets/maps/uk_closeup_light.svg', uk.replace('fill="#1F3F8F" stroke="#0B1430"','fill="#C9D1DE" stroke="#0D1733"'));
  let s2='';for(let i=0;i<12;i++){const a=i/12*Math.PI*2-Math.PI/2;s2+=star(150+Math.cos(a)*110,150+Math.sin(a)*110,17,C.blue);}
  W('assets/icons/eu_star_ring_blue.svg', svg(300,300,s2));
  const grid=(f)=>{let b='';for(let i=0;i<100;i++){const c=Math.floor(i/5),r=i%5;const col=f(i);if(!col)continue;b+=`<g transform="translate(${c*60+10},${r*74+8}) scale(0.68)"><circle cx="30" cy="17" r="12" fill="${col}"/><path d="M19,33 Q30,27 41,33 L50,73 Q30,80 10,73 Z" fill="${col}"/></g>`;}return svg(1200,370,b);};
  W('assets/icons/pawn_grid_base.svg', grid(()=>'#2A3A66'));
  W('assets/icons/pawn_grid_leave52.svg', grid(i=>i<52?'#EF4B5F':null));
  W('assets/icons/pawn_grid_remain48.svg', grid(i=>i>=52?'#6E93E6':null));
}
