
(() => {
'use strict';

/* ===================== configurazione ===================== */
// Metti qui il percorso del tuo sottofondo (mp3/ogg). Se resta vuoto, la musica
// viene sintetizzata nel browser (carillon su "Astro del ciel", di pubblico dominio).
const BG_MUSIC_URL = "{{FILE:assets/audio/natale.mp3}}"; // file esterno: la pagina si apre subito anche su rete mobile
const BG_LEVEL = 0.075;   // sottofondo basso
const SFX_LEVEL = 0.6;    // carta e stella più presenti

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const app = $('#app');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ogni timer e animazione differita controlla "epoch": "Ricomincia" lo incrementa
// e tutto ciò che era in volo smette di avere effetto.
let epoch = 0;
const later = (fn, ms) => { const e = epoch; setTimeout(() => { if (e === epoch) fn(); }, ms); };

/* ===================== audio ===================== */
const Sound = (() => {
  let ctx, master, bg, sfx, noise, el, started = false, muted = false, nextT = 0, i = 0, pos8 = 0;
  const E = 0.36; // durata di una croma
  const F = {G2:98,C3:130.81,F3:174.61,G3:196,C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,F5:698.46};
  const A = [['G4',3],['A4',1],['G4',2],['E4',6]];
  const B = [['A4',4],['A4',2],['C5',3],['B4',1],['A4',2],['G4',3],['A4',1],['G4',2],['E4',6]];
  const MEL = [...A, ...A, ['D5',4],['D5',2],['B4',6],['C5',4],['C5',2],['G4',6], ...B, ...B,
    ['D5',4],['D5',2],['F5',3],['D5',1],['B4',2],['C5',6],['E5',6],
    ['C5',2],['G4',2],['E4',2],['G4',3],['F4',1],['D4',2],['C4',12]];
  const BASS = 'C3 C3 C3 C3 G3 G3 C3 C3 F3 F3 C3 C3 F3 F3 C3 C3 G3 G3 C3 C3 C3 G2 C3 C3'.split(' ');

  function tone(f, t, dur, vol, dest) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(dest);
    [[1, 1, 'sine'], [2, 0.22, 'sine'], [3.01, 0.07, 'triangle']].forEach(([m, a, type]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = type; o.frequency.value = f * m; og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.1;
    while (nextT < ctx.currentTime + 1.2) {
      const [n, d] = MEL[i];
      tone(F[n], nextT, Math.max(1.4, d * E * 1.25), 0.5, bg);
      for (let k = 0; k < d; k++) if ((pos8 + k) % 6 === 0) tone(F[BASS[((pos8 + k) / 6) % 24]], nextT + k * E, 2.2, 0.32, bg);
      pos8 += d; nextT += d * E;
      if (++i >= MEL.length) { i = 0; pos8 = 0; nextT += 6 * E; }
    }
  }
  function start() { // va chiamata dentro un gesto dell'utente
    if (started) { if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
      bg = ctx.createGain(); bg.gain.value = BG_LEVEL; bg.connect(master);
      sfx = ctx.createGain(); sfx.gain.value = SFX_LEVEL; sfx.connect(master);
      const len = ctx.sampleRate * 1.2; noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
      ctx.resume().catch(() => {});
      if (BG_MUSIC_URL) {
        el = new Audio(BG_MUSIC_URL); el.loop = true; el.volume = 0.12; el.muted = muted; el.play().catch(() => {});
      } else {
        setInterval(schedule, 300); schedule();
      }
      started = true;
    } catch (err) { /* niente audio: l'esperienza resta utilizzabile */ }
  }
  function paper(len = 0.32, vol = 0.5) {
    if (!started || muted || !ctx) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(3200, t + len * 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(sfx); s.start(t, Math.random() * 0.5, len + 0.05);
  }
  function chime() {
    if (!started || muted || !ctx) return;
    const t = ctx.currentTime;
    [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, k) => tone(f, t + k * 0.11, 2.4, 0.2, sfx));
  }
  const santaEl=$('#santa-laugh');
  function restoreMusic(){if(el)el.volume=.12;if(bg&&ctx)bg.gain.setTargetAtTime(BG_LEVEL,ctx.currentTime,.15);}
  function stopSanta(){santaEl.pause();santaEl.currentTime=0;restoreMusic();}
  function santa(){stopSanta();if(muted)return;santaEl.muted=false;santaEl.volume=.94;if(el)el.volume=.035;if(bg&&ctx)bg.gain.setTargetAtTime(BG_LEVEL*.3,ctx.currentTime,.08);santaEl.play().catch(restoreMusic);}
  santaEl.addEventListener('ended',restoreMusic);
  function setMuted(m) {
    muted = m;santaEl.muted=m;if(m)stopSanta();
    if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.04);
    if (el) el.muted = m;
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { ctx.suspend().catch(() => {}); if (el) el.pause(); }
    else { ctx.resume().catch(() => {}); if (el) el.play().catch(() => {}); }
  });
  return { start, paper, chime, santa, stopSanta, setMuted, get muted() { return muted; }, get started() { return started; } };
})();

/* ===================== libro ===================== */
/* Modello: N fogli, ognuno con un solo numero t (0 = a destra, 1 = girato a sinistra).
   Tutto ciò che si vede (rotazione, curvatura, ombre, ordine di sovrapposizione, spostamento
   del libro) è funzione pura di questi t. Comandi e trascinamento cambiano solo "target" o "t":
   ogni foglio riparte sempre dalla posizione in cui si trova. */
const ART={"duck":"{{ASSET:assets/images/paperella-natale.webp}}","coffee":"{{ASSET:assets/images/caffe-cioccolato.webp}}","tea":"{{ASSET:assets/images/te-spezie.webp}}","sweets":"{{ASSET:assets/images/dolci-natale.webp}}","sleigh":"{{ASSET:assets/images/slitta-babbo-natale.webp}}","tree":"{{ASSET:assets/images/albero-origami.webp}}"};
// Single active leaf. Requests retarget that leaf or queue the following turn.
class PageMotion {
 constructor(count,reduced=false){this.count=count;this.reduced=reduced;this.pos=0;this.goal=0;this.active=null;}
 startNext(now){
  if(this.active||this.pos===this.goal)return;
  const forward=this.goal>this.pos,i=forward?this.pos:this.pos-1,t=forward?0:1;
  this.active={i,t,origin:t,drag:false,end:1-t,from:t,start:now,duration:this.reduced?1:620};
 }
 request(goal,now){
  this.goal=Math.max(0,Math.min(this.count,goal));
  if(this.active&&!this.active.drag){const end=this.goal>this.active.i?1:0;if(end!==this.active.end)this.settle(end,now);}
  this.startNext(now);
 }
 begin(direction,now){
  if(this.active?.drag)return false;
  if(!this.active){const i=direction>0?this.pos:this.pos-1;if(i<0||i>=this.count)return false;const t=direction>0?0:1;this.active={i,t,origin:t};}
  this.active.drag=true;this.active.origin=this.active.t>=.5?1:0;this.goal=this.pos;return true;
 }
 move(t){if(this.active?.drag)this.active.t=Math.max(0,Math.min(1,t));}
 settle(end,now){
  const a=this.active;if(!a)return;a.drag=false;a.end=end;a.from=a.t;a.start=now;
  a.duration=this.reduced?1:Math.max(220,Math.min(620,260+Math.abs(end-a.t)*360));
 }
 release(end,now,cancelled=false){if(!this.active)return;const to=cancelled?this.active.origin:end;this.goal=this.active.i+to;this.settle(to,now);}
 tick(now){
  const a=this.active;if(!a||a.drag)return;
  const p=Math.max(0,Math.min(1,(now-a.start)/a.duration));
  a.t=a.from+(a.end-a.from)*(1-Math.pow(1-p,3));
  if(p===1){this.pos=a.i+a.end;this.active=null;this.startNext(now);}
 }
 value(i){return this.active?.i===i?this.active.t:i<this.pos?1:0;}
 reset(){this.pos=0;this.goal=0;this.active=null;}
 get busy(){return !!this.active||this.pos!==this.goal;}
}

// Capture the known paper layout once; the moving mesh contains only bitmap surfaces.
const PaperTexture=(()=>{
 const decoded=new Map();let grain;
 const yieldInput=()=>new Promise(resolve=>{const ch=new MessageChannel();ch.port1.onmessage=()=>{ch.port1.close();ch.port2.close();resolve();};ch.port2.postMessage(0);});
 function image(url){if(!decoded.has(url))decoded.set(url,new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url;}));return decoded.get(url);}
 function noise(ctx,w,h){
  if(!grain){grain=document.createElement('canvas');grain.width=grain.height=64;const g=grain.getContext('2d'),data=g.createImageData(64,64);let seed=42;for(let i=0;i<data.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const v=seed%100+100;data.data.set([v,v-8,v-20,9],i);}g.putImageData(data,0,0);}
  ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,w,h);
 }
 async function svgImage(svg){
  const copy=svg.cloneNode(true);copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.style.color=getComputedStyle(svg).color;copy.style.fill=getComputedStyle(svg).fill;copy.style.stroke=getComputedStyle(svg).stroke;copy.style.opacity=getComputedStyle(svg).opacity;copy.style.filter='none';
  copy.querySelectorAll('.tree-bulbs').forEach(n=>n.setAttribute('opacity','1'));copy.querySelectorAll('.bulb').forEach(n=>{n.style.opacity=app.classList.contains('star-on')?'.95':'.09';n.style.animation='none';});
  const defs=document.createElementNS('http://www.w3.org/2000/svg','defs');defs.innerHTML=document.querySelector('svg.defs')?.innerHTML||'';copy.prepend(defs);
  return image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy)));
 }
 async function capture(sheet,side,w,h){
  await document.fonts.ready;
  const host=document.createElement('div');host.className='snapshot-host '+side;host.setAttribute('aria-hidden','true');host.inert=true;
  Object.assign(host.style,{position:'fixed',left:'-12000px',top:'0',width:w+'px',height:h+'px',pointerEvents:'none',contain:'layout style paint'});
  const copy=sheet.cloneNode(true);host.append(copy);app.append(host);
  try{
   await Promise.all([...copy.querySelectorAll('img')].map(img=>image(img.src)));
   const scale=Math.min(devicePixelRatio||1,matchMedia('(max-width:759px)').matches?1.5:2),canvas=document.createElement('canvas');canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
   const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
   const night=copy.classList.contains('night-page'),gradient=ctx.createLinearGradient(side==='back'?w:0,0,side==='back'?0:w,0);
   if(night){gradient.addColorStop(0,'#66584f');gradient.addColorStop(.52,'#827266');gradient.addColorStop(1,'#6f6055');}
   else{gradient.addColorStop(0,'#d7c2bf');gradient.addColorStop(.07,'#f3e5e5');gradient.addColorStop(.52,'#fbf3ef');gradient.addColorStop(1,'#f3e5e5');}
   ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);noise(ctx,w,h);
   if(night&&app.classList.contains('star-on')){ctx.save();ctx.translate(w*.5,h*.14);ctx.scale(w*.48,h*.27);const halo=ctx.createRadialGradient(0,0,0,0,0,1);halo.addColorStop(0,'#ffe3a140');halo.addColorStop(.38,'#ffdea21c');halo.addColorStop(1,'#ffd88a00');ctx.fillStyle=halo;ctx.fillRect(-2,-2,4,5);ctx.restore();}
   const base=copy.getBoundingClientRect();
   for(const el of copy.querySelectorAll('img,svg')){
    const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
    try{const img=el.tagName.toLowerCase()==='svg'?await svgImage(el):await image(el.src);const ratio=Math.min(r.width/(img.naturalWidth||r.width),r.height/(img.naturalHeight||r.height));const iw=(img.naturalWidth||r.width)*ratio,ih=(img.naturalHeight||r.height)*ratio;ctx.drawImage(img,r.left-base.left+(r.width-iw)/2,r.top-base.top+(r.height-ih)/2,iw,ih);}catch(error){/* Text and paper remain available if an optional ornament fails. */}
   }
   const walker=document.createTreeWalker(copy,NodeFilter.SHOW_TEXT);let node,wordCount=0;
   while(node=walker.nextNode()){
    const parent=node.parentElement;if(!node.textContent.trim()||parent.closest('svg'))continue;
    let visible=true,alpha=1;for(let el=parent;el&&el!==host;el=el.parentElement){const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0'){visible=false;break;}alpha*=Number(cs.opacity||1);}
    if(!visible)continue;
    const style=getComputedStyle(parent);ctx.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;ctx.fillStyle=style.color;ctx.globalAlpha=alpha;ctx.textBaseline='alphabetic';ctx.textAlign='left';if('letterSpacing'in ctx)ctx.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
    for(const match of node.textContent.matchAll(/\S+\s*/g)){
     const range=document.createRange();range.setStart(node,match.index);range.setEnd(node,match.index+match[0].trimEnd().length);const r=range.getBoundingClientRect();if(!r.width||!r.height)continue;
     const metrics=ctx.measureText(match[0].trimEnd()),ascent=metrics.fontBoundingBoxAscent||parseFloat(style.fontSize)*.82;
     ctx.fillText(match[0].trimEnd(),r.left-base.left,r.top-base.top+ascent);if(++wordCount%35===0)await yieldInput();
    }
   }
   ctx.globalAlpha=1;return canvas.toDataURL('image/webp',.92);
  }finally{host.remove();}
 }
 return{capture};
})();

const Book=(()=>{
 const bookEl=$('#book'),shiftEl=$('#bookShift'),castR=$('#castR'),castL=$('#castL');
 const DEFS=[{front:'t-cover',back:'t-end-front',rigid:true},{front:'t-ch1',back:'t-plate1'},{front:'t-ch2',back:'t-plate2'},{front:'t-ch3',back:'t-plate3'},{front:'t-ch4',back:'t-plate4'},{front:'t-end-back',back:'t-backcover',rigid:true}];
 const N=DEFS.length,SEGMENTS=12,model=new PageMotion(N,reduce),listeners=[];
 let pw=300,ph=416,single=false,raf=0,drag=null,track=null,savedPos=1,restore=false,suppress=0,textureEpoch=0,pendingLayout=null,meshLeaf=null;
 const leaves=DEFS.map((def,i)=>{
  const el=document.createElement('div');el.className='leaf '+(def.rigid?'cover':'page');const faces={};
  for(const side of ['front','back']){
   const face=document.createElement('div');face.className='face flat-face '+side;face.append($('#'+def[side]).content.cloneNode(true));const sheet=face.firstElementChild;
   sheet.querySelectorAll('[data-art]').forEach(img=>{const src=ART[img.dataset.art];if(img.tagName.toLowerCase()==='image')img.setAttribute('href',src);else img.src=src;});
   const ids=new Map();sheet.querySelectorAll('[id]').forEach(node=>{ids.set(node.id,`page-${i}-${side}-`+node.id);node.id=ids.get(node.id);});
   sheet.querySelectorAll('*').forEach(node=>{for(const attr of [...node.attributes])for(const [id,next]of ids)if(attr.value.includes('url(#'+id+')'))node.setAttribute(attr.name,attr.value.replaceAll('url(#'+id+')','url(#'+next+')'));});
   face.setAttribute('aria-hidden','true');el.append(face);faces[side]=face;
  }
  bookEl.append(el);return{el,faces,rigid:!!def.rigid,i,prev:null,textures:{},textureTask:null};
 });
 const mesh=document.createElement('div');mesh.className='turning-mesh';mesh.setAttribute('aria-hidden','true');const strips=[];let parent=mesh;
 for(let k=0;k<SEGMENTS;k++){
  const seg=document.createElement('div');seg.className='seg';
  for(const side of ['front','back']){const face=document.createElement('div');face.className='face mesh-face '+side;face.style.setProperty('--strip',side==='front'?k:SEGMENTS-1-k);seg.append(face);}
  parent.append(seg);strips.push(seg);parent=seg;
 }
 function notify(){listeners.forEach(f=>f());}
 function geometry(){const first=model.value(0),last=model.value(N-1),x=single?-pw/2+pw*last:-pw/2*(1-first)+pw/2*last;shiftEl.style.transform=`translate3d(${x.toFixed(2)}px,0,0)`;bookEl.style.setProperty('--left-stack',first);bookEl.style.setProperty('--right-stack',1-last);bookEl.style.setProperty('--gutter-opacity',Math.min(first,1-last));}
 function render(){
  const a=model.active;if(a&&a.meshReady===undefined){const L=leaves[a.i];a.meshReady=!!(!L.rigid&&L.textures.front&&L.textures.back);}
  bookEl.dataset.motion=a?(a.drag?'drag':'settle'):'idle';bookEl.dataset.position=model.pos;app.dataset.bookPosition=model.pos;bookEl.dataset.target=model.goal;
  let activeLeaf=null;
  for(const L of leaves){
   const t=model.value(L.i),moving=a?.i===L.i&&t>0&&t<1,useMesh=moving&&a.meshReady;
   if(useMesh){activeLeaf=L;if(meshLeaf!==L){L.el.append(mesh);L.el.style.setProperty('--front-texture',`url("${L.textures.front}")`);L.el.style.setProperty('--back-texture',`url("${L.textures.back}")`);meshLeaf=L;}}
   L.el.classList.toggle('moving',!!useMesh);L.el.classList.toggle('turning',!!moving);
   const bend=useMesh?36*Math.sin(Math.PI*t):0;
   if(L.prev!==t){L.el.style.transform=`translateZ(${((N-L.i)*.3).toFixed(1)}px) rotateY(${(-180*t-bend/2).toFixed(3)}deg)`;L.el.style.zIndex=(moving?100:0)+(t<.5?N-L.i:L.i+1);L.prev=t;}
   const front=!a&&L.i===model.pos,back=!a&&L.i===model.pos-1;
   for(const side of ['front','back']){const visible=side==='front'?front:back&&(!single||model.pos===N);const face=L.faces[side];if(face.getAttribute('aria-hidden')!==String(!visible)){face.setAttribute('aria-hidden',String(!visible));face.querySelectorAll('a,button').forEach(b=>b.tabIndex=visible?0:-1);}}
   L.el.style.pointerEvents=front||back||moving?'auto':'none';
  }
  if(activeLeaf){const t=model.value(activeLeaf.i),bend=36*Math.sin(Math.PI*t),angle=bend/(SEGMENTS-1);strips.forEach((seg,k)=>{seg.style.transform=k?`rotateY(${angle.toFixed(3)}deg)`:'';seg.style.setProperty('--bend-shade',Math.sin(Math.PI*t)*(.03+.06*Math.abs(k/(SEGMENTS-1)-.5)));});}
  else if(mesh.isConnected){mesh.remove();meshLeaf=null;}
  const t=a?.t||0,s=Math.sin(Math.PI*t);castR.style.opacity=a?s*(1-t)*.35:0;castL.style.opacity=a?s*t*.35:0;geometry();
 }
 function frame(now){raf=0;const before=model.pos;model.tick(now);render();if(before!==model.pos||!model.active)notify();if(model.active&&!model.active.drag)raf=requestAnimationFrame(frame);else if(!model.busy&&pendingLayout){const next=pendingLayout;pendingLayout=null;queueMicrotask(next);}}
 function kick(){if(!raf)raf=requestAnimationFrame(frame);}
 function request(n){if(n===model.goal&&!model.active)return;Sound.start();Sound.paper(.32,.5);model.request(n,performance.now());kick();notify();}
 function next(){if(model.goal===0&&restore)return reopen();request(model.goal+1);}
 function prev(){restore=false;request(model.goal-1);}
 function close(){cancelGesture();savedPos=Math.max(1,Math.min(4,model.pos||model.goal));restore=true;request(0);}
 function reopen(){restore=false;request(savedPos||1);}
 function cancelGesture(){if(model.active?.drag)model.release(model.active.origin,performance.now(),true);if(drag){const id=drag.id;drag=null;try{bookEl.releasePointerCapture(id);}catch(error){}}track=null;}
 function reset(){cancelGesture();if(raf)cancelAnimationFrame(raf);raf=0;model.reset();savedPos=1;restore=false;render();notify();}
 function pointerDown(e){
  if(!e.isPrimary||e.button!==0||e.target.closest('a,button')||app.dataset.stage!=='book')return;
  track={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now()};
  try{bookEl.setPointerCapture(e.pointerId);}catch(error){}
 }
 function pointerMove(e){
  if(!drag){if(!track||track.id!==e.pointerId)return;const dx=e.clientX-track.x,dy=e.clientY-track.y;
   if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.2){track=null;return;}if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy))return;
   if(!model.begin(dx<0?1:-1,performance.now())){track=null;return;}
   drag={...track,t0:model.active.t,lastX:track.x,lastTime:track.time,velocity:0};track=null;Sound.start();Sound.paper(.22,.3);
  }
  if(e.pointerId!==drag.id)return;if(e.cancelable)e.preventDefault();const now=performance.now(),dt=Math.max(1,now-drag.lastTime);drag.velocity=.45*drag.velocity+.55*(e.clientX-drag.lastX)/dt;drag.lastX=e.clientX;drag.lastTime=now;
  model.move(drag.t0-(e.clientX-drag.x)/(pw*(single?.9:1.25)));kick();
 }
 function pointerEnd(e,cancelled=false){
  if(drag&&drag.id===e.pointerId){const d=drag,a=model.active,dx=e.clientX-d.x;const flick=Math.abs(d.velocity)>.55&&Math.abs(dx)>40;const end=flick?(d.velocity<0?1:0):a.t>.5?1:0;drag=null;track=null;suppress=performance.now()+450;model.release(end,performance.now(),cancelled);try{bookEl.releasePointerCapture(e.pointerId);}catch(error){}kick();notify();return;}
  if(!track||track.id!==e.pointerId)return;const p=track;track=null;try{bookEl.releasePointerCapture(e.pointerId);}catch(error){}if(cancelled||performance.now()-p.time>450)return;
  const r=bookEl.getBoundingClientRect(),spine=r.left+r.width/2;if(model.goal===0)return reopen();if(model.goal===N)return prev();if(single?(p.x<spine+pw*.28):(p.x<spine))prev();else next();
 }
 bookEl.addEventListener('pointerdown',pointerDown);bookEl.addEventListener('pointermove',pointerMove,{passive:false});bookEl.addEventListener('pointerup',e=>pointerEnd(e));bookEl.addEventListener('pointercancel',e=>pointerEnd(e,true));bookEl.addEventListener('lostpointercapture',e=>{if(e.target===bookEl&&drag?.id===e.pointerId)pointerEnd(e,true);});bookEl.addEventListener('dragstart',e=>e.preventDefault());
 bookEl.addEventListener('click',e=>{if(performance.now()<suppress&&e.target.closest('[data-star]')){e.preventDefault();e.stopImmediatePropagation();}},true);
 async function prepare(L){if(L.rigid||L.textureTask)return L.textureTask;const token=textureEpoch,w=pw,h=ph;L.textureTask=(async()=>{const front=await PaperTexture.capture(L.faces.front.firstElementChild,'front',w,h);const back=await PaperTexture.capture(L.faces.back.firstElementChild,'back',w,h);if(token===textureEpoch){L.textures={front,back};L.el.style.setProperty('--front-texture',`url("${front}")`);L.el.style.setProperty('--back-texture',`url("${back}")`);}})().catch(error=>console.warn('Paper texture fallback:',error.message)).finally(()=>{L.textureTask=null;});return L.textureTask;}
 async function warm(){const token=textureEpoch;for(const L of leaves){if(token!==textureEpoch)return;if(!L.rigid&&!L.textures.front){await prepare(L);if(token===textureEpoch&&!L.textures.front)await prepare(L);}await Promise.resolve();}}
 function invalidate(i){textureEpoch++;for(const L of leaves)if(i===undefined||L.i===i){L.textures={};L.textureTask=null;}Promise.resolve().then(warm);}
 function setSize(p,s){const changed=pw!==p||single!==s;pw=p;single=s;ph=parseFloat(getComputedStyle(app).getPropertyValue('--ph'))||416;bookEl.style.setProperty('--sw',pw/SEGMENTS+'px');render();if(changed||!leaves[1].textures.front)invalidate();}
 render();
 return{N,next,prev,close,reopen,reset,render,invalidate,onChange:f=>listeners.push(f),setSize,deferLayout:f=>pendingLayout=f,coverRect:()=>leaves[0].el.getBoundingClientRect(),get pos(){return model.goal;},get saved(){return savedPos;},get restore(){return restore;},get busy(){return model.busy;},get dragging(){return !!drag;},label:()=>model.goal===0?'Copertina':model.goal<=4?`Pagina ${model.goal} di 4`:model.goal===N?'Retro':'Fine'};
})();


/* ===================== busta e lettera ===================== */
const Env = (() => {
  const area = $('#env'), back = $('#envBack'), front = $('#envFront'), flapLayer = $('#envFlap'), flap = $('#flap'), shadow = $('#flapShadow'),
        letter = $('#letter'), hint = $('#envHint'), btn = $('#envBtn');
  const OPEN = 138;
  let state = 'closed', ew = 300, eh = 440, ld = null;

  function setFlap(a) {
    const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    flap.style.transform = `rotateY(${-a}deg)`;
    flap.style.setProperty('--fd', (s * 0.55).toFixed(3));                       // il fronte si scurisce mentre si allontana dalla luce
    flap.style.setProperty('--bd', clamp(0.62 - (a - 90) / 48 * 0.62, 0, 0.62).toFixed(3)); // il retro si schiarisce quando guarda verso di noi
    shadow.style.transform = `translateX(${(s * 5).toFixed(2)}%) scaleX(${(Math.max(c, 0) * 1.05 + 0.05).toFixed(3)})`;
    shadow.style.opacity = (a < 90 ? s * 0.6 : 0.6 * clamp(1 - (a - 90) / 35, 0, 1)).toFixed(3);
  }
  function ui() {
    app.dataset.env = state;
    area.classList.toggle('is-closed', state === 'closed');
    area.classList.toggle('opened', state === 'open' || state === 'dragging' || state === 'extracting');
    hint.textContent = state === 'closed' ? 'Tocca il sigillo per aprire la busta'
      : state === 'opening' ? 'La busta si apre…' : 'Trascina la lettera verso sinistra per sfilarla';
    btn.textContent = state === 'closed' || state === 'opening' ? 'Apri la busta' : 'Estrai la lettera';
    btn.disabled = state === 'opening' || state === 'extracting';
  }
  function open() {
    if (state !== 'closed') return;
    state = 'opening'; ui(); Sound.start(); Sound.paper(0.9, 0.6);
    const e = epoch, t0 = performance.now(), dur = reduce ? 200 : 1800;
    (function frame(now) {
      if (e !== epoch) return;
      const p = clamp((now - t0) / dur, 0, 1), k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      setFlap(OPEN * k);
      if (p < 1) requestAnimationFrame(frame); else { state = 'open'; ui(); }
    })(t0);
  }
  const scale = () => area.getBoundingClientRect().width / ew;
  let placementFrame=0,pendingPlacement=null;
  function place(x,y,rot,k,how){
    const apply=()=>{placementFrame=0;const p=pendingPlacement;pendingPlacement=null;if(!p)return;letter.style.transition=p.how||'none';letter.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.rot.toFixed(2)}deg) scale(${p.k})`;};
    pendingPlacement={x,y,rot,k,how};if(how){if(placementFrame)cancelAnimationFrame(placementFrame);apply();}else if(!placementFrame)placementFrame=requestAnimationFrame(apply);
  }
  function fly() {
    state = 'extracting'; ui(); Sound.paper(0.6, 0.55);
    const a = area.getBoundingClientRect(), s = a.width / ew, lw = letter.offsetWidth, lh = letter.offsetHeight;
    const bx = a.left + s * (letter.offsetLeft + lw / 2), by = a.top + s * (letter.offsetTop + lh / 2);
    const c = Book.coverRect();
    place((c.left + c.width / 2 - bx) / s, (c.top + c.height / 2 - by) / s, 0, c.width / (lw * s), 'transform .9s cubic-bezier(.45,0,.2,1)');
    back.classList.add('gone'); front.classList.add('gone'); flapLayer.classList.add('gone');
    const T = reduce ? 50 : 900;
    later(() => { app.dataset.stage = 'reveal'; letter.style.transition = 'opacity .5s ease'; letter.style.opacity = '0'; }, T);
    later(() => { app.dataset.stage = 'book'; state = 'done'; }, T + 600);
  }
  function extract() { // alternativa al trascinamento
    if (state !== 'open') return;
    state = 'extracting'; ui();
    place(-ew * 0.42, 0, -2, 1, 'transform .45s cubic-bezier(.3,0,.3,1)');
    later(fly, reduce ? 20 : 450);
  }
  letter.addEventListener('pointerdown', e => {
    if (state !== 'open' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    state = 'dragging'; ui(); Sound.start(); Sound.paper(0.2, 0.3);
    ld = { id: e.pointerId, x: e.clientX, y: e.clientY, s: scale(), p: 0 };
    try { letter.setPointerCapture(e.pointerId); } catch (err) {}
    letter.classList.add('grabbing'); e.preventDefault();
  });
  letter.addEventListener('pointermove', e => {
    if (!ld || e.pointerId !== ld.id) return;
    let dx = e.clientX - ld.x, dy = e.clientY - ld.y;
    if (dx > 0) dx *= 0.12; dy *= 0.08;            // esce solo verso sinistra, dal lato del lembo; in verticale appena un po' di gioco
    ld.p = -dx / (ew * ld.s * 0.34);               // soglia: circa un terzo della larghezza della busta
    place(dx / ld.s, dy / ld.s, dx * 0.012, 1);
  });
  function drop(e) {
    if (!ld || e.pointerId !== ld.id) return;
    const p = ld.p; ld = null; letter.classList.remove('grabbing');
    if (state !== 'dragging') return;
    if (p >= 1 && e.type === 'pointerup') fly();
    else { state = 'open'; ui(); place(0, 0, 0, 1, 'transform .5s cubic-bezier(.2,.8,.2,1)'); }
  }
  letter.addEventListener('pointerup', drop);
  letter.addEventListener('pointercancel', drop);
  area.addEventListener('click', () => open());
  btn.addEventListener('click', () => (state === 'closed' ? open() : extract()));

  function reset() {
    if(placementFrame)cancelAnimationFrame(placementFrame);placementFrame=0;pendingPlacement=null;
    ld = null; state = 'closed';
    letter.classList.remove('grabbing'); letter.style.cssText = '';
    back.classList.remove('gone'); front.classList.remove('gone'); flapLayer.classList.remove('gone');
    setFlap(0); ui();
  }
  setFlap(0); ui();
  return { open, extract, reset, setSize(w, h) { ew = w; eh = h; }, get state() { return state; } };
})();

/* ===================== impaginazione ===================== */
// Le dimensioni di busta e libro sono in pixel interi e cambiano solo quando cambia davvero
// la finestra (non quando su mobile compare o scompare la barra degli indirizzi).
let lastW = 0, lastH = 0;
function layout(force) {
  if(Book.busy){Book.deferLayout(()=>layout(true));return;}
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  if (!force && vw === lastW && Math.abs(vh - lastH) < 140) return;
  lastW = vw; lastH = vh;
  let eh = clamp(vh - 90, 300, 620), ew = Math.min(Math.round(eh * 0.68), vw - 40); eh = Math.round(ew / 0.68);
  const single = vw < 760;
  let p = clamp(vh - 100, 430, 640) * 0.72;
  // in altezza il libro lascia spazio ai pulsanti in basso (vedi .book-stage nel CSS)
  p = Math.min(p, single ? vw - 44 : (vw - 72) / 2, (vh - 110) * 0.72);
  p = Math.max(174, Math.floor(p / 16) * 16);
  const s = app.style;
  // la busta aperta, con il lembo e il sigillo ribaltati a sinistra, occupa circa 1,55 volte la sua
  // larghezza: sugli schermi stretti la si rimpicciolisce e ricentra perché resti tutta visibile
  const eo = Math.min(0.91, (vw - 28) / (ew * 1.56));
  if (eo < 0.91) s.setProperty('--eo', `translate(${(27.3 * eo).toFixed(2)}%,1%) scale(${eo.toFixed(3)})`);
  else s.removeProperty('--eo');
  s.setProperty('--ew', ew + 'px'); s.setProperty('--eh', eh + 'px');
  s.setProperty('--pw', p + 'px'); s.setProperty('--ph', Math.round(p / 0.72) + 'px');
  s.setProperty('--sw', p / 16 + 'px'); s.setProperty('--u', p / 100 + 'px');
  Env.setSize(ew, eh); Book.setSize(p, single);
}
let rz = 0;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => layout(false), 150); });
layout(true);

/* ===================== comandi ===================== */
const prevBtn = $('#prevBtn'), nextBtn = $('#nextBtn'), closeBtn = $('#closeBtn'), where = $('#where'), muteBtn = $('#muteBtn');
function syncUI() {
  const p = Book.pos;
  prevBtn.disabled = p === 0; nextBtn.disabled = p === Book.N;
  where.textContent = Book.label();
  closeBtn.textContent = p === 0 ? (Book.restore ? 'Riapri il libro' : 'Apri il libro') : 'Chiudi il libro';
}
Book.onChange(syncUI); syncUI();
prevBtn.addEventListener('click', () => Book.prev());
nextBtn.addEventListener('click', () => Book.next());
closeBtn.addEventListener('click', () => (Book.pos === 0 ? Book.reopen() : Book.close()));
addEventListener('keydown', e => {
  if (app.dataset.stage !== 'book' || e.target.closest('button,a')) return;
  if(e.key==='Escape'){e.preventDefault();Book.close();}
  else if(e.key==='ArrowRight'){e.preventDefault();Book.next();}else if(e.key==='ArrowLeft'){e.preventDefault();Book.prev();}
});

const SantaFlight=(()=>{
 const stage=$('#santa-flight'),img=$('#santa-sleigh');img.src=ART.sleigh;let animation=null,version=0;
 function stop(){version++;animation?.cancel();animation=null;stage.hidden=true;Sound.stopSanta();}
 function fly(){
  stop();const token=version;stage.hidden=false;
  const vw=document.documentElement.clientWidth,vh=innerHeight,r=$('#book').getBoundingClientRect();
  const width=Math.min(vw*.84,620),height=width*(img.naturalHeight||420)/(img.naturalWidth||1260),y=Math.max(44,Math.min(vh*.32,r.top-height-14));
  stage.style.width=width+'px';
  const path=reduce?[
   {transform:`translate3d(${(vw-width)/2}px,${y}px,0)`,opacity:0},
   {transform:`translate3d(${(vw-width)/2}px,${y}px,0)`,opacity:1,offset:.15},
   {transform:`translate3d(${(vw-width)/2}px,${y}px,0)`,opacity:1,offset:.82},
   {transform:`translate3d(${(vw-width)/2}px,${y}px,0)`,opacity:0}
  ]:[
   {transform:`translate3d(${-width-20}px,${y+28}px,0) rotate(-5deg)`,opacity:0},
   {transform:`translate3d(${-width*.18}px,${y}px,0) rotate(-3deg)`,opacity:1,offset:.18},
   {transform:`translate3d(${(vw-width)*.5}px,${Math.max(0,y-18)}px,0) rotate(1deg)`,opacity:1,offset:.5},
   {transform:`translate3d(${vw-width*.62}px,${y}px,0) rotate(3deg)`,opacity:1,offset:.83},
   {transform:`translate3d(${vw+20}px,${y+22}px,0) rotate(5deg)`,opacity:0}
  ];
  animation=stage.animate(path,{duration:reduce?3300:7200,easing:'linear',fill:'both'});Sound.santa();
  animation.finished.then(()=>{if(version===token)stop();}).catch(()=>{});
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 return{fly,stop};
})();

function setStar(on) {
  app.classList.toggle('star-on', on);
  document.querySelectorAll('.swap .before').forEach(el=>el.setAttribute('aria-hidden',String(on)));
  document.querySelectorAll('.swap .after').forEach(el=>el.setAttribute('aria-hidden',String(!on)));
  Book.invalidate(4);if(on)later(()=>Book.invalidate(4),1300);
  document.querySelectorAll('[data-star]').forEach(b => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Stella accesa' : 'Accendi la stella'); });
}
setStar(false);
$('#book').addEventListener('click', e => {
  if(!e.target.closest('[data-star]'))return;
  Sound.start();if(!app.classList.contains('star-on')){setStar(true);Sound.chime();}SantaFlight.fly();
});

muteBtn.addEventListener('click', () => {
  const m = !Sound.muted; Sound.setMuted(m); if (!m) Sound.start();
  muteBtn.setAttribute('aria-pressed', m);
  muteBtn.setAttribute('aria-label', m ? 'Riattiva i suoni' : 'Disattiva tutti i suoni');
});
$('#restartBtn').addEventListener('click', () => {
  epoch++;                      // annulla timer e animazioni in volo
  SantaFlight.stop();Book.reset(); setStar(false); Env.reset();
  app.dataset.stage = 'envelope';
});

// scintille del finale (posizioni fisse, pseudo-casuali)
(() => {
  const box = $('#sparkles'); let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 28; k++) {
    const i = document.createElement('i');
    i.style.left = (rnd() * 100).toFixed(1) + '%'; i.style.top = (rnd() * 92).toFixed(1) + '%';
    i.style.animationDelay = (rnd() * 3.2).toFixed(2) + 's';
    const z = 4 + rnd() * 6; i.style.width = i.style.height = z.toFixed(1) + 'px';
    box.appendChild(i);
  }
})();

window.__xmas = { Book, Env, Sound, layout }; // Read-only diagnostic access for local debugging.
})();
