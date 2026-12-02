// Builds the After Effects package: one JSX that creates BOTH videos in one project,
// plus PNG footage, original SVGs, audio and fonts.
// usage: node tools/ae/build_ae.js <workDir with v1.json v2.json plan_v1.json plan_v2.json> <v1Root> <pkgDir>
const fs=require('fs'),path=require('path'); const {convert}=require('./convert');
const [,,work,v1root,pkg]=process.argv; const v2root=path.join(__dirname,'../..');
const J=f=>JSON.parse(fs.readFileSync(path.join(work,f)));
const v2=convert(J('v2.json'),J('plan_v2.json'),{tag:'v2',label:'British look (v2)',bg:'#0A1633',footDir:'Footage/v2_British',music:'Audio/music_bed_v2.wav',trName:null});
const v1=convert(J('v1.json'),J('plan_v1.json'),{tag:'v1',label:'French look (v1)',bg:'#0D1733',footDir:'Footage/v1_French',music:'Audio/music_bed_v1.wav',trName:'Tricolour wipe'});
const sfxFiles=[...new Set([...v1.sfx,...v2.sfx].map(s=>s.f))].sort();
const DATA={versions:[v2,v1],vo:'Audio/voiceover.mp3',sfxFiles};
let js=JSON.stringify(DATA).replace(/[\u007f-￿]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
const tpl=fs.readFileSync(path.join(__dirname,'ae_builder.jsx'),'utf8');
fs.mkdirSync(pkg,{recursive:true});
fs.writeFileSync(path.join(pkg,'Build_Britain_Explainer_AE.jsx'),tpl.replace('/*__DATA__*/null',()=>js));
// audio
const A=path.join(pkg,'Audio'); fs.mkdirSync(path.join(A,'SFX'),{recursive:true});
fs.copyFileSync(path.join(v2root,'audio/voiceover.mp3'),path.join(A,'voiceover.mp3'));
fs.copyFileSync(path.join(v2root,'audio/music_bed.wav'),path.join(A,'music_bed_v2.wav'));
fs.copyFileSync(path.join(v1root,'audio/music_bed.wav'),path.join(A,'music_bed_v1.wav'));
for(const f of sfxFiles) fs.copyFileSync(path.join(v2root,'audio/sfx',f),path.join(A,'SFX',f));
// original vector artwork (for editing / re-exporting)
const cpdir=(src,dst)=>{ fs.mkdirSync(dst,{recursive:true}); for(const e of fs.readdirSync(src,{withFileTypes:true})){ const s=path.join(src,e.name),d=path.join(dst,e.name); if(e.isDirectory()) cpdir(s,d); else fs.copyFileSync(s,d);} };
cpdir(path.join(v2root,'assets'),path.join(pkg,'Footage_SVG_originals/v2_British'));
cpdir(path.join(v1root,'assets'),path.join(pkg,'Footage_SVG_originals/v1_French'));
// stats
for(const V of [v2,v1]){ let L=0,K=0,X=0,maxk=0; const cnt=ls=>ls.forEach(l=>{L++; for(const p in l.k){K++; maxk=Math.max(maxk,l.k[p].length);} X+=Object.keys(l.x).length; if(l.mask&&l.mask.k.length>1)K++; });
  V.comps.forEach(c=>cnt(c.layers)); cnt(V.main); console.log(V.tag,'comps',V.comps.length,'layers',L,'keyed props',K,'expressions',X,'max keys/prop',maxk,'sfx',V.sfx.length); }
console.log('jsx size',(fs.statSync(path.join(pkg,'Build_Britain_Explainer_AE.jsx')).size/1e6).toFixed(2),'MB');
