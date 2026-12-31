// Semantic After Effects stand-in: comps, layers (startTime / in / out with AE clamping), property trees and
// keyframes stored in LAYER time. After running the builder it flattens the main comp to absolute time.
const vm=require('vm');const fs=require('fs');
const ISSUES=[];let ITEMS=[];
class Prop{constructor(name,layer,parent){this.name=name;this.layer=layer;this.parent=parent;this.kids=[];this.keys=[];this.value=undefined;this.expression='';this.propertyValueType=1;}
 property(k){if(typeof k==='number'){while(this.kids.length<k)this.kids.push(new Prop('param'+(this.kids.length+1),this.layer,this));return this.kids[k-1];}let c=this.kids.find(x=>x.name===k);if(!c){c=new Prop(k,this.layer,this);this.kids.push(c);}return c;}
 addProperty(k){const c=new Prop(k,this.layer,this);this.kids.push(c);return c;}
 get numProperties(){return this.kids.length;} moveTo(i){const a=this.parent.kids;a.splice(a.indexOf(this),1);a.splice(i-1,0,this);} remove(){this.parent.kids.splice(this.parent.kids.indexOf(this),1);}
 setValue(v){this.value=v;} setValueAtTime(t,v){if(!isFinite(t))ISSUES.push('bad key time '+this.layer.name);this.keys.push([t-this.layer.startTime,v]);}
 nearestKeyIndex(t){return 1;} setTemporalEaseAtKey(){} setInterpolationTypeAtKey(){}
 get dimensionsSeparated(){return this._ds;} set dimensionsSeparated(v){this._ds=v;}
 clone(layer,parent){const p=new Prop(this.name,layer,parent);p.keys=this.keys.map(k=>k.slice());p.value=this.value;p.expression=this.expression;p.kids=this.kids.map(k=>k.clone(layer,p));return p;}}
class Layer{constructor(comp,name,source,kind){this.comp=comp;this.name=name;this.source=source;this.kind=kind;this._st=0;this._in=0;
  this._out=source&&source.duration!==undefined&&!source.still?Math.min(comp.duration,source.duration):comp.duration;this.root=new Prop('root',this,null);this.enabled=true;}
 get startTime(){return this._st;} set startTime(v){const d=v-this._st;this._st=v;this._in+=d;this._out+=d;}
 lim(){return this.source&&this.source.duration!==undefined&&!this.source.still?[this._st,this._st+this.source.duration]:[-1e9,1e9];}
 get inPoint(){return this._in;} set inPoint(v){const [a,b]=this.lim();if(v<a-1e-6)ISSUES.push(`inPoint before source start: ${this.comp.name} / ${this.name} (${v.toFixed(3)} < ${a.toFixed(3)})`);this._in=Math.max(v,a);}
 get outPoint(){return this._out;} set outPoint(v){const [a,b]=this.lim();if(v>b+1e-6)ISSUES.push(`outPoint after source end: ${this.comp.name} / ${this.name} (${v.toFixed(3)} > ${b.toFixed(3)})`);this._out=Math.min(v,b);}
 property(k){return this.root.property(k);} get transform(){const t=this.root.property('ADBE Transform Group');const f=n=>t.property(n);
  return {anchorPoint:f('anchor'),position:f('position'),scale:f('scale'),rotation:f('rotation'),opacity:f('opacity'),property:n=>f(n==='ADBE Position_0'?'posX':n==='ADBE Position_1'?'posY':n)};}
 get audioEnabled(){return this._a;} set audioEnabled(v){this._a=v;}
 duplicate(){const L=new Layer(this.comp,this.name,this.source,this.kind);L._st=this._st;L._in=this._in;L._out=this._out;L.root=this.root.clone(L,null);this.comp.list.unshift(L);return L;}
 setTrackMatte(){} moveAfter(){} moveTo(){}}
class Comp{constructor(name,w,h,pa,dur,fps){Object.assign(this,{name,width:w,height:h,duration:dur,frameRate:fps,list:[]});const c=this;
  this.layers={add:it=>c.push(new Layer(c,it.name,it,'item')),addText:t=>{const L=c.push(new Layer(c,t,null,'text'));L.property('ADBE Text Properties').property('ADBE Text Document').value={resetCharStyle(){},resetParagraphStyle(){}};return L;},addShape:()=>c.push(new Layer(c,'shape',null,'shape')),
   addSolid:(col,n,w,h,pa,d)=>c.push(new Layer(c,n,{still:true},'solid'))};this.markerProperty={setValueAtTime(){}};}
 push(L){this.list.unshift(L);return L;} openInViewer(){}}
const proj={items:{addFolder:n=>({name:n}),addComp:(...a)=>{const c=new Comp(...a);ITEMS.push(c);return c;}},
 importFile:o=>{const p=o.file.path;if(/mp4$/.test(p))return{name:'raw',width:478,height:854,duration:162.24,frameRate:25};if(/wav$/.test(p))return{name:'voice',duration:45.0};return{name:p,width:68,height:80,still:true};},save(){}};
function File(p){if(!(this instanceof File))return new File(p);this.path=p;this.fsName=p;this.parent={fsName:'/x'};}
const ctx={app:{project:proj,beginUndoGroup(){},endUndoGroup(){}},File,ImportOptions:function(f){this.file=f;},KeyframeEase:function(a,b){},Shape:function(){},MarkerValue:function(){},
 PropertyValueType:{TwoD:2,ThreeD:3},KeyframeInterpolationType:{BEZIER:1,LINEAR:2,HOLD:3},ParagraphJustification:{CENTER_JUSTIFY:1,LEFT_JUSTIFY:2},TrackMatteType:{ALPHA:1},
 $:{fileName:'/x/Build.jsx'},alert:m=>{},Math,isNaN,parseFloat};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
// ---- flatten
const main=ITEMS.find(c=>c.name.startsWith('FIGMA EDIT'));const OUT=[];
function keysOf(p,path,acc){if(p.keys.length)acc[path+'/'+p.name]=p.keys.map(k=>k[0]);p.kids.forEach(k=>keysOf(k,path+'/'+p.name,acc));return acc;}
function walk(comp,org,w0,w1,path){comp.list.forEach(L=>{if(!L.enabled)return;const a=Math.max(w0,org+L.inPoint),b=Math.min(w1,org+L.outPoint);if(b<=a+1e-6)return;
  if(L.source instanceof Comp&&!L.source.name.startsWith('SOURCE'))walk(L.source,org+L.startTime,a,b,path+' > '+L.name);
  const ks=keysOf(L.root,'',{});for(const k in ks)ks[k]=ks[k].map(t=>+(org+L.startTime+t).toFixed(4));
  OUT.push({path,name:L.name,kind:L.kind,a:+a.toFixed(4),b:+b.toFixed(4),keys:ks,comp:comp.name,src:L.source&&L.source.name,st:org+L.startTime});});}
walk(main,0,0,main.duration,'MAIN');
fs.writeFileSync('aeexport/flat.json',JSON.stringify({layers:OUT,issues:ISSUES,comps:ITEMS.map(c=>({n:c.name,d:c.duration,l:c.list.length}))}));
console.log('comps',ITEMS.length,'flattened visible layers',OUT.length,'issues',ISSUES.length);ISSUES.slice(0,10).forEach(x=>console.log(' ',x));
