// British-themed decor + props (v2)
import fs from 'fs';
const C={ink:'#0B1430',navy:'#012169',navyD:'#0A1633',red:'#C8102E',white:'#F7F8FA',paper:'#ECEEF1',slate:'#5B6B82',mist:'#C9D1DE',silver:'#B9C3D3',green:'#2E5E4E'};
const svg=(w,h,b)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${b}</svg>\n`;
const W=(p,s)=>fs.writeFileSync(p,s);
const D='assets/decor/', I='assets/illustrations/', IC='assets/icons/';
const pt=(cx,cy,r,a)=>[(cx+Math.cos(a)*r).toFixed(1),(cy+Math.sin(a)*r).toFixed(1)];

/* Union Flag (standard 60x30 construction with counterchanged saltire) */
const union=(w,h)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30" width="${w}" height="${h}" preserveAspectRatio="none"><clipPath id="s"><path d="M0,0 v30 h60 v-30 z"/></clipPath><clipPath id="t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><g clip-path="url(#s)"><path d="M0,0 v30 h60 v-30 z" fill="${C.navy}"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#t)" stroke="${C.red}" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="${C.red}" stroke-width="6"/></g></svg>\n`;
W(IC+'union_flag.svg', union(1200,600));

/* Big Ben clock dial (no numerals) + separate hands */
function dial(c,op){
  let b=`<g fill="none" stroke="${c}" stroke-width="5" opacity="${op}">`;
  for(const r of [490,470,400,385,200,60]) b+=`<circle cx="500" cy="500" r="${r}"/>`;
  for(let i=0;i<60;i++){const a=i/60*Math.PI*2; const [x1,y1]=pt(500,500,400,a),[x2,y2]=pt(500,500,i%5?440:470,a); b+=`<path d="M${x1},${y1} L${x2},${y2}" stroke-width="${i%5?3:9}"/>`;}
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2-Math.PI/2; const [x,y]=pt(500,500,330,a); const deg=a*180/Math.PI+90; b+=`<path d="M${x},${+y+40} L${x},${+y-20} Q${x},${+y-48} ${+x+0},${+y-50} Q${x},${+y-48} ${x},${+y-20}" transform="rotate(${deg} ${x} ${y})"/><path d="M${+x-14},${+y+40} L${+x-14},${+y-14} Q${x},${+y-46} ${+x+14},${+y-14} L${+x+14},${+y+40} Z" transform="rotate(${deg} ${x} ${y})" stroke-width="6"/>`;}
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2; const [x1,y1]=pt(500,500,60,a),[x2,y2]=pt(500,500,200,a); b+=`<path d="M${x1},${y1} L${x2},${y2}" stroke-width="3"/>`; const [cx,cy]=pt(500,500,230,a+Math.PI/24); b+=`<circle cx="${cx}" cy="${cy}" r="22" stroke-width="3"/>`;}
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2; const [cx,cy]=pt(500,500,130,a); b+=`<circle cx="${cx}" cy="${cy}" r="34" stroke-width="3"/>`;}
  return svg(1000,1000,b+'</g>');
}
W(D+'bigben_dial_dark.svg', dial('#A9B8D6',1)); W(D+'bigben_dial_light.svg', dial(C.navy,1));
W(D+'bigben_hand_hour.svg', svg(60,560,`<path d="M24,500 L26,190 L12,150 L30,60 L48,150 L34,190 L36,500 Z M30,470 m-22,0 a22,22 0 1,0 44,0 a22,22 0 1,0 -44,0" fill="#A9B8D6"/>`));
W(D+'bigben_hand_minute.svg', svg(60,560,`<path d="M27,520 L28,90 L18,60 L30,4 L42,60 L32,90 L33,520 Z M30,470 m-14,0 a14,14 0 1,0 28,0 a14,14 0 1,0 -28,0" fill="#A9B8D6"/>`));
W(D+'bigben_hand_hour_ink.svg', svg(60,560,`<path d="M24,500 L26,190 L12,150 L30,60 L48,150 L34,190 L36,500 Z M30,470 m-22,0 a22,22 0 1,0 44,0 a22,22 0 1,0 -44,0" fill="${C.navy}"/>`));
W(D+'bigben_hand_minute_ink.svg', svg(60,560,`<path d="M27,520 L28,90 L18,60 L30,4 L42,60 L32,90 L33,520 Z M30,470 m-14,0 a14,14 0 1,0 28,0 a14,14 0 1,0 -28,0" fill="${C.navy}"/>`));

/* Tudor-rose damask (dark) and Prince of Wales check (light) */
function tudor(c){ let r=''; for(let i=0;i<5;i++){const a=i/5*Math.PI*2-Math.PI/2; const [x,y]=pt(0,0,13,a); r+=`<circle cx="${x}" cy="${y}" r="11"/>`;} for(let i=0;i<5;i++){const a=i/5*Math.PI*2-Math.PI/2+Math.PI/5; const [x,y]=pt(0,0,7,a); r+=`<circle cx="${x}" cy="${y}" r="6"/>`;} r+=`<circle cx="0" cy="0" r="4"/>`; return `<g fill="none" stroke="${c}" stroke-width="1.6">${r}</g>`; }
W(D+'pattern_tudor_dark.svg', svg(1920,1080,`<defs><pattern id="p" width="180" height="180" patternUnits="userSpaceOnUse"><g opacity="0.07"><g transform="translate(45,45)">${tudor('#A9B8D6')}</g><g transform="translate(135,135)">${tudor('#A9B8D6')}</g><path d="M45,70 Q60,100 90,90 Q120,80 135,110 M135,160 Q120,180 90,175 M45,20 Q30,0 0,10" fill="none" stroke="#A9B8D6" stroke-width="1.4"/><path d="M88,88 q8,-14 20,-8 q-6,12 -20,8 Z M60,104 q-14,-2 -16,10 q12,2 16,-10 Z" fill="#A9B8D6"/></g></pattern></defs><rect width="1920" height="1080" fill="url(#p)"/>`));
W(D+'pattern_check_light.svg', svg(1920,1080,`<defs><pattern id="p" width="160" height="160" patternUnits="userSpaceOnUse"><g stroke="#33466E" opacity="0.06"><path d="M0,10 H160 M0,16 H160 M0,22 H160 M0,28 H160 M0,90 H160 M0,94 H160" stroke-width="1.5"/><path d="M10,0 V160 M16,0 V160 M22,0 V160 M28,0 V160 M90,0 V160 M94,0 V160" stroke-width="1.5"/><path d="M0,58 H160 M58,0 V160" stroke-width="5"/></g><path d="M0,130 H160 M130,0 V160" stroke="#C8102E" stroke-width="1.2" opacity="0.06"/></pattern></defs><rect width="1920" height="1080" fill="url(#p)"/>`));

/* London iron railings */
function rails(c){ let b=`<g fill="${c}"><rect x="0" y="120" width="1920" height="8"/><rect x="0" y="196" width="1920" height="8"/>`;
  for(let x=10;x<1920;x+=34){ b+=`<rect x="${x-2.5}" y="60" width="5" height="160"/><path d="M${x-9},64 L${x},34 L${x+9},64 Z"/>`; }
  for(let x=150;x<1920;x+=340){ b+=`<rect x="${x-9}" y="40" width="18" height="180"/><circle cx="${x}" cy="30" r="14"/>`; }
  return svg(1920,220,b+'</g>'); }
W(D+'railings_dark.svg', rails('#7F90B3')); W(D+'railings_light.svg', rails(C.ink));

/* Bunting */
{ let b=`<path d="M0,20 Q960,190 1920,20" fill="none" stroke="${C.slate}" stroke-width="4"/>`; const cols=[C.navy,C.white,C.red];
  for(let i=0;i<=26;i++){ const t=i/26, x=1920*t, y=20+2*(1-t)*t*170; const dy=2*(1-2*t)*170/1920; const ang=Math.atan(dy)*180/Math.PI;
    b+=`<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})"><path d="M-30,0 L30,0 L0,64 Z" fill="${cols[i%3]}" stroke="${C.slate}" stroke-width="1.5"/>${i%3==1?`<path d="M0,6 L0,40 M-14,14 L14,14" stroke="${C.red}" stroke-width="5"/>`:''}</g>`; }
  W(D+'bunting.svg', svg(1920,260,b)); }

/* Roundel-style chapter badge (ring + bar, no text) */
W(D+'roundel_badge.svg', svg(140,100,`<circle cx="70" cy="50" r="38" fill="none" stroke="${C.red}" stroke-width="15"/><rect x="2" y="38" width="136" height="24" fill="${C.navy}"/>`));

/* Postage stamp frame (perforated) + postmark */
{ let holes=''; for(let x=0;x<=400;x+=25){holes+=`<circle cx="${x}" cy="0" r="9"/><circle cx="${x}" cy="480" r="9"/>`;} for(let y=0;y<=480;y+=24){holes+=`<circle cx="0" cy="${y}" r="9"/><circle cx="400" cy="${y}" r="9"/>`;}
  W(D+'stamp_frame.svg', svg(400,480,`<defs><mask id="m"><rect width="400" height="480" fill="#fff"/><g fill="#000">${holes}</g><rect x="34" y="34" width="332" height="332" fill="#000"/></mask></defs><rect x="4" y="8" width="400" height="480" fill="#0B1430" opacity="0.18" mask="url(#m)"/><rect width="400" height="480" fill="${C.white}" mask="url(#m)"/><rect x="30" y="30" width="340" height="340" fill="none" stroke="${C.navy}" stroke-width="3"/>`)); }
const postmark=c=>{ let b=`<g fill="none" stroke="${c}" stroke-width="7"><circle cx="110" cy="110" r="92"/><circle cx="110" cy="110" r="76" stroke-width="3"/>`; for(let k=0;k<5;k++){const y=40+k*35; b+=`<path d="M215,${y} q25,-14 50,0 t50,0 t50,0 t50,0 t50,0 t50,0"/>`;} return svg(540,220,b+'</g>'); };
W(D+'postmark_red.svg', postmark(C.red)); W(D+'postmark_navy.svg', postmark(C.navy));

/* Tabloid front page (texts are separate layers) */
{ let b=`<rect x="10" y="14" width="620" height="780" fill="#0B1430" opacity="0.25"/><rect width="620" height="780" fill="#F4F5F7"/><rect x="0" y="0" width="620" height="120" fill="${C.red}"/><rect x="24" y="134" width="572" height="4" fill="${C.ink}"/><rect x="24" y="400" width="572" height="2" fill="${C.ink}"/>`;
  b+=`<rect x="24" y="420" width="270" height="200" fill="#D3D9E3"/><path d="M40,610 L40,520 L60,500 L60,470 L80,470 L80,500 L110,520 L110,560 L270,560 L270,610 Z" fill="#8E9AB0"/>`;
  for(let i=0;i<14;i++){ b+=`<rect x="314" y="${424+i*14}" width="${i%5==4?160:282}" height="6" fill="#AEB7C6"/>`; }
  for(let i=0;i<9;i++){ b+=`<rect x="24" y="${640+i*14}" width="${i%4==3?300:572}" height="6" fill="#AEB7C6"/>`; }
  W(I+'newspaper.svg', svg(640,800,b)); }

/* Polling station (sign text is a separate layer) */
{ let b=`<rect x="80" y="170" width="560" height="320" fill="#AEB8C9"/>`; for(let y=180;y<490;y+=22) for(let x=80+((y/22)%2)*20;x<640;x+=40) b+=`<rect x="${x}" y="${y}" width="36" height="18" fill="#9FAABD"/>`;
  b+=`<path d="M60,175 L360,40 L660,175 Z" fill="#4A5878"/><rect x="300" y="300" width="120" height="190" fill="${C.navy}"/><circle cx="400" cy="400" r="5" fill="${C.silver}"/><path d="M290,300 A70,60 0 0 1 430,300 Z" fill="#E7EBF1"/>`;
  for(const x of [130,500]) b+=`<rect x="${x}" y="260" width="90" height="120" fill="#5D6C8C"/><path d="M${x+45},260 V380 M${x},320 H${x+90}" stroke="#E7EBF1" stroke-width="5"/>`;
  b+=`<rect x="0" y="486" width="720" height="8" fill="#4A5878"/>`;
  W(I+'polling_station.svg', svg(720,494,b)); }
W(I+'sign_board.svg', svg(360,260,`<rect x="168" y="90" width="24" height="170" fill="${C.ink}"/><rect x="0" y="0" width="360" height="110" fill="${C.white}" stroke="${C.ink}" stroke-width="8"/>`));

/* Double-decker bus (wheels separate) */
{ let b=`<ellipse cx="470" cy="408" rx="440" ry="12" fill="#0B1430" opacity="0.25"/>`;
  b+=`<path d="M20,60 Q20,20 70,20 L860,20 Q920,20 930,80 L940,370 Q940,392 918,392 L40,392 Q20,392 20,370 Z" fill="${C.red}"/>`;
  b+=`<rect x="20" y="186" width="920" height="54" fill="${C.white}"/>`; // advert band
  for(let i=0;i<7;i++) b+=`<rect x="${60+i*112}" y="50" width="96" height="110" rx="10" fill="#1B2A4A"/>`;
  b+=`<path d="M850,50 L896,50 Q912,52 914,80 L918,160 L850,160 Z" fill="#1B2A4A"/>`;
  for(let i=0;i<5;i++) b+=`<rect x="${60+i*112}" y="256" width="96" height="80" rx="8" fill="#1B2A4A"/>`;
  b+=`<rect x="640" y="256" width="96" height="124" rx="6" fill="#1B2A4A"/><path d="M688,256 V380" stroke="${C.red}" stroke-width="4"/>`;
  b+=`<path d="M790,256 L916,256 L920,340 L790,340 Z" fill="#1B2A4A"/><rect x="760" y="26" width="150" height="20" fill="#0B1430"/>`;
  for(const x of [190,770]) b+=`<path d="M${x-78},392 A78,78 0 0 1 ${x+78},392 Z" fill="#0B1430"/>`;
  b+=`<rect x="900" y="350" width="40" height="18" rx="4" fill="#E7EBF1"/><rect x="20" y="370" width="920" height="10" fill="#9E0B22"/>`;
  W(I+'bus_body.svg', svg(960,420,b)); }
W(I+'bus_wheel.svg', svg(120,120,`<circle cx="60" cy="60" r="58" fill="#1A1E2A"/><circle cx="60" cy="60" r="34" fill="${C.silver}"/>${[0,1,2,3,4,5].map(i=>{const a=i/6*Math.PI*2;return `<path d="M60,60 L${(60+Math.cos(a)*32).toFixed(1)},${(60+Math.sin(a)*32).toFixed(1)}" stroke="#5B6B82" stroke-width="6"/>`}).join('')}<circle cx="60" cy="60" r="9" fill="#5B6B82"/>`));

/* Red telephone box */
{ let b=`<rect x="10" y="40" width="200" height="470" rx="6" fill="${C.red}"/><path d="M0,44 Q110,-10 220,44 Z" fill="${C.red}"/><rect x="30" y="58" width="160" height="26" fill="#1B2A4A"/>`;
  for(let r=0;r<6;r++) for(let c=0;c<3;c++) b+=`<rect x="${42+c*46}" y="${110+r*52}" width="40" height="44" fill="#CFE0F0" opacity="0.85"/>`;
  b+=`<rect x="0" y="500" width="220" height="20" fill="#9E0B22"/>`; W(I+'phone_box.svg', svg(220,520,b)); }

/* London skyline (Eye wheel separate) */
function skyline(c,d){
  let b=`<g fill="${c}">`;
  b+=`<path d="M40,420 L40,260 L70,260 L70,220 L100,220 L100,420 Z"/>`; // blocks
  b+=`<path d="M120,420 L120,250 Q190,140 260,250 L260,420 Z M184,170 L196,170 L196,120 L184,120 Z M190,100 m-10,0 a10,10 0 1,0 20,0 a10,10 0 1,0 -20,0"/>`; // St Paul's
  b+=`<path d="M300,420 L300,300 L360,300 L360,420 Z"/>`;
  b+=`<path d="M380,420 L470,20 L560,420 Z"/>`; // Shard
  b+=`<path d="M600,420 Q570,250 650,160 Q730,250 700,420 Z"/>`; // Gherkin
  b+=`<path d="M740,420 L740,170 L760,150 L760,120 L770,90 L780,120 L780,150 L800,170 L800,420 Z M940,420 L940,170 L960,150 L960,120 L970,90 L980,120 L980,150 L1000,170 L1000,420 Z"/>`; // Tower Bridge towers
  b+=`<rect x="800" y="190" width="140" height="14"/><path d="M640,330 Q700,260 740,240 L740,256 Q700,276 640,346 Z M1000,240 Q1050,260 1110,330 L1110,346 Q1050,276 1000,256 Z"/><rect x="600" y="330" width="560" height="14"/>`;
  b+=`<path d="M1170,420 L1170,120 L1182,120 L1182,60 L1188,40 L1194,60 L1194,120 L1206,120 L1206,420 Z"/>`; // BT tower
  b+=`<path d="M1300,420 L1360,180 L1380,180 L1440,420 Z" opacity="1"/>`; // Eye support legs (wheel separate at 1370,190)
  b+=`<rect x="1230" y="300" width="50" height="120"/><rect x="1460" y="280" width="60" height="140"/><rect x="0" y="414" width="1560" height="8"/></g>`;
  for(let i=0;i<10;i++) b+=`<rect x="${750+ (i%2)*8}" y="${200+i*20}" width="${d?6:6}" height="10" fill="${d}" opacity="0.6"/>`;
  return svg(1560,422,b);
}
W(I+'london_skyline_light.svg', skyline(C.mist,'#5D6C8C')); W(I+'london_skyline_ink.svg', skyline(C.ink,'#3A4A72'));
const eye=c=>{ let b=`<g fill="none" stroke="${c}"><circle cx="150" cy="150" r="140" stroke-width="6"/><circle cx="150" cy="150" r="128" stroke-width="2"/>`; for(let i=0;i<16;i++){const a=i/16*Math.PI*2; b+=`<path d="M150,150 L${(150+Math.cos(a)*140).toFixed(1)},${(150+Math.sin(a)*140).toFixed(1)}" stroke-width="1.6"/>`;} b+=`</g><g fill="${c}">`; for(let i=0;i<32;i++){const a=i/32*Math.PI*2; b+=`<ellipse cx="${(150+Math.cos(a)*144).toFixed(1)}" cy="${(150+Math.sin(a)*144).toFixed(1)}" rx="6" ry="4"/>`;} return svg(300,300,b+`<circle cx="150" cy="150" r="12"/></g>`); };
W(I+'london_eye_wheel_light.svg', eye(C.mist)); W(I+'london_eye_wheel_ink.svg', eye(C.ink));

/* Rain cloud */
const cloud=c=>svg(520,240,`<g fill="${c}"><circle cx="140" cy="140" r="80"/><circle cx="250" cy="100" r="95"/><circle cx="370" cy="130" r="80"/><circle cx="450" cy="170" r="55"/><rect x="70" y="150" width="420" height="70" rx="35"/></g>`);
W(I+'rain_cloud_dark.svg', cloud('#5B6B82')); W(I+'rain_cloud_light.svg', cloud('#9AA6BB'));

/* Fingerpost (arms are separate layers) */
W(I+'fingerpost_post.svg', svg(60,720,`<rect x="18" y="30" width="24" height="690" fill="${C.white}" stroke="${C.ink}" stroke-width="3"/><circle cx="30" cy="22" r="20" fill="${C.ink}"/><rect x="10" y="690" width="40" height="30" fill="${C.ink}"/>`));
W(I+'fingerpost_arm.svg', svg(440,90,`<path d="M4,6 L380,6 L434,45 L380,84 L4,84 Z" fill="${C.white}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>`));
console.log('uk art done');
