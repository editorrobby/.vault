// SVG path "d" -> After Effects Shape data: [{v:[[x,y]..], i:[[dx,dy]..], o:[[dx,dy]..], c:bool}]
function tokenize(d){ const re=/([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?)/g; const out=[]; let m; while((m=re.exec(d))) out.push(m[1]||parseFloat(m[2])); return out; }
function arcToCubics(x1,y1,rx,ry,phi,fa,fs,x2,y2){
  const rad=phi*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad);
  const dx=(x1-x2)/2,dy=(y1-y2)/2,x1p=cos*dx+sin*dy,y1p=-sin*dx+cos*dy; rx=Math.abs(rx); ry=Math.abs(ry);
  if(!rx||!ry) return [[x1,y1,x2,y2,x2,y2]];
  const lam=x1p*x1p/(rx*rx)+y1p*y1p/(ry*ry); if(lam>1){rx*=Math.sqrt(lam);ry*=Math.sqrt(lam);}
  let num=rx*rx*ry*ry-rx*rx*y1p*y1p-ry*ry*x1p*x1p; num=Math.max(0,num); let co=Math.sqrt(num/(rx*rx*y1p*y1p+ry*ry*x1p*x1p)); if(fa===fs) co=-co;
  const cxp=co*rx*y1p/ry, cyp=-co*ry*x1p/rx, cx=cos*cxp-sin*cyp+(x1+x2)/2, cy=sin*cxp+cos*cyp+(y1+y2)/2;
  const ang=(ux,uy,vx,vy)=>{const a=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);return a;};
  let t1=ang(1,0,(x1p-cxp)/rx,(y1p-cyp)/ry), dt=ang((x1p-cxp)/rx,(y1p-cyp)/ry,(-x1p-cxp)/rx,(-y1p-cyp)/ry);
  if(!fs&&dt>0) dt-=2*Math.PI; if(fs&&dt<0) dt+=2*Math.PI;
  const n=Math.ceil(Math.abs(dt)/(Math.PI/2)), seg=dt/n, k=4/3*Math.tan(seg/4), res=[];
  const P=(t)=>[cx+rx*Math.cos(t)*cos-ry*Math.sin(t)*sin, cy+rx*Math.cos(t)*sin+ry*Math.sin(t)*cos];
  const D=(t)=>[-rx*Math.sin(t)*cos-ry*Math.cos(t)*sin, -rx*Math.sin(t)*sin+ry*Math.cos(t)*cos];
  for(let i=0;i<n;i++){ const a=t1+i*seg,b=a+seg,pa=P(a),pb=P(b),da=D(a),db=D(b);
    res.push([pa[0]+k*da[0],pa[1]+k*da[1],pb[0]-k*db[0],pb[1]-k*db[1],pb[0],pb[1]]); }
  return res;
}
function parse(d,sx=1,sy=1){
  const tk=tokenize(d); let i=0,cmd=null,x=0,y=0,sx0=0,sy0=0,lcx=null,lcy=null,lq=null; const subs=[]; let cur=null;
  const num=()=>tk[i++];
  const start=(px,py)=>{ cur={v:[[px,py]],i:[[0,0]],o:[[0,0]],c:false}; subs.push(cur); };
  const lineTo=(px,py)=>{ cur.v.push([px,py]); cur.i.push([0,0]); cur.o.push([0,0]); };
  const cubicTo=(c1x,c1y,c2x,c2y,px,py)=>{ const n=cur.v.length-1; cur.o[n]=[c1x-cur.v[n][0],c1y-cur.v[n][1]]; cur.v.push([px,py]); cur.i.push([c2x-px,c2y-py]); cur.o.push([0,0]); };
  while(i<tk.length){
    if(typeof tk[i]==='string') cmd=tk[i++]; else if(cmd==='M') cmd='L'; else if(cmd==='m') cmd='l';
    const rel=cmd===cmd.toLowerCase(), C=cmd.toUpperCase(); let prevCubic=null,prevQ=null;
    switch(C){
      case 'M':{ let px=num(),py=num(); if(rel){px+=x;py+=y;} x=px;y=py;sx0=x;sy0=y; start(x,y); break; }
      case 'L':{ let px=num(),py=num(); if(rel){px+=x;py+=y;} x=px;y=py; lineTo(x,y); break; }
      case 'H':{ let px=num(); if(rel)px+=x; x=px; lineTo(x,y); break; }
      case 'V':{ let py=num(); if(rel)py+=y; y=py; lineTo(x,y); break; }
      case 'C':{ let a=[num(),num(),num(),num(),num(),num()]; if(rel){a=a.map((v,j)=>v+(j%2?y:x));} cubicTo(...a); prevCubic=[a[2],a[3]]; x=a[4];y=a[5]; break; }
      case 'S':{ let a=[num(),num(),num(),num()]; if(rel){a=a.map((v,j)=>v+(j%2?y:x));} const c1=lcx!=null?[2*x-lcx,2*y-lcy]:[x,y]; cubicTo(c1[0],c1[1],...a); prevCubic=[a[0],a[1]]; x=a[2];y=a[3]; break; }
      case 'Q':{ let a=[num(),num(),num(),num()]; if(rel){a=a.map((v,j)=>v+(j%2?y:x));} cubicTo(x+2/3*(a[0]-x),y+2/3*(a[1]-y),a[2]+2/3*(a[0]-a[2]),a[3]+2/3*(a[1]-a[3]),a[2],a[3]); prevQ=[a[0],a[1]]; x=a[2];y=a[3]; break; }
      case 'T':{ let a=[num(),num()]; if(rel){a=[a[0]+x,a[1]+y];} const q=lq?[2*x-lq[0],2*y-lq[1]]:[x,y]; cubicTo(x+2/3*(q[0]-x),y+2/3*(q[1]-y),a[0]+2/3*(q[0]-a[0]),a[1]+2/3*(q[1]-a[1]),a[0],a[1]); prevQ=q; x=a[0];y=a[1]; break; }
      case 'A':{ let rx=num(),ry=num(),ph=num(),fa=num(),fs=num(),px=num(),py=num(); if(rel){px+=x;py+=y;} for(const c of arcToCubics(x,y,rx,ry,ph,fa,fs,px,py)) cubicTo(...c); x=px;y=py; break; }
      case 'Z':{ if(cur){ cur.c=true; const n=cur.v.length-1; if(n>0&&Math.abs(cur.v[n][0]-cur.v[0][0])<1e-6&&Math.abs(cur.v[n][1]-cur.v[0][1])<1e-6){ cur.i[0]=cur.i[n]; cur.v.pop();cur.i.pop();cur.o.pop(); } } x=sx0;y=sy0; cur=null;
        // a following command without M starts a new subpath at the start point
        if(i<tk.length&&typeof tk[i]==='string'&&!/[Mm]/.test(tk[i])) start(x,y); break; }
    }
    lcx=prevCubic?prevCubic[0]:null; lcy=prevCubic?prevCubic[1]:null; lq=prevQ;
  }
  const r=v=>Math.round(v*1000)/1000;
  return subs.filter(s=>s.v.length>1||s.c).map(s=>({v:s.v.map(p=>[r(p[0]*sx),r(p[1]*sy)]),i:s.i.map(p=>[r(p[0]*sx),r(p[1]*sy)]),o:s.o.map(p=>[r(p[0]*sx),r(p[1]*sy)]),c:s.c}));
}
module.exports={parse};
