import * as T from 'three';
import {Delaunay} from 'd3-delaunay';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const NW=12, RX=34, RZ=27, TOP=.5;
let sd=20260107; const rnd=()=>{sd|=0;sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rr=(a,b)=>a+(b-a)*rnd(), pick=a=>a[rnd()*a.length|0], lerp=(a,b,t)=>a+(b-a)*t, cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), sm=x=>{x=cl(x);return x*x*(3-2*x)};
const clip=(p,nx,nz,c)=>{const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],da=nx*a[0]+nz*a[1]-c,db=nx*b[0]+nz*b[1]-c;if(da<=0)o.push(a);if(da*db<0){const t=da/(da-db);o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}});return o};
const cen=p=>{let A=0,x=0,y=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],k=a[0]*b[1]-b[0]*a[1];A+=k;x+=(a[0]+b[0])*k;y+=(a[1]+b[1])*k});return[x/(3*A),y/(3*A)]};
const inset=(p,d)=>{const c=cen(p);let o=p;p.forEach((a,i)=>{const b=p[(i+1)%p.length];let nx=b[1]-a[1],nz=a[0]-b[0];const l=Math.hypot(nx,nz);if(l<1e-4)return;nx/=l;nz/=l;let k=nx*a[0]+nz*a[1];if(nx*c[0]+nz*c[1]>k){nx=-nx;nz=-nz;k=-k}o=clip(o,nx,nz,k-d)});return o};
const inside=(p,x,z)=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],k=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);if(k){if(s&&Math.sign(k)!==s)return false;s=Math.sign(k)}}return true};
const C=h=>new T.Color(h);

// Night, first light, morning
const SKY=[
 {top:'#070d33',hor:'#39418f',fog:'#272f70',sun:'#93a8ff',si:1.5,hs:'#6272d6',hg:'#23224f',hi:1.25},
 {top:'#28357f',hor:'#f39a83',fog:'#a8748f',sun:'#ffae8c',si:1.9,hs:'#8f8fdc',hg:'#5a4462',hi:1.5},
 {top:'#5ba5e8',hor:'#ffe4c6',fog:'#f3dcc8',sun:'#ffe2b4',si:3.1,hs:'#d6e8ff',hg:'#b9a47c',hi:1.7}
].map(s=>{for(const k of['top','hor','fog','sun','hs','hg'])s[k]=C(s[k]);return s});

export const REQ=[
 {w:3,k:'light'},{w:7,k:'water'},{w:9,k:'road'},{w:1,k:'file'},{w:5,k:'water'},{w:10,k:'light'},{w:2,k:'road'},{w:8,k:'file'}];
export const OPEN=[14,9,22,31,6,18,11,27,8,24,16,5];

function icon(k,col){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle=col;g.beginPath();g.roundRect(8,6,112,92,30);g.fill();g.beginPath();g.moveTo(48,92);g.lineTo(64,122);g.lineTo(80,92);g.fill();
  g.strokeStyle=g.fillStyle='#0e1538';g.lineWidth=7;g.lineCap=g.lineJoin='round';g.beginPath();
  if(k==='water'){g.moveTo(64,22);g.bezierCurveTo(96,58,88,82,64,82);g.bezierCurveTo(40,82,32,58,64,22);g.fill()}
  if(k==='light'){g.arc(64,44,20,0,7);g.fill();g.fillRect(55,66,18,8);g.fillRect(57,78,14,6)}
  if(k==='road'){g.moveTo(46,82);g.lineTo(56,24);g.moveTo(82,82);g.lineTo(72,24);g.moveTo(64,28);g.lineTo(64,38);g.moveTo(64,52);g.lineTo(64,64);g.moveTo(64,76);g.lineTo(64,80);g.stroke()}
  if(k==='file'){g.rect(44,24,40,56);g.moveTo(54,42);g.lineTo(74,42);g.moveTo(54,56);g.lineTo(74,56);g.stroke()}
  if(k==='done'){g.moveTo(42,54);g.lineTo(58,70);g.lineTo(88,36);g.lineWidth=11;g.stroke()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

export function createWorld(cv,opt={}){
  const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:!!opt.still});
  const small=innerWidth<760;let dpr=Math.min(devicePixelRatio||1,small?1.6:1.75);
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
  const S=new T.Scene();S.fog=new T.Fog(0,62,215);
  const cam=new T.PerspectiveCamera(30,1,1,700);
  const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight();S.add(hemi,sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:10,far:180});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;
  const U={night:{value:1},time:{value:0},lit:{value:new Float32Array(NW).fill(.6)}};
  const M=(c,o={})=>new T.MeshLambertMaterial({color:c,...o});
  const O=new T.Object3D();
  const inst=(geo,mat,list,cast=true)=>{const m=new T.InstancedMesh(geo,mat,Math.max(1,list.length));list.forEach((l,i)=>{O.position.set(l.x,l.y||0,l.z);O.rotation.set(l.rx||0,l.r||0,0,'YXZ');O.scale.set(l.sx||1,l.sy||1,l.sz||l.sx||1);O.updateMatrix();m.setMatrixAt(i,O.matrix);if(l.c)m.setColorAt(i,C(l.c))});m.count=list.length;m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false;S.add(m);return m};
  const box=new T.BoxGeometry(1,1,1).translate(0,.5,0);

  // sky
  const skyU={top:{value:C(0)},hor:{value:C(0)},sunC:{value:C(0)},dir:{value:new T.Vector3(.55,.1,-.8).normalize()},dawn:{value:0}};
  const sky=new T.Mesh(new T.SphereGeometry(420,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform vec3 top,hor,sunC,dir;uniform float dawn;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.55,y),.72));float a=max(dot(n,dir),0.);c+=sunC*(pow(a,14.)*.32+pow(a,420.)*1.1)*dawn;
   vec2 g=vec2(atan(n.x,n.z)*70.,n.y*90.);vec2 id=floor(g);vec2 f=fract(g)-.5;float s=h(id);c+=step(.965,s)*smoothstep(.16,.0,length(f))*h(id+3.)*(1.-dawn)*smoothstep(.02,.25,n.y)*.9;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   }`}));sky.renderOrder=-1;S.add(sky);

  // wards
  let pts=[];for(let i=0;i<NW;i++){const a=i*2.39996,r=Math.sqrt((i+.35)/NW);pts.push([Math.cos(a)*r*RX*.92+rr(-2,2),Math.sin(a)*r*RZ*.92+rr(-2,2)])}
  const edge=[];for(let i=0;i<30;i++){const a=i/30*Math.PI*2;edge.push([Math.cos(a)*RX,Math.sin(a)*RZ])}
  const cells=()=>{const v=Delaunay.from(pts).voronoi([-60,-60,60,60]);return pts.map((_,i)=>{let p=v.cellPolygon(i).slice(0,-1).map(q=>[q[0],q[1]]);edge.forEach((a,j)=>{const b=edge[(j+1)%30];const nx=b[1]-a[1],nz=a[0]-b[0];p=clip(p,nx,nz,nx*a[0]+nz*a[1])});return p})};
  let P=cells();for(let k=0;k<2;k++){pts=P.map(cen);P=cells()}
  const ctr=P.map(cen),rural=ctr.map(c=>Math.hypot(c[0]/RX,c[1]/RZ)>.6&&rnd()>.42);
  const office=ctr.map((c,i)=>[Math.hypot(...c),i]).sort((a,b)=>a[0]-b[0])[0][1];rural[office]=false;
  const spare=ctr.map((_,i)=>i).filter(i=>i!==office).sort((a,b)=>ctr[b][1]-ctr[a][1]);
  const tower=spare[7],school=spare[3],pond=spare[5];rural[pond]=true;rural[school]=false;
  const shape=p=>{const s=new T.Shape();p.forEach((a,i)=>i?s.lineTo(a[0],-a[1]):s.moveTo(a[0],-a[1]));return s};
  const ext=(p,d,b=0)=>new T.ExtrudeGeometry(shape(p),{depth:d,bevelEnabled:!!b,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:1}).rotateX(-Math.PI/2);
  const rec=(m,cast)=>{m.receiveShadow=true;m.castShadow=!!cast;S.add(m);return m};
  rec(new T.Mesh(ext(edge.map(a=>[a[0]*1.035,a[1]*1.035]),.12),M('#77738c')));
  const slabs=[],bars=[];
  P.forEach((p,i)=>{const q=inset(p,.85);slabs.push(rec(new T.Mesh(ext(q,TOP-.06,.06),M(rural[i]?'#7ea35a':'#cdb58f')),true));
    const b=new T.Mesh(ext(inset(p,1.15),1),new T.MeshLambertMaterial({color:OPEN[i]<13?C('#46d39a').lerp(C('#ffd05c'),(OPEN[i]-5)/8):C('#ffd05c').lerp(C('#ff5f4e'),cl((OPEN[i]-13)/14)),emissive:OPEN[i]<13?'#0c4a34':'#5a2413',transparent:true,opacity:0}));b.position.y=TOP;b.visible=false;b.userData.ward=i;S.add(b);bars.push(b)});

  // countryside
  rec(new T.Mesh(new T.CircleGeometry(420,48).rotateX(-Math.PI/2),M('#7f9a58'))).position.y=-.12;
  const fc=['#8fae56','#6f9a4e','#b9b35a','#d2b45f','#5f8b4b','#a37f55','#9dbb62'],fld=[],ft=[],far=[];
  for(let gx=-11;gx<=11;gx++)for(let gz=-11;gz<=11;gz++){const x=gx*13+gz*2.4,z=gz*11-gx*1.8,d=Math.hypot(x/RX,z/RZ);if(d<1.36||Math.hypot(x,z)>140)continue;fld.push({x,z,y:-.1,r:-.13,sx:rr(10.4,12.2),sy:rr(.08,.2),sz:rr(8.4,10),c:pick(fc)});if(rnd()>.45)for(let k=0;k<3;k++)ft.push({x:x+6.2,z:z+rr(-5,5),s:rr(.8,1.6)});if(rnd()>.86)far.push({x:x+rr(-3,3),z:z+rr(-3,3)})}
  inst(box,M('#fff'),fld,false);
  const hills=[];for(let i=0;i<26;i++){const a=i/26*6.283+rr(-.1,.1),r=rr(185,235);hills.push({x:Math.cos(a)*r,z:Math.sin(a)*r,y:-2,sx:rr(34,62),sy:rr(12,34),sz:rr(30,52),r:rnd()*6,c:pick(['#6d8465','#7a8c74','#61795f'])})}
  inst(new T.ConeGeometry(1,1,7).translate(0,.5,0),M('#fff',{flatShading:true}),hills,false);

  // homes
  const wall=['#f3c9b5','#a9d6cf','#f1dca0','#bcd3ee','#f4efe4','#d9b8dd','#e8b28c','#bfdca9','#f0a99c'],bod=[],rf=[],tl=[],tk=[],win=[],crops=[],trees=[],doors=[],homes=[];
  const sp=[{w:office,r:4.2},{w:tower,r:2.7},{w:school,r:4.2},{w:pond,r:4}];
  const windows=(x,z,y0,sx,sz,h,r,w)=>{const fl=Math.max(1,Math.round(h/1.05));for(let s=0;s<4;s++){const wd=s%2?sz:sx,off=(s%2?sx:sz)/2+.012,n=Math.max(1,Math.floor(wd/.72));for(let f=0;f<fl;f++)for(let j=0;j<n;j++){if(rnd()<.16)continue;const u=(j-(n-1)/2)*wd/n,a=r+s*Math.PI/2,lx=u,lz=off;win.push({x:x+Math.cos(a)*lx+Math.sin(a)*lz,z:z-Math.sin(a)*lx+Math.cos(a)*lz,y:y0+(f+.58)*h/fl,r:a,sx:.26,sy:.36,w,s:rnd()})}}};
  P.forEach((p,w)=>{const q=inset(p,2.05),q0=inset(p,1.25),L=p.map((a,i)=>{const b=p[(i+1)%p.length];return[Math.hypot(b[0]-a[0],b[1]-a[1]),Math.atan2(b[1]-a[1],b[0]-a[0])]}).sort((a,b)=>b[0]-a[0])[0][1],g=rural[w]?3:2.45,c=ctr[w],ca=Math.cos(L),sa=Math.sin(L),sr=(sp.find(s=>s.w===w)||{r:0}).r;
    for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){const u=i*g+rr(-.18,.18),v=j*g+rr(-.18,.18)+(i%2?.3:0),x=c[0]+u*ca-v*sa,z=c[1]+u*sa+v*ca;if(!inside(q0,x,z)||Math.hypot(x-c[0],z-c[1])<sr)continue;
      const ax=x-ctr[office][0],az=z-ctr[office][1],al=Math.hypot(ax,az),front=al<21&&(ax*Math.sin(.42)+az*Math.cos(.42))/al>.86;
      const ok=inside(q,x,z);
      if(front&&(al<11||rnd()<.6))continue;if(!ok||rnd()<.13){trees.push({x,z,y:TOP,s:rr(.65,1.15),p:rnd()>.7});continue}
      if(rural[w]&&rnd()<.62){for(let k=-3;k<=3;k++)crops.push({x:x-sa*k*.38,z:z+ca*k*.38,y:TOP,r:-L,sx:2.5,sy:.2,sz:.2,c:k%2?'#9fc24f':'#87ad48'});continue}
      const sx=rr(1.35,1.85),sz=rr(1.35,1.85),h=rural[w]?rr(.85,1.1):(front?1.1:pick([1.1,2,2,2.2,3.1,4.1]))*(Math.hypot(x,z)<15?1.12:.86),col=pick(wall);homes.push(w);
      bod.push({x,z,y:TOP,r:-L,sx,sy:h,sz,c:col});
      if(rural[w])tl.push({x,z,y:TOP+h,r:-L+Math.PI/4,sx:sx*.86,sy:.72,sz:sz*.86,c:pick(['#c4643f','#b4583b','#d07a4c'])});
      else{rf.push({x,z,y:TOP+h,r:-L,sx:sx+.14,sy:.13,sz:sz+.14,c:col});if(h>1.5){const ox=.36*sx/2,oz=.36*sz/2;rf.push({x:x+ox*ca-oz*sa,z:z+ox*sa+oz*ca,y:TOP+h+.1,r:-L,sx:.62,sy:.55,sz:.62,c:col});if(rnd()>.35)tk.push({x:x-ox*ca+oz*sa,z:z-ox*sa-oz*ca,y:TOP+h+.12,sx:.27,sy:.52,sz:.27,c:pick(['#20242f','#20242f','#2f6fb5','#e9e9ee'])})}}
      windows(x,z,TOP,sx,sz,h,-L,w)}});
  const home=inst(box,M('#fff'),bod);home.userData.home=true;
  inst(box,M('#fff'),rf);inst(new T.ConeGeometry(1,1,4).translate(0,.5,0),M('#fff',{flatShading:true}),tl);inst(new T.CylinderGeometry(1,1,1,10).translate(0,.5,0),M('#fff'),tk);inst(box,M('#fff'),crops,false);
  const W=ctr.map(c=>c);
  // office with a signboard that takes the visitor's constituency name
  const oc=W[office],face=.42;const put=(sx,sy,sz,x,y,z,c)=>{const m=rec(new T.Mesh(box,M(c)),true);m.scale.set(sx,sy,sz);m.position.set(x,y,z);return m};
  const og=new T.Group();og.position.set(oc[0],TOP,oc[1]);og.rotation.y=face;S.add(og);const ob=(...a)=>og.add(put(...a));
  ob(5.6,.25,4.2,0,0,0,'#b9b2c9');ob(4.6,2.7,3,0,.25,-.3,'#fbf6ea');ob(4.9,.16,3.3,0,2.95,-.3,'#d8d0c0');ob(2.4,1.2,2,0,3.1,-.5,'#fbf6ea');ob(2.6,.13,2.2,0,4.3,-.5,'#d8d0c0');ob(5,.12,1.2,0,1.75,1.5,'#d8d0c0');[-2.2,-.75,.75,2.2].forEach(x=>ob(.17,1.5,.17,x,.25,1.95,'#e9e2d3'));
  for(const[x,y]of[[-1.7,1],[-.6,1],[.6,1],[1.7,1]]){win.push({x:oc[0]+Math.cos(face)*x+Math.sin(face)*1.22,z:oc[1]-Math.sin(face)*x+Math.cos(face)*1.22,y:TOP+y,r:face,sx:.6,sy:.85,w:office,s:0})}
  const tex=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return{c,t,g:c.getContext('2d')}};
  const sign=tex(1024,232),sm1=new T.Mesh(new T.PlaneGeometry(4.5,1.02),new T.MeshBasicMaterial({map:sign.t}));sm1.position.set(0,2.35,2.12);og.add(sm1);
  // roadside hoarding showing a leader's website
  const hp=[RX*.62,RZ*1.03],hg=new T.Group();hg.position.set(hp[0],0,hp[1]);hg.rotation.y=.3;S.add(hg);[-3,3].forEach(x=>{const m=put(.26,3,.26,x,0,-.2,'#5b6072');hg.add(m)});hg.add(put(9,5.2,.22,0,2.7,-.16,'#c9cfdf'));
  const ho=tex(1024,576),hm=new T.Mesh(new T.PlaneGeometry(8.7,4.9),new T.MeshBasicMaterial({map:ho.t}));hm.position.set(0,5.3,0);hg.add(hm);
  function setName(n){n=(n||'').trim();const F='Anek,"Anek Deva",sans-serif';let g=sign.g;g.fillStyle='#14206a';g.fillRect(0,0,1024,232);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';let s=112;const fit=(t,m,wt)=>{do{g.font=`${wt} ${s}px ${F}`;s-=4}while(g.measureText(t).width>m&&s>22)};fit(n||'Your constituency',950,800);g.fillText(n||'Your constituency',512,92);g.fillStyle='#ffc861';g.font=`600 50px ${F}`;g.fillText('जनसंपर्क कार्यालय',512,186);sign.t.needsUpdate=true;
    g=ho.g;const G=g.createLinearGradient(0,0,0,576);G.addColorStop(0,'#5ba5e8');G.addColorStop(1,'#ffe4c6');g.fillStyle=G;g.fillRect(0,0,1024,576);g.fillStyle='#fff';g.fillRect(0,0,1024,66);g.fillStyle='#c9cede';[34,64,94].forEach(x=>{g.beginPath();g.arc(x,33,9,0,7);g.fill()});g.fillStyle='#eef1f8';g.beginPath();g.roundRect(130,14,760,38,19);g.fill();g.fillStyle='#4a5478';g.textAlign='left';g.font=`500 25px ${F}`;g.fillText('your-name.in',156,34);
    g.fillStyle='#0e1538';s=92;fit(n||'Your constituency',600,800);g.fillText(n||'Your constituency',56,186);g.font=`500 38px ${F}`;g.fillText('What your office is doing this week',56,262);g.fillStyle='#14206a';g.beginPath();g.roundRect(56,322,330,84,10);g.fill();g.fillStyle='#fff';g.font=`700 36px ${F}`;g.fillText('Report a problem',92,366);
    g.fillStyle='#14206a';g.beginPath();g.arc(806,300,84,0,7);g.fill();g.beginPath();g.roundRect(664,404,284,240,120);g.fill();g.fillStyle='#ffc861';g.beginPath();g.arc(806,300,62,0,7);g.fill();ho.t.needsUpdate=true}
  setName('');
  // water tower, school, pond
  {const c=W[tower],g=new T.Group();g.position.set(c[0],TOP,c[1]);S.add(g);const leg=new T.CylinderGeometry(.13,.16,5,6).translate(0,2.5,0);for(let i=0;i<6;i++){const m=new T.Mesh(leg,M('#cfd5e4'));m.position.set(Math.cos(i*1.047)*1.2,0,Math.sin(i*1.047)*1.2);m.castShadow=true;g.add(m)}[[1.9,1.5,.5,5],[1.9,1.9,1.5,5.5],[.3,2.05,.75,7]].forEach(([a,b,h,y])=>{const m=new T.Mesh(new T.CylinderGeometry(a,b,h,18).translate(0,h/2,0),M(y===5.5?'#7cc0e6':'#e8edf6'));m.position.y=y;m.castShadow=true;g.add(m)})}
  {const c=W[school];const g=new T.Group();g.position.set(c[0],TOP,c[1]);g.rotation.y=-.3;S.add(g);g.add(put(6,1.8,1.6,0,0,-1.4,'#f6cf6a'),put(1.6,1.8,3,-2.2,0,.8,'#f6cf6a'),put(6.3,.16,1.9,0,1.8,-1.4,'#b85a3d'),put(1.9,.16,3.2,-2.2,1.8,.8,'#b85a3d'),put(3.6,.05,2.6,1.2,0,1,'#d99f6c'));windows(c[0]-Math.sin(-.3)*1.4,c[1]-Math.cos(.3)*1.4,TOP,6,1.6,1.8,-.3,school)}
  const water=new T.Mesh(new T.CircleGeometry(3.2,28).rotateX(-Math.PI/2),new T.MeshPhongMaterial({color:'#3f86a8',shininess:120,specular:'#ffd9a8'}));water.position.set(W[pond][0],TOP+.03,W[pond][1]);S.add(water);const bank=rec(new T.Mesh(new T.RingGeometry(3.1,3.7,28).rotateX(-Math.PI/2),M('#a98f66')));bank.position.copy(water.position);bank.position.y+=.01;
  for(let i=0;i<9;i++){const a=i*.7;trees.push({x:W[pond][0]+Math.cos(a)*4,z:W[pond][1]+Math.sin(a)*4,y:TOP,s:rr(.8,1.2),p:i%2})}
  // trees
  ft.forEach(t=>trees.push({...t,y:0,p:rnd()>.75}));
  const neem=mergeGeometries([new T.IcosahedronGeometry(.95,1).scale(1,.8,1).translate(0,1.75,0),new T.IcosahedronGeometry(.62,1).translate(.6,1.35,.25)]),leafs=[];for(let i=0;i<7;i++)leafs.push(new T.ConeGeometry(.2,1.5,3).translate(0,.75,0).scale(1,1,.3).rotateX(1.95).rotateY(i*.898).translate(0,3,0));
  const palm=mergeGeometries(leafs),A=trees.filter(t=>!t.p),B=trees.filter(t=>t.p),gr=['#4f8a4c','#3f7a4a','#6a9c4d','#5b8f58'];
  const mk=(l,c)=>l.map(t=>({x:t.x,z:t.z,y:t.y,r:t.x*3,sx:t.s,sy:t.s,c}));
  inst(neem,M('#fff',{flatShading:true}),mk(A).map(t=>({...t,c:pick(gr)})));inst(palm,M('#fff',{flatShading:true,side:T.DoubleSide}),mk(B).map(t=>({...t,c:'#5b9a55'})));
  inst(new T.CylinderGeometry(.1,.15,1.3,5).translate(0,.65,0),M('#7a5a45'),mk(A));inst(new T.CylinderGeometry(.07,.12,3,5).translate(0,1.5,0),M('#9a7a5b'),mk(B));

  // windows
  const wg=new T.PlaneGeometry(1,1),aw=new Float32Array(win.length),as=new Float32Array(win.length);win.forEach((w,i)=>{aw[i]=w.w;as[i]=w.s});wg.setAttribute('w',new T.InstancedBufferAttribute(aw,1));wg.setAttribute('s',new T.InstancedBufferAttribute(as,1));
  const LV=`uniform float lit[${NW}];uniform float night;`;
  const wm=inst(wg,new T.ShaderMaterial({uniforms:U,vertexShader:`attribute float w,s;varying float v;${LV}void main(){v=smoothstep(s*.95,s*.95+.05,lit[int(w+.5)])*night;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`varying float v;uniform float night;void main(){vec3 c=mix(mix(vec3(.13,.2,.27),vec3(.018,.024,.09),night),vec3(1.,.66,.25),v);gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`}),win,false);wm.receiveShadow=false;
  // street lamps
  const lamps=[];P.forEach((p,w)=>{const q=inset(p,1.05);q.forEach((a,i)=>{const b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/5.2);for(let k=0;k<n;k++){const t=(k+.5)/n;lamps.push({x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),y:TOP,w})}})});
  inst(mergeGeometries([new T.CylinderGeometry(.045,.07,2.3,5).translate(0,1.15,0),new T.SphereGeometry(.13,6,5).translate(0,2.36,0)]),M('#4a5068'),lamps);
  const glow=(list,geo,bill)=>{const g=geo.clone();g.setAttribute('w',new T.InstancedBufferAttribute(new Float32Array(list.map(l=>l.w)),1));const m=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute float w;varying vec2 u;varying float v;${LV}void main(){u=uv-.5;v=(w<0.?1.:smoothstep(.35,.8,lit[int(w+.5)]))*night;`+(bill?`vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*p;`:`gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);`)+'}',fragmentShader:`varying vec2 u;varying float v;void main(){float r=max(0.,1.-length(u)*2.);gl_FragColor=vec4(vec3(1.,.62,.24)*r*r*v*${bill?'.95':'.6'},1.);}`}),list.length);list.forEach((l,i)=>{O.position.set(l.x,l.y,l.z);O.rotation.set(0,0,0);O.scale.setScalar(l.s);O.updateMatrix();m.setMatrixAt(i,O.matrix)});m.frustumCulled=false;S.add(m)};
  glow(lamps.map(l=>({...l,y:TOP+2.36,s:1.9})).concat(far.map(f=>({...f,y:1,s:2.6,w:-1}))),new T.PlaneGeometry(1,1),true);
  glow(lamps.map(l=>({...l,y:TOP+.09,s:4.6})),new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),false);

  // road network for autos and volunteers
  const N=[],E=[],key={},nd=a=>{const k=a.map(v=>v.toFixed(1)).join();if(!(k in key)){key[k]=N.length;N.push(a);E.push([])}return key[k]};
  P.forEach(p=>p.forEach((a,i)=>{const x=nd(a),y=nd(p[(i+1)%p.length]);if(x!==y){if(!E[x].includes(y))E[x].push(y);if(!E[y].includes(x))E[y].push(x)}}));
  const agent=sp=>{const a=rnd()*N.length|0;return{a,b:pick(E[a]),t:rnd(),v:sp*rr(.8,1.25),r:0}};
  const step=(g,dt,off)=>{let a=N[g.a],b=N[g.b],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;g.t+=g.v*dt/l;while(g.t>=1){g.t=0;const o=E[g.b].filter(n=>n!==g.a);const n=o.length?pick(o):g.a;g.a=g.b;g.b=n;a=N[g.a];b=N[g.b];l=Math.hypot(b[0]-a[0],b[1]-a[1])||1}const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;g.x=lerp(a[0],b[0],g.t)-dz*off;g.z=lerp(a[1],b[1],g.t)+dx*off;const tr=Math.atan2(dx,dz);let d=tr-g.r;d=Math.atan2(Math.sin(d),Math.cos(d));g.r+=d*Math.min(1,dt*7)};
  const paint=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),k=C(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g.index?g.toNonIndexed():g};
  const bx=(w,h,d,x,y,z,c)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c);
  const autoG=mergeGeometries([bx(.62,.34,1.05,0,.32,0,'#2f8f5b'),bx(.6,.12,.98,0,.86,-.04,'#ffce3a'),bx(.58,.32,.1,0,.66,-.46,'#ffce3a'),bx(.06,.34,.06,.26,.66,.36,'#222'),bx(.06,.34,.06,-.26,.66,.36,'#222'),bx(.16,.24,.3,0,.12,.45,'#1b1d28'),bx(.7,.24,.26,0,.12,-.34,'#1b1d28')]);
  const autos=Array.from({length:13},()=>agent(2.6)),am=inst(autoG,new T.MeshLambertMaterial({vertexColors:true}),autos.map(()=>({x:0,z:0})),false);
  const vols=Array.from({length:90},()=>agent(1.15)),vm=inst(mergeGeometries([new T.CapsuleGeometry(.17,.42,3,8).translate(0,.4,0).toNonIndexed(),new T.SphereGeometry(.16,8,6).translate(0,.92,0).toNonIndexed()]),new T.MeshBasicMaterial(),vols.map(()=>({x:0,z:0,c:pick(['#ffe9b8','#9fe8ff','#ffc0b0','#c7f3c9'])})),false);
  const step2=(ag,m,dt,off,y,s)=>{ag.forEach((g,i)=>{step(g,dt,off);O.position.set(g.x,y,g.z);O.rotation.set(0,g.r,0);O.scale.setScalar(s);O.updateMatrix();m.setMatrixAt(i,O.matrix)});m.instanceMatrix.needsUpdate=true};

  // links from the office to each ward
  const arcU={time:U.time,vis:{value:0},only:{value:-1},col:{value:C('#ffc861')}};const arcs=ctr.map((c,i)=>{if(i===office)return null;const d=Math.hypot(c[0]-oc[0],c[1]-oc[1]);const g=new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(oc[0],5,oc[1]),new T.Vector3((c[0]+oc[0])/2,6+d*.42,(c[1]+oc[1])/2),new T.Vector3(c[0],3,c[1])),40,.15,6);const a=new Float32Array(g.attributes.position.count).fill(i);g.setAttribute('w',new T.BufferAttribute(a,1));return g}).filter(Boolean);
  const arc=new T.Mesh(mergeGeometries(arcs),new T.ShaderMaterial({uniforms:arcU,transparent:true,depthWrite:false,vertexShader:'attribute float w;varying float x,k;void main(){x=uv.x;k=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying float x,k;uniform float time,vis,only;uniform vec3 col;void main(){float f=fract(x*1.6-time*.42+k*.37);float a=.38+.62*smoothstep(.62,1.,f);if(only>=0.&&abs(only-k)>.5)a*=.12;gl_FragColor=vec4(col,a*vis);
  #include <colorspace_fragment>
  }`}));arc.visible=false;S.add(arc);
  const ringG=new T.RingGeometry(.93,1,48).rotateX(-Math.PI/2),rings=[0,1,2].map(()=>{const m=new T.Mesh(ringG,new T.MeshBasicMaterial({color:'#ffc861',transparent:true,depthWrite:false}));m.visible=false;S.add(m);return m});

  // requests
  const TX={};['water','light','road','file'].forEach(k=>{TX[k]=icon(k,'#ff8a72');TX[k+'2']=icon(k,'#ffc861')});TX.done=icon('done','#6fe0a8');
  const pins=REQ.map((q,i)=>{const w=q.w,c=ctr[w];const m=new T.Sprite(new T.SpriteMaterial({map:TX[q.k],transparent:true,depthTest:false,sizeAttenuation:true}));const a=i*2.1;m.position.set(c[0]+Math.cos(a)*1.5,6.2,c[1]+Math.sin(a)*1.5);m.center.set(.5,0);m.renderOrder=5;m.userData={pin:i};S.add(m);return{m,q,state:0,s:0,show:false,born:i*.35,cx:m.position.x,cz:m.position.z}});
  const mark=new T.Mesh(new T.ConeGeometry(.4,.8,4).rotateX(Math.PI),new T.MeshBasicMaterial({color:'#ffc861'}));mark.visible=false;S.add(mark);
  // ward number labels over the bars
  const labs=ctr.map((c,i)=>{const t=tex(256,128),g=t.g;(t.draw=()=>{g.clearRect(0,0,256,128);g.textAlign='center';g.fillStyle='#fff';g.font='800 72px Anek,sans-serif';g.fillText(OPEN[i],128,64);g.font='600 34px Anek,sans-serif';g.fillText('Ward '+(i+1),128,108);t.t.needsUpdate=true})();const m=new T.Sprite(new T.SpriteMaterial({map:t.t,transparent:true,depthTest:false}));m.scale.set(5.4,2.7,1);m.center.set(.5,0);m.renderOrder=6;m.visible=false;S.add(m);m.position.set(c[0],0,c[1]);m.userData.d=t.draw;return m});
  // morning kites
  const kites=[['#ff7f6a',-15,19,-6],['#ffd14a',8,23,-14],['#6fd0ff',24,21,-10],['#b98cff',-4,27,-20],['#8be0a0',-24,22,-16]].map(([c,x,y,z],i)=>{const g=new T.Group(),s=new T.Shape();s.moveTo(0,1.3);s.lineTo(1,0);s.lineTo(0,-1.3);s.lineTo(-1,0);const m=new T.Mesh(new T.ShapeGeometry(s),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true}));g.add(m);const l=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(-x*.25-2,-y+3,6)]),new T.LineBasicMaterial({color:'#fff',transparent:true,opacity:.35}));g.add(l);g.position.set(x,y,z);g.userData={x,y,i,m,l};S.add(g);return g});

  // camera and chapters: target x/z, distance, polar (from ground), azimuth
  const wc=i=>ctr[i];const V=(t,d,p,a,time,lens,ty=0)=>({x:t[0],z:t[1],y:ty,d,p,a,time,lens});
  const VIEWS={
    hero:V([0,-3],86,.27,.42,0,'',5),requests:V([0,1],92,.72,.08,0,'req'),resolve:V(wc(REQ[0].w),40,.46,-.35,0,'req',1.5),
    citizens:V([wc(office)[0]+3,wc(office)[1]],42,.5,-.35,.1,'cit',1),volunteers:V([0,2],80,.6,-.75,.22,'vol'),analytics:V([0,0],98,.74,-1.25,.34,'bar',2),
    messages:V([0,0],90,.55,-1.75,.46,'msg',3),presence:V([hp[0]-1,hp[1]-2],34,.2,.42,.66,'',4.3),dawn:V([0,-4],96,.24,-.44,1,'',8),
    office:V(oc,25,.27,.42,.06,'',2.4),village:V(wc(pond),44,.42,.9,.85,'',1),town:V([2,0],50,.42,-.6,.6,'',1),mp:V([0,0],120,.62,.2,.95,'')};
  const st={x:0,y:0,z:0,d:98,p:.44,a:.42,time:0},goal={...VIEWS.hero};let lens='',L={req:0,vol:0,bar:0,msg:0,cit:0},free=false,sel=-1,ready=false,W0=0,H0=0,mx=0,my=0,shT=-9,cam0={a:0,p:0,d:1},off=opt.offset!==false,ox=0,oy=0;
  const litGoal=new Float32Array(NW).fill(.7);let allLit=false;REQ.forEach(q=>{if(q.k==='light'||q.k==='water')litGoal[q.w]=0});
  function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;W0=w;H0=h;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<.8?44:w/h<1.2?36:30}
  function applyTime(t){const k=t<.5?0:1,f=t<.5?t*2:t*2-1,a=SKY[k],b=SKY[k+1],m=(o,q)=>o.copy(a[q]).lerp(b[q],f);m(skyU.top.value,'top');m(skyU.hor.value,'hor');m(S.fog.color,'fog');m(sun.color,'sun');m(hemi.color,'hs');m(hemi.groundColor,'hg');sun.intensity=lerp(a.si,b.si,f);hemi.intensity=lerp(a.hi,b.hi,f);skyU.sunC.value.set('#ffb27a');skyU.dawn.value=sm(t*1.15-.12);U.night.value=1-sm(t*1.5-.45);
    if(Math.abs(t-shT)>.02){shT=t;sun.position.set(lerp(-34,44,sm(t)),lerp(62,30,sm(t)),lerp(26,-24,sm(t)));R.shadowMap.needsUpdate=true}
    kites.forEach(k=>{const v=sm((t-.62)*4);k.visible=v>.01;k.userData.m.material.opacity=v;k.userData.l.material.opacity=v*.4})}
  let last=0,tt=0;
  function frame(dt,snap){const e=snap?1:1-Math.exp(-dt*3.4);tt+=dt;U.time.value=tt;
    for(const k of['x','y','z','d','p','a','time'])st[k]=lerp(st[k],goal[k],k==='time'&&!snap?e*.7:e);
    for(const k in L){L[k]=lerp(L[k],lens===k?1:0,snap?1:1-Math.exp(-dt*5))}
    for(let i=0;i<NW;i++)U.lit.value[i]=lerp(U.lit.value[i],allLit?.95:litGoal[i],snap?1:1-Math.exp(-dt*2.2));
    applyTime(cl(st.time));
    const a=st.a+(free?cam0.a:mx*.07+Math.sin(tt*.07)*.05),p=cl(st.p+(free?cam0.p:my*.03),.1,1.35),fit=cam.aspect<.8?1.02:cam.aspect<1.2?1.05:1,d=st.d*(free?cam0.d:1)*fit;
    cam.position.set(st.x+Math.sin(a)*Math.cos(p)*d,st.y+Math.sin(p)*d,st.z+Math.cos(a)*Math.cos(p)*d);cam.lookAt(st.x,st.y,st.z);
    const wide=cam.aspect>1.05,gx=off&&!free&&wide?-.17:0,gy=off&&!free&&!wide?.19:free?.05:0;ox=lerp(ox,gx,e);oy=lerp(oy,gy,e);cam.setViewOffset(W0,H0,ox*W0,oy*H0,W0,H0);
    step2(autos,am,dt,.36,.13,1.05);vm.visible=L.vol>.02;if(vm.visible)step2(vols,vm,dt,.62,.16,L.vol*1.45);
    pins.forEach((q,i)=>{const on=q.show||(lens==='req'&&!q.hidden);q.s=lerp(q.s,on?1:0,snap?1:1-Math.exp(-dt*(on?6:9)));q.m.visible=q.s>.02;const z=(cam.aspect<.8?4.6:4)*q.s*(q.state===2?.92:1);q.m.scale.set(z,z,1);q.m.position.y=5.4+Math.sin(tt*1.8+i)*.28});
    bars.forEach((b,i)=>{const v=L.bar;b.visible=labs[i].visible=v>.02;const h=Math.max(.05,OPEN[i]*.36*sm(v));b.scale.y=h;b.material.opacity=v*(sel<0||sel===i?.96:.3);b.material.depthWrite=v>.6;labs[i].material.opacity=v;labs[i].position.y=TOP+h+.5});
    arc.visible=L.msg>.02||L.vol>.02;arcU.vis.value=Math.max(L.msg,L.vol*.35);arcU.only.value=lens==='msg'?sel:-1;
    rings.forEach((r,i)=>{r.visible=L.msg>.02;if(r.visible){const c=sel>=0?ctr[sel]:oc,f=(tt*.33+i/3)%1;r.position.set(c[0],TOP+.7,c[1]);r.scale.setScalar(1+f*(sel>=0?8:34));r.material.opacity=(1-f)*L.msg}});
    mark.visible=mark.userData.on&&L.cit>.4;mark.position.y=(mark.userData.y||0)+Math.sin(tt*3)*.2;mark.rotation.y=tt*2;
    kites.forEach(k=>{const u=k.userData;k.position.x=u.x+Math.sin(tt*.6+u.i*2)*1.6;k.position.y=u.y+Math.sin(tt*.9+u.i)*.9;k.rotation.z=Math.sin(tt*.8+u.i)*.3});
    cam.updateProjectionMatrix();R.render(S,cam)}
  // run only while visible, and lower the resolution on slow phones
  let on=false,vis=true,slow=0,cnt=0;
  function loop(t){if(!on)return;requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);if(t-last>34)slow++;last=t;if(++cnt===50){if(slow>28&&dpr>.8){dpr=Math.max(.75,dpr*.72);size()}slow=cnt=0}frame(dt)}
  const run=()=>{const w=vis&&!document.hidden&&!opt.still&&!api.paused;if(w&&!on){on=true;last=performance.now();requestAnimationFrame(loop)}if(!w)on=false};
  const ray=new T.Raycaster(),v2=new T.Vector2();
  function hit(cx,cy){const r=cv.getBoundingClientRect();v2.set((cx-r.left)/r.width*2-1,1-(cy-r.top)/r.height*2);ray.setFromCamera(v2,cam);
    const p=ray.intersectObjects(pins.filter(q=>q.m.visible).map(q=>q.m))[0];if(p)return{type:'pin',i:p.object.userData.pin};
    if(lens==='bar'){const b=ray.intersectObjects(bars)[0];if(b)return{type:'ward',i:b.object.userData.ward}}
    if(lens==='cit'){const b=ray.intersectObject(home)[0];if(b){const h=bod[b.instanceId];mark.position.set(h.x,0,h.z);mark.userData={on:true,y:h.y+h.sy+1.5};return{type:'home',i:b.instanceId,w:homes[b.instanceId]}}}
    const s=ray.intersectObjects(slabs)[0];return s?{type:lens==='msg'||lens==='bar'?'ward':'ground',i:slabs.indexOf(s.object)}:null}
  const api={VIEWS,office,paused:false,hit,setName,size:()=>{size();if(!on)frame(0,true)},
    view(n,n2,f=0,snap){const a=VIEWS[n],b=VIEWS[n2]||a,e=sm(f);for(const k of['x','y','z','d','p','a','time'])goal[k]=lerp(a[k],b[k],e);if(!free)api.lens(f<.5?a.lens:b.lens);if(snap)frame(0,true)},
    lens(n){if(n!==lens){lens=n;sel=-1;mark.userData.on=false}},get current(){return lens},
    select(i){sel=i},parallax(x,y){mx=x;my=y},
    free(b,n){free=b;cam0={a:0,p:0,d:1};if(b){Object.assign(goal,VIEWS[n||'requests']);goal.time=n==='game'?0:goal.time}},drag(dx,dy){cam0.a-=dx*.006;cam0.p=cl(cam0.p+dy*.004,-.5,.7)},zoom(k){cam0.d=cl(cam0.d*k,.32,1.35)},time(t){goal.time=t},
    pin(i,state,show){const q=pins[i];if(show!==undefined){q.show=show;q.hidden=!show}q.state=state;q.m.material.map=state===2?TX.done:TX[q.q.k+(state===1?'2':'')];if(state===2)litGoal[q.q.w]=.95},
    resetPins(all){pins.forEach((q,i)=>{q.show=false;q.hidden=!!all;api.pin(i,0);if(all&&(q.q.k==='light'||q.q.k==='water'))litGoal[q.q.w]=0})},
    allLit(b){allLit=b},frame,visible(b){vis=b;run()},run};
  document.addEventListener('visibilitychange',run);size();new ResizeObserver(()=>{size();if(!on)frame(0,true)}).observe(cv);
  if(document.fonts)document.fonts.load('800 40px Anek').then(()=>{setName(api.nm||'');labs.forEach(l=>l.userData.d());if(!on)frame(0,true)});
  return api}
