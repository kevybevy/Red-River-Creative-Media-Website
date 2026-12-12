(()=>{

const $=id=>document.getElementById(id),screenBox=$("main-top"),V=$('view'),g=V.getContext('2d'),motion=matchMedia("(prefers-reduced-motion: reduce)");
const ink="#16151a",paper="#f4f2ed",red="#900000",serif='Georgia,"Times New Roman",serif',sans='"Helvetica Neue",Arial,sans-serif',mono='Menlo,"Courier New",monospace';
const {sin,cos,hypot,min,max,abs,pow,PI,exp,sqrt}=Math,TAU=2*PI,cl=x=>min(1,max(0,x)),mix=(x,y,t)=>x+(y-x)*t,seg=(t,a,b)=>cl((t-a)/(b-a)),ease=x=>x*x*(3-2*x),s=(t,a,b)=>ease(seg(t,a,b)),rng=(n=319)=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
let W,H,X,Y,M,D=1.5,bx,by,home,homeLit,sky,hero,end,noise,logo,kx,ky,kw,kh,t,raf,timer,playing,ready,phase=0;
let reduced=motion.matches,going=1,at=0,since=0;
t=0;
function layer(draw,w=W,h=H,k=D){let a=document.createElement('canvas');a.width=Math.round(w*k);a.height=Math.round(h*k);let c=a.getContext("2d");c.scale(k,k);draw(c);return a}
function put(c,img,o=1,x=0,y=0,w=W,h=H){if(o<=0)return;c.save();c.globalAlpha*=cl(o);c.drawImage(img,x,y,w,h);c.restore()}
function rect(c,x,y,w,h,col,r=0){c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}}
function line(c,x,y,a,b,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function circle(c,x,y,r,col,w=0){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,TAU);if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}}
function grad(c,y,h,...stops){let a=c.createLinearGradient(0,y,0,y+h);stops.forEach((v,i)=>a.addColorStop(i/(stops.length-1),v));return a}
function glow(c,x,y,w,h,col,opacity=1){if(opacity<=0||w<=0||h<=0)return;c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=cl(opacity);let a=c.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,col);a.addColorStop(1,"#00000000");rect(c,-1,-1,2,2,a);c.restore()}
function setup(){
 M=screenBox.clientWidth<680;W=M?560:1000;H=M?1036:608;D=max(1,min(1.5,screenBox.clientWidth*(window.devicePixelRatio||1)/W));X=W*.5;Y=H*.5;V.width=W*D;V.height=H*D;g.setTransform(D,0,0,D,0,0);
 logo=layer(c=>{c.drawImage($('brand'),130,241,940,178,0,0,940,178);let im=c.getImageData(0,0,940,178),p=im.data;for(let i=0;i<p.length;i+=4){p[i+3]=cl((230-p[i+1])/210)*255;p[i]=p[i]-p[i+1]>26?144:17;p[i+1]=p[i]===144?0:16;p[i+2]=p[i]===144?0:20}c.putImageData(im,0,0)},940,178,1);

 const mark=$("wordmark").getContext("2d",{willReadFrequently:true});
 mark.clearRect(0,0,940,115);mark.drawImage(logo,0,0);
 const img=mark.getImageData(0,0,940,115);
 for(let i=0;i<img.data.length;i+=4){
  const r=img.data[i]===144;
  img.data[i]=r?236:249;img.data[i+1]=r?69:246;img.data[i+2]=r?54:238
 }
 mark.putImageData(img,0,0);
 bx=X;by=Y;noise=layer(c=>{let r=rng(),i=c.createImageData(W,H);for(let k=0;k<i.data.length;k+=4){let b=r()>.5?255:0;i.data[k]=i.data[k+1]=i.data[k+2]=b;i.data[k+3]=r()*15}c.putImageData(i,0,0)},W,H,1);

 primeOptics();ready=true;paint()
}
// Millimetre-equivalent projection at the plane of the front tally.
const tallyX=-1.094*2.4/(24.72-.713),tallyY=-2.239*2.4/(24.72-.713);
function tally(c,w){
 c.save();c.translate(tallyX*w,tallyY*w);c.scale(w/1740,w/1740);
 c.globalCompositeOperation="screen";
 glow(c,-4,7,84,77,"#fa070461");glow(c,0,0,40,40,"#ff1403ac");
 c.rotate(PI/4);c.globalCompositeOperation="source-over";
 rect(c,-11.4,-11.4,22.8,22.8,"#ed1306",3.9);
 rect(c,-9.2,-9.2,18.4,18.4,"#ff351b",3.1);
 glow(c,0,0,11,11,"#ffe1b9");glow(c,-1,-3,14,9,"#ff8870aa");
 c.globalCompositeOperation="screen";glow(c,0,0,27,25,"#ff1400e6");c.restore()
}
function lampOn(p){return reduced||p*7500%1020<610}
// The expensive coating and microlens shading are drawn once, outside playback.
let glasses,photosites;
function coat(c,cool){
 const r=512;c.translate(r,r);
 const fill=c.createRadialGradient(0,0,0,0,0,r);
 [
  [0,"#07112200"],[.42,"#06102302"],[.623,"#0e1e3310"],[.803,cool?"#577aa421":"#663f5820"],
  [.848,"#151f343e"],[.897,"#02040aa1"],[.915,"#14294091"],[.95,"#05060bd9"],[1,"#0c0f1bfb"]
 ].forEach(([p,col])=>fill.addColorStop(p,col));
 circle(c,0,0,r,fill);
 c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
 for(let i=0;i<14;i++){
  let q=1-i*.0062;
  circle(c,0,0,r*q,i===0?"#9aa4ba85":i%3===0?"#c1d2e43b":"#010208a9",i===0?3:i%2===0?2:.94)
 }
 function arc(rr,a,span,col,w,blur){
   c.save();c.shadowBlur=blur;c.shadowColor=col;c.lineWidth=w;c.lineCap='round';
   c.strokeStyle=col;c.beginPath();c.arc(0,0,r*rr,a,a+span);c.stroke();c.restore()
 }
 for(let j=0;j<6;j++){
  let a=j*2.38+.14;
  arc(.991-j*.016,a,.19+.28*(.5+.5*sin(j*8)),["#eac49f8c","#7eace99e","#c0ecff65","#ffd7b99d","#8afff441","#a8deff60"][j],j%3+1,5)
 }
 const tint=cool?"#7cc8ff":"#f7925d";
 arc(.83,-.91,.51,tint+"2c",14,22);arc(.83,-.8,.3,tint+"57",3.5,8);
 arc(.782,-.637,.167,"#b8d7ff71",1.55,5);
 arc(.872,1.6,.48,"#d9b79c34",8,20);
 c.rotate(-.637);glow(c,413,0,111,158,tint+"5d");glow(c,426,9,31,83,tint+"78");
 glow(c,426,8,14,56,"#f7feff64");glow(c,-468,0,151,222,cool?"#933ee649":"#284de954");
 glow(c,-385,160,67,58,"#546cc260");glow(c,-286,143,44,43,"#40bfe928");
 c.restore()
}
function primeOptics(){
 if(glasses)return;
 glasses=[true,false].map(cool=>layer(c=>coat(c,cool),1024,1024,1));
 const tile=layer(c=>{
  rect(c,0,0,384,384,"#08090c");
  const bases=["#751817","#014139","#063c34","#11265a"],filters=["#ff5d43","#3ba987","#30ae91","#598bff"];
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   let x=96+i*192,y=96+j*192,n=i+2*j,col=filters[n];
   rect(c,x-89,y-89,178,178,bases[n],28);
   let glass=c.createRadialGradient(x-24,y-28,12,x,y,85);
   [[0,col+'bd'],[.42,col+'75'],[.83,"#04040765"],[.956,"#03040acc"],[1,col+"69"]].forEach(([v,c])=>glass.addColorStop(v,c));
   circle(c,x,y,85,glass);circle(c,x,y,84,"#f5f2ec36",1.58);
   glow(c,x-29,y-42,38,22,'#f8f8ff95');glow(c,x+19,y+57,42,15,col+"b6");
  }
 },384,384,1);
 photosites=[tile];
 for(let size=192;size>=6;size/=2){
  const prev=photosites.at(-1);
  photosites.push(layer(c=>c.drawImage(prev,0,0,size,size),size,size,1))
 }
 photosites=photosites.map(tile=>({pattern:g.createPattern(tile,"repeat"),size:tile.width}))
}
function pane(c,r,angle,id,opacity=1){
 opacity*=1-s(r/hypot(X,Y),1.16,1.62);if(opacity<.002)return;
 c.save();c.rotate(angle);
 put(c,glasses[id%2],opacity,-r,-r,2*r,2*r);c.restore()
}
function blades(c,r,f){
 // The opaque barrel hides the sensor until we pass the ten-leaf diaphragm.
 c.save();c.rotate(f*.73);
 let n=10,step=TAU/n,inside=r*(.135+.782*f),shift=Math.acos(inside/r)*.857;
 let outer=max(r*1.22,hypot(W,H)+50);
 let housing=c.createRadialGradient(0,0,r*.94,0,0,max(r*1.77,r+1));
 housing.addColorStop(0,"#14181f");housing.addColorStop(.28,"#080a0f");housing.addColorStop(.57,"#11141b");housing.addColorStop(1,"#070911");
 c.fillStyle=housing;c.beginPath();c.arc(0,0,outer,0,TAU);c.arc(0,0,r*.986,0,TAU,true);c.fill("evenodd");
 let bstep=step/2;
 for(let i=0;i<n;i++){
  c.rotate(step);
  let x=inside*cos(step),y=inside*sin(step);
  c.beginPath();c.moveTo(inside,0);
  c.quadraticCurveTo(inside*cos(bstep),inside*sin(bstep),x,y);
  c.lineTo(r*cos(step+shift),r*sin(step+shift));c.arc(0,0,r,step+shift,shift,true);c.closePath();
  let ts=c.createLinearGradient(inside,0,x,y);
  ts.addColorStop(0,"#17191f");ts.addColorStop(.16,"#202128");ts.addColorStop(.63,i%3?"#343740":"#393a43");ts.addColorStop(1,"#494a51");c.fillStyle=ts;c.fill();
  c.strokeStyle="#06070c";c.lineWidth=max(.39,r*.0032);c.stroke();
  line(c,inside,.82,r*cos(shift),r*sin(shift)+.82,"#c9ccdd48",.66);
 }
 circle(c,0,0,r,"#0a0b0e",r*.026);circle(c,0,0,r*1.02,"#4b525d",r*.0045);c.restore()
}
// A single forward move. Distance is measured in doublings of apparent size.
// Its slope stays positive throughout. Only the framing and focus settle.
function stopsAt(p){return 5.10*p+4.85*p*p+3.30*p**4-.20*(1-exp(-p/.044))}
function flight(p){
 const d=stopsAt(p),span=max(W,H),initial=M?866:904;
 const page=2**(1.238*d),k=page-1,pan=1-exp(-k*((M?.489:.624)+(M?.141:.202)*k));
 const x0=M?348:790,y0=M?776:364;
 return {d,span,x:mix(x0,X,pan),y:mix(y0,Y,pan),x0,y0,page,
 body:initial*2**(.917*d),face:initial*2**(1.064*d),
 iris:span*.0286*2**(.97*d),sensor:span*.063*2**(.822*d),
 pitch:span*.0037*2**((d-stopsAt(.65))*1.235)}
}
function cameraBody(c,w,lit){
 put(c,$('camera'),1,-w/2,-w*1128/2080,w,w*2256/2080);
 if(lit)tally(c,w)
}
function entrance(c,f,p,lit=lampOn(p)){
 const {body:w,x,y}=f;
 if(f.face*.1457>=hypot(X,Y)+4)return;
 rect(c,0,0,W,H,"#160f11");
 c.save();c.translate(x,y);cameraBody(c,w,lit);c.restore();
 if(p>=.3)return;
 c.save();c.globalAlpha=1-s(p,.02,.295);
 let sh=M?c.createLinearGradient(0,y-.48*w,0,y-.138*w):c.createLinearGradient(x-w*.52,0,x-w*.13,0);
 sh.addColorStop(0,"#160f11");sh.addColorStop(.3,"#160f11f2");sh.addColorStop(.71,"#1b10146f");sh.addColorStop(1,"#1b101400");
 rect(c,0,0,W,H,sh);
 const pool=c.createRadialGradient(0,H,0,0,H,W*(M?1.15:.92));
 pool.addColorStop(0,'#b82515ba');pool.addColorStop(.37,'#85211470');pool.addColorStop(.78,'#610e0800');
 rect(c,0,0,W,H,pool);
 const top=grad(c,0,M?260:190,"#0b0a0cbb","#0c0a0b00");rect(c,0,0,W,H,top);
 c.restore()
}
function closeUp(c,w,alpha=1){
 const a=.15*w;
 put(c,$('barrel'),alpha,-a,-a,a*2,a*2)
}
function backGlass(c,r,p){
 const radius=hypot(X,Y);
 if(r<radius*1.11){
   const ring=c.createRadialGradient(0,0,.88*r,0,0,1.26*r);
   ring.addColorStop(0,"#04050a");ring.addColorStop(.31,"#17181d");ring.addColorStop(.65,"#0a0b10");ring.addColorStop(1,"#050509");
   c.fillStyle=ring;c.beginPath();c.arc(0,0,radius*1.65,0,TAU);c.arc(0,0,r*.91,0,TAU,true);c.fill('evenodd');
   circle(c,0,0,r*1.038,'#52515c',r*.0035)
 }
 pane(c,r,.75+p,1,1-s(p,.578,.674))
}
function lens(c,p){
 const f=flight(p),{d,span,x,y,body,face,iris}=f;
 const cover=hypot(X,Y)+4,glass=face*.1032,edge=face*.1457;
 const passage=s(p,.148,.382);
 c.save();entrance(c,f,p);
 c.translate(x,y);

 if(glass<cover||passage<1){
  c.save();c.beginPath();c.arc(0,0,edge,0,TAU);c.clip();closeUp(c,face,s(p,0,.124));c.restore()
 }
 if(passage>0){
  c.save();
  if(glass<cover){c.beginPath();c.arc(0,0,glass,0,TAU);c.clip()}
  rect(c,-W,-H,2*W,2*H,"#05070c");
  const opening=s(p,.314,.586),throat=iris*(.135+.782*opening),rear=span*.0132*2**(1.155*d);
  c.save();
  if(throat<cover){c.beginPath();c.arc(0,0,throat+2,0,TAU);c.clip()}
  sensor(c,p,f);
  if(p<.674&&throat>.39*rear)backGlass(c,rear,p);
  c.restore();
  if(iris<cover*1.66){
   if(throat<cover*1.04)blades(c,iris,opening);
   pane(c,iris*1.035,-.378+p*.76,0);
   pane(c,span*.041*2**(.98*d),.98+p*1.43,1,.82)
  }
  pane(c,span*.054*2**(1.005*d),2.1-p,0,.91);
  pane(c,span*.067*2**(1.037*d),4.31+.82*p,1,.81);
  pane(c,glass,.568+.41*p,0);
  if(passage<1)closeUp(c,face,1-passage);
  if(p<.5){
   let t=s(p,.15,.46);
   glow(c,glass*(-.59+.758*t),-glass*.264,glass*.27,glass*.094,"#bbedff54",sin(PI*t));
   glow(c,-glass*.37,glass*.28,glass*.24,glass*.31,"#990c8743",sin(PI*t))
  }
  c.restore()
 }
 c.restore();
 if(p>.77)resolveREC(c,p,f)
}
function cellPath(p){
 const q=s(p,.782,.943),b=sin(PI*q),k=.755+.245*s(p,.809,1);
 return {x:(bx-X)*q*k+.023*W*b,y:(by-Y)*q*k+.016*H*b}
}
function sensor(c,p,f){
 const mw=f.sensor,mh=mw*1060/1536;
 const into=s(p,.632,.753),visible=s(p,.264,.501),pitch=f.pitch;
 const {x,y}=cellPath(p);
 if(!visible||p>=.925)return;
 c.save();c.rotate(-.147*(1-s(p,.397,.746)));
 if(into<1||mw*.17<hypot(X,Y))put(c,$('chip'),visible,-mw/2,-mh/2,mw,mh);
 if(into>0){
  c.globalAlpha*=into;
  const dx=min(.296*mw,W+abs(x)),dy=min(.176*mw,H+abs(y));
  if(dx<hypot(X,Y)||dy<hypot(X,Y)){
   c.beginPath();c.roundRect(-dx,-dy,dx*2,dy*2,min(dx,dy)*.04);c.clip()
  }
  const level=max(0,min(photosites.length-1,Math.round(Math.log2(192/(pitch*D)))));
  const {pattern,size}=photosites[level];
  // Integrate a short shutter over the expanding sensor grid to suppress strobing.
  const taps=pitch<58?3:1,baseAlpha=c.globalAlpha;
  const dt=.5/450;
  for(let j=0;j<taps;j++){
   const q=p+dt*((j+.5)/taps-.5);
   const step=taps===1?pitch:pitch*2**((stopsAt(q)-f.d)*1.235);
   const k=step*2/size;
   pattern.setTransform(new DOMMatrix([k,0,0,k,x-step/2,y-step/2]));
   c.globalAlpha=baseAlpha/(taps-baseAlpha*(taps-j-1));
   rect(c,-W,-H,2*W,2*H,pattern)
  }
  c.globalAlpha=baseAlpha;
  if(p<.86){
   const fall=c.createRadialGradient(0,0,.08*f.span,0,0,.63*f.span);
   fall.addColorStop(0,"#080a1200");fall.addColorStop(1,"#01040aa8");
   c.globalAlpha=baseAlpha*(1-s(p,.74,.86));rect(c,-W,-H,2*W,2*H,fall);c.globalAlpha=baseAlpha
  }
  if(p<.826){
   const travel=s(p,.628,.826);
   c.rotate(-.18);
   glow(c,0,mix(.74,-.79,travel)*H,W*.97,H*.27,"#fff1de80",sin(PI*travel));
   glow(c,0,mix(.70,-.78,travel)*H,W*.67,H*.078,"#ffb68555",sin(PI*travel));
  }
 }
 c.restore()
}
function resolveREC(c,p,f){
 const {x,y}=cellPath(p),q=s(p,.809,1),expose=s(p,.834,.924);
 const cx=X+x,cy=Y+y,lit=s(p,.777,.84);
 const catchLight=1-s(p,.835,.967);
 const r=4.4+(.432*f.pitch-4.4)*catchLight**2.05;
 c.save();c.globalAlpha=lit;
 if(catchLight>0){
  glow(c,cx,cy,r*5.4,r*4.9,'#eb1b06d9',catchLight);
  glow(c,cx,cy,r*8,r*.22,'#ff684485',catchLight)
 }
 circle(c,cx,cy,r,"#ff3329");
 glow(c,cx-r*.17,cy-r*.21,r*1.28,r*1.13,"#ffe4adcb",catchLight);
 c.restore()
}

const copyEls=[document.querySelector('header'),$('copy'),document.querySelector('.loc')];
let cameraVisible=true;
function paint(){
 if(!ready)return;
 clearTimeout(timer);
 if(!playing&&!t&&(!cameraVisible||document.hidden))return;
 const u=s(t,.004,.146),f=flight(t);
 for(const el of copyEls){
  el.style.opacity=1-u;
  if(u<1){
   el.style.transformOrigin=(f.x0/W*screenBox.clientWidth-el.offsetLeft)+'px '+(f.y0/H*screenBox.clientHeight-el.offsetTop)+'px';
   el.style.transform='translate('+100*(f.x-f.x0)/W+'cqw,'+100*(f.y-f.y0)/W+'cqw) scale('+f.page+')'
  }
 }
 if(!t){
  let elapsed=(performance.now()-phase)%1020;
  entrance(g,f,0,playing||reduced||elapsed<610);
  if(!playing&&!reduced)timer=setTimeout(paint,Math.ceil((elapsed<610?610:1020)-elapsed)+3)
 }else if(t===1)return;
 else lens(g,t);
 put(g,noise,.67)
}

const stage=$('stage'),portal=$('creative'),front=$('front'),skip=$('skip'),light=$('light');
let pointX=.42,pointY=.62,still=false,fromButton=$('door'),deepLink=location.hash==='#creative';
const reel=$('reel'),intro=$('top'),dot=portal.querySelector('.rec-dot'),brandWord=portal.querySelector('.hero__word');
const enquiry=$('enquiry'),endCard=$('closing');
let endVisible=false;
function visibleArt(){
 endCard.classList.toggle('visible',endVisible&&!document.hidden&&!t&&!playing);
 if(!playing&&!t)paint();
}
if('IntersectionObserver' in window){
 const watchArt=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(entry.target===screenBox)cameraVisible=entry.isIntersecting;
    if(entry.target===endCard)endVisible=entry.isIntersecting;
   }
   visibleArt();
 },{root:front});
 watchArt.observe(screenBox);watchArt.observe(endCard)
}
document.addEventListener('visibilitychange',visibleArt);
function openEnquiry(){
 if(enquiry.open)return;
 closeMenu();
 if(t||playing){going=-1;deepLink=false;finish(false)}
 enquiry.showModal()
}
$('dismiss').onclick=()=>enquiry.close();
enquiry.addEventListener('click',e=>{
 const b=enquiry.getBoundingClientRect();
 if(e.target===enquiry&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))enquiry.close()
});
enquiry.addEventListener('close',()=>{
 if(location.hash==='#contact'){
  try{history.replaceState(null,'','#main-top')}catch{}
 }
});
$('enquiry-form').addEventListener('submit',e=>{
 e.preventDefault();
 e.currentTarget.querySelector('[role=status]').textContent='The form checks passed. This preview does not send messages.'
});
function locate(){
 const pt=dot.getBoundingClientRect(),box=portal.getBoundingClientRect();
 if(box.width&&box.height&&pt.width){
  pointX=(pt.left+pt.width*.5-box.left)/box.width;
  pointY=(pt.top+pt.height*.5-box.top)/box.height
 }
}
function tell(active,reset=false){
 portal.classList.toggle('active',active);
 if(reset){
  reel.scrollTo({top:0,behavior:'instant'});
  portal.dispatchEvent(new Event('positioned'));
  locate()
 }
 still=portal.classList.contains('is-still');
 if(active)intro.focus({preventScroll:true})
}
function canShow(){
 const box=portal.getBoundingClientRect(),word=brandWord.getBoundingClientRect();
 return portal.isConnected&&box.width>0&&word.width>0&&word.height>0&&word.bottom>box.top&&word.top<box.bottom&&reel.scrollHeight>reel.clientHeight&&getComputedStyle(brandWord).visibility==='visible'
}
function leave(){
 const open=portal.querySelector('.site-header__menu[aria-expanded="true"]');
 if(open)open.click();
 if(t===1&&!playing)run(-1,reel.scrollTop>3)
}
portal.querySelectorAll('.return').forEach(button=>button.onclick=leave);
portal.querySelector('.hero__cue').onclick=e=>{e.preventDefault();portal.querySelector('.site-header__nav a').click()};
function project(){
 const w=stage.clientWidth,h=stage.clientHeight,sceneH=screenBox.offsetHeight;
 const fit=max(1,h/sceneH),rise=s(t,.033,.286),z=mix(1,fit,rise);
 const y=(h-sceneH)*.5*rise;
 document.querySelector('#polished-content').style.transform='translateY('+max(0,y+(z-1)*sceneH*.5-1)+'px)';
 V.style.transform='translateY('+y+'px) scale('+z+')';
 const expose=s(t,.837,.956),zoom=1+.12*(1-s(t,.842,1));
 portal.style.opacity=expose;
 portal.style.transform=zoom===1?'none':'scale('+zoom+')';
 const targetX=w*(pointX-.5),targetY=h*(pointY-.5);
 bx=X+targetX*W/(w*fit);by=Y+targetY*H/(sceneH*fit);
 const catchup=s(t,.821,.958),path=cellPath(t);
 const x=mix(path.x*w*fit/W,targetX*zoom,catchup);
 const yy=mix(path.y*sceneH*fit/H,targetY*zoom,catchup);
 light.style.transform='translate3d('+(w/2+x-3)+'px,'+(h/2+yy-3)+'px,0)';
 light.style.opacity=s(t,.85,.947)*(t<1?1:0);
}
let deadline,opened=false;
function finish(save=true){
 clearTimeout(deadline);

 cancelAnimationFrame(raf);
 playing=false;t=going===1?1:0;phase=performance.now();
 clearTimeout(timer);
 stage.classList.remove('in-flight');
 stage.classList.toggle('arrived',!!t);
 front.inert=!!t;portal.inert=!t;skip.hidden=true;
 project();
 if(t){
  if(!opened){portal.dispatchEvent(new Event('opening'));opened=true}
  tell(true,true);
  if(!canShow()){
   going=-1;finish(false);
   return
  }
 }
 else{tell(false,true);paint();fromButton.focus({preventScroll:true})}
 if(save&&deepLink!==!!t){
  deepLink=!!t;
  try{if(window.self===window.top)history.pushState(null,'',t?'#creative':'#main-top')}catch{}
 }
}
function advance(){
 if(going===1&&!opened&&t>=.842){opened=true;portal.dispatchEvent(new Event("opening"))}
 try{
  project();
  if(t<.96)paint();
  raf=requestAnimationFrame(frame)
 }catch(error){
  console.warn("Finishing the transition without the lens effect.",error);
  finish()
 }
}
function frame(now){
 if(!since)since=now;
 t=cl(at+going*(now-since)/7500);
 if(going===1?t===1:t===0){finish();return}
 advance()
}
function run(direction,instant=false){
 if(!ready||playing)return;
 closeMenu();going=direction;playing=true;at=t;since=0;
 clearTimeout(timer);
 front.scrollTo({top:0,behavior:'instant'});
 if(direction>0){opened=false;tell(false,true)}else still=portal.classList.contains("is-still");
 if(reduced||still||instant){finish();return}
 stage.classList.add('in-flight');stage.classList.remove('arrived');
 front.inert=portal.inert=true;
 skip.hidden=false;skip.focus({preventScroll:true});
 deadline=setTimeout(()=>{if(playing)finish()},8100);advance()
}
$('door').onclick=$('cam').onclick=e=>{fromButton=e.currentTarget;run(1)};
skip.onclick=()=>{if(playing)finish()};
window.addEventListener('hashchange',()=>{
 if(location.hash==='#contact'){openEnquiry();return}
 if(enquiry.open)enquiry.close();
 deepLink=location.hash==='#creative';
 if(!ready||(!playing&&deepLink===!!t))return;
 going=deepLink?1:-1;front.scrollTo({top:0,behavior:'instant'});finish(false)
});
function closeMenu(){$('nav').classList.remove('shown');$('menu').setAttribute("aria-expanded","false")}
$('menu').onclick=()=>{let show=$('nav').classList.toggle("shown");$('menu').setAttribute("aria-expanded",String(show))};
$('nav').onclick=closeMenu;
document.addEventListener('keydown',e=>{
 if(enquiry.open||e.key!=='Escape'||!portal.querySelector('.site-menu').hidden||e.target.matches('input,textarea'))return;
 closeMenu();if(playing)skip.click();else if(t===1)leave()
},true);
motion.addEventListener('change',()=>{reduced=motion.matches;if(reduced&&playing)$('skip').click();else paint()});
front.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
 if(a.hash==='#contact'){e.preventDefault();openEnquiry();return}
 const target=$(a.hash.slice(1));if(!target)return;
 e.preventDefault();front.scrollTo({top:target.getBoundingClientRect().top-front.getBoundingClientRect().top+front.scrollTop,behavior:reduced?'instant':'smooth'})
}));
function fit(){
 const h=document.querySelector('h1'),measure=h.querySelector('strong');
 h.style.fontSize='';
 const width=screenBox.clientWidth,limit=width*(M?.883:.487);
 if(measure.offsetWidth>limit)h.style.fontSize=(parseFloat(getComputedStyle(h).fontSize)*limit/measure.offsetWidth)+'px'
}
document.fonts.ready.then(fit);
function init(){
 phase=performance.now();setup();fit();
 if(deepLink){going=1;finish(false)}
 else if(location.hash==='#contact')openEnquiry();
 new ResizeObserver(()=>{
  if(screenBox.clientWidth&&M!==(screenBox.clientWidth<680)){closeMenu();setup()}
  fit()
 }).observe(screenBox);

}

if(document.readyState==="complete")init();else addEventListener("load",init,{once:true});
})();
