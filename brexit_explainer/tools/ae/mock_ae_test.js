// Runs the generated JSX against a strict mock of the After Effects scripting DOM, then checks that every
// layer's world placement in the mock project matches the engine (the rendered video) over time.
// usage: node tools/ae/mock_ae_test.js <pkgDir> <workDir>
const fs=require('fs'),path=require('path'),vm=require('vm'); const M=require('./model');
const [,,pkg,work]=process.argv; const jsxPath=path.join(pkg,'Build_Britain_Explainer_AE.jsx');
const errors=[]; const fail=m=>{ errors.push(m); if(errors.length<30) console.log('ERR',m); };

/* ---------- property schema ---------- */
const PVT={NO_VALUE:0,ThreeD_SPATIAL:1,ThreeD:2,TwoD_SPATIAL:3,TwoD:4,OneD:5,COLOR:6,CUSTOM_VALUE:7,MARKER:8,LAYER_INDEX:9,MASK_INDEX:10,SHAPE:11,TEXT_DOCUMENT:12};
const P=(mn,t,def)=>({mn,t,def});
const TRANSFORM=[P('ADBE Anchor Point',PVT.ThreeD_SPATIAL,[0,0,0]),P('ADBE Position',PVT.ThreeD_SPATIAL,[960,540,0]),P('ADBE Scale',PVT.ThreeD,[100,100,100]),P('ADBE Rotate Z',PVT.OneD,0),P('ADBE Opacity',PVT.OneD,100)];
const ADDABLE={
 'ADBE Effect Parade':{'ADBE Slider Control':{name:'Slider Control',kids:[P('ADBE Slider Control-0001',PVT.OneD,0)]}},
 'ADBE Mask Parade':{'ADBE Mask Atom':{name:'Mask 1',kids:[P('ADBE Mask Shape',PVT.SHAPE,null),P('ADBE Mask Feather',PVT.TwoD,[0,0]),P('ADBE Mask Opacity',PVT.OneD,100),P('ADBE Mask Offset',PVT.OneD,0)]}},
 'ADBE Root Vectors Group':{'ADBE Vector Group':{name:'Group 1',kids:[{mn:'ADBE Vectors Group',group:true},{mn:'ADBE Vector Transform Group',group:true}]}},
 'ADBE Vectors Group':{
   'ADBE Vector Group':{name:'Group',kids:[{mn:'ADBE Vectors Group',group:true}]},
   'ADBE Vector Shape - Rect':{name:'Rectangle Path 1',kids:[P('ADBE Vector Shape Direction',PVT.OneD,1),P('ADBE Vector Rect Size',PVT.TwoD,[100,100]),P('ADBE Vector Rect Position',PVT.TwoD_SPATIAL,[0,0]),P('ADBE Vector Rect Roundness',PVT.OneD,0)]},
   'ADBE Vector Shape - Ellipse':{name:'Ellipse Path 1',kids:[P('ADBE Vector Shape Direction',PVT.OneD,1),P('ADBE Vector Ellipse Size',PVT.TwoD,[100,100]),P('ADBE Vector Ellipse Position',PVT.TwoD_SPATIAL,[0,0])]},
   'ADBE Vector Shape - Group':{name:'Path 1',kids:[P('ADBE Vector Shape Direction',PVT.OneD,1),P('ADBE Vector Shape',PVT.SHAPE,null)]},
   'ADBE Vector Filter - Trim':{name:'Trim Paths 1',kids:[P('ADBE Vector Trim Start',PVT.OneD,0),P('ADBE Vector Trim End',PVT.OneD,100),P('ADBE Vector Trim Offset',PVT.OneD,0)]},
   'ADBE Vector Graphic - Stroke':{name:'Stroke 1',kids:[P('ADBE Vector Composite Order',PVT.OneD,1),P('ADBE Vector Stroke Color',PVT.COLOR,[1,1,1,1]),P('ADBE Vector Stroke Opacity',PVT.OneD,100),P('ADBE Vector Stroke Width',PVT.OneD,2),P('ADBE Vector Stroke Line Cap',PVT.OneD,1),P('ADBE Vector Stroke Line Join',PVT.OneD,1),P('ADBE Vector Stroke Miter Limit',PVT.OneD,4),{mn:'ADBE Vector Stroke Dashes',group:true}]},
   'ADBE Vector Graphic - Fill':{name:'Fill 1',kids:[P('ADBE Vector Composite Order',PVT.OneD,1),P('ADBE Vector Fill Rule',PVT.OneD,1),P('ADBE Vector Fill Color',PVT.COLOR,[1,0,0,1]),P('ADBE Vector Fill Opacity',PVT.OneD,100)]}},
 'ADBE Vector Stroke Dashes':{'ADBE Vector Stroke Dash 1':{prop:P('ADBE Vector Stroke Dash 1',PVT.OneD,10)},'ADBE Vector Stroke Gap 1':{prop:P('ADBE Vector Stroke Gap 1',PVT.OneD,10)},'ADBE Vector Stroke Offset':{prop:P('ADBE Vector Stroke Offset',PVT.OneD,0)}},
};
const KIT={HOLD:6612,BEZIER:6613,LINEAR:6614};
class Prop{ constructor(d,parent){ this.matchName=d.mn; this.name=d.mn; this.propertyValueType=d.t; this.value=d.def; this.keys=[]; this.expression=''; this.parentProperty=parent; this.isSpatial=d.t===PVT.ThreeD_SPATIAL||d.t===PVT.TwoD_SPATIAL; }
  get numKeys(){return this.keys.length;}
  check(v){ const t=this.propertyValueType; const n={1:[2,3],2:[2,3],3:[2],4:[2],6:[3,4]}[t];
    if(n){ if(!Array.isArray(v)||!n.includes(v.length)||v.some(x=>typeof x!=='number'||!isFinite(x))) fail(`bad value for ${this.matchName}: ${JSON.stringify(v)}`); }
    else if(t===PVT.OneD){ if(typeof v!=='number'||!isFinite(v)) fail(`bad 1D value for ${this.matchName}: ${v}`); }
    else if(t===PVT.SHAPE){ if(!(v instanceof Shape)) fail('shape value expected'); else { const L=v.vertices.length; if(v.inTangents.length!==L||v.outTangents.length!==L) fail('shape tangent count'); } }
    else if(t===PVT.TEXT_DOCUMENT){ if(!(v instanceof TextDocument)) fail('text doc expected'); } }
  setValue(v){ if(this.keys.length) fail('setValue on keyed '+this.matchName); this.check(v); this.value=v; }
  setValuesAtTimes(ts,vs){ if(ts.length!==vs.length) fail('setValuesAtTimes length'); ts.forEach((t,i)=>{ this.check(vs[i]); const k=this.keys.find(k=>Math.abs(k.t-t)<1e-6); if(k) k.v=vs[i]; else this.keys.push({t,v:vs[i],inT:KIT.LINEAR,outT:KIT.LINEAR}); }); this.keys.sort((a,b)=>a.t-b.t); }
  nearestKeyIndex(t){ let b=0,bd=1e9; this.keys.forEach((k,i)=>{const d=Math.abs(k.t-t); if(d<bd){bd=d;b=i;}}); return b+1; }
  key(i){ if(i<1||i>this.keys.length) fail('key index out of range '+i+' on '+this.matchName); return this.keys[i-1]; }
  setTemporalEaseAtKey(i,a,b){ const k=this.key(i); const n=this.isSpatial?1:this.propertyValueType===PVT.ThreeD?3:this.propertyValueType===PVT.TwoD?2:1;
    if(a.length!==n||b.length!==n) fail(`ease dims ${a.length}/${b.length} != ${n} on ${this.matchName}`);
    [...a,...b].forEach(e=>{ if(!(e instanceof KeyframeEase)) fail('not KeyframeEase'); if(e.influence<0.1||e.influence>100) fail('influence '+e.influence); if(!isFinite(e.speed)) fail('speed'); });
    k.inE=a;k.outE=b; k.inT=KIT.BEZIER;k.outT=KIT.BEZIER; }
  setInterpolationTypeAtKey(i,a,b){ const k=this.key(i); if(![6612,6613,6614].includes(a)||![6612,6613,6614].includes(b)) fail('interp type'); k.inT=a;k.outT=b; }
  setSpatialAutoBezierAtKey(i){ if(!this.isSpatial) fail('spatial op on non-spatial'); this.key(i); }
  setSpatialContinuousAtKey(i){ if(!this.isSpatial) fail('spatial op on non-spatial'); this.key(i); }
  setSpatialTangentsAtKey(i,a,b){ if(!this.isSpatial) fail('spatial op on non-spatial'); this.key(i); }
  valueAtTimeRaw(t){ const K=this.keys; if(!K.length) return this.value; if(t<=K[0].t) return K[0].v; for(let i=0;i<K.length-1;i++){ const a=K[i],b=K[i+1]; if(t<b.t){ if(a.outT===KIT.HOLD) return a.v; const p=(t-a.t)/(b.t-a.t); return Array.isArray(a.v)?a.v.map((x,j)=>x+(b.v[j]-x)*p):(typeof a.v==='number'?a.v+(b.v-a.v)*p:a.v);} } return K[K.length-1].v; }
  valueAtTime(t){ let v=this.valueAtTimeRaw(t); if(this.expression&&this.matchName!=='ADBE Text Document'){ if(!this._fn){ const body=this.expression.replace(/\n(v;)\s*$/,'\nreturn v;'); if(!/return v;/.test(body)) fail('expression without result'); this._fn=new Function('value','time',body);} v=this._fn(Array.isArray(v)?v.slice():v,t);} return v; }
}
class Group{ constructor(mn,parent,kids,name){ this.matchName=mn; this.name=name||mn; this.parentProperty=parent; this.kids=[]; (kids||[]).forEach(k=>this.kids.push(k.group?new Group(k.mn,this,(SUBKIDS[k.mn]||[])):new Prop(k,this))); }
  get numProperties(){return this.kids.length;}
  property(x){ let r; if(typeof x==='number') r=this.kids[x-1]; else r=this.kids.find(k=>k.matchName===x||k.name===x); if(!r) fail(`no property "${x}" under ${this.matchName}`); return r; }
  addProperty(mn){ const A=ADDABLE[this.matchName]; if(!A||!A[mn]){ fail(`cannot add ${mn} to ${this.matchName}`); return new Group(mn,this,[]); }
    const d=A[mn]; const c=d.prop?new Prop(d.prop,this):new Group(mn,this,d.kids,d.name); this.kids.push(c); return c; }
}
const SUBKIDS={'ADBE Vector Transform Group':[P('ADBE Vector Anchor',PVT.TwoD_SPATIAL,[0,0]),P('ADBE Vector Position',PVT.TwoD_SPATIAL,[0,0])],'ADBE Vectors Group':[],'ADBE Vector Stroke Dashes':[]};
class TextDocument{ constructor(t){ this.text=t; this.font='ArialMT'; this.fontSize=36; this.fillColor=[1,1,1]; this.applyFill=true; this.applyStroke=false; this.tracking=0; this.justification=7413; this.leading=40; this.autoLeading=true; }
  resetCharStyle(){} resetParagraphStyle(){} }
class Shape{ constructor(){ this.vertices=[];this.inTangents=[];this.outTangents=[];this.closed=true; } }
class KeyframeEase{ constructor(s,i){ if(arguments.length!==2) fail('KeyframeEase args'); this.speed=s; this.influence=i; } }
class Layer{ constructor(comp,kind,src){ this.containingComp=comp; this.kind=kind; this.source=src; this._name=''; this.parent=null; this.startTime=0; this._in=0; this._out=comp.duration; this.label=0;
    const kids=[{mn:'ADBE Transform Group',group:true},{mn:'ADBE Effect Parade',group:true},{mn:'ADBE Mask Parade',group:true}];
    this.root=new Group('root',null,[]); this.root.kids.push(new Group('ADBE Transform Group',this.root,TRANSFORM),new Group('ADBE Effect Parade',this.root,[]),new Group('ADBE Mask Parade',this.root,[]));
    if(kind==='text'){ const g=new Group('ADBE Text Properties',this.root,[P('ADBE Text Document',PVT.TEXT_DOCUMENT,null)]); g.kids[0].value=new TextDocument(src); this.root.kids.push(g); }
    if(kind==='shape') this.root.kids.push(new Group('ADBE Root Vectors Group',this.root,[]));
    if(kind==='av'&&src&&src.hasAudio) this.root.kids.push(new Group('ADBE Audio Group',this.root,[P('ADBE Audio Levels',PVT.TwoD,[0,0])]));
    if(kind==='null') { this.root.kids[0].kids[0].value=[50,50,0]; }
  }
  get name(){return this._name;} set name(v){ if(typeof v!=='string') fail('name'); this._name=v; }
  get inPoint(){return this._in;} set inPoint(v){ if(!(v>=0)) fail('inPoint '+v); this._in=v; }
  get outPoint(){return this._out;} set outPoint(v){ if(!(v>this._in)) fail(`outPoint ${v} <= in ${this._in} (${this._name})`); this._out=v; }
  property(x){ return this.root.property(x); }
  setParentWithJump(p){ if(!(p instanceof Layer)||p.containingComp!==this.containingComp) fail('parent comp'); this.parent=p; }
  set blendingMode(v){ if(v==null) fail('blend'); this._bm=v; } get blendingMode(){return this._bm;}
}
class Comp{ constructor(name,w,h,pa,dur,fps){ if(!(dur>0)||dur>10800) fail('comp dur '+dur); if(fps!==30) fail('fps'); this.name=name; this.width=w; this.height=h; this.duration=dur; this.frameRate=fps; this.L=[]; this.parentFolder=null; const self=this;
    this.layers={ addNull(){ return self.push(new Layer(self,'null')); }, addShape(){ return self.push(new Layer(self,'shape')); }, addText(t){ return self.push(new Layer(self,'text',t)); },
      add(item){ if(!item) fail('add null item'); return self.push(new Layer(self,'av',item)); } }; }
  push(L){ this.L.push(L); return L; } openInViewer(){} set bgColor(v){ if(!Array.isArray(v)||v.length!==3) fail('bgColor'); }
}
const items=[]; const proj={ items:{ addFolder(n){ const f={name:n,parentFolder:null,isFolder:true}; items.push(f); return f; }, addComp(...a){ const c=new Comp(...a); items.push(c); return c; } },
  importFile(io){ const f=io.file; const ext=path.extname(f.fsName).toLowerCase(); const it={name:path.basename(f.fsName),file:f.fsName,hasAudio:['.wav','.mp3'].includes(ext),mainSource:{hasAlpha:ext==='.png'}};
    if(ext==='.png'){ const b=fs.readFileSync(f.fsName); it.width=b.readUInt32BE(16); it.height=b.readUInt32BE(20); } items.push(it); return it; },
  save(f){ this.saved=f.fsName; } };
function File(p){ if(!(this instanceof File)) return new File(p); this.fsName=path.resolve(p); }
Object.defineProperty(File.prototype,'exists',{get(){ return fs.existsSync(this.fsName); }}); Object.defineProperty(File.prototype,'parent',{get(){ return new File(path.dirname(this.fsName)); }});
const ctx={ app:{project:proj,newProject(){},beginUndoGroup(){},endUndoGroup(){}}, $:{fileName:jsxPath}, File, ImportOptions:function(f){ if(!(f instanceof File)) fail('ImportOptions'); this.file=f; },
  KeyframeEase, Shape, KeyframeInterpolationType:KIT, PropertyValueType:PVT, ParagraphJustification:{LEFT_JUSTIFY:7413,CENTER_JUSTIFY:7415,RIGHT_JUSTIFY:7414},
  BlendingMode:{OVERLAY:5220,MULTIPLY:5216,SCREEN:5228,SOFT_LIGHT:5231}, AlphaMode:{STRAIGHT:1}, Window:function(){ throw new Error('no UI'); }, alert:m=>console.log('ALERT:',m.replace(/\n+/g,' | ')) };
vm.createContext(ctx);
const src=fs.readFileSync(jsxPath,'utf8'); if(/[^\x00-\x7e]/.test(src)) fail('non-ASCII characters in JSX');
// ES3 sanity: no let/const/arrow/template literals in the builder code
const code=src.replace(/var DATA = \{[\s\S]*?\};\nvar ROOT/,'var ROOT'); if(/\b(let|const)\s|=>|`/.test(code)) fail('non-ES3 syntax in builder');
const t0=Date.now(); vm.runInContext(src,ctx,{filename:'jsx'}); console.log('JSX ran in mock in',Date.now()-t0,'ms');

/* ---------- compare world placement against the engine ---------- */
const comps=items.filter(i=>i instanceof Comp); const byName={}; comps.forEach(c=>byName[c.name]=c);
const DATA=vm.runInContext('null',ctx); // not needed
const jsxData=JSON.parse(src.match(/var DATA = (\{[\s\S]*?\});\nvar ROOT/)[1]);
const tr=(L,mn,t)=>L.property('ADBE Transform Group').property(mn).valueAtTime(t);
const mat=(L,t)=>{ const a=tr(L,'ADBE Anchor Point',t),p=tr(L,'ADBE Position',t),s=tr(L,'ADBE Scale',t),r=tr(L,'ADBE Rotate Z',t); return M.mat({pos:p,sc:s,rot:r,anchor:a}); };
const worldAE=(L,t)=>{ let W=mat(L,t),p=L.parent; while(p){ W=M.mul(mat(p,t),W); p=p.parent; } return W; };
const ap=(W,x,y)=>[W[0]*x+W[2]*y+W[4],W[1]*x+W[3]*y+W[5]];
let checked=0,maxErr=0,worst='',opErr=0,keyMismatch=0;
for(const [vi,tag] of [[0,'v2'],[1,'v1']]){
  const Pj=JSON.parse(fs.readFileSync(path.join(work,tag+'.json'))); const by=M.index(Pj); const V=jsxData.versions[vi];
  const plan=JSON.parse(fs.readFileSync(path.join(work,'plan_'+tag+'.json')));
  const groups=V.comps.map(c=>({c,comp:byName[c.name],off:c.start})).concat([{c:{layers:V.main},comp:byName[V.tag+' MAIN - '+V.label],off:0,main:true}]);
  for(const g of groups){ const AEL=g.comp.L.filter(l=>l.kind!=='av'||!(l.source instanceof Comp)&&!l.source.hasAudio);
    if(AEL.length!==g.c.layers.length) fail(`${g.comp.name}: ${AEL.length} AE layers vs ${g.c.layers.length}`);
    g.c.layers.forEach((d,i)=>{ const L=by[d.id], A=AEL[i]; if(!A) return;
      // keyframe count must match engine (2 per move)
      for(const [ep,mn] of [['position','ADBE Position'],['scale','ADBE Scale'],['rotation','ADBE Rotate Z'],['opacity','ADBE Opacity']]){ if(L.type==='group'&&ep==='opacity') continue;
        const ek=L.k[ep]?new Set(L.k[ep].map(k=>k[0].toFixed(3))).size:0; const ak=A.property('ADBE Transform Group').property(mn).keys.length; if(ek!==ak){ keyMismatch++; if(keyMismatch<5) console.log('key count',d.n,ep,ek,ak); } }
      if(L.type==='img'){ const it=plan.items.find(x=>x.id===plan.layers[L.id].item); if(A.source.width!==it.W||A.source.height!==it.H) fail('png size '+it.file); }
      let pts; if(L.type==='group') pts=[[L.anchor,d.a]]; else if(L.type==='img'){ const m=plan.layers[L.id].m; pts=[[[0,0],[0,0]],[[L.w,L.h],[L.w/m,L.h/m]]]; }
      else if(L.type==='text'){ const ax=(L.align||'center')==='left'?0:(L.align==='right'?L._w:L._w/2); pts=[[[0,0],[-ax,-L._base]],[[L._w,L._h],[-ax+L._w,-L._base+L._h]]]; }
      else pts=[[[0,0],[0,0]],[[L.w,L.h],[L.w,L.h]]];
      const times=[]; for(let t=L.in;t<L.out;t+=0.25) times.push(t); for(const p in L.k) L.k[p].forEach(k=>{ if(k[0]>=L.in&&k[0]<L.out) times.push(k[0]+0.0005); });
      for(const t of times){ const We=M.world(by,L,t,true), Wa=worldAE(A,t-g.off);
        for(const [pe,pa] of pts){ const e=ap(We,...pe), a=ap(Wa,...pa); const err=Math.hypot(e[0]-a[0],e[1]-a[1]); checked++; if(err>maxErr){maxErr=err;worst=`${tag} ${g.comp.name} / ${d.n} t=${t.toFixed(3)} engine ${e.map(v=>v.toFixed(1))} ae ${a.map(v=>v.toFixed(1))}`;} }
        if(L.type!=='group'){ const eo=Math.max(0,Math.min(100,M.prop(L,'opacity',t,L.opacity??100,true))); const ao=Math.max(0,Math.min(100,tr(A,'ADBE Opacity',t-g.off))); opErr=Math.max(opErr,Math.abs(eo-ao)); }
        // visibility window
        const vis=t>=L.in&&t<L.out, avis=(t-g.off)>=A.inPoint-1e-6&&(t-g.off)<A.outPoint+1e-6; if(vis&&!avis) fail(`visibility ${d.n} ${t}`);
      }
    });
  }
  // main comp placement of precomps
  const main=byName[V.tag+' MAIN - '+V.label]; V.comps.forEach(c=>{ const L=main.L.find(l=>l.source===byName[c.name]); if(!L) fail('precomp missing '+c.name); else if(Math.abs(L.startTime-c.start)>1e-6) fail('precomp start '+c.name); });
  const audio=main.L.filter(l=>l.source&&(l.source.hasAudio||(l.source instanceof Comp&&/SFX/.test(l.source.name)))); console.log(tag,'MAIN audio layers:',audio.map(l=>l.name).join(' | '));
}
console.log(`placement checks ${checked}, max error ${maxErr.toFixed(4)} px (${worst})`);
console.log(`max opacity diff ${opErr.toFixed(4)}, keyframe-count mismatches ${keyMismatch}`);
console.log('project items',items.length,'comps',comps.length,'saved to',proj.saved);
console.log(errors.length?`${errors.length} ERRORS`:'NO ERRORS');
