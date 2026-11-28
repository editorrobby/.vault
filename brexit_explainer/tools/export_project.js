// Loads the browser timeline in Node and writes build/project.json (layers, keyframes, sfx cues)
const fs=require('fs'),vm=require('vm'),path=require('path');
const ctx={window:{},console}; ctx.window.window=ctx.window; vm.createContext(ctx);
const run=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx);
run('engine/engine.js'); ctx.Engine=ctx.window.Engine; run('scenes/ni_border.js'); ctx.window.NI_BORDER=ctx.NI_BORDER;
run('scenes/scenes.js');
fs.mkdirSync(path.join(__dirname,'../build'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'../build/project.json'),JSON.stringify(ctx.window.PROJECT,null,1));
const P=ctx.window.PROJECT; console.log('layers',P.layers.length,'sfx',P.sfx.length);
let maxk=0; for(const L of P.layers) for(const k in L.k) maxk=Math.max(maxk,L.k[k].length); console.log('max keys on a property',maxk);
