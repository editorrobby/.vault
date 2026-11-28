import fs from 'fs';
import * as topojson from 'topojson-client';
import { geoConicConformal, geoMercator, geoPath } from 'd3-geo';
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const countries = topojson.feature(topo, topo.objects.countries).features;
const EU = ['040','056','100','191','196','203','208','233','246','250','276','300','348','372','380','428','440','442','470','528','616','620','642','703','705','724','752'];
const UK='826', IE='372';
const W=1920,H=1080;
// Europe projection
const eu = geoConicConformal().rotate([-10,0]).center([0,52]).parallels([40,62]).scale(1350).translate([W*0.5,H*0.52]).clipExtent([[0,0],[W,H]]);
const pe = geoPath(eu);
const svg=(w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
const byId=id=>countries.find(c=>c.id===id);
const paths=(list,fill,stroke,sw)=>list.map(f=>`<path d="${pe(f)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`).join('');
const ctx = countries.filter(c=>!EU.includes(c.id)&&c.id!==UK&&pe(c));
fs.writeFileSync('assets/maps/europe_context.svg', svg(W,H, paths(ctx,'#C9CFD9','#E9ECF1',1.2)));
fs.writeFileSync('assets/maps/eu27.svg', svg(W,H, paths(EU.map(byId),'#2B4C9B','#E9ECF1',1.2)));
fs.writeFileSync('assets/maps/uk_europe.svg', svg(W,H, paths([byId(UK)],'#C8102E','#E9ECF1',1.2)));
// UK close-up (GB + NI), Ireland island
const ukc = geoMercator().fitExtent([[60,40],[940,1160]], byId(UK));
const pu = geoPath(ukc);
fs.writeFileSync('assets/maps/uk_closeup.svg', svg(1000,1200, `<path d="${pu(byId(UK))}" fill="#1F3F8F" stroke="#0B1430" stroke-width="2" stroke-linejoin="round"/>`));
// Ireland island close-up with NI highlighted + border
const irl = byId(IE), ukf = byId(UK);
const niPolys = ukf.geometry.coordinates.filter(p=>{const xs=p[0].map(c=>c[0]); const m=xs.reduce((a,b)=>a+b)/xs.length; const ys=p[0].map(c=>c[1]); const my=ys.reduce((a,b)=>a+b)/ys.length; return m<-5.4 && my>54 && my<55.4;});
const ni = {type:'Feature',geometry:{type:'MultiPolygon',coordinates:niPolys}};
const island = {type:'FeatureCollection',features:[irl,ni]};
const ip = geoMercator().fitExtent([[80,60],[920,1140]], island); const pi=geoPath(ip);
fs.writeFileSync('assets/maps/ireland_republic.svg', svg(1000,1200, `<path d="${pi(irl)}" fill="#2B4C9B" stroke="#E9ECF1" stroke-width="3" stroke-linejoin="round"/>`));
fs.writeFileSync('assets/maps/northern_ireland.svg', svg(1000,1200, `<path d="${pi(ni)}" fill="#C8102E" stroke="#E9ECF1" stroke-width="3" stroke-linejoin="round"/>`));
const border = topojson.mesh(topo, topo.objects.countries, (a,b)=> (a.id===UK&&b.id===IE)||(a.id===IE&&b.id===UK));
fs.writeFileSync('assets/maps/ni_border_path.json', JSON.stringify({w:1000,h:1200,d:pi(border)}));
console.log('ni polys',niPolys.length, 'border len', pi(border).length);
