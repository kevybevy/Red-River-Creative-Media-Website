(()=>{
'use strict';
const root=document.getElementById('creative'), reel=document.getElementById('reel');
const q=(s,el=root)=>el.querySelector(s),all=(s,el=root)=>Array.from(el.querySelectorAll(s));
const sections=all('section[data-label]',reel);
const [topPage,studio,work,services,people,process,contact]=sections;
const screen=document.createElement('div'),travel=document.createElement('div');
screen.className='film-stage';travel.className='film-travel';travel.setAttribute('aria-hidden','true');
screen.append(...sections);reel.append(screen,travel);
const header=q('.site-header'), menu=q('.site-menu'), trigger=q('.site-header__menu');
const motionButton=q('.site-menu__motion'), reduce=matchMedia('(prefers-reduced-motion:reduce)');
const requestStill=new URLSearchParams(location.search).get('motion')==='off';
const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0;
let noMotion=false;
try{noMotion=localStorage.getItem('rr-motion')==='off'}catch{}
const active=()=>root.classList.contains('active');
const two=n=>String(n).padStart(2,'0');
let W=0,H=0,compact=false,small=false,animated=false,total=0,ctx=null;
let current=null,frame=0,shown=0,lastTime=0,previous=0,retained=null;
const tracks=[], onReset=[];
const at=(s,t)=>s._st.start+(s._st.end-s._st.start)*t;
const playhead=(s,y)=>clamp((y-s._st.start)/Math.max(1,s._st.end-s._st.start));
function addScene(section,length,land,paint){
 const run={start:total,end:total+Math.round(length),progress:-1,paint};
 total=run.end;
 section._st=run;
 section._land=()=>at(section,land);
 tracks.push(run);
}
function sequence(section,length,land,tl){
 addScene(section,length,land,p=>tl.progress(p));
}
function mix(a,b,p){return a+(b-a)*p}
function smooth(x){const t=clamp(x);return t*t*(3-2*t)}
function seedOrder(list,seed){
 const a=Array.from(list),r=rng(seed);
 for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const timeline=()=>gsap.timeline({paused:true});
// Small shared helpers. No dependencies.

/** Seeded random (mulberry32). Same seed = same layout on every load. */
function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const between = (r, a, b) => a + r() * (b - a);

/**
 * Split an element's text into per-character spans for animation.
 * Screen readers get one clean copy of the text; the split copy is hidden.
 */
function splitChars(el) {
  if (el._chars) return el._chars;
  const text = el.textContent.replace(/\s+/g, ' ').trim();
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  const chars = [];
  const words = text.split(' ');
  words.forEach((word, i) => {
    const w = document.createElement('span');
    w.className = 'w';
    for (const c of word) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      w.appendChild(s);
      chars.push(s);
    }
    vis.appendChild(w);
    if (i < words.length - 1) vis.appendChild(document.createTextNode(' '));
  });
  el.append(sr, vis);
  el._chars = chars;
  return chars;
}

/** Seconds to SMPTE-style timecode at 24 fps, starting at hour 01. */
function timecode(frames) {
  const f = Math.floor(frames) % 24;
  const s = Math.floor(frames / 24);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(1 + Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
}


// Rough black marker strokes (reference 1). Generated as stretchable SVGs so
// they work as CSS backgrounds for redactions and as full-screen wipe bars.

function markerSVG(seed, { color = '#0c0c0e', rough = 1 } = {}) {
  const r = rng(seed * 9301 + 49297);
  const n = 34;
  const x0 = 4 + r() * 18;
  const x1 = 996 - r() * 14;
  const top = [];
  const bot = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * (i / n);
    top.push([x, (7 + r() * 13 + (r() < 0.12 ? r() * 10 : 0)) * rough]);
    bot.push([x, 100 - (7 + r() * 13 + (r() < 0.12 ? r() * 10 : 0)) * rough]);
  }
  const pts = [[x0 - 3 - r() * 6, 50 + (r() - 0.5) * 24], ...top, [999 - r() * 3, 46 + (r() - 0.5) * 20], ...bot.reverse()];
  const d = 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L') + 'Z';

  // Faint lighter streaks read as overlapping marker passes.
  let streaks = '';
  for (let s = 0; s < 3; s++) {
    const y = 24 + r() * 52;
    const a = (x0 + 30 + r() * 60).toFixed(0);
    const b = (x1 - 20 - r() * 140).toFixed(0);
    streaks += `<path d='M${a} ${y.toFixed(1)}L${b} ${(y + (r() - 0.5) * 6).toFixed(1)}' stroke='rgba(255,255,255,0.08)' stroke-width='${(2 + r() * 5).toFixed(1)}'/>`;
  }
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 100' preserveAspectRatio='none'><path d='${d}' fill='${color}'/>${streaks}</svg>`;
}

const svgURI = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const marker = (seed, opts) => svgURI(markerSVG(seed, opts));

/**
 * Fill a .wipe container with overlapping horizontal marker bars that,
 * together, cover the whole viewport. Same seed = identical bars, which is
 * how the hero's exit and the redact page's entrance line up seamlessly.
 */
function buildWipe(container, { count = 7, seed = 1 } = {}) {
  container.innerHTML = '';
  const h = 100 / count;
  const bars = [];
  for (let i = 0; i < count; i++) {
    const b = document.createElement('div');
    b.className = 'wipe__bar';
    b.style.top = `${i * h - h * 0.8}%`;
    b.style.height = `${h * 2.6}%`;
    b.style.backgroundImage = marker(seed + i * 7, { rough: 0.8 });
    container.appendChild(b);
    bars.push(b);
  }
  return bars;
}

const hero=(()=>{
// 00 HERO
// Load: the mono text decodes in, the logo un-blurs, the camera and chair rise.
// Scroll (pinned): the credits scatter like broken type, the sky drains to
// paper, a marker redacts "RedRiver" (leaving "media"), then marker bars
// black out the screen. The redact scene starts from that same black.
//
// Every scroll tween states its start values explicitly (fromTo with
// immediateRender: false). Otherwise a tween could record the load intro's
// half-finished opacity as its start, and scrolling back up would leave the
// camera, mark and cue invisible.

const section = root.querySelector('.hero');
const q = (s) => section.querySelector(s);
let chars = [];
let bars = [];
let logoBar;

const WIPE_SEED = 11; // shared with redact.js

function build() {
  section.querySelectorAll('[data-split]').forEach((el) => chars.push(...splitChars(el)));
  bars = buildWipe(q('.wipe--out'), { count: 7, seed: WIPE_SEED });

  logoBar = document.createElement('span');
  logoBar.className = 'logo-redact';
  logoBar.setAttribute('aria-hidden', 'true');
  logoBar.style.backgroundImage = marker(3, { rough: 0.9 });
  q('.hero__word-rr').appendChild(logoBar);
}


let intro=null,clock=0,epoch=0;
const clockEl=q('[data-timecode]');
function ticking(visible){
 const run=visible&&active()&&!document.hidden&&animated;
 if(!run){clearInterval(clock);clock=0;return}
 if(clock)return;
 epoch=epoch||performance.now();
 clock=setInterval(()=>{clockEl.textContent=timecode((performance.now()-epoch)*.024)},1000/24)
}
const actual=[];
function settle(){
 if(!intro)return;
 intro.progress(1).kill();intro=null;
 chars.forEach((el,i)=>{el.textContent=actual[i];el.style.visibility=''})
}
function enter(){
 if(!animated||shown>1||intro)return;
 if(!actual.length)chars.forEach(el=>actual.push(el.textContent));
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#+*';
 let prev=-1;
 const state={p:0};
 intro=gsap.timeline({defaults:{ease:'power3.out'}});
  intro
    .from('.hero__sky', { opacity: 0, duration: 1.1, ease: 'none' })
    .from('.hero__mark', { opacity: 0, scale: 0.5, duration: 0.9 }, 0.1)
    .from('.hero__lockup', { opacity: 0, y: 12, filter: 'blur(10px)', duration: 1.1 }, 0.2)
    .from('.hero__line', { opacity: 0, y: 8, duration: 0.8 }, 0.45)
    .from('.set-camera, .set-chair', { opacity: 0, y: 40, duration: 1.1, stagger: 0.15 }, 0.35)
    .from(['.hero__rec', '.hero__cue'], { opacity: 0, duration: 0.6, stagger: 0.1 }, 0.8);

 intro.to(state,{p:1,duration:1,ease:'none',onUpdate(){
  const n=Math.round(state.p*25);if(n===prev)return;prev=n;
  chars.forEach((el,i)=>{
   const u=(state.p-.74*i/chars.length)/.26;
   if(u<0){el.style.visibility='hidden';return}
   el.style.visibility='';
   const c=u>=1?actual[i]:alphabet[(i*47+n*11)%alphabet.length];
   if(el.textContent!==c)el.textContent=c
  })
 }},.23);
 chars.forEach(el=>el.style.visibility='hidden');
}
function animate(){
  // Scroll-out
  const r = rng(42);
  const scatter = chars.map(() => ({
    x: between(r, -0.42, 0.42),
    y: between(r, -0.35, 0.45),
    rot: between(r, -70, 70),
    o: between(r, 0.1, 1),
  }));
  const vw = () => W;
  const vh = () => H;
  const ir = { immediateRender: false };


  const tl=timeline();
  tl.fromTo('.hero__cue', { opacity: 1 }, { opacity: 0, duration: 0.08, ...ir }, 0)
    .fromTo('.set-camera', { x: 0, y: 0, rotate: 0, opacity: 1 }, { x: () => -vw() * 0.25, y: 60, rotate: -8, opacity: 0, duration: 0.45, ease: 'power2.in', ...ir }, 0)
    .fromTo('.set-chair', { x: 0, y: 0, rotate: 0, opacity: 1 }, { x: () => vw() * 0.25, y: 80, rotate: 10, opacity: 0, duration: 0.45, ease: 'power2.in', ...ir }, 0.02)
    .fromTo('.hero__mark', { rotate: 0, scale: 1, opacity: 1 }, { rotate: 220, scale: 3, opacity: 0, duration: 0.45, ...ir }, 0)
    .fromTo('.hero__line', { opacity: 1, y: 0 }, { opacity: 0, y: -14, duration: 0.2, ...ir }, 0.04)
    .fromTo(seedOrder(chars,42), { x: 0, y: 0, rotate: 0, opacity: 1 }, {
      x: (i) => scatter[i].x * vw(),
      y: (i) => scatter[i].y * vh(),
      rotate: (i) => scatter[i].rot,
      opacity: (i) => scatter[i].o,
      duration: 0.5,
      ease: 'power2.in',
      stagger: { each: 0.003 },
      ...ir,
    }, 0.04)
    .fromTo('.hero__rec', { x: 0, skewX: 0, opacity: 1 }, { x: () => -vw() * 0.3, skewX: 30, opacity: 0, duration: 0.3, ease: 'power3.in', ...ir }, 0.1)
    .fromTo('.hero__sky', { opacity: 1 }, { opacity: 0, duration: 0.35, ...ir }, 0.1)
    .fromTo(logoBar, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.16, ease: 'power1.inOut' }, 0.32)
    .fromTo('.hero__logo', { scale: 1 }, { scale: 1.35, duration: 0.5, ease: 'power1.in', ...ir }, 0.3)
    .fromTo(bars, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.26, stagger: 0.034, ease: 'power1.inOut' }, 0.56);


 sequence(section,compact?Math.max(640,H*.99):H*1.2,0,tl)
}
return {build,animate,enter,settle,ticking,WIPE_SEED};
})();

const redact=(()=>{
const WIPE_SEED=hero.WIPE_SEED;
// 01 REDACT (reference 1)
// Starts black (same bars the hero ended on), the bars peel away to a book
// page, marker strokes black out most of the text in reading order, and only
// the kept phrases survive and hold on their own for a while. A photocopier
// scan bar then wipes the page away; the work reel "prints" in after it.
//
// Small or short screens: the page never renders below MIN_SCALE. If it is
// then taller than the screen, the view pans down the page as the strokes
// land, then glides back to the first kept phrase and reads down through the
// kept lines while they hold, so the whole kept message can be read and a
// menu jump lands on its first line.

const section = root.querySelector('.redact');
const page = section.querySelector('.redact__page');
let xs = [];
let bars = [];

const MIN_SCALE = 0.9;

const WORDS_PER_STROKE = 6;

function build() {
  // Break each redacted phrase into short strokes so they draw one by one.
  section.querySelectorAll('.x').forEach((x, xi) => {
    const words = x.textContent.trim().split(/\s+/);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < words.length; i += WORDS_PER_STROKE) {
      const s = document.createElement('span');
      s.className = 'x';
      s.textContent = words.slice(i, i + WORDS_PER_STROKE).join(' ') + (i + WORDS_PER_STROKE < words.length ? ' ' : '');
      s.style.setProperty('--marker', marker(xi * 31 + i + 5));
      frag.appendChild(s);
    }
    x.replaceWith(frag);
  });
  xs = [...section.querySelectorAll('.x')];
  bars = buildWipe(section.querySelector('.wipe--in'), { count: 7, seed: WIPE_SEED });

}

// Clear of the Menu chip above; a little air below (the HUD steps aside on tall pages).
const TOP = 60;
const BOTTOM = 20;

function animate({ motion, compact }) {
  if (!motion) return;

  // Fit the page to the screen, but never below MIN_SCALE; measure what is left over.
  let overflow = 0;
  let keptFrom = 0; // page y while the first kept phrase sits under the Menu chip
  let keptTo = 0; // page y while the last kept phrase sits at the bottom
  const fit = () => {
    gsap.set(page, { scale: 1, y: 0 });
    const stage = H * 0.88;
    const s = Math.min(1, (W - 24) / page.offsetWidth, Math.max(stage / page.offsetHeight, W <= 760 ? 1 : MIN_SCALE));
    gsap.set(page, { scale: s });
    overflow = Math.max(0, page.offsetHeight * s - stage);
    section.classList.toggle('is-tall', overflow > 0);
    keptFrom = keptTo = 0;
    if (!overflow) return;
    // Kept phrases in page coordinates (layout values, unaffected by transforms).
    const ks = [...page.querySelectorAll('.k')];
    const top = Math.min(...ks.map((k) => k.offsetTop));
    const bottom = Math.max(...ks.map((k) => k.offsetTop + k.offsetHeight));
    const vh = H;
    const pageH = page.offsetHeight;
    const onScreen = (py) => vh / 2 + (py - pageH / 2) * s; // with y = 0 (the page is centered)
    const clampY = (y) => Math.max(-overflow / 2 - vh * 0.06, Math.min(overflow / 2 + vh * 0.06, y));
    if ((bottom - top) * s <= vh - TOP - BOTTOM) {
      keptFrom = keptTo = clampY((TOP + vh - BOTTOM) / 2 - onScreen((top + bottom) / 2));
    } else {
      keptFrom = clampY(TOP - onScreen(top));
      keptTo = clampY(vh - BOTTOM - onScreen(bottom));
    }
  };
  fit();
  gsap.set(bars, { clipPath: 'inset(0 0% 0 0%)' });

  // Phones get a longer clean reading beat; tall pages also read down before marking.
  // Proportional pin travel preserves the later animation's original pace.
  const lead = compact ? (overflow > 0 ? 0.9 : 0.55) : 0;
  const tl=timeline();
  if (compact) tl.set(page, { y: () => overflow / 2 }, 0);
  // Tall phones first read down the clean page, then return for the marker pass.
  // Increasing pin travel with the lead keeps the later choreography at its original pace.
  if (compact && overflow > 0) {
    tl.fromTo(page, { y: () => overflow / 2 }, { y: () => -overflow / 2, duration: 0.4, ease: 'none', immediateRender: false }, 0.24)
      .to(page, { y: () => overflow / 2, duration: 0.11, ease: 'power2.inOut' }, 0.78);
  }
  // Desktop phases: peel, strokes, kept lines, scan. Compact adds lead before strokes onward.
  tl.to(bars, { clipPath: 'inset(0 0% 0 100%)', duration: 0.08, stagger: 0.008, ease: 'power2.inOut' }, 0)
    .fromTo(page, { rotate: -2.5, yPercent: 6 }, { rotate: 0, yPercent: 0, duration: 0.14, ease: 'power2.out' }, 0)
    .to(xs, { '--p': '100%', duration: 0.04, stagger: 0.38 / xs.length, ease: 'none' }, 0.12 + lead)
    // tall page: pan down it in step with the strokes (no-op when it fits)
    .fromTo(page, { y: () => overflow / 2 }, { y: () => -overflow / 2, duration: 0.44, ease: 'none' }, compact ? 0.12 + lead : 0.1)
    // tall page: back up to the first kept phrase, then read down the kept lines (no-op when it fits)
    .fromTo(page, { y: () => -overflow / 2 }, { y: () => keptFrom, duration: 0.07, ease: 'power2.inOut', immediateRender: false }, 0.56 + lead)
    .fromTo(page, { y: () => keptFrom }, { y: () => keptTo, duration: 0.2, ease: 'none', immediateRender: false }, 0.63 + lead)
    .fromTo('.redact__page .k--red', { color: '#111014' }, { color: '#900000', duration: 0.04 }, 0.56 + lead)
    .to(page, { rotate: 1.2, duration: 0.1 }, 0.58 + lead)
    // photocopier scan
    .fromTo('.redact__scan', { y: 0, yPercent: -110 }, { y: () => H * 1.5, duration: 0.14, ease: 'none' }, 0.84 + lead)
    .to(page, { opacity: 0.12, filter: 'contrast(4) grayscale(1)', yPercent: -4, duration: 0.14, ease: 'none' }, 0.86 + lead)
    .set({}, {}, 1 + lead);


  const length=compact? Math.max(660,H)*1.53*(1+lead):H*2.3;
  // The page starts to emerge behind the trailing edge of the same seven
  // strokes. Both sides of the cut are still linked to the scroll position.
  const start=total,preRoll=start*.33,finish=.14/(1+lead);
  addScene(section,length,compact?.22/(1+lead):overflow?.64:.66,p=>{
    const t=clamp((shown-start+preRoll)/(finish*length+preRoll));
    tl.progress(p<finish?finish*t:p)
  });
  section._st.early=preRoll;
  if(compact)section._stops=()=>[{y:section._land(),label:'Studio, the page'},{y:at(section,((overflow?.64:.66)+lead)/(1+lead)),label:'Studio, redacted'}];
}
return {build,animate};
})();

const collage=(()=>{
// 02 COLLAGE (reference 3)
// Pinned horizontal reel. It opens by "printing" the opener image and the
// title under a scan line (picking up the studio page's scan), holds, then
// the reel moves. Posters start as harsh photocopies and develop into color
// as they reach the middle. Thin rules, arcs and a curve draw across the reel.
//
// Phones (both orientations) get a stop-motion reel instead of a constant
// slide: one film per screen, and the reel comes to rest on each film, poster
// and credits fully in view for a stretch of native vertical scrolling.

const section = root.querySelector('.collage');
const track = section.querySelector('.collage__track');
const svg = section.querySelector('.collage__lines');
const opener = section.querySelector('.collage__index');

/** Wide, short screens: keep the opener photo above the kicker and title. */
function fitOpener() {
  opener.style.height = '';
  const kicker = section.querySelector('.collage__intro .kicker').getBoundingClientRect().top;
  const r = opener.getBoundingClientRect();
  const room = Math.round(kicker - r.top - 24);
  if (r.height > room) opener.style.height = `${Math.max(60, room)}px`;
}

function build() {
  section.querySelectorAll('.plate__fig img').forEach((img, i) => {
    const fig = img.closest('.plate__fig');
    fig.style.setProperty('--ar', img.getAttribute('width') / img.getAttribute('height'));
    fig.style.rotate = `${[-1.2, 0.8, -0.6, 0.4][i % 4]}deg`; // slightly misaligned on the glass
  });
}

/** Lines are drawn in real pixels so strokes stay crisp at any size. */
function drawLines(w, h) {
  const r = rng(7);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  let s = '';
  for (let i = 0; i < 11; i++) {
    const y = between(r, 0.06, 0.94) * h;
    const x = between(r, 0, 0.9) * w;
    const len = between(r, 0.04, 0.22) * w;
    s += `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x + len).toFixed(0)}" y2="${(y + between(r, -3, 3)).toFixed(0)}" class="${r() < 0.2 ? 'heavy' : ''}"/>`;
  }
  for (let i = 0; i < 5; i++) {
    const cx = between(r, 0.08, 0.92) * w;
    const cy = between(r, 0.65, 1.2) * h;
    const rad = between(r, 0.3, 0.7) * h;
    const a1 = Math.PI * between(r, 1.05, 1.3);
    const a2 = Math.PI * between(r, 1.7, 1.95);
    const p = (a) => `${(cx + Math.cos(a) * rad).toFixed(0)} ${(cy + Math.sin(a) * rad).toFixed(0)}`;
    s += `<path d="M${p(a1)} A${rad.toFixed(0)} ${rad.toFixed(0)} 0 0 1 ${p(a2)}"/>`;
  }
  // the S-curve from reference 3
  for (let i = 0; i < 2; i++) {
    const x = between(r, 0.2, 0.8) * w;
    const y = between(r, 0.55, 0.85) * h;
    const lw = between(r, 0.12, 0.2) * w;
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} C${(x + lw * 0.6).toFixed(0)} ${y.toFixed(0)} ${(x + lw * 0.5).toFixed(0)} ${(y - h * 0.18).toFixed(0)} ${(x + lw).toFixed(0)} ${(y - h * 0.2).toFixed(0)}"/>`;
  }
  svg.innerHTML = s;
  svg.querySelectorAll('line, path').forEach((p) => p.setAttribute('pathLength', '1'));
}

/** Phones stack poster over copy. Where that column is taller than the screen,
 *  shorten the poster so the whole plate, credits included, stays in view.
 *  Compact layouts keep clear of the Menu chip above and Previous/Next below. */
function fitPlates(compact) {
  const room = H - (compact ? 112 : 96); // header chip above, HUD or reel nav below
  section.querySelectorAll('.plate').forEach((plate) => {
    const fig = plate.querySelector('.plate__fig');
    fig.style.height = '';
    const cs = getComputedStyle(plate);
    if (cs.flexDirection !== 'column') {
      if (compact && fig.offsetHeight > room) fig.style.height = `${room}px`;
      // In a narrow landscape row, a smaller poster gives long credits room
      // to wrap above the reel controls without reducing their type size.
      const copy = plate.querySelector('.plate__copy');
      const copyRoom = H - 80;
      if (compact && copy.offsetHeight > copyRoom) {
        let low = 64, high = fig.offsetHeight;
        fig.style.height = `${low}px`;
        if (copy.offsetHeight <= copyRoom) {
          for (let i = 0; i < 8; i++) {
            const mid = (low + high) / 2;
            fig.style.height = `${mid}px`;
            if (copy.offsetHeight <= copyRoom) low = mid;
            else high = mid;
          }
        }
        fig.style.height = `${low}px`;
      }
      return;
    }
    const copy = plate.querySelector('.plate__copy').offsetHeight;
    const over = fig.offsetHeight + (parseFloat(cs.rowGap) || 0) + copy - room;
    if (over > 0) fig.style.height = `${Math.max(compact && H <= 520 ? 64 : H * 0.2, fig.offsetHeight - over)}px`;
  });
}


function animate({compact}){
  const plates=[...section.querySelectorAll('.plate')];
  const count=section.querySelector('.reel-nav__count');
  for(const el of plates)el.querySelector('img').loading='eager';
  fitPlates(compact);
  fitOpener();
  drawLines(track.scrollWidth,track.clientHeight);
  const distance=Math.max(1,track.scrollWidth-W);
  // Resolve all layout measurements once. The playhead only writes transforms.
  const bounds=plates.map(p=>({l:p.offsetLeft,w:p.offsetWidth}));
  const stops=bounds.map(box=>clamp(box.l+box.w/2-W/2,0,distance));
  const page=compact?Math.max(520,H):H;
  const hold=page*(compact?.48:.55);
  const move=compact?page*.30:0, rest=page*.39;
  const spacing=move+rest,exit=page*.20;
  const travelPx=compact?plates.length*spacing:distance*.80;
  const length=hold+travelPx+exit;
  const center=i=>hold+(compact?i*spacing+move+rest*.5:travelPx*stops[i]/distance);
  const intro=timeline()
    .fromTo('.collage__index', { '--print': '22%', '--scan': 1 }, { '--print': '100%', '--scan': 0, duration: 0.5, ease: 'none' }, 0)
    .fromTo('.collage__intro h2', { opacity: 0.25, y: 18 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0)
    .fromTo('.collage__lede', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.3)
    .fromTo('.collage__rule', { scaleY: 0, transformOrigin: 'top' }, { scaleY: 1, duration: 0.2 }, 0.35)
    .set({}, {}, 1);

  const lines = gsap.timeline({ paused: true })
    .fromTo(svg.querySelectorAll('line, path'), { strokeDasharray: 1, strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 0.25, stagger: 0.04, ease: 'none' }, 0)
    .set({}, {}, 1);
  const develop = plates.map((plate) => gsap.timeline({ paused: true })
    .to(plate.querySelector('img'), { filter: 'grayscale(0) contrast(1) brightness(1)', ease: 'none', duration: 1 }, 0)
    .to(plate.querySelector('.photocopy'), { opacity: 0.18, ease: 'none', duration: 1 }, 0)
    .fromTo(plate.querySelector('.plate__copy'), { y: 50, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 0.8 }, 0.2));


  const translate=gsap.quickSetter(track,'x','px'),shift=gsap.quickSetter(opener,'x','px');
  const fade=gsap.quickSetter(track,'opacity');
  let now=-2, lastX=Infinity;
  function render(p){
    const elapsed=p*length;
    const u=clamp(elapsed-hold,0,travelPx);
    const t=u/travelPx;
    let x=distance*t;
    if(compact){
      const i=Math.min(plates.length-1,Math.floor(u/spacing));
      x=mix(i===0?0:stops[i-1],stops[i],smooth((u-spacing*i)/move))
    }
    intro.progress(clamp(elapsed/hold));
    lines.progress(t);
    shift(W*.12*clamp(t/.30));
    fade(1-smooth((elapsed-hold-travelPx)/exit));
    if(x===lastX)return;
    lastX=x;
    translate(-x);
    let nearest=-1,min=W*.49;
    for(let i=0;i<plates.length;i++){
      const box=bounds[i],left=box.l-x;
      develop[i].progress(clamp((W*.85-left)/(W*.30+box.w*.5)));
      const dx=Math.abs(x-stops[i]);
      if(dx<min){min=dx;nearest=i}
    }
    if(nearest!==now){
      now=nearest;
      count.textContent=now<0?'4 films':two(now+1)+' / '+two(plates.length);
      plates.forEach((p,i)=>{p.inert=compact&&i!==now});
    }
  }
  addScene(section,length,(hold*.94)/length,render);
  section._item=i=>section._st.start+center(clamp(i,0,plates.length-1));
  section._itemNow=()=>now<0?undefined:now;
  onReset.push(()=>{
    track.style.removeProperty('transform');track.style.removeProperty('opacity');
    opener.style.removeProperty('transform');opener.style.removeProperty('height');
    plates.forEach(p=>{p.inert=false;p.querySelector('.plate__fig').style.removeProperty('height')});
  });
}
return {build,animate};
})();

const type=(()=>{
// 03 TYPEWRITER (references 2 and 6)
// Service titles arrive as scattered typewriter characters and lock into
// lines. Broken fragments of the same words litter the sheet and jitter.
// While the list is locked the fragments fade back so every line reads clean.
// On the way out the letters fall off the page.

const section = root.querySelector('.type');
const noise = section.querySelector('.type__noise');
let chars = [];
let frags = [];

function breakText(r, text) {
  // Drop, double and space out letters so it reads like a failing typewriter.
  let out = '';
  for (const c of text) {
    const x = r();
    if (x < 0.12) out += ' ';
    else if (x < 0.18) out += c + c;
    else if (x < 0.24) out += c + ' ';
    else out += c;
  }
  return out;
}

let words = [];

function build() {
  section.querySelectorAll('.type__t').forEach((el) => chars.push(...splitChars(el)));
  words = [...section.querySelectorAll('.type__t .sr-only, .type__d')]
    .map((e) => e.textContent.toLowerCase())
    .join(' ')
    .split(/\s+/);
}

/** Broken typewriter fragments for the current viewport (rebuilt on each matchMedia run). */
function buildNoise(small) {
  noise.textContent = '';
  frags = [];
  const r = rng(99);
  const count = small ? 22 : 70;
  for (let i = 0; i < count; i++) {
    const start = (r() * (words.length - 4)) | 0;
    const text = breakText(r, words.slice(start, start + 1 + ((r() * 3) | 0)).join(' '));
    const span = document.createElement('span');
    span.textContent = text;
    if (r() < 0.3) {
      const blk = document.createElement('i');
      blk.className = 'blk';
      blk.style.width = `${between(r, 0.6, 3.2).toFixed(2)}em`;
      r() < 0.5 ? span.prepend(blk) : span.append(blk);
    }
    if (r() < 0.12) span.style.textDecoration = 'line-through';
    if (r() < 0.1) span.style.textDecoration = 'underline';
    span.style.left = `${between(r, -4, 92).toFixed(1)}%`;
    span.style.top = `${between(r, 2, 96).toFixed(1)}%`;
    span.style.fontSize = `${between(r, 10, 17).toFixed(0)}px`;
    span.style.opacity = between(r, 0.15, small ? 0.45 : 0.7).toFixed(2);
    span.style.letterSpacing = `${between(r, -0.05, 0.3).toFixed(2)}em`;
    noise.appendChild(span);
    frags.push(span);
  }
}

function animate({ motion, small, compact }) {
  if (!motion) { noise.textContent = ''; frags = []; return; }
  buildNoise(small);

  const r = rng(5);
  const into = chars.map(() => ({ x: between(r, -0.45, 0.45), y: between(r, -0.42, 0.42), rot: between(r, -90, 90), o: between(r, 0.15, 1) }));
  const out = chars.map(() => ({ x: between(r, -0.08, 0.08), y: between(r, 0.5, 0.95), rot: between(r, -140, 140) }));
  const jit = frags.map(() => between(r, -60, 60));
  const vw = () => W;
  const vh = () => H;
  const lis = section.querySelectorAll('.type__list li');
  const descs = section.querySelectorAll('.type__d');
  const nums = section.querySelectorAll('.type__n');

  // Short screens: shrink the sheet just enough to keep the whole list on screen.
  const sheet = section.querySelector('.type__sheet');
  const fit = () => {
    gsap.set(sheet, { scale: 1 });
    // Header chip above, breathing room below (less on landscape phones, where every px counts).
    const room = H - (H <= 520 ? 56 : 72);
    gsap.set(sheet, { scale: Math.min(1, room / sheet.offsetHeight), transformOrigin: '50% 50%' });
  };
  fit();

  const fragO = frags.map((f) => +f.style.opacity);
  const tl=timeline();
  // Timing (fraction of the pin):
  //   0 to 0.34   letters fly in and lock; rules, numbers and kicker appear
  //   0.24 to 0.39 descriptions type out (all complete by 0.39)
  //   0.40 to 0.66 CLEAN HOLD: every line complete and still, noise faded back
  //   0.66 to 0.76 noise returns; the rows stay still (no sideways jump)
  //   0.76 to 1.0 everything falls off the page
  const cast=seedOrder(chars,5);
  tl.fromTo(cast, {
      x: (i) => into[i].x * vw(), y: (i) => into[i].y * vh(), rotate: (i) => into[i].rot, opacity: (i) => into[i].o,
    }, {
      x: 0, y: 0, rotate: 0, opacity: 1,
      duration: 0.26, ease: 'power3.out', stagger: { each: 0.08 / chars.length },
    }, 0)
    .fromTo('.type .kicker', { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0.03)
    .fromTo(lis, { '--rule': 0 }, { '--rule': 1, duration: 0.12, stagger: 0.025, ease: 'power1.inOut' }, 0.04)
    .fromTo(nums, { opacity: 0 }, { opacity: 1, duration: 0.04, stagger: 0.02, ease: 'steps(1)' }, 0.2)
    .fromTo(descs, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.07, stagger: 0.015, ease: 'steps(14)' }, 0.24)
    .to(frags, { x: (i) => jit[i], duration: 0.7, ease: 'sine.inOut' }, 0)
    .to(frags, { opacity: 0.06, duration: 0.06, ease: 'none' }, 0.24)
    .to(frags, { opacity: (i) => fragO[i], duration: 0.03, ease: 'steps(2)' }, 0.66)
    // fall apart
    .to(cast, {
      x: (i) => out[i].x * vw(), y: (i) => out[i].y * vh(), rotate: (i) => out[i].rot, opacity: 0,
      duration: 0.2, ease: 'power2.in', stagger: { each: 0.04 / chars.length },
    }, 0.76)
    .to([descs, nums, '.type .kicker'], { opacity: 0, duration: 0.08, ease: 'steps(3)' }, 0.77)
    .to(lis, { '--rule': 0, duration: 0.1 }, 0.8)
    .to(frags, { y: () => between(r, 40, 220), opacity: 0, duration: 0.18, stagger: { each: 0.001 }, ease: 'power2.in' }, 0.8)
    .set({}, {}, 1);
  // Phones have no free margin around the list: the slate debris dims while the
  // lines type out, and during the clean hold the leftover fragments and debris
  // clear completely, so nothing ghosts behind the copy. Both return for the exit.
  if (compact || H < 560) {
    tl.to('.debris__field', { opacity: 0.15, duration: 0.05 }, 0.24)
      .to([root.querySelector('.debris__field'), ...frags], { opacity: 0, duration: 0.02 }, 0.37)
      .to('.debris__field', { opacity: 1, duration: 0.04 }, 0.66);
  }


  sequence(section,compact?Math.max(920,H*1.49):H*2,.53,tl)
}
return {build,animate};
})();

const portrait=(()=>{
// 04 PEOPLE (references 4 and 5)
// Janelle and Dru as stippled particle portraits on a canvas. Each one
// gathers out of loose grain, holds, then blows apart sideways like the
// dissolving silhouette reference. Tunables are in CONFIG.
//
// The canvas only redraws when scroll progress changes (no idle loop).

const CONFIG = {
  sources: Array.from(root.querySelectorAll('.person__photo'),el=>el.src),
  // Per photo tone mapping. Luminance is stretched from lo..hi to 0..1, then
  // ink = (1 - L)^gamma, plus `edge` x how much darker a pixel is than its
  // surroundings (keeps eyes, brows and mouth on bright faces).
  tone: [
    { lo: 0.0, hi: 0.7, gamma: 2.4, edge: 8 },
    { lo: 0.0, hi: 0.7, gamma: 2.4, edge: 8 },
  ],
  particles: { desktop: 26400, mobile: 17600 },
  ink: '#111014',
  // timeline windows (0..1 of the pinned scroll). Janelle's window starts
  // before 0 so a face is already forming on the first frame of the pin.
  phases: [
    { assemble: [-0.1, 0.18], dissolve: [0.42, 0.56], dir: -1 },
    { assemble: [0.5, 0.7], dissolve: [0.86, 1.0], dir: 1 },
  ],
};

const section = root.querySelector('.people');
const canvas = section.querySelector('.people__canvas');
const ctx = canvas.getContext('2d');
const people = [...section.querySelectorAll('.person')];
// Per person: { pts, trig } once the photo is sampled, null until then or if it failed.
let portraits = [null, null];
let W = 0, H = 0, dpr = 1, layout = [];
let progress = 0;

// Per person: a promise for the decoded photo. Cleared on failure so a rebuild retries.
const images = [];

/** Load and decode off the main thread, so drawing it later does not decode inline. */
function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

/** Separable box blur on a Float32Array luminance map. */
function blur(src, S, rad) {
  const tmp = new Float32Array(S * S);
  const out = new Float32Array(S * S);
  const w = rad * 2 + 1;
  for (let y = 0; y < S; y++) {
    let acc = 0;
    for (let x = -rad; x <= rad; x++) acc += src[y * S + clamp(x, 0, S - 1)];
    for (let x = 0; x < S; x++) {
      tmp[y * S + x] = acc / w;
      acc += src[y * S + Math.min(S - 1, x + rad + 1)] - src[y * S + Math.max(0, x - rad)];
    }
  }
  for (let x = 0; x < S; x++) {
    let acc = 0;
    for (let y = -rad; y <= rad; y++) acc += tmp[clamp(y, 0, S - 1) * S + x];
    for (let y = 0; y < S; y++) {
      out[y * S + x] = acc / w;
      acc += tmp[Math.min(S - 1, y + rad + 1) * S + x] - tmp[Math.max(0, y - rad) * S + x];
    }
  }
  return out;
}

/** Wait for an idle moment (or the next tick where idle callbacks are missing). */
const idle = () => new Promise((res) => (window.requestIdleCallback
  ? window.requestIdleCallback(() => res(), { timeout: 200 })
  : setTimeout(res, 16)));

/** Rejection-sample the photo's ink into particle home positions. Runs in
 *  slices of about 3ms with idle gaps between, so scrolling never stalls on it. */
async function sample(img, count, seed, tone) {
  const S = 220;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, S, S);
  const data = g.getImageData(0, 0, S, S).data;
  const lum = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) lum[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
  const soft = blur(lum, S, 4);
  await idle();

  const r = rng(seed);
  const out = new Float32Array(count * 4); // x, y (-0.5..0.5), size, random
  let n = 0;
  let guard = 0;
  let until = performance.now() + 3;
  while (n < count && guard < count * 80) {
    guard++;
    if ((guard & 1023) === 0 && performance.now() > until) {
      await idle();
      until = performance.now() + 3;
    }
    const x = r() * S;
    const y = r() * S;
    const i = (y | 0) * S + (x | 0);
    const L = lum[i];
    // Soft oval vignette keeps the person and loses the room.
    const dx = (x / S - 0.5) / 0.4;
    const dy = (y / S - 0.5) / 0.56;
    const v = clamp((1.15 - Math.hypot(dx, dy)) * 2.2);
    const Ln = clamp((L - tone.lo) / (tone.hi - tone.lo));
    const ink = clamp(Math.pow(1 - Ln, tone.gamma) + Math.max(0, soft[i] - L) * tone.edge) * v;
    if (r() < ink) {
      out[n * 4] = x / S - 0.5;
      out[n * 4 + 1] = y / S - 0.5;
      out[n * 4 + 2] = r() < 0.03 ? 2 + r() * 1.6 : 0.8 + r() * 0.9;
      out[n * 4 + 3] = r();
      n++;
    }
  }
  return out.subarray(0, n * 4);
}

/** The scatter and blow-away angles depend only on a particle's random value,
 *  so they are worked out once here, not for every particle on every frame.
 *  Kept at full precision: the drawn positions are exactly what they were. */
function angles(pts) {
  const n = pts.length / 4;
  const out = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const q = pts[i * 4 + 3];
    const ang = q * 44.8;
    out[i * 3] = Math.cos(ang);
    out[i * 3 + 1] = Math.sin(ang * 1.7);
    out[i * 3 + 2] = Math.sin(q * 91.7);
  }
  return out;
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1750000/(section.clientWidth*section.clientHeight)));
  W = section.clientWidth;
  H = section.clientHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  if (W >= 480 && W < 761 && H <= 520 && W > H) {
    // Short landscape has room beside the bio, but not above it.
    const size = Math.min(W * 0.34, H - 100);
    layout = [0, 1].map(() => ({ cx: W * 0.79, cy: H * 0.55, size }));
  } else if (W < 761) {
    // Each portrait ends at least 12px above its own bio (kicker included).
    layout = [...section.querySelectorAll('.person')].map((p) => {
      const avail = (p.offsetHeight ? p.offsetTop : H) - 12;
      const size = Math.max(80, Math.min(W * 1.0, H * 0.54, avail - 8));
      return { cx: W * 0.5, cy: Math.min(H * 0.37, avail - size / 2), size };
    });
  } else {
    const size = Math.min(W * 0.42, H * 0.9);
    layout = [{ cx: W * 0.32, cy: H * 0.5, size }, { cx: W * 0.69, cy: H * 0.5, size }];
  }
}


let bitmap, pixels, last=-1, loading=false, enabled=false;
function buffer(){
 resize();
 bitmap=ctx.createImageData(canvas.width,canvas.height);
 pixels=new Uint32Array(bitmap.data.buffer);
 last=-1;
}
// Each particle keeps its original position, size, direction and delay. Blend
// fractional pixel coverage into one image instead of issuing a draw call per dot.
function draw(p,force=false){
 if(!enabled||!bitmap)return;
 progress=p;
 const phase=(p>=.18&&p<=.42)?.25:(p>=.7&&p<=.86)?.74:p;
 if(last===phase&&!force)return;
 last=phase;
 const width=canvas.width,height=canvas.height;
 pixels.fill(0);
 for(let k=0;k<2;k++){
   const portrait=portraits[k];
   if(!portrait)continue;
   const ph=CONFIG.phases[k],L=layout[k];
   const a=clamp((phase-ph.assemble[0])/(ph.assemble[1]-ph.assemble[0]));
   const d=clamp((phase-ph.dissolve[0])/(ph.dissolve[1]-ph.dissolve[0]));
   if(a<=0||d>=1)continue;
   const {pts,trig}=portrait,S=L.size*dpr,cx=L.cx*dpr,cy=L.cy*dpr;
   for(let i=0,j=0;i<pts.length;i+=4,j+=3){
     const hx=pts[i],hy=pts[i+1],q=pts[i+3];
     const f=clamp((a-q*.55)/.45),loose=(1-f)*(1-f)*(1-f);
     const z=clamp((d-((.5-ph.dir*hx)*.6+q*.15))/.25),td=z*z;
     const alpha=(1-loose)*(1-td);
     if(alpha<.03)continue;
     const x=cx+S*(hx+loose*trig[j]*(.5+q)*.90+td*ph.dir*(.3+q*1.4)*1.2);
     const y=cy+S*(hy+loose*trig[j+1]*(.4+q)*.70+td*(trig[j+2]*.5-.2)*.60);
     const size=pts[i+2]*(1+td*1.6)*dpr;
     if(x>=width||y>=height||x+size<0||y+size<0)continue;
     const endX=Math.min(width,x+size),endY=Math.min(height,y+size);
     for(let iy=Math.max(0,y|0);iy<endY;iy++){
       const rowAlpha=alpha*(Math.min(iy+1,endY)-Math.max(iy,y));
       const row=iy*width;
       for(let ix=Math.max(0,x|0);ix<endX;ix++){
         const jx=row+ix, prior=pixels[jx]>>>24;
         const cover=rowAlpha*(Math.min(ix+1,endX)-Math.max(ix,x));
         const ink=prior+(255-prior)*cover+.5;
         pixels[jx]=(ink<<24)|0x141011;
       }
     }
   }
 }
 ctx.putImageData(bitmap,0,0);
}
async function prepare(){
 if(loading||!enabled)return;
 loading=true;
 for(const [i,src] of CONFIG.sources.entries()){
   if(!enabled)break;
   if(portraits[i])continue;
   try{
     const img=await (images[i] ||= loadImage(src));
     const pts=await sample(img,compact?CONFIG.particles.mobile:CONFIG.particles.desktop,17+i,CONFIG.tone[i]);
     if(pts.length)portraits[i]={pts,trig:angles(pts)};
   }catch{images[i]=null}
   if(enabled){
     people[i].classList.toggle('is-photo',!portraits[i]);
     if(current===section)draw(progress,true)
   }
 }
 loading=false
}
function animate({motion,compact}){
 enabled=true;
 if(!ctx){people.forEach(el=>el.classList.add('is-photo'))}
 else{
   buffer();
   people.forEach((el,i)=>el.classList.toggle('is-photo',!portraits[i]));
   idle().then(prepare);
 }
 onReset.push(()=>{enabled=false;bitmap=null;pixels=null;people.forEach(el=>el.classList.remove('is-photo'))});
  const a = section.querySelector('.person--a');
  const b = section.querySelector('.person--b');

  const tl=timeline();
  // Bios hold while their portrait is assembled: Janelle 0.06 to 0.44, Dru 0.56 to 0.96.
  tl.fromTo(a, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.07 }, 0.03)
    .fromTo(a.querySelector('h3'), { letterSpacing: '0.18em' }, { letterSpacing: '-0.035em', duration: 0.1 }, 0.03)
    .to(a, { opacity: 0, y: -30, duration: 0.05 }, 0.44)
    .fromTo(b, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.07 }, 0.52)
    .fromTo(b.querySelector('h3'), { letterSpacing: '0.18em' }, { letterSpacing: '-0.035em', duration: 0.1 }, 0.52)
    .to(b, { opacity: 0, y: -20, duration: 0.04 }, 0.96)
    .set({}, {}, 1);
  // Phones: the portrait fills the screen, so the slate debris steps back.
  if (compact || H < 560) {
    tl.to('.debris__field', { opacity: 0.2, duration: 0.03 }, 0)
      .to('.debris__field', { opacity: 1, duration: 0.02 }, 0.98);
  }


 addScene(section,compact?Math.max(1400,2.06*H):2.6*H,.25,p=>{
   tl.progress(p);draw(p);
 });
 section._item=i=>at(section,i?.74:.25);
 section._itemNow=()=>section._st.progress<.5?0:1;
}
return {animate};
})();

const scrawl=(()=>{
// 05 SCRAWL (reference 7) and the erase to white
// Pencil and ink handwriting builds up across the page while the three steps
// are written in. Ink drops land. At the peak a white circle opens from the
// center and wipes everything away. The contact page fades in on the same
// white as the circle completes, so there is no blank screen in between.

const section = root.querySelector('.scrawl');
const svg = section.querySelector('.scrawl__svg');

/** One line of fake cursive built from looping cycloid "letters". */
function cursive(r, x0, y0, width, size) {
  let d = '';
  let x = x0;
  let y = y0;
  const slant = between(r, 0.15, 0.4);
  while (x < x0 + width) {
    const letters = 2 + ((r() * 7) | 0);
    d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let l = 0; l < letters; l++) {
      const a = size * between(r, 0.45, 0.95);
      const h = size * between(r, 0.5, 1.3) * (r() < 0.14 ? 2.3 : 1) * (r() < 0.08 ? -1.6 : 1);
      const k = r() < 0.6 ? between(r, 1.2, 2.1) : between(r, 0.2, 0.8);
      const steps = 7;
      for (let s = 1; s <= steps; s++) {
        const u = (s / steps) * Math.PI * 2;
        const py = y - (h * (1 - Math.cos(u))) / 2;
        const px = x + (a * (u - k * Math.sin(u))) / (Math.PI * 2) + (y - py) * slant;
        d += `L${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      x += a;
      y += between(r, -0.6, 0.6);
    }
    x += size * between(r, 0.8, 2.2);
  }
  return d;
}

function build() {
  const r = rng(314);
  let s = '';
  // rows of writing
  for (let y = 40; y < 990; y += between(r, 22, 40)) {
    const big = r() < 0.18;
    const size = big ? between(r, 16, 26) : between(r, 7, 12);
    const x0 = between(r, -40, 260);
    const w = between(r, 260, 900);
    s += `<path class="${r() < 0.35 ? 'ink' : 'pencil'}" d="${cursive(r, x0, y, w, size)}"/>`;
  }
  // scratch-outs: dense back and forth strokes
  for (let i = 0; i < 7; i++) {
    const x = between(r, 40, 800);
    const y = between(r, 60, 940);
    const w = between(r, 60, 160);
    let d = `M${x.toFixed(0)} ${y.toFixed(0)}`;
    for (let j = 0; j < 9; j++) d += `L${(x + (j % 2 ? w : 0) + between(r, -6, 6)).toFixed(0)} ${(y + j * 2.2).toFixed(1)}`;
    s += `<path class="ink" d="${d}"/>`;
  }
  // stamped serif letters, like the m m m and A in the reference
  const glyphs = 'mmmmAAZNVmAZ';
  for (let i = 0; i < 16; i++) {
    s += `<text class="stamp" x="${between(r, 20, 940).toFixed(0)}" y="${between(r, 60, 960).toFixed(0)}" font-size="${between(r, 18, 64).toFixed(0)}" opacity="${between(r, 0.35, 0.8).toFixed(2)}" transform="rotate(${between(r, -8, 8).toFixed(1)})">${glyphs[(r() * glyphs.length) | 0]}</text>`;
  }
  // ink drops
  for (let i = 0; i < 12; i++) {
    const cx = between(r, 60, 940);
    const cy = between(r, 80, 920);
    const rad = between(r, 3, 9);
    s += `<g class="drop-g"><circle class="drop" cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${rad.toFixed(1)}"/><circle class="drop" cx="${(cx + between(r, -14, 14)).toFixed(0)}" cy="${(cy + between(r, 6, 20)).toFixed(0)}" r="${(rad * 0.3).toFixed(1)}"/></g>`;
  }
  svg.innerHTML = s;
}

// Clear of the Menu chip above; room for the HUD row below unless the steps pan
// (short screens have no HUD row at all, base.css).
const TOP = 58;
const HUD = 40;
const BOTTOM = 16;

function animate({ motion, compact }) {
  if (!motion) return;

  // If the steps do not fit between the Menu chip and the HUD, they pan up at
  // reading pace once they are written (the HUD steps aside, base.css), so no
  // copy is clipped and nothing sits on it.
  const steps = section.querySelector('.scrawl__steps');
  let from = 0;
  let to = 0;
  const fit = () => {
    gsap.set(steps, { y: 0 });
    const vh = H;
    const h = steps.offsetHeight;
    const clearance = Math.max(TOP, Math.ceil(root.querySelector('.site-header').getBoundingClientRect().height) + 3);
    const top = (vh - h) / 2; // centered by the section's flex layout
    const below = vh <= 520 ? 10 : HUD;
    // Shift that keeps a block of height h between the chip and a bottom margin.
    const nudge = (bottom) => Math.max(0, clearance - top) + Math.min(0, vh - bottom - (top + h));
    let tall = false;
    if (h <= vh - clearance - below) {
      from = to = nudge(below); // fits as it is (desktop: no shift at all)
    } else {
      tall = true; // the HUD steps aside (base.css)
      if (h <= vh - clearance - BOTTOM) from = to = nudge(BOTTOM);
      else { from = clearance - top; to = vh - BOTTOM - (top + h); } // pans while it holds
    }
    section.classList.toggle('is-tall', tall);
  };
  fit();
  const lines = [...svg.querySelectorAll('.pencil, .ink')];
  lines.forEach((p) => p.setAttribute('pathLength', '1'));
  const hands = section.querySelectorAll('.hand');
  const notes = section.querySelectorAll('.scrawl__steps p');


  const tl=timeline();
  // Writing starts on the first frame: kicker and the first hand are already going.
  tl.fromTo(seedOrder(lines,314), { strokeDasharray: 1, strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 0.18, stagger: { each: 0.5 / lines.length }, ease: 'none' }, 0)
    .fromTo('.scrawl__steps .kicker', { opacity: 0 }, { opacity: 1, duration: 0.02 }, 0)
    .fromTo(hands, { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)', duration: 0.1, stagger: 0.12, ease: 'none' }, 0.01)
    .fromTo(notes, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.06, stagger: 0.12 }, 0.07)
    .fromTo(svg.querySelectorAll('.stamp'), { opacity: 0 }, { opacity: (i, el) => +el.getAttribute('opacity'), duration: 0.01, stagger: 0.025, ease: 'steps(1)' }, 0.2)
    .fromTo(svg.querySelectorAll('.drop-g'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.05, stagger: 0.04, ease: 'back.out(3)' }, 0.3)
    // tall steps: start at the top, then read down to the last line (no-op when they fit)
    .fromTo(steps, { y: () => from }, { y: () => from, duration: 0.3, ease: 'none' }, 0.06)
    .fromTo(steps, { y: () => from }, { y: () => to, duration: 0.26, ease: 'none', immediateRender: false }, 0.38)
    // build to a peak
    .to(svg, { scale: 1.12, rotate: -2, duration: 0.25, ease: 'power1.in' }, 0.6)
    .to('.scrawl__steps', { opacity: 0, scale: 0.96, duration: 0.05 }, 0.66)
    // ink flood: the drops spread until the page is black
    .to(svg.querySelectorAll('.drop-g'), { scale: 150, duration: 0.14, stagger: 0.008, ease: 'power2.in' }, 0.7)
    // erase: a white page opens from the center, taking the debris layer with it
    .fromTo('.scrawl__erase', { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(80% at 50% 50%)', duration: 0.11, ease: 'power2.inOut' }, 0.85)
    .to(['.debris__field', '.hud'], { opacity: 0, duration: 0.08 }, 0.84)
    .set(section, { backgroundColor: '#ffffff' }, 0.96)
    // the contact page arrives on the white
    .fromTo(contact, {clipPath:'circle(0% at 50% 50%)',opacity:0}, {clipPath:'circle(80% at 50% 50%)',opacity:1,duration:.107,ease:'power2.inOut'},.882);


  sequence(section,compact?Math.max(H*1.84,1160):H*2.4,from!==to?.39:.5,tl)
}
return {build,animate};
})();

const overlay=(()=>{
// Global layers across the maximalist middle:
//  - film grain gets heavier (CSS var --grain on the .grain layer)
//  - "debris" (slate notes, crop marks, rules, redaction bars) multiplies.
//    It lives in a frame around the edges of the screen. On top of that, any
//    piece that would land on a scene's copy is measured and hidden while that
//    scene is on screen (data-hide + .hold-<scene> on <html>).
//  - a HUD shows a scroll-driven timecode and the current section
//
// The field is rebuilt inside animate(), so it follows the current viewport
// whenever gsap.matchMedia re-runs (rotation, resizing across 760px).

const debris = root.querySelector('.debris');
// --grain is set on the grain layer itself. On <html> every change would restyle
// the whole page on each scroll frame, because custom properties inherit.
const grain = root.querySelector('.grain');
const field = debris.querySelector('.debris__field');
const tcEl = debris.querySelector('[data-hud-tc]');
const labelEl = debris.querySelector('[data-hud-label]');

const TEXTS = [
  'REC', 'TAKE 03', 'TAKE 11', 'ROLL A014', 'CAM A', 'CAM B', '24 FPS', '1/48', 'ISO 800', 'f/2.8',
  'SCENE 12', 'ROOM TONE', 'SOUND SPEED', 'MARK', 'B ROLL', 'SELECTS', 'V2', 'A1', '[REDACTED]',
  'EXHIBIT 4', 'FILE 2011', 'PAGE 11', 'DRAFT', 'FOR THE RECORD', 'INT. HALLWAY', 'EXT. RIVER',
  'MEDIA FOR GOOD', 'MEDIA FOR ALL', 'PRINT', 'NO MINIMUM', 'CUT 01', 'SYNC', 'RUSHES', 'ROOM MIC',
];

// Copy to keep clear, per scene.
const PROTECT = {
  studio: ['.redact__page', '.redact__poem'],
  work: ['.collage__intro .kicker', '.collage__intro h2', '.collage__lede', '.plate', '.reel-nav'],
  services: ['.type .kicker', '.type__t', '.type__d'],
  people: ['.person'],
  process: ['.scrawl__steps .kicker', '.hand', '.scrawl__steps p'],
};

/** A spot in the frame around the content: top/bottom bands or the side margins. */
function edgeSpot(r, wide, small) {
  if (small) {
    if (wide || r() < 0.5) return [between(r, 2, 62), between(r, 1.5, 8)]; // top band, left of the Menu chip
    return [r() < 0.5 ? between(r, 1, 3) : between(r, 95, 97), between(r, 16, 70)];
  }
  if (wide || r() < 0.55) {
    const top = r() < 0.5 ? between(r, 7, 13) : between(r, 84, 90);
    return [between(r, 2, 84), top];
  }
  const left = r() < 0.5 ? between(r, 1, 6) : between(r, 93, 97);
  return [left, between(r, 16, 82)];
}

function buildField(small) {
  field.textContent = '';
  const r = rng(2026);
  const n = small ? 22 : 64;
  const vw = W;
  const vh = H;
  const gap = 8;
  const placed = []; // pixel boxes already taken, so pieces never print over each other
  for (let i = 0; i < n; i++) {
    const el = document.createElement('span');
    const k = r();
    let wide = true;
    if (k < 0.42) { el.className = 'frag frag--text'; el.textContent = TEXTS[(r() * TEXTS.length) | 0]; }
    else if (k < 0.5) { el.className = 'frag frag--type'; el.textContent = TEXTS[(r() * TEXTS.length) | 0].toLowerCase().replace(/[aeiou]/g, (c) => (r() < 0.4 ? ' ' : c)); }
    else if (k < 0.57) { el.className = 'frag frag--bar'; el.style.width = `${between(r, 24, 120).toFixed(0)}px`; }
    else if (k < 0.74) { el.className = 'frag frag--rule'; el.style.width = `${between(r, 60, 300).toFixed(0)}px`; }
    else if (k < 0.82) { el.className = 'frag frag--vrule'; el.style.height = `${between(r, 40, 160).toFixed(0)}px`; wide = false; }
    else if (k < 0.9) { el.className = 'frag frag--crop'; el.style.rotate = `${((r() * 4) | 0) * 90}deg`; wide = false; }
    else if (k < 0.96) { el.className = 'frag frag--reg'; wide = false; }
    else { el.className = 'frag frag--dot'; wide = false; }
    field.appendChild(el);
    // Try a few spots in the frame; a piece with no free spot is left out.
    const w = el.offsetWidth || 8;
    const h = el.offsetHeight || 8;
    let spot = null;
    for (let tries = 0; tries < 16 && !spot; tries++) {
      const [x, y] = edgeSpot(r, wide, small);
      const b = { l: (x / 100) * vw - gap, t: (y / 100) * vh - gap, r: (x / 100) * vw + w + gap, b: (y / 100) * vh + h + gap };
      if (small && wide && b.r > vw * 0.7) continue; // keep clear of the Menu chip
      if (!placed.some((p) => b.l < p.r && b.r > p.l && b.t < p.b && b.b > p.t)) spot = [x, y, b];
    }
    if (!spot) { el.remove(); continue; }
    placed.push(spot[2]);
    el.style.left = `${spot[0].toFixed(2)}%`;
    el.style.top = `${spot[1].toFixed(2)}%`;
    el.dataset.t = between(r, 0.04, 0.85).toFixed(3); // when it shows up
    el.dataset.o = between(r, 0.35, 0.9).toFixed(2); // how strong
    // Drift; small screens keep their thin top band, so pieces barely move there.
    el.dataset.v = (between(r, -1, 1) * (small ? 0.15 : 1)).toFixed(3);
  }
  return [...field.children];
}

const DRIFT = 50; // px of vertical drift across the whole middle

/** Mark each fragment with the scenes whose copy it would cover. */
function markOverlaps(frags) {
  const vw = W;
  const vh = H;
  const pad = 10;
  const boxes = Object.fromEntries(Object.entries(PROTECT).map(([id, sels]) => {
    const sec = document.getElementById(id);
    const s = sec.getBoundingClientRect();
    const list = [];
    sec.querySelectorAll(sels.join(',')).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (id === 'work') {
        // The reel slides sideways, so its copy passes every x: keep whole
        // horizontal bands clear. For a plate that band is its copy block
        // (measured from the plate, which the copy's entrance offset does not move).
        const top = el.classList.contains('plate') ? r.bottom - el.querySelector('.plate__copy').offsetHeight : r.top;
        list.push({ l: -1e9, r: 1e9, t: top - s.top - pad, b: r.bottom - s.top + pad });
        return;
      }
      list.push({ l: r.left - s.left - pad, r: r.right - s.left + pad, t: r.top - s.top - pad, b: r.bottom - s.top + pad });
    });
    return [id, list];
  }));
  frags.forEach((f) => {
    const w = f.offsetWidth || 8;
    const h = f.offsetHeight || 8;
    const x = (parseFloat(f.style.left) / 100) * vw;
    const y = (parseFloat(f.style.top) / 100) * vh;
    const d = Math.abs(+f.dataset.v) * DRIFT;
    const hide = Object.entries(boxes)
      .filter(([, list]) => list.some((b) => x < b.r && x + w > b.l && y - d < b.b && y + h + d > b.t))
      .map(([id]) => id);
    f.dataset.hide = hide.join(' ');
  });
}

function animate({ motion, small }) {
  if (!motion) { field.textContent = ''; return; }
  const short = small || H < 560;
  const frags = buildField(short);
  const studio = root.querySelector('#studio');
  const process = root.querySelector('#process');

  // Spans from the first scene after the hero to the end of the process pin.
  // Uses the scenes' own pin positions, so pin spacing cannot shift it.
  const tl=timeline();
  tl.fromTo(debris, { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0)
    .fromTo(grain, { '--grain': 0.07 }, { '--grain': 0.2, duration: 0.7, ease: 'none' }, 0)
    .to(grain, { '--grain': 0, duration: 0.04 }, 0.96)
    .to(debris, { opacity: 0, duration: 0.02 }, 0.98);
  frags.forEach((el) => {
    const t = +el.dataset.t;
    tl.fromTo(el, { opacity: 0 }, { opacity: +el.dataset.o, duration: 0.012, ease: 'none' }, t)
      .fromTo(el, { y: 0 }, { y: +el.dataset.v * DRIFT, duration: 1, ease: 'none' }, 0);
  });


 markOverlaps(frags);
 const links=all('.site-header__nav a,.site-menu__list a');
 let last='';
 return function(y,scene){
   const p=clamp((y-studio._st.start)/(process._st.end-studio._st.start));
   tl.progress(p);
   if(scene!==topPage&&scene!==contact)tcEl.textContent=timecode(y/total*24*60*4);
   if(last!==scene.id){
      labelEl.textContent=scene.dataset.label;
      for(const a of links){if(a.hash==='#'+scene.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
      root.classList.toggle('grain-off',scene===contact);
      last=scene.id
   }
 };
}
return {animate};
})();
 function closeMenu(focus=false){
  menu.hidden=true;trigger.setAttribute('aria-expanded','false');
  if(focus)trigger.focus({preventScroll:true})
 }

 function jump(el){
   if(!el)return;
   closeMenu();
   const section=el.closest('section[data-label]');
   const i=el.matches('.plate')?all('.plate').indexOf(el):-1;
   let y;
   if(animated) y=i>=0?work._item(i):section._land();
   else y=el===topPage?0:el.getBoundingClientRect().top-reel.getBoundingClientRect().top+reel.scrollTop-header.offsetHeight;
   reel.scrollTo({top:Math.max(0,y),behavior:animated?'smooth':'instant'});
   if(!animated||section===current)el.focus({preventScroll:true})
 }
 function link(a,id){
   a.addEventListener('click',e=>{e.preventDefault();jump(document.getElementById(id))})
 }
 function attachNavigation(){
  trigger.addEventListener('click',()=>{
   if(!menu.hidden){closeMenu(true);return}
   menu.hidden=false;menu.scrollTop=0;trigger.setAttribute('aria-expanded','true');
   q('a',menu).focus({preventScroll:true})
  });
  q('.site-menu__close').onclick=()=>closeMenu(true);
  document.addEventListener('pointerdown',e=>{
   if(!menu.hidden&&!menu.contains(e.target)&&!trigger.contains(e.target))closeMenu();
  },{passive:true});
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!menu.hidden)closeMenu(true)
  });
  document.addEventListener('focusin',e=>{
   if(!menu.hidden&&!menu.contains(e.target)&&!trigger.contains(e.target))closeMenu()
  });
  all('.site-menu a[href^="#"], .site-header a[href^="#"]').forEach(a=>link(a,a.hash.substring(1)));
  q('.skip-link').onclick=e=>{e.preventDefault();jump(q('#contact'));q('#c-email').focus({preventScroll:true})};

  motionButton.onclick=()=>{
    if(motionButton.getAttribute('aria-disabled')==='true')return;
    noMotion=!noMotion;
    try{localStorage.setItem('rr-motion',noMotion?'off':'on')}catch{}
    closeMenu(true);rebuild();
    q('#motion-status').textContent=noMotion?'Motion reduced.':'Motion on.'
  };
  const form=q('.contact__form'),email=q('#c-email'),message=q('#c-message'),error=q('#c-email-error'),status=q('#c-status');
  function formReady(){
   form.dataset.ready=String(!!message.value.trim());status.textContent='';error.textContent='';
   email.removeAttribute('aria-invalid');email.removeAttribute('aria-describedby')
  }
  email.addEventListener('input',formReady);
  message.addEventListener('input',()=>{formReady();message.style.height='auto';message.style.height=message.scrollHeight+'px'});
  formReady();
  form.addEventListener('submit',e=>{
   e.preventDefault();formReady();
   if(!email.validity.valid||!/^\S+@[^\s@]+\.[^\s@.]{2,}$/.test(email.value.trim())){
    error.textContent='That email looks incomplete.';email.setAttribute('aria-invalid','true');email.setAttribute('aria-describedby',error.id);email.focus();return
   }
   if(!message.value.trim()){message.focus();return}
   status.textContent='This study does not send messages. Use the live contact form below.'
  });

 }
 function art(){
  const frames=all('.plate');
  q('.collage__index').removeAttribute('aria-hidden');
  const index=all('.collage__index-films span');
  frames.forEach((film,i)=>{
   const title=q('h3 a',film),poster=q('.plate__fig img',film);
   const id='print-'+(i+1);
   film.id=id;film.tabIndex=-1;
   const a=document.createElement('a');a.href='#'+id;a.dataset.num=two(i+1);
   a.textContent=title.textContent.trim();link(a,id);index[i].replaceChildren(a);
   const imageLink=title.cloneNode(false);
   imageLink.tabIndex=-1;imageLink.setAttribute('aria-label',a.textContent+' film page');
   poster.before(imageLink);imageLink.appendChild(poster);
   const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" d="M4 20 20 4M4 4H20V20"/></svg>';
   title.insertAdjacentHTML('beforeend',arrow);
   poster.decoding='async';
  });
  q('.collage__index-number').insertAdjacentHTML('beforeend','<svg viewBox="0 0 154 104" preserveAspectRatio="none" aria-hidden="true"><path class="flow-sketch" pathLength="1" d="M109 6 C59 -3 3 24 4 60 C6 103 83 109 127 79 C171 48 147 -1 83 4 Q60 6 44 15"/></svg>');
  all('.type__list li').forEach(li=>li.insertAdjacentHTML('afterbegin','<i class="press-rule" aria-hidden="true"></i>'));
  q('#people-title').insertAdjacentHTML('afterend','<p class="kicker mono" aria-hidden="true">04 / The people</p>');
  all('.person__photo').forEach(img=>{
   const print=document.createElement('div');print.className='print';img.before(print);print.appendChild(img)
  });
  all('.scrawl__steps li').forEach((li,i)=>{
   li.dataset.num=two(i+1);
   const d=['M0 7 Q57 1 100 5 L77 7','M1 7 Q57 1 100 6 M4 8 Q21 6 30 7','M1 6 Q44 0 99 5 Q87 7 81 7'][i];
   q('.hand',li).insertAdjacentHTML('beforeend','<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path class="flow-sketch" pathLength="1" d="'+d+'"/></svg>')
  });
  q('.contact__inner').insertAdjacentHTML('beforeend','<a href="#top" class="mono to-first">Back to top <span aria-hidden="true">↑</span></a>');
  link(q('.to-first'),'top')
 }


// One native scroll surface, one sticky stage, one position for every track.
// No scene changes the scroll offset to hold itself on screen.
let paintOverlay=null, nextHeader='top', headerMark=0, staticRanges=[],lastWidth=0;
function bar(y){
 let state=nextHeader;
 if(y<30)state='top';
 else if(touch||compact||y>headerMark+10)state='compact';
 else if(y<headerMark-10)state='shown';
 if(Math.abs(y-headerMark)>10||y<30)headerMark=y;
 if(state!==nextHeader||header.dataset.state!==state){nextHeader=state;header.dataset.state=state}
}
function select(scene){
 if(scene===current)return;
 if(current)root.classList.remove('hold-'+current.id);
 current=scene;
 root.classList.add('hold-'+scene.id);
 sections.forEach(s=>{
   const live=s===scene;
   s.classList.toggle('is-live',live);
   s.inert=!live;
 });
 hero.ticking(scene===topPage);
}
function blend(scene,out,into,begin){
 const p=out._st.progress;
 const both=scene===out&&p>begin;
 into.classList.toggle('arriving',both);
 if(both)into.style.opacity=String(smooth((p-begin)/(1-begin)));
 else if(into.style.opacity)into.style.removeProperty('opacity');
}
function render(y){
 shown=clamp(y,0,total);
 if(shown>0)hero.settle();
 // Seeking backwards reverses writes to shared layers in reverse order.
 const reverse=shown<previous;
 for(let j=0;j<tracks.length;j++){
   const run=tracks[reverse?tracks.length-1-j:j];
   const p=clamp((shown-run.start)/(run.end-run.start));
   if(run.progress!==p||(run.early&&p===0&&Math.max(shown,previous)>=run.start-run.early)){run.progress=p;run.paint(p)}
 }
 previous=shown;
 const index=tracks.findIndex(track=>shown<track.end);
 const scene=index<0?contact:sections[index];
 select(scene);
 // The white page and the ink erase share the last few frames.
 const incoming=scene===topPage&&shown>studio._st.start-studio._st.early;
 studio.classList.toggle('arriving',incoming);
 if(incoming){
   const t=1-(studio._st.start-shown)/studio._st.early;
   const front=clamp(t*1.64)*100, back=clamp(t*1.64-.64)*100;
   studio.style.clipPath='polygon(0 0,'+front+'% 0,'+back+'% 100%,0 100%)';
 }else if(studio.style.clipPath)studio.style.removeProperty('clip-path');
 blend(scene,studio,work,.931);
 blend(scene,work,services,1-Math.max(520,H)*.20/(work._st.end-work._st.start));
 blend(scene,services,people,.91);
 blend(scene,people,process,.957);
 const fading=scene===process&&process._st.progress>=.882;
 contact.classList.toggle('arriving',fading);
 const end=scene===contact||fading;
 if(root.dataset.end!==(end?'contact':''))root.dataset.end=end?'contact':'';
 paintOverlay?.(shown,scene);
 bar(shown)
}
function sync(){
 cancelAnimationFrame(frame);frame=0;
 lastTime=0;
 if(animated)render(reel.scrollTop);
 else bar(reel.scrollTop);
}
function step(now){
 frame=0;
 if(!animated)return;
 const dest=clamp(reel.scrollTop,0,total),delta=dest-shown;
 const dt=lastTime?clamp(now-lastTime,4,66):16.67;
 lastTime=now;
 // Dampen coarse wheel increments. Touch tracks the native scroll position.
 if(touch||dragging||Math.abs(delta)<.55||!active()){
    render(dest);lastTime=0;return
 }
 const advance=delta*(1-Math.exp(-dt/54));
 render(dest-clamp(delta-advance,-H*.18,H*.18));
 frame=requestAnimationFrame(step)
}
let dragging=false;
reel.addEventListener('touchstart',()=>{dragging=true},{passive:true});
for(const event of ['touchend','touchcancel'])reel.addEventListener(event,()=>{dragging=false},{passive:true});
function scrolled(){
 if(lastWidth!==reel.clientWidth)return;
 const y=Math.max(0,reel.scrollTop);
 if(retained&&Math.abs(y-retained.y)>2)retained=null;
 if(!animated){bar(y);lastRead=y;return}
 lastRead=y;
 if(!frame)frame=requestAnimationFrame(step)
}
let lastRead=0;
function savePlace(){
 if(retained)return retained.snapshot;
 if(!active()||lastRead<=1||!lastWidth)return {id:'top',p:0};
 if(animated){
   const scene=sections.find(s=>lastRead<s._st.end)||contact;
   const item=scene._itemNow?.();
   return {id:scene.id,p:playhead(scene,lastRead),item,compact,width:lastWidth,height:H,y:lastRead,motion:true};
 }
 const y=lastRead+H*.46;
 let best=Infinity,hit;
 for(const record of staticRanges){
    const gap=Math.max(record.top-y,y-record.bottom,0);
    if(gap<best){hit=record;best=gap}
 }
 return hit?{id:hit.id,item:hit.item,width:lastWidth,y:lastRead,motion:false}:{id:'top',p:0};
}
function restorePlace(snapshot){
 const scene=document.getElementById(snapshot.id)||topPage;
 if(scene===topPage&&!snapshot.p)return 0;
 if(snapshot.motion===animated&&snapshot.width===W&&(!animated||snapshot.height===H))return snapshot.y;
 if(animated){
   if(snapshot.motion&&scene!==contact&&(compact===snapshot.compact||snapshot.item==null))return at(scene,snapshot.p);
   if(scene._item&&snapshot.item!=null)return scene._item(snapshot.item);
   return scene._land()
 }
 const rec=staticRanges.find(r=>r.id===scene.id&&r.item===snapshot.item)||staticRanges.find(r=>r.id===scene.id);
 return rec?rec.top-header.offsetHeight:0
}
function teardown(){
 cancelAnimationFrame(frame);frame=0;lastTime=0;
 hero.settle();hero.ticking(false);
 ctx?.revert();ctx=null;
 onReset.splice(0).forEach(fn=>fn());
 for(const s of sections){
   s.classList.remove('is-live','arriving','is-tall');
   if(s!==contact)s.style.removeProperty('opacity');
   if(s===studio)s.style.removeProperty('clip-path');
   s.inert=false;root.classList.remove('hold-'+s.id);
   delete s._st;delete s._land;delete s._item;delete s._itemNow;delete s._stops
 }
 root.classList.remove('grain-off');delete root.dataset.end;
 tracks.length=0;current=null;previous=0;total=0;paintOverlay=null;
 travel.style.removeProperty('height');
}
function compose(){
 const args={motion:true,compact,small};
 ctx=gsap.context(()=>{
   for(const scene of [hero,redact,collage,type,portrait,scrawl])scene.animate(args);
   paintOverlay=overlay.animate(args)
 },root);
 contact._st={progress:0,start:total,end:total+Math.max(1,contact.offsetHeight-H)};
 contact._land=()=>total;
 travel.style.height=total+'px';
}
function linear(){
 q('.type__noise').textContent='';q('.debris__field').textContent='';
 all('.site-menu__list a').forEach(a=>a.removeAttribute('aria-current'));
 const base=reel.getBoundingClientRect().top-reel.scrollTop;
 staticRanges=[];
 for(const s of sections){
   const items=s===work?all('.collage__intro,.plate',s):s===people?all('.person',s):[s];
   items.forEach((el,i)=>{
     const rect=el.getBoundingClientRect();
     staticRanges.push({id:s.id,item:s===work?i?i-1:undefined:s===people?i:undefined,top:rect.top-base,bottom:rect.bottom-base})
   })
 }
}
function rebuild(typeChange){
 const place={...savePlace()};if(typeChange===true)place.width=-1;
 teardown();
 W=lastWidth=reel.clientWidth;H=reel.clientHeight;
 small=W<=760;compact=small||H<=520||touch||W<H;
 const forced=reduce.matches||requestStill;
 animated=!!window.gsap&&!noMotion&&!forced;
 root.classList.toggle('is-still',!animated);
 root.classList.toggle('is-motion',animated);
 root.classList.toggle('flow',!animated);
 root.classList.toggle('handheld',touch||W<=920||H<=540);
 root.classList.toggle('compact-reel',compact);
 root.classList.toggle('vertical-reel',compact&&W>760&&W<H);
 const keys=animated&&!root.classList.contains('handheld');
 q('.section-keys').hidden=!keys;root.classList.toggle('has-section-keys',keys);
 header.dataset.state='top';
 root.insertBefore(header,menu);
 motionButton.setAttribute('aria-pressed',String(!animated));
 motionButton.setAttribute('aria-disabled',String(forced));
 q('.site-menu__note').textContent=forced?(requestStill?' (set by link)':' (set by device)'):'';
 if(animated)compose();else linear();
 const y=restorePlace(place);
 reel.scrollTo({top:clamp(y,0,reel.scrollHeight-reel.clientHeight),behavior:'instant'});
 lastRead=reel.scrollTop;
 retained={snapshot:place,y:lastRead};
 sync();reel.dispatchEvent(new Event('relayout'));
}
function resize(){
 if(!reel.clientWidth||!reel.clientHeight)return;
 const dw=Math.abs(lastWidth-reel.clientWidth);
 const dh=Math.abs(H-reel.clientHeight);
 if(!dw&&(!dh||touch))return;
 rebuild()
}
for(const scene of [hero,redact,collage,type,scrawl])scene.build();
art();attachNavigation();
all('.plate').forEach((plate,i)=>{
 plate.addEventListener('focusin',e=>{
   if(animated&&e.target.matches(':focus-visible')&&Math.abs(reel.scrollTop-work._item(i))>2)
      reel.scrollTo({top:work._item(i),behavior:'instant'})
 })
});
rebuild();
// Measure the reel again when its embedded fonts are ready.
document.fonts.ready.then(()=>rebuild(true));
reel.addEventListener('scroll',scrolled,{passive:true});
new ResizeObserver(resize).observe(reel);
reduce.addEventListener('change',rebuild);
document.addEventListener('visibilitychange',()=>hero.ticking(current===topPage));
root.addEventListener('opening',()=>{if(animated){sync();hero.enter()}});
root.addEventListener('positioned',()=>{retained=null;lastRead=reel.scrollTop;sync();if(!active())hero.settle();hero.ticking(current===topPage)});
// Directional keys use the same measured scene/item landings as the existing
// menu and reel. They never autoplay, rotate, or replace ordinary scrolling.
const nav = document.querySelector('.section-keys');
if (nav) {
  const root = document.getElementById('creative');
  const scenes = [...document.querySelectorAll('main section[data-label]')];
  const up = nav.querySelector('[data-direction="-1"]');
  const down = nav.querySelector('[data-direction="1"]');
  const status = document.getElementById('section-key-status');
  let frame = 0, moving = false, ticket = 0, staticItem = null;
  let bound = null; // where the move in flight is going, while one is
  const maxY = () => Math.max(0, reel.scrollHeight - reel.clientHeight);
  const clamp = y => Math.min(maxY(), Math.max(0, y));
  const motion = () => root.classList.contains('is-motion') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function start(s) {
    if (s._st) return s._st.start;
    return s.getBoundingClientRect().top - reel.getBoundingClientRect().top + reel.scrollTop;
  }
  function landing(s) {
    if (s.id === 'top') return 0;
    if (s.id === 'contact' && !motion()) return maxY();
    return clamp(typeof s._land === 'function' ? s._land() : start(s));
  }
  function current() {
    if (reel.scrollTop >= maxY() - 2) return scenes.length - 1;
    let i = 0;
    scenes.forEach((s, n) => { if (start(s) <= reel.scrollTop + 3) i = n; });
    return i;
  }
  function items(s) {
    return [...s.querySelectorAll(s.id === 'work' ? '.plate' : '.person')];
  }
  function itemNow(s) {
    if (!motion() && staticItem?.id === s.id && Math.abs(reel.scrollTop - staticItem.y) < 4) return staticItem.item;
    if (typeof s._itemNow === 'function') return s._itemNow();
    const list = items(s);
    // Static items can share a screen. Use the item nearest its reading centre.
    let best, distance = Infinity;
    list.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - reel.clientHeight / 2);
      if (r.bottom > 0 && r.top < reel.clientHeight && d < distance) { best = i; distance = d; }
    });
    return best;
  }
  // Extra reading stops inside one scene, each { y, label } (Studio on phones:
  // the clean page, then the redacted one). Set by the scene as section._stops.
  const stops = (s) => (typeof s._stops === 'function' ? s._stops() : null);
  function itemLanding(s, i) {
    if (typeof s._item === 'function') return clamp(s._item(i));
    return clamp(items(s)[i].getBoundingClientRect().top - reel.getBoundingClientRect().top + reel.scrollTop - 72);
  }
  // From where the reader is, or (a tap during a move) from where that move is going.
  function destination(direction, from) {
    const i = from ? scenes.indexOf(from.section) : current(), s = scenes[i];
    if (s.id === 'work' || s.id === 'people') {
      const list = items(s), now = from ? from.item : itemNow(s);
      if (now === undefined && direction > 0) return { y: itemLanding(s, 0), section: s, item: 0 };
      if (now !== undefined) {
        const next = now + direction;
        if (next >= 0 && next < list.length) return { y: itemLanding(s, next), section: s, item: next };
      }
    }
    // The next stop inside this scene, measured from the reader or the move in flight.
    const inner = stops(s);
    if (inner) {
      const y = from ? from.y : reel.scrollTop;
      const ahead = inner.filter((p) => (direction > 0 ? p.y > y + 3 : p.y < y - 3));
      const stop = direction > 0 ? ahead[0] : ahead[ahead.length - 1];
      if (stop) return { y: clamp(stop.y), section: s, stop: stop.label };
    }
    const next = scenes[i + direction];
    if (!next) return null;
    // Enter a multi-item scene from below at its final readable item.
    if (direction < 0 && (next.id === 'work' || next.id === 'people')) {
      const item = items(next).length - 1;
      return { y: itemLanding(next, item), section: next, item };
    }
    // Enter a scene with stops from below at its last one.
    const below = direction < 0 ? stops(next) : null;
    if (below) return { y: clamp(below[below.length - 1].y), section: next, stop: below[below.length - 1].label };
    return { y: landing(next), section: next };
  }
  function label(direction, to) {
    if (!to) return direction < 0 ? 'Beginning of page' : 'End of page';
    if (to.stop !== undefined) return `${direction < 0 ? 'Previous' : 'Next'}: ${to.stop}`;
    if (to.item !== undefined) {
      const type = to.section.id === 'work' ? 'film' : 'person';
      const heading = items(to.section)[to.item].querySelector('h3')?.textContent.trim();
      return `${direction < 0 ? 'Previous' : 'Next'} ${type}${heading ? ': ' + heading : ''}`;
    }
    return `${direction < 0 ? 'Previous' : 'Next'} section: ${to.section.dataset.label.replace(/^\d+\s*/, '')}`;
  }
  function update() {
    frame = 0;
    // Runs on every scroll frame: measure each direction once, and touch the
    // buttons only when what they say has changed.
    [up, down].forEach((button, n) => {
      const d = n ? 1 : -1;
      const to = destination(d);
      const off = String(!to);
      const text = label(d, to);
      if (button.getAttribute('aria-disabled') !== off) button.setAttribute('aria-disabled', off);
      if (button.getAttribute('aria-label') !== text) button.setAttribute('aria-label', text);
      if (button.title !== text) button.title = text;
    });
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  function cancel() { ticket++; moving = false; bound = null; staticItem = null; nav.removeAttribute('aria-busy'); schedule(); }
  async function step(direction) {
    // A tap while a move is in flight is not dropped: it carries on from that
    // move's destination, and the new ticket retires the old move.
    const to = destination(direction, moving ? bound : undefined);
    if (!to) return;
    const own = ++ticket;
    moving = true; bound = to; nav.setAttribute('aria-busy', 'true');
    const y = clamp(to.y);
    const from = reel.scrollTop;
    const sameScene = to.section === scenes[current()];
    // Native smooth-scroll timing is browser-controlled and can skim over the
    // scene choreography. Give section moves 2.8–4.8s and item moves 1.6s.
    // Keep a soft start/stop and let the existing scroll-driven scenes render.
    const screens = Math.abs(y - from) / Math.max(1, reel.clientHeight);
    // A stop inside a scene plays that scene's animation, so it keeps the section pace.
    const duration = sameScene && to.stop === undefined ? 1600 : Math.min(4800, 2800 + Math.max(0, screens - 2) * 220);
    if (!motion()) reel.scrollTo({ top: y, behavior: 'instant' });
    else await new Promise(resolve => {
      const began = performance.now();
      function travel(now) {
        if (ticket !== own) { resolve(); return; }
        // A preference change rebuilds the scene layout. Stop instead of
        // applying a destination measured in the previous layout.
        if (!motion()) { cancel(); resolve(); return; }
        const t = Math.min(1, (now - began) / duration);
        const eased = t * t * (3 - 2 * t);
        reel.scrollTo({ top: from + (y - from) * eased, behavior: 'instant' });
        if (t < 1) requestAnimationFrame(travel); else resolve();
      }
      requestAnimationFrame(travel);
    });
    if (ticket !== own) return;
    // scrollend is not universal. Settle at the destination, with a finite
    // timeout; manual input or another navigation cancels this watcher.
    const began = performance.now(); let stable = 0, last = reel.scrollTop;
    await new Promise(resolve => {
      function poll() {
        if (ticket !== own) { resolve(); return; }
        stable = Math.abs(reel.scrollTop - last) < 0.5 ? stable + 1 : 0; last = reel.scrollTop;
        const itemReady = to.item === undefined || !motion() || typeof to.section._itemNow !== 'function' || to.section._itemNow() === to.item;
        if ((Math.abs(reel.scrollTop - y) < 2 && stable >= 6 && itemReady) || performance.now() - began > 4000) { resolve(); return; }
        requestAnimationFrame(poll);
      }
      requestAnimationFrame(poll);
    });
    if (ticket !== own) return;
    moving = false; bound = null; nav.removeAttribute('aria-busy');
    // The static opener may share its viewport with the first poster. Keep
    // its explicit identity until the reader scrolls or presses again.
    staticItem = !motion() && ['work', 'people'].includes(to.section.id)
      ? { id: to.section.id, item: to.item ?? (to.section.id === 'people' ? 0 : undefined), y: reel.scrollTop } : null;
    update();
    const heading = to.stop !== undefined ? to.stop : to.item !== undefined ? items(to.section)[to.item]?.querySelector('h3')?.textContent : to.section.dataset.label;
    if (status) status.textContent = heading ? `Now showing ${heading.trim()}.` : '';
  }
  up.addEventListener('click', () => step(-1));
  down.addEventListener('click', () => step(1));
  reel.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', cancel);
  reel.addEventListener('relayout',cancel);
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', e => { if (!nav.contains(e.target)) cancel(); }, { passive: true });
  document.addEventListener('keydown', e => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key) || (e.key === ' ' && !nav.contains(e.target))) cancel(); });
  document.addEventListener('click', e => { if (e.target.closest('a,.site-header__menu,.site-menu__motion')) cancel(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  new MutationObserver(schedule).observe(root, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('load', schedule);
  update();
}
// Momentary feedback only. This never changes the action or selected state.
(() => {
  const selector = '.section-keys button,.site-header__menu,.site-header__tabs a,.site-menu__list a,.site-menu__pages a,.site-menu__close,.bar nav a.link,.film__watch,.portfolio-blog a';
  let pressed = null;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('no-motion') || (document.querySelector('.section-keys') && !root.classList.contains('is-motion'));
  function release() {
    if (!pressed) return;
    const el = pressed; pressed = null;
    el.classList.remove('key-down');
    if (!still()) { el.classList.remove('key-return'); void el.offsetWidth; el.classList.add('key-return'); }
  }
  function start(target) {
    const el = target instanceof Element && target.closest(selector);
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    release(); pressed = el; el.classList.remove('key-return'); el.classList.add('key-down');
  }
  document.addEventListener('pointerdown', e => { if (e.button === 0) start(e.target); });
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);
  document.addEventListener('keydown', e => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) start(e.target); });
  document.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') release(); });
  document.addEventListener('focusout', release);
  document.addEventListener('animationend', e => { if (e.animationName === 'key-spring') e.target.classList.remove('key-return'); });
  window.addEventListener('blur', release);
})();

})();
