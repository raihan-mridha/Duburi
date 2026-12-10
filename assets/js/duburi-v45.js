(function(){
'use strict';
const prefersReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isCoarsePointer=window.matchMedia('(pointer: coarse)').matches;
const isLittleEndian=(new Uint8Array(new Uint32Array([0x0a0b0c0d]).buffer))[0]===0x0d;
const header=document.querySelector('.site-header');
const progressBar=document.querySelector('.scroll-progress');
let scrollTicking=false;
let isActivelyScrolling=false;
let activeScrollTimer=null;
let lastHeaderScrollY=window.scrollY||window.pageYOffset||0;
let cachedScrollMax=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
function measureDocHeight(){
cachedScrollMax=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
}
window.addEventListener('resize',measureDocHeight,{passive:true});
window.addEventListener('load',measureDocHeight,{passive:true});
if('ResizeObserver' in window&&document.body){
const dro=new ResizeObserver(measureDocHeight);
dro.observe(document.body);
}
function isHeaderLockedVisible(){
return document.body.classList.contains('is-mobile-drawer-open')||
document.documentElement.classList.contains('has-open-modal')||
document.body.classList.contains('is-book-overlay-mode');
}
let headerScrolled=false,headerHidden=false;
function updateScrollChrome(){
scrollTicking=false;
const y=window.scrollY||window.pageYOffset||0;
if(header){
const nextScrolled=y>18;
if(nextScrolled!==headerScrolled){headerScrolled=nextScrolled;header.classList.toggle('is-scrolled',nextScrolled);}
if(window.innerWidth<=991){
const dy=y-lastHeaderScrollY;
if(y<60||isHeaderLockedVisible()){
if(headerHidden){headerHidden=false;header.classList.remove('is-header-hidden');}
}else if(dy>14&&y>108){
if(!headerHidden){headerHidden=true;header.classList.add('is-header-hidden');}
}else if(dy<-10){
if(headerHidden){headerHidden=false;header.classList.remove('is-header-hidden');}
}
}else if(headerHidden){
headerHidden=false;header.classList.remove('is-header-hidden');
}
}
lastHeaderScrollY=y;
if(progressBar&&!document.body.classList.contains('page-writing-reader')){
const ratio=Math.min(1,Math.max(0,y/cachedScrollMax));
progressBar.style.transform='scaleX('+ratio.toFixed(4)+')';
}
}
window.addEventListener('scroll',function(){
isActivelyScrolling=true;
clearTimeout(activeScrollTimer);
activeScrollTimer=setTimeout(function(){isActivelyScrolling=false;},90);
if(!scrollTicking){scrollTicking=true;requestAnimationFrame(updateScrollChrome);}
},{passive:true});
updateScrollChrome();
const menuBtn=document.querySelector('.menu-toggle');
const drawer=document.querySelector('.mobile-drawer');
if(drawer){
const cur=(window.location.pathname.split('/').pop()||'index.html').toLowerCase();
drawer.querySelectorAll('.mobile-drawer__links a').forEach(function(a){
const hf=(a.getAttribute('href')||'').toLowerCase();
if(hf===cur||(cur===''&&hf==='index.html')){a.setAttribute('aria-current','page');}
});
}
if(menuBtn&&drawer){
const setDrawer=function(open){
menuBtn.setAttribute('aria-expanded',String(open));
drawer.classList.toggle('is-open',open);
document.body.classList.toggle('is-mobile-drawer-open',open);
if(open&&header){headerHidden=false;header.classList.remove('is-header-hidden');}
document.body.style.overflow=open?'hidden':'';
};
menuBtn.addEventListener('click',function(){setDrawer(menuBtn.getAttribute('aria-expanded')!=='true');});
drawer.addEventListener('click',function(e){if(e.target.closest('a')){setDrawer(false);}});
window.addEventListener('keydown',function(e){if(e.key==='Escape'&&drawer.classList.contains('is-open')){setDrawer(false);}});
}
if(!prefersReducedMotion&&'IntersectionObserver' in window){
const animHosts=document.querySelectorAll('.section, .hero, .page-hero');
const animIO=new IntersectionObserver(function(entries){
entries.forEach(function(en){
en.target.classList.toggle('is-offscreen',!en.isIntersecting);
});
},{rootMargin:'120px 0px'});
animHosts.forEach(function(el){
if(el.querySelector('.wave-separator, .ocean-contour')){animIO.observe(el);}
});
}
class SilkyFluidWaterWake{
constructor(canvas){
this.canvas=canvas;
this.ctx=canvas.getContext('2d',{alpha:true});
this.host=canvas.closest('.ocean-canvas-wrap')||canvas.parentElement;
this.simCanvas=document.createElement('canvas');
this.simCtx=this.simCanvas.getContext('2d');
this.cols=192;this.rows=108;
this.curr=null;this.prev=null;this.next=null;
this.imgData=null;this.pix32=null;
this.c2=0.225;this.visc=0.022;this.damp=0.960;
this.isVisible=true;this.rafId=null;
this.lastFrameTs=0;this.acc=0;this.calm=0;
this.hasLast=false;this.lastGx=0;this.lastGy=0;this.lastMoveTs=0;
this.cachedRect=null;this.rectDirty=true;
this.lastSizeKey='';
this.resize();
this.bindEvents();
}
getRect(){
if(this.rectDirty||!this.cachedRect){
this.cachedRect=this.host.getBoundingClientRect();
this.rectDirty=false;
}
return this.cachedRect;
}
resize(){
this.rectDirty=true;
const rect=this.getRect();
const nextW=Math.max(Math.round(rect.width),300);
const nextH=Math.max(Math.round(rect.height),220);
const nextKey=nextW+'x'+nextH+'@'+(window.devicePixelRatio||1);
if(nextKey===this.lastSizeKey){return;}
this.lastSizeKey=nextKey;
this.width=nextW;
this.height=nextH;
const mobile=this.width<640;
const dpr=Math.min(window.devicePixelRatio||1,mobile?1.2:1.75);
this.canvas.width=Math.round(this.width*dpr);
this.canvas.height=Math.round(this.height*dpr);
const budget=mobile?3800:18000;
const cellPx=Math.max(3.6,Math.sqrt((this.width*this.height)/budget));
this.cols=Math.max(48,Math.round(this.width/cellPx));
this.rows=Math.max(48,Math.round(this.height/cellPx));
this.simCanvas.width=this.cols;this.simCanvas.height=this.rows;
this.imgData=this.simCtx.createImageData(this.cols,this.rows);
this.pix32=isLittleEndian?new Uint32Array(this.imgData.data.buffer):null;
const sz=this.cols*this.rows;
this.curr=new Float32Array(sz);
this.prev=new Float32Array(sz);
this.next=new Float32Array(sz);
this.hasLast=false;
this.ctx.imageSmoothingEnabled=true;
this.ctx.imageSmoothingQuality='medium';
this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
}
ensureRunning(){
if(this.rafId===null&&this.isVisible&&!isActivelyScrolling){
this.calm=0;this.lastFrameTs=performance.now();this.acc=0;
this.rafId=requestAnimationFrame((ts)=>this.loop(ts));
}
}
disturb(cx,cy,radius,strength){
const cols=this.cols,rows=this.rows,curr=this.curr,r2=radius*radius,invR=Math.PI/radius;
const minX=Math.max(2,Math.floor(cx-radius)),maxX=Math.min(cols-3,Math.ceil(cx+radius));
const minY=Math.max(2,Math.floor(cy-radius)),maxY=Math.min(rows-3,Math.ceil(cy+radius));
for(let y=minY;y<=maxY;y++){
const dy=y-cy,row=y*cols;
for(let x=minX;x<=maxX;x++){
const dx=x-cx,d2=dx*dx+dy*dy;
if(d2<r2){
const f=0.5*(1.0+Math.cos(Math.sqrt(d2)*invR));
const i=row+x;
let v=curr[i]+strength*f;
if(v>2.4){v=2.4;}else if(v<-2.4){v=-2.4;}
curr[i]=v;
}
}
}
}
traceWake(clientX,clientY,isTap,isTouch,target){
if(!this.isVisible||document.hidden||isActivelyScrolling){return;}
if(target&&target.closest&&target.closest('.sanctuary-surface')){this.hasLast=false;return;}
const rect=this.getRect();
if(clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom){this.hasLast=false;return;}
const gx=((clientX-rect.left)/rect.width)*this.cols;
const gy=((clientY-rect.top)/rect.height)*this.rows;
const now=performance.now();
const radius=isTouch?(this.width<640?3.4:4.2):4.0;
if(isTap){
this.disturb(gx,gy,radius*1.25,isTouch?-1.35:-1.55);
this.lastGx=gx;this.lastGy=gy;this.hasLast=true;this.lastMoveTs=now;
this.ensureRunning();
return;
}
const eCell=isTouch?0.145:0.185;
if(this.hasLast&&now-this.lastMoveTs<160){
const sx=this.lastGx+(gx-this.lastGx)*0.78;
const sy=this.lastGy+(gy-this.lastGy)*0.78;
const dx=sx-this.lastGx,dy=sy-this.lastGy,dist=Math.hypot(dx,dy);
if(dist<0.18){return;}
if(dist<52){
const imp=-Math.min(0.68,eCell*dist);
const steps=Math.min(28,Math.max(1,Math.ceil(dist/0.75)));
const ps=imp/steps;
for(let s=1;s<=steps;s++){const t=s/steps;this.disturb(this.lastGx+dx*t,this.lastGy+dy*t,radius,ps);}
}else{this.disturb(sx,sy,radius,-0.34);}
this.lastGx=sx;this.lastGy=sy;
}else{
this.disturb(gx,gy,radius,-0.32);
this.lastGx=gx;this.lastGy=gy;this.hasLast=true;
}
this.lastMoveTs=now;
this.ensureRunning();
}
bindEvents(){
let rt=null;
window.addEventListener('resize',()=>{this.rectDirty=true;clearTimeout(rt);rt=setTimeout(()=>this.resize(),180);},{passive:true});
window.addEventListener('scroll',()=>{this.rectDirty=true;},{passive:true});
window.addEventListener('pointermove',(e)=>{if(e.pointerType!=='touch'){this.traceWake(e.clientX,e.clientY,false,false,e.target);}},{passive:true});
window.addEventListener('pointerdown',(e)=>{if(e.pointerType!=='touch'){this.rectDirty=true;this.traceWake(e.clientX,e.clientY,true,false,e.target);}},{passive:true});
document.addEventListener('pointerleave',()=>{this.hasLast=false;},{passive:true});
// v200: never run layout/physics on touchstart (which is the start of every native scroll gesture!).
// Only fire a ripple on a true stationary tap (touchend without scroll/drag) or an intentional horizontal glide.
let lastTouchTs=0,touchStartX=0,touchStartY=0,touchMoved=false,touchScrolled=false,touchTarget=null;
window.addEventListener('touchstart',(e)=>{
if(!e.touches.length||!this.isVisible){return;}
this.hasLast=false;
const t=e.touches[0];
touchStartX=t.clientX;touchStartY=t.clientY;
touchMoved=false;touchScrolled=isActivelyScrolling;touchTarget=e.target;
},{passive:true});
window.addEventListener('touchmove',(e)=>{
if(!e.touches.length||!this.isVisible){return;}
const t=e.touches[0];
const adx=Math.abs(t.clientX-touchStartX),ady=Math.abs(t.clientY-touchStartY);
if(adx>8||ady>8){touchMoved=true;}
if(isActivelyScrolling||ady>adx*0.85||adx<14){this.hasLast=false;touchScrolled=true;return;}
const nowT=performance.now();
if(nowT-lastTouchTs<34){return;}
lastTouchTs=nowT;
this.traceWake(t.clientX,t.clientY,false,true,e.target);
},{passive:true});
window.addEventListener('touchend',(e)=>{
if(!touchMoved&&!touchScrolled&&!isActivelyScrolling&&this.isVisible){
const ct=e.changedTouches&&e.changedTouches[0];
const cx=ct?ct.clientX:touchStartX,cy=ct?ct.clientY:touchStartY;
this.rectDirty=true;
this.traceWake(cx,cy,true,true,touchTarget);
}
this.hasLast=false;touchTarget=null;
},{passive:true});
window.addEventListener('touchcancel',()=>{this.hasLast=false;touchTarget=null;},{passive:true});
if('IntersectionObserver' in window){
const io=new IntersectionObserver((entries)=>{
this.isVisible=entries[0].isIntersecting;
if(this.isVisible){this.rectDirty=true;}
if(!this.isVisible&&this.rafId!==null){cancelAnimationFrame(this.rafId);this.rafId=null;}
},{rootMargin:'160px 0px'});
io.observe(this.host);
}
}
stepPhysics(){
const cols=this.cols,rows=this.rows,curr=this.curr,prev=this.prev,next=this.next;
const c2=this.c2,visc=this.visc,damp=this.damp;
let maxAbs=0;
for(let y=1;y<rows-1;y++){
const row=y*cols;
for(let x=1;x<cols-1;x++){
const i=row+x,u=curr[i],p=prev[i];
const l=i-1,r=i+1,up=i-cols,dn=i+cols;
const lapC=curr[l]+curr[r]+curr[up]+curr[dn]-4.0*u;
const lapV=(curr[l]-prev[l])+(curr[r]-prev[r])+(curr[up]-prev[up])+(curr[dn]-prev[dn])-4.0*(u-p);
let v=(2.0*u-p+c2*lapC+visc*lapV)*damp;
if(v>2.6){v=2.6;}else if(v<-2.6){v=-2.6;}
next[i]=v;
const av=v<0?-v:v;
if(av>maxAbs){maxAbs=av;}
}
}
const lastRow=(rows-1)*cols,prevRow=(rows-2)*cols;
for(let x=0;x<cols;x++){next[x]=next[cols+x]*0.5;next[lastRow+x]=next[prevRow+x]*0.5;}
for(let y=0;y<rows;y++){const r=y*cols;next[r]=next[r+1]*0.5;next[r+cols-1]=next[r+cols-2]*0.5;}
this.prev=curr;this.curr=next;this.next=prev;
return maxAbs;
}
render(){
const cols=this.cols,rows=this.rows,curr=this.curr,pix32=this.pix32,data=this.imgData.data;
for(let y=0;y<rows;y++){
const row=y*cols;
const yUp=y>0?(y-1)*cols:row;
const yDn=y<rows-1?(y+1)*cols:row;
for(let x=0;x<cols;x++){
const i=row+x;
const xL=x>0?i-1:i,xR=x<cols-1?i+1:i;
const dx=(curr[xR]-curr[xL])*0.5;
const dy=(curr[yDn+x]-curr[yUp+x])*0.5;
const magSq=dx*dx+dy*dy;
if(magSq<0.000016){if(pix32){pix32[i]=0;}else{data[i*4+3]=0;}continue;}
const mag=Math.sqrt(magSq);
let env=(mag-0.004)/0.030;
if(env<=0){if(pix32){pix32[i]=0;}else{data[i*4+3]=0;}continue;}
if(env>1){env=1;}
env=env*env*(3.0-2.0*env);
const slope=dx*-0.64+dy*-0.77;
let r,g,b,a;
if(slope>=0){
let pos=slope*3.8;if(pos>1){pos=1;}
const g3=pos*pos*pos;
let af=(pos*(1.30-0.30*pos)*0.27+g3*0.12)*env;
if(af>0.36){af=0.36;}
r=(114+g3*78)|0;g=(214+g3*30)|0;b=(232+g3*18)|0;a=(af*255)|0;
}else{
let neg=-slope*4.0;if(neg>1){neg=1;}
let af=neg*(1.25-0.25*neg)*0.32*env;
if(af>0.32){af=0.32;}
r=1;g=18;b=30;a=(af*255)|0;
}
if(pix32){pix32[i]=(a<<24)|(b<<16)|(g<<8)|r;}
else{const p=i*4;data[p]=r;data[p+1]=g;data[p+2]=b;data[p+3]=a;}
}
}
this.simCtx.putImageData(this.imgData,0,0);
this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
this.ctx.drawImage(this.simCanvas,0,0,this.canvas.width,this.canvas.height);
}
loop(ts){
if(!this.isVisible||document.hidden||isActivelyScrolling){this.rafId=null;return;}
const dt=Math.min(50,Math.max(0,ts-this.lastFrameTs));
this.lastFrameTs=ts;this.acc+=dt;
const STEP=1000/60;let steps=0,maxAbs=0;
while(this.acc>=STEP&&steps<2){maxAbs=this.stepPhysics();this.acc-=STEP;steps++;}
if(steps>0){this.render();if(maxAbs<0.0020){this.calm++;}else{this.calm=0;}}
if(this.calm>=12){this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);this.rafId=null;return;}
this.rafId=requestAnimationFrame((n)=>this.loop(n));
}
}
if(!prefersReducedMotion){
document.querySelectorAll('.water-wave-canvas').forEach(function(c){new SilkyFluidWaterWake(c);});
}
function splitHeading(el){
if(el.dataset.waterReady==='1'){return;}
el.dataset.waterReady='1';
const orig=el.textContent.trim();
if(orig){el.setAttribute('aria-label',orig);}
let idx=0;
function walk(node){
if(node.nodeType===Node.TEXT_NODE){
const t=node.nodeValue;
if(!t||!t.trim()){return document.createTextNode(t);}
const frag=document.createDocumentFragment();
t.split(/(\s+)/).forEach(function(tok){
if(!tok){return;}
if(/^\s+$/.test(tok)){frag.appendChild(document.createTextNode(tok));}
else{
const m=document.createElement('span');m.className='water-word-mask';m.setAttribute('aria-hidden','true');
const s=document.createElement('span');s.className='water-word-inner';s.textContent=tok;
s.style.transitionDelay=Math.min(idx*46,520)+'ms';idx++;
m.appendChild(s);frag.appendChild(m);
}
});
return frag;
}
if(node.nodeType===Node.ELEMENT_NODE){
const cl=node.cloneNode(false);cl.setAttribute('aria-hidden','true');
Array.from(node.childNodes).forEach(function(ch){cl.appendChild(walk(ch));});
return cl;
}
return node.cloneNode(true);
}
const f=document.createDocumentFragment();
Array.from(el.childNodes).forEach(function(ch){f.appendChild(walk(ch));});
el.innerHTML='';el.appendChild(f);
}
function splitProse(el){
if(el.dataset.waterReady==='1'){return;}
el.dataset.waterReady='1';
let idx=0;
function walk(node){
if(node.nodeType===Node.TEXT_NODE){
const t=node.nodeValue;
if(!t||!t.trim()){return document.createTextNode(t);}
const frag=document.createDocumentFragment();
let chunk='',cnt=0;
const flush=function(){
if(!chunk){return;}
const leadM=chunk.match(/^\s+/);
const trailM=chunk.match(/\s+$/);
const core=chunk.trim();
if(leadM){frag.appendChild(document.createTextNode(' '));}
if(core){
const s=document.createElement('span');s.className='water-phrase';s.textContent=core;
s.style.transitionDelay=Math.min(idx*60,860)+'ms';idx++;
frag.appendChild(s);
}
if(trailM&&core){frag.appendChild(document.createTextNode(' '));}
chunk='';cnt=0;
};
t.split(/(\s+)/).forEach(function(tok){
if(!tok){return;}
if(/^\s+$/.test(tok)){
if(chunk){chunk+=' ';}else{frag.appendChild(document.createTextNode(' '));}
return;
}
chunk+=tok;
cnt++;
if(cnt>=3||/[.,;!?—:]$/.test(tok)){flush();}
});
flush();
return frag;
}
if(node.nodeType===Node.ELEMENT_NODE){
const s=document.createElement('span');s.className='water-phrase';
s.style.transitionDelay=Math.min(idx*60,860)+'ms';idx++;
s.appendChild(node.cloneNode(true));return s;
}
return node.cloneNode(true);
}
const f=document.createDocumentFragment();
Array.from(el.childNodes).forEach(function(ch){f.appendChild(walk(ch));});
el.innerHTML='';el.appendChild(f);
}
function prepareWaterEl(el){
if(!el||el.dataset.waterReady==='1'){return;}
if(el.hasAttribute('data-water-heading')){splitHeading(el);}
else if(el.hasAttribute('data-water-prose')){splitProse(el);}
}
function revealSubtree(c){
if(!c){return;}
c.querySelectorAll('.reveal,.water-flow-block,[data-water-heading],[data-water-prose]').forEach(function(el){
el.classList.add('is-visible','is-flowing');
});
}
const wHeadings=document.querySelectorAll('[data-water-heading]');
const wProses=document.querySelectorAll('[data-water-prose]');
const reveals=document.querySelectorAll('.reveal,.water-flow-block');
if(!prefersReducedMotion&&'IntersectionObserver' in window){
// v200: pre-split offscreen headings/prose during idle frames (or when scroll pauses) so DOM
// creation never runs mid-fling during a 60/120Hz scroll gesture.
const splitQueue=[];
wHeadings.forEach(function(el){splitQueue.push(el);});
wProses.forEach(function(el){splitQueue.push(el);});
const scheduleIdle=window.requestIdleCallback||function(cb){return setTimeout(function(){cb({timeRemaining:function(){return 6;}});},48);};
function drainSplitQueue(deadline){
if(isActivelyScrolling){setTimeout(function(){scheduleIdle(drainSplitQueue);},140);return;}
let count=0;
while(splitQueue.length>0&&(count<2||(deadline&&deadline.timeRemaining()>2))){
prepareWaterEl(splitQueue.shift());
count++;
}
if(splitQueue.length>0){scheduleIdle(drainSplitQueue);}
}
if(splitQueue.length>0){setTimeout(function(){scheduleIdle(drainSplitQueue);},320);}
const preSplitIO=new IntersectionObserver(function(entries){
entries.forEach(function(en){
if(en.isIntersecting){
prepareWaterEl(en.target);
preSplitIO.unobserve(en.target);
}
});
},{rootMargin:'360px 0px'});
const fo=new IntersectionObserver(function(entries){
entries.forEach(function(en){
if(en.isIntersecting){
const t=en.target;
const needsSplit=(t.hasAttribute('data-water-heading')||t.hasAttribute('data-water-prose'))&&t.dataset.waterReady!=='1';
if(needsSplit){
prepareWaterEl(t);
requestAnimationFrame(function(){
t.classList.add('is-flowing','is-visible');
});
}else{
t.classList.add('is-flowing','is-visible');
}
fo.unobserve(t);
preSplitIO.unobserve(t);
if(t.hasAttribute('data-water-prose')){setTimeout(function(){t.classList.add('is-settled');},1550);}
}
});
},{threshold:0.08,rootMargin:'0px 0px -24px 0px'});
wHeadings.forEach(function(el){preSplitIO.observe(el);fo.observe(el);});
wProses.forEach(function(el){preSplitIO.observe(el);fo.observe(el);});
reveals.forEach(function(el){fo.observe(el);});
requestAnimationFrame(function(){
const vh=window.innerHeight||800;
document.querySelectorAll('.reveal,.water-flow-block,[data-water-heading],[data-water-prose]').forEach(function(el){
const r=el.getBoundingClientRect();
if(r.top<vh*0.96&&r.bottom>0){
prepareWaterEl(el);
requestAnimationFrame(function(){el.classList.add('is-visible','is-flowing');});
}
});
});
}else{
wHeadings.forEach(function(el){el.classList.add('is-flowing');});
wProses.forEach(function(el){el.classList.add('is-flowing');});
reveals.forEach(function(el){el.classList.add('is-visible');});
}
const buoyantEls=document.querySelectorAll('[data-buoyant]');
if(!prefersReducedMotion&&!isCoarsePointer&&buoyantEls.length>0){
let lastY=window.scrollY,sv=0,bRaf=null;
function bLoop(){
const cy=window.scrollY,rv=cy-lastY;lastY=cy;sv+=(rv-sv)*0.09;
const cl=Math.max(-6.5,Math.min(6.5,sv*0.22));
if(Math.abs(cl)>0.05){
buoyantEls.forEach(function(el){
if(el.classList.contains('reveal')&&!el.classList.contains('is-visible')){return;}
const f=parseFloat(el.dataset.buoyant||'1');
el.style.transform='translate3d(0,'+(cl*f).toFixed(2)+'px,0)';
});
bRaf=requestAnimationFrame(bLoop);
}else{
sv=0;
buoyantEls.forEach(function(el){if(!el.classList.contains('reveal')||el.classList.contains('is-visible')){el.style.transform='translate3d(0,0,0)';}});
bRaf=null;
}
}
window.addEventListener('scroll',function(){if(bRaf===null){lastY=window.scrollY;bRaf=requestAnimationFrame(bLoop);}},{passive:true});
}
document.querySelectorAll('[data-tabs]').forEach(function(tg){
const btns=tg.querySelectorAll('[role="tab"]'),panels=tg.querySelectorAll('[role="tabpanel"]');
btns.forEach(function(btn){
btn.addEventListener('click',function(){
const tid=btn.getAttribute('aria-controls');
btns.forEach(function(b){b.setAttribute('aria-selected','false');});
panels.forEach(function(p){p.classList.remove('is-active');});
btn.setAttribute('aria-selected','true');
const tp=tg.querySelector('#'+tid);
if(tp){tp.classList.add('is-active');revealSubtree(tp);}
});
});
});
document.querySelectorAll('.accordion-trigger').forEach(function(tr){
tr.addEventListener('click',function(){
const exp=tr.getAttribute('aria-expanded')==='true';
const pan=document.getElementById(tr.getAttribute('aria-controls'));
const list=tr.closest('.accordion-list');
if(list&&!exp){
list.querySelectorAll('.accordion-trigger[aria-expanded="true"]').forEach(function(o){
o.setAttribute('aria-expanded','false');
const op=document.getElementById(o.getAttribute('aria-controls'));
if(op){op.classList.remove('is-open');}
});
}
tr.setAttribute('aria-expanded',String(!exp));
if(pan){pan.classList.toggle('is-open',!exp);}
});
});
document.querySelectorAll('[data-filter-group]').forEach(function(grp){
const pills=grp.querySelectorAll('.filter-pill');
const items=document.querySelectorAll(grp.getAttribute('data-filter-group'));
pills.forEach(function(pill){
pill.setAttribute('aria-pressed',String(pill.classList.contains('is-active')));
pill.addEventListener('click',function(){
const fv=pill.getAttribute('data-filter');
pills.forEach(function(p){p.classList.remove('is-active');p.setAttribute('aria-pressed','false');});
pill.classList.add('is-active');pill.setAttribute('aria-pressed','true');
items.forEach(function(it){
const ok=fv==='all'||(it.getAttribute('data-category')||'').split(' ').includes(fv);
it.classList.toggle('is-hidden',!ok);
if(ok){it.classList.add('is-visible','is-flowing');revealSubtree(it);}
});
});
});
});
document.querySelectorAll('.btn').forEach(function(btn){
btn.addEventListener('click',function(e){
if(prefersReducedMotion){return;}
const r=this.getBoundingClientRect(),sz=Math.max(r.width,r.height);
const ring=document.createElement('span');ring.className='btn-ripple-ring';
ring.style.width=ring.style.height=sz+'px';
ring.style.left=(e.clientX-r.left-sz/2)+'px';
ring.style.top=(e.clientY-r.top-sz/2)+'px';
this.appendChild(ring);
setTimeout(function(){ring.remove();},750);
});
});
const topicSel=document.getElementById('f-topic');
if(topicSel&&window.location.search){
const prm=new URLSearchParams(window.location.search);
const req=(prm.get('program')||'').toLowerCase();
if(req){
const opts=Array.from(topicSel.options);
const m=opts.find(function(o){const v=o.value.toLowerCase();return v.includes(req)||req.includes(v.split(' ')[0]);});
if(m){topicSel.value=m.value;}
else{const mb=document.getElementById('f-message');if(mb&&!mb.value){mb.value='Interested in: '+prm.get('program')+'\n';}}
}
}
const form=document.getElementById('duburi-inquiry-form');
if(form){
form.addEventListener('submit',function(e){
e.preventDefault();
const name=(document.getElementById('f-name')?.value||'').trim();
const email=(document.getElementById('f-email')?.value||'').trim();
const topic=document.getElementById('f-topic')?.value||'General Inquiry';
const channel=document.getElementById('f-channel')?.value||'Email';
const message=(document.getElementById('f-message')?.value||'').trim();
const fb=document.getElementById('form-feedback');
const summary='Assalamu Alaikum,\n\nName: '+name+'\nEmail: '+email+'\nInquiry Type: '+topic+'\nPreferred Channel: '+channel+'\n\nDetails:\n'+message+'\n';
const subj=encodeURIComponent('[Duburi] '+topic+' — '+name);
const body=encodeURIComponent(summary);
if(fb){
fb.innerHTML='<strong>JazakAllahu Khayran, '+(name||'dear seeker')+'.</strong><br>Your inquiry summary is ready. Send it directly to <strong>contact@duburi.org</strong> or copy the summary below to paste into Telegram, WhatsApp, or webmail.<div style="margin-top:1rem;display:flex;flex-wrap:wrap;gap:0.75rem;"><a class="btn btn--coral btn--sm" href="mailto:contact@duburi.org?subject='+subj+'&body='+body+'">Open in Email App &rarr;</a><button type="button" id="copy-inquiry-btn" class="btn btn--ocean btn--sm">Copy Summary</button></div>';
fb.classList.add('is-visible');fb.scrollIntoView({behavior:'smooth',block:'nearest'});
const cb=document.getElementById('copy-inquiry-btn');
if(cb&&navigator.clipboard){
cb.addEventListener('click',function(){
navigator.clipboard.writeText(summary).then(function(){
cb.textContent='Copied ✓';setTimeout(function(){cb.textContent='Copy Summary';},2400);
}).catch(function(){});
});
}
}
});
}
const sanctuaryEl=document.querySelector('[data-sanctuary-switcher]');
if(sanctuaryEl){
const slides=[
{title:'Courses',sub:'Self-paced learning built for deep understanding.',href:'courses.html'},
{title:'Writings',sub:'Stories and meaningful writing—yours to read or listen to.',href:'writings.html'},
{title:'Books',sub:'Read page by page, or listen as audiobooks.',href:'library.html'}
];
const titleEl=sanctuaryEl.querySelector('[data-sanctuary-title]');
const subEl=sanctuaryEl.querySelector('[data-sanctuary-sub]');
const linkEl=sanctuaryEl.querySelector('[data-sanctuary-link]');
const stepBtns=sanctuaryEl.querySelectorAll('[data-sanctuary-idx]');
const dotEls=sanctuaryEl.querySelectorAll('[data-sanctuary-dot]');
let cur=0,paused=false,archVisible=true;
function showSlide(idx,anim){
const s=slides[idx];if(!s){return;}cur=idx;
stepBtns.forEach(function(b,i){b.classList.toggle('is-active',i===idx);b.setAttribute('aria-selected',String(i===idx));});
dotEls.forEach(function(d,i){d.classList.toggle('is-active',i===idx);});
const apply=function(){
if(titleEl){titleEl.textContent=s.title;}
if(subEl){subEl.textContent=s.sub;}
if(linkEl){linkEl.setAttribute('href',s.href);linkEl.classList.remove('is-fading');}
};
if(anim&&!prefersReducedMotion&&linkEl){linkEl.classList.add('is-fading');setTimeout(apply,200);}else{apply();}
}
stepBtns.forEach(function(btn){btn.addEventListener('click',function(){showSlide(parseInt(btn.getAttribute('data-sanctuary-idx')||'0',10),true);});});
sanctuaryEl.addEventListener('pointerenter',function(){paused=true;});
sanctuaryEl.addEventListener('pointerleave',function(){paused=false;});
sanctuaryEl.addEventListener('focusin',function(){paused=true;});
sanctuaryEl.addEventListener('focusout',function(){paused=false;});
if('IntersectionObserver' in window){
const aio=new IntersectionObserver(function(entries){
archVisible=entries[0].isIntersecting;
sanctuaryEl.classList.toggle('is-offscreen',!archVisible);
},{rootMargin:'80px 0px'});
aio.observe(sanctuaryEl);
}
if(!prefersReducedMotion){
setInterval(function(){if(!paused&&archVisible&&!document.hidden){showSlide((cur+1)%slides.length,true);}},6200);
}
}
class SanctuaryWaterRipples{
constructor(canvas){
this.canvas=canvas;
// v200: opaque RGB backing store (no per-frame alpha compositing during scroll).
// Because we repaint synchronously every time canvas.width/height changes, it can never sit black.
this.ctx=canvas.getContext('2d',{alpha:false});
this.surface=canvas.closest('.sanctuary-surface')||canvas.parentElement;
this.core=this.surface?this.surface.querySelector('.sanctuary-core'):null;
this.simCanvas=document.createElement('canvas');
this.simCtx=this.simCanvas.getContext('2d');
this.LUT_N=256;
this.NUM_WAVES=6;
this.CYCLE_MS=9000;
this.crestLUT=new Float32Array(256);
this.shadowLUT=new Float32Array(256);
this.slopeLUT=new Float32Array(256);
this.rVals=new Float32Array(256);
this.simW=176;this.simH=166;
this.rIdx=null;this.rFrac=null;this.dirDot=null;this.mask=null;
this.baseR=null;this.baseG=null;this.baseB=null;
this.imgData=null;this.pix32=null;
this.R_max=170;this.r_start=48;this.span=122;
this.isVisible=true;this.rafId=null;this.startTs=null;this.sizeKey='';this.coreKey='';
this.measureAndBake();
this.renderFrame(0.14);
if(this.surface){
const sr=this.surface.getBoundingClientRect();
this.sizeKey=Math.round(sr.width)+'x'+Math.round(sr.height)+'@'+(window.devicePixelRatio||1);
if(this.core){const cr=this.core.getBoundingClientRect();this.coreKey=Math.round(cr.left-sr.left)+','+Math.round(cr.top-sr.top)+','+Math.round(cr.width);}
}
this.bindEvents();
if(!prefersReducedMotion){this.start();}
}
measureAndBake(){
if(!this.surface){return;}
const sr=this.surface.getBoundingClientRect();
const W=Math.max(Math.round(sr.width),260);
const H=Math.max(Math.round(sr.height),240);
const dpr=Math.min(window.devicePixelRatio||1,W<420?1.2:1.65);
const nextCW=Math.round(W*dpr),nextCH=Math.round(H*dpr);
if(this.canvas.width!==nextCW||this.canvas.height!==nextCH){
this.canvas.width=nextCW;
this.canvas.height=nextCH;
}
this.ctx.imageSmoothingEnabled=true;
this.ctx.imageSmoothingQuality='medium';
let cx=W*0.5,cy=H*0.52,rCore=51;
if(this.core){
const cr=this.core.getBoundingClientRect();
if(cr.width>20){cx=(cr.left+cr.width*0.5)-sr.left;cy=(cr.top+cr.height*0.5)-sr.top;rCore=cr.width*0.5;}
}
const R_max=Math.max(48,Math.min(cx,W-cx,cy)-7.0);
const r_start=rCore*0.94;
const span=Math.max(24,R_max-r_start);
this.R_max=R_max;this.r_start=r_start;this.span=span;
const rLutMax=R_max*1.15;
const LUT_N=this.LUT_N;
for(let k=0;k<LUT_N;k++){this.rVals[k]=(k/(LUT_N-1))*rLutMax;}
const simW=W<420?124:176;
const simH=Math.max(132,Math.round((simW*H)/W));
this.simW=simW;this.simH=simH;
this.simCanvas.width=simW;this.simCanvas.height=simH;
this.imgData=this.simCtx.createImageData(simW,simH);
this.pix32=isLittleEndian?new Uint32Array(this.imgData.data.buffer):null;
const total=simW*simH;
this.rIdx=new Uint16Array(total);
this.rFrac=new Float32Array(total);
this.dirDot=new Float32Array(total);
this.mask=new Float32Array(total);
this.baseR=new Float32Array(simH);
this.baseG=new Float32Array(simH);
this.baseB=new Float32Array(simH);
const sx=W/simW,sy=H/simH,archR=W*0.5,invLut=(LUT_N-1)/rLutMax,lutMaxIdx=LUT_N-2;
for(let y=0;y<simH;y++){
const py=(y+0.5)*sy,ty=py/H;
if(ty<0.62){
const f=ty/0.62;
this.baseR[y]=255.0-7.0*f;
this.baseG[y]=255.0-3.0*f;
this.baseB[y]=255.0-2.0*f;
}else{
const f=(ty-0.62)/0.38;
this.baseR[y]=248.0-11.0*f;
this.baseG[y]=252.0-6.0*f;
this.baseB[y]=253.0-5.0*f;
}
let bm=(H-py-6.0)/26.0;
if(bm<0){bm=0;}else if(bm>1){bm=1;}
bm=bm*bm*(3.0-2.0*bm);
const dy=py-cy,dyS=py-archR,row=y*simW;
for(let x=0;x<simW;x++){
const px=(x+0.5)*sx,dx=px-cx;
const dist=Math.sqrt(dx*dx+dy*dy);
const invD=dist>0.0001?1.0/dist:0.0;
const i=row+x;
this.dirDot[i]=(dx*invD)*-0.42+(dy*invD)*-0.91;
let rf=dist*invLut;
if(rf>lutMaxIdx){this.rIdx[i]=lutMaxIdx;this.rFrac[i]=1.0;}
else{const ri=rf|0;this.rIdx[i]=ri;this.rFrac[i]=rf-ri;}
let dWall;
if(py<archR){const dxS=px-archR;dWall=archR-Math.sqrt(dxS*dxS+dyS*dyS);}
else{dWall=px<W-px?px:W-px;}
let wm=(dWall-3.5)/11.5;
if(wm<0){wm=0;}else if(wm>1){wm=1;}
wm=wm*wm*(3.0-2.0*wm);
let cm=(dist-rCore*0.94)/7.5;
if(cm<0){cm=0;}else if(cm>1){cm=1;}
this.mask[i]=wm*bm*cm;
}
}
}
renderFrame(tNorm){
const LUT_N=this.LUT_N,crestLUT=this.crestLUT,shadowLUT=this.shadowLUT,slopeLUT=this.slopeLUT,rVals=this.rVals;
crestLUT.fill(0);shadowLUT.fill(0);slopeLUT.fill(0);
const NW=this.NUM_WAVES,R_max=this.R_max,r_start=this.r_start,span=this.span;
for(let k=0;k<NW;k++){
let u=tNorm+k/NW;
if(u>=1.0){u-=Math.floor(u);}
const om=1.0-u;
const prog=1.0-Math.pow(om,1.92);
const rWave=r_start+span*prog;
const sigma=R_max*(0.030+0.015*prog);
const invSig=1.0/sigma;
let fi=u/0.08;if(fi>1.0){fi=1.0;}fi=fi*fi*(3.0-2.0*fi);
let fo=om/0.28;if(fo>1.0){fo=1.0;}else if(fo<0.0){fo=0.0;}fo=fo*fo*(3.0-2.0*fo);
const amp=fi*fo*(1.06-0.16*prog);
if(amp<0.002){continue;}
for(let j=0;j<LUT_N;j++){
const s=(rVals[j]-rWave)*invSig;
if(s<-5.2||s>5.2){continue;}
const s2=s*s;
let cr=0.0;
if(s2<12.0){cr=Math.exp(-0.5*s2);}
const so=(s-1.18)/1.14,so2=so*so;
const si=(s+1.15)/1.10,si2=si*si;
const sho=so2<12.0?Math.exp(-0.5*so2):0.0;
const shi=si2<12.0?Math.exp(-0.5*si2):0.0;
const aCr=amp*cr;
if(aCr>crestLUT[j]){crestLUT[j]=aCr;}
shadowLUT[j]+=amp*(0.64*sho+0.42*shi);
slopeLUT[j]+=amp*(-s*cr);
}
}
const simW=this.simW,simH=this.simH,rIdx=this.rIdx,rFrac=this.rFrac,dirDot=this.dirDot,mask=this.mask;
const baseR=this.baseR,baseG=this.baseG,baseB=this.baseB,pix32=this.pix32,data=this.imgData.data;
for(let y=0;y<simH;y++){
const br=baseR[y],bg=baseG[y],bb=baseB[y],row=y*simW;
for(let x=0;x<simW;x++){
const i=row+x,m=mask[i];
let rr=br,gg=bg,bl=bb;
if(m>0.001){
const ri=rIdx[i],f=rFrac[i],omf=1.0-f,ri1=ri+1;
const cr=(crestLUT[ri]*omf+crestLUT[ri1]*f)*m;
let sh=(shadowLUT[ri]*omf+shadowLUT[ri1]*f)*m;
if(sh>1.2){sh=1.2;}
const dmod=(slopeLUT[ri]*omf+slopeLUT[ri1]*f)*m*dirDot[i];
let shStr=sh*0.59+(dmod<0?-dmod*0.21:0)-cr*0.30;
if(shStr<0){shStr=0;}else if(shStr>1){shStr=1;}
rr=br+(162.0-br)*shStr;
gg=bg+(209.0-bg)*shStr;
bl=bb+(223.0-bb)*shStr;
let cl=cr*0.94+(dmod>0?dmod*0.28:0);
if(cl>1){cl=1;}
rr=rr+(255.0-rr)*cl;
gg=gg+(255.0-gg)*cl;
bl=bl+(255.0-bl)*cl;
}
const rI=rr|0,gI=gg|0,bI=bl|0;
if(pix32){pix32[i]=(255<<24)|(bI<<16)|(gI<<8)|rI;}
else{const p=i*4;data[p]=rI;data[p+1]=gI;data[p+2]=bI;data[p+3]=255;}
}
}
this.simCtx.putImageData(this.imgData,0,0);
this.ctx.drawImage(this.simCanvas,0,0,this.canvas.width,this.canvas.height);
}
currentTNorm(){
if(prefersReducedMotion||this.startTs===null){return 0.14;}
return((performance.now()-this.startTs)%this.CYCLE_MS)/this.CYCLE_MS;
}
start(){if(this.rafId!==null||!this.isVisible||document.hidden){return;}this.rafId=requestAnimationFrame((ts)=>this.loop(ts));}
stop(){if(this.rafId!==null){cancelAnimationFrame(this.rafId);this.rafId=null;}}
loop(ts){
if(!this.isVisible||document.hidden){this.rafId=null;return;}
if(this.startTs===null){this.startTs=ts;}
if(!isActivelyScrolling&&(!this.lastPaintTs||ts-this.lastPaintTs>=32)){
this.lastPaintTs=ts;
const tNorm=((ts-this.startTs)%this.CYCLE_MS)/this.CYCLE_MS;
this.renderFrame(tNorm);
}
this.rafId=requestAnimationFrame((n)=>this.loop(n));
}
bindEvents(){
let rt=null;
// v200: only re-bake when surface size OR medallion core position actually changed,
// and always repaint synchronously so the opaque backing store never flashes black.
const refresh=(checkCore)=>{
if(!this.surface){return;}
const sr=this.surface.getBoundingClientRect();
const key=Math.round(sr.width)+'x'+Math.round(sr.height)+'@'+(window.devicePixelRatio||1);
let cKey=this.coreKey;
if(checkCore===true&&this.core){
const cr=this.core.getBoundingClientRect();
cKey=Math.round(cr.left-sr.left)+','+Math.round(cr.top-sr.top)+','+Math.round(cr.width);
}
if(key===this.sizeKey&&cKey===this.coreKey){return;}
this.sizeKey=key;
this.coreKey=cKey;
this.measureAndBake();
this.renderFrame(this.currentTNorm());
};
window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(refresh,160);},{passive:true});
if('ResizeObserver' in window&&this.surface){const ro=new ResizeObserver(()=>{clearTimeout(rt);rt=setTimeout(refresh,100);});ro.observe(this.surface);}
if(document.fonts&&document.fonts.ready){document.fonts.ready.then(()=>refresh(true));}
setTimeout(()=>refresh(true),260);
document.addEventListener('visibilitychange',()=>{if(document.hidden){this.stop();}else if(!prefersReducedMotion&&this.isVisible){this.start();}});
if('IntersectionObserver' in window&&this.surface){
const io=new IntersectionObserver((entries)=>{
this.isVisible=entries[0].isIntersecting;
if(this.isVisible&&!prefersReducedMotion){this.start();}else{this.stop();}
},{rootMargin:'80px 0px'});
io.observe(this.surface);
}
}
}
document.querySelectorAll('.sanctuary-ripple-canvas').forEach(function(c){new SanctuaryWaterRipples(c);});

// v200: Calm, app-like smooth scrolling across desktop & mobile:
// - Desktop mouse wheels: silky exponential deceleration (k=9.5, 0.8x step); precision trackpads stay native
// - Mobile touch: weighted drag (0.85x) + calmer fling inertia (0.72x velocity, smooth k=4.2 decay),
//   while preserving native taps, pinch-zoom, pull-to-refresh, horizontal strips, and inner scroll containers
const hasFinePointer=!isCoarsePointer&&(!window.matchMedia||window.matchMedia('(pointer: fine)').matches);
const hasTouchInput=isCoarsePointer||('ontouchstart' in window)||(navigator.maxTouchPoints>0);
const smoothScrollApi=(function initSmoothScroll(){
if(prefersReducedMotion){
return{
scrollTo:function(top){window.scrollTo({top:Math.max(0,top),behavior:'auto'});},
stop:function(){}
};
}
document.documentElement.classList.add('has-smooth-wheel');
let rafId=null,currentY=window.scrollY||0,targetY=currentY,lastTs=0,lastAppliedY=currentY;
let trackpadUntil=0,lastWheelTs=0;
let touchFlingRaf=null,touchVel=0,touchFlingTs=0,touchLastAppliedY=0;

function isScrollLocked(){
const b=document.body,h=document.documentElement;
return !b||b.classList.contains('page-book-reader')||b.classList.contains('is-book-overlay-mode')||
b.classList.contains('is-mobile-drawer-open')||b.classList.contains('is-admin-messages-open')||
h.classList.contains('has-open-modal');
}
function isPrecisionTrackpad(e,now){
if(now<trackpadUntil){
if(e.deltaMode===0){trackpadUntil=now+360;return true;}
}
if(e.deltaMode!==0){return false;}
const ady=Math.abs(e.deltaY),adx=Math.abs(e.deltaX);
const dt=now-lastWheelTs;
if(adx>0||ady<46||(dt>0&&dt<15&&ady<90)||(e.wheelDeltaY&&Math.abs(e.wheelDeltaY)<120&&ady<60)){
trackpadUntil=now+360;
return true;
}
return false;
}
function getMaxY(){
return Math.max(0,(document.documentElement.scrollHeight||0)-window.innerHeight);
}
function canAncestorScroll(node,dy){
let el=node&&node.nodeType===1?node:node&&node.parentElement;
while(el&&el!==document.body&&el!==document.documentElement){
if(el.hasAttribute('data-native-scroll')||el.tagName==='TEXTAREA'||el.tagName==='SELECT'||el.tagName==='INPUT'){return true;}
const cs=window.getComputedStyle(el);
const ov=cs.overflowY;
if((ov==='auto'||ov==='scroll'||ov==='overlay')&&el.scrollHeight>el.clientHeight+1){
const ob=cs.overscrollBehaviorY;
if(ob==='contain'||ob==='none'){return true;}
if(dy>0&&el.scrollTop+el.clientHeight<el.scrollHeight-1){return true;}
if(dy<0&&el.scrollTop>1){return true;}
}
el=el.parentElement;
}
return false;
}
function stopTouchFling(){
if(touchFlingRaf!==null){cancelAnimationFrame(touchFlingRaf);touchFlingRaf=null;}
touchVel=0;
touchFlingTs=0;
}
function stop(){
if(rafId!==null){cancelAnimationFrame(rafId);rafId=null;}
stopTouchFling();
currentY=window.scrollY||0;
targetY=currentY;
lastAppliedY=currentY;
lastTs=0;
}
function tick(ts){
if(isScrollLocked()){stop();return;}
const actualY=window.scrollY||0;
if(Math.abs(actualY-lastAppliedY)>3){stop();return;}
const dt=lastTs?Math.min(0.05,Math.max(0.003,(ts-lastTs)/1000)):(1/60);
lastTs=ts;
const maxY=getMaxY();
if(targetY>maxY){targetY=maxY;}else if(targetY<0){targetY=0;}
const diff=targetY-currentY;
if(Math.abs(diff)<0.3){
currentY=targetY;
lastAppliedY=currentY;
window.scrollTo(0,Math.round(currentY));
rafId=null;
lastTs=0;
return;
}
// Balanced, silky app-like deceleration curve (k=12.5: natural glide, neither laggy nor jumpy)
const alpha=1-Math.exp(-12.5*dt);
currentY+=diff*alpha;
lastAppliedY=currentY;
window.scrollTo(0,currentY);
rafId=requestAnimationFrame(tick);
}
function smoothTo(dest){
stopTouchFling();
const maxY=getMaxY();
const clamped=Math.max(0,Math.min(maxY,dest));
if(rafId===null){
currentY=window.scrollY||0;
lastAppliedY=currentY;
lastTs=0;
}
targetY=clamped;
if(rafId===null){rafId=requestAnimationFrame(tick);}
}
if(hasFinePointer){
window.addEventListener('wheel',function(e){
if(e.defaultPrevented||e.ctrlKey||e.metaKey||isScrollLocked()){return;}
const now=performance.now();
const isPad=isPrecisionTrackpad(e,now);
lastWheelTs=now;
if(isPad){
if(rafId!==null){stop();}
return;
}
if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.deltaY===0){return;}
if(canAncestorScroll(e.target,e.deltaY)){return;}
let dy=e.deltaY;
if(e.deltaMode===1){dy*=34;}
else if(e.deltaMode===2){dy*=window.innerHeight*0.82;}
else{dy*=0.92;}
dy=Math.max(-420,Math.min(420,dy));
e.preventDefault();
if(rafId===null){
currentY=window.scrollY||0;
targetY=currentY;
lastAppliedY=currentY;
lastTs=0;
}
const maxY=getMaxY();
targetY=Math.max(0,Math.min(maxY,targetY+dy));
if(rafId===null){rafId=requestAnimationFrame(tick);}
},{passive:false});
}
if(hasTouchInput){
// v201: Native app (YouTube-style) touch physics:
// - 1:1 finger tracking while touching glass (zero stickiness / zero lag)
// - 85ms sliding-window VelocityTracker (avoids lift-off velocity drop)
// - Balanced exponential coasting (0.92x release speed, k=2.75 decay, 4.2 px/ms cap)
const TOUCH_FLING_MULT=0.92;
const TOUCH_DECAY=2.75;
const TOUCH_MAX_VEL=4.2;
let touchMode='idle'; // 'idle' | 'pending' | 'vertical' | 'native'
let tStartX=0,tStartY=0,tLastY=0,tLastTs=0,tTarget=null,tScrollY=0;
let tSamples=[];

function flingTick(ts){
if(isScrollLocked()){stopTouchFling();return;}
const actualY=window.scrollY||0;
if(Math.abs(actualY-touchLastAppliedY)>4){stopTouchFling();return;}
const dt=touchFlingTs?Math.min(0.05,Math.max(0.003,(ts-touchFlingTs)/1000)):(1/60);
touchFlingTs=ts;
const maxY=getMaxY();
tScrollY+=touchVel*(dt*1000);
if(tScrollY<=0){tScrollY=0;touchVel=0;}
else if(tScrollY>=maxY){tScrollY=maxY;touchVel=0;}
touchLastAppliedY=tScrollY;
window.scrollTo(0,tScrollY);
touchVel*=Math.exp(-TOUCH_DECAY*dt);
if(Math.abs(touchVel)<0.02){
touchFlingRaf=null;
touchFlingTs=0;
return;
}
touchFlingRaf=requestAnimationFrame(flingTick);
}

window.addEventListener('touchstart',function(e){
stop();
if(e.touches.length!==1||isScrollLocked()){touchMode='native';return;}
const t=e.touches[0];
const now=performance.now();
tStartX=t.clientX;tStartY=t.clientY;
tLastY=t.clientY;tLastTs=now;
tTarget=e.target;
tScrollY=window.scrollY||0;
touchVel=0;
tSamples=[{y:t.clientY,t:now}];
touchMode='pending';
},{passive:true});

window.addEventListener('touchmove',function(e){
if(touchMode==='idle'||touchMode==='native'){return;}
if(e.touches.length!==1||isScrollLocked()){touchMode='native';return;}
const t=e.touches[0];
const now=performance.now();
if(touchMode==='pending'){
const adx=Math.abs(t.clientX-tStartX),ady=Math.abs(t.clientY-tStartY);
if(adx<5&&ady<5){return;}
const dyInit=tStartY-t.clientY;
const maxY=getMaxY();
if(adx>=ady||canAncestorScroll(tTarget,dyInit)||(tScrollY<=0&&dyInit<0)||(tScrollY>=maxY&&dyInit>0)){
touchMode='native';
return;
}
if(!e.cancelable){touchMode='native';return;}
touchMode='vertical';
tLastY=t.clientY;
tLastTs=now;
tSamples=[{y:t.clientY,t:now}];
}
if(touchMode!=='vertical'){return;}
if(!e.cancelable){touchMode='native';return;}
e.preventDefault();
const rawDy=tLastY-t.clientY;
const maxY=getMaxY();
tScrollY=Math.max(0,Math.min(maxY,tScrollY+rawDy));
touchLastAppliedY=tScrollY;
window.scrollTo(0,tScrollY);
tSamples.push({y:t.clientY,t:now});
const cutoff=now-85;
while(tSamples.length>2&&tSamples[0].t<cutoff){tSamples.shift();}
tLastY=t.clientY;
tLastTs=now;
},{passive:false});

window.addEventListener('touchend',function(){
if(touchMode==='vertical'&&tSamples.length>=2){
const now=performance.now();
if(now-tLastTs<95){
const first=tSamples[0],last=tSamples[tSamples.length-1];
const dtMs=last.t-first.t;
if(dtMs>=6){
const v=(first.y-last.y)/dtMs;
if(Math.abs(v)>0.08){
touchVel=Math.max(-TOUCH_MAX_VEL,Math.min(TOUCH_MAX_VEL,v*TOUCH_FLING_MULT));
touchFlingTs=0;
touchFlingRaf=requestAnimationFrame(flingTick);
}
}
}
}
tSamples.length=0;
touchMode='idle';
tTarget=null;
},{passive:true});

window.addEventListener('touchcancel',function(){
stopTouchFling();
tSamples.length=0;
touchMode='idle';
tTarget=null;
},{passive:true});
}
window.addEventListener('pointerdown',function(e){if(e.pointerType!=='touch'){stop();}},{passive:true});
window.addEventListener('keydown',function(e){
if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='PageDown'||e.key==='PageUp'||e.key==='Home'||e.key==='End'||e.key===' '){stop();}
},{passive:true});
window.addEventListener('resize',stop,{passive:true});
return{scrollTo:smoothTo,stop:stop};
})();
window.DuburiScroll=smoothScrollApi;

document.querySelectorAll('a[href^="#"]').forEach(function(a){
a.addEventListener('click',function(e){
const id=a.getAttribute('href');if(!id||id.length<2){return;}
const tgt=document.querySelector(id);if(!tgt){return;}
e.preventDefault();
const top=tgt.getBoundingClientRect().top+window.pageYOffset-92;
smoothScrollApi.scrollTo(Math.max(0,top));
});
});
})();
;(function(){
'use strict';
document.querySelectorAll('[data-nav-dropdown]').forEach(function(dd){
  var trigger=dd.querySelector('.nav-dropdown__trigger');
  if(!trigger){return;}
  var setOpen=function(open){
    dd.classList.toggle('is-open',open);
    trigger.setAttribute('aria-expanded',String(open));
  };
  trigger.addEventListener('click',function(e){
    e.preventDefault();
    e.stopPropagation();
    var next=!dd.classList.contains('is-open');
    document.querySelectorAll('[data-nav-dropdown].is-open').forEach(function(other){
      if(other!==dd){
        other.classList.remove('is-open');
        var ot=other.querySelector('.nav-dropdown__trigger');
        if(ot){ot.setAttribute('aria-expanded','false');}
      }
    });
    setOpen(next);
  });
  document.addEventListener('click',function(e){
    if(!dd.contains(e.target)&&dd.classList.contains('is-open')){setOpen(false);}
  });
  window.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&dd.classList.contains('is-open')){setOpen(false);trigger.focus();}
  });
});
document.querySelectorAll('[data-mobile-dropdown]').forEach(function(md){
  var btn=md.querySelector('.mobile-dropdown__trigger');
  if(!btn){return;}
  btn.addEventListener('click',function(){
    var next=!md.classList.contains('is-open');
    md.classList.toggle('is-open',next);
    btn.setAttribute('aria-expanded',String(next));
  });
});
})();

;(function(){
'use strict';
function escTxt(s){
  return String(s == null ? '' : s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}
var DUBURI_MINI_SVG =
  '<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<circle cx="16" cy="10.2" r="4.2" fill="#CC470A"/>' +
    '<path d="M5 20.4C9 17.4 12.5 17.4 16 20.4C19.5 23.4 23 23.4 27 20.4" stroke="#8CE2EC" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M8 25.4C10.8 23.4 13.4 23.4 16 25.4C18.6 27.4 21.2 27.4 24 25.4" stroke="#42B2C8" stroke-width="2" stroke-linecap="round"/>' +
  '</svg>';

function syncHeaderAccountNav(){
  var raw = localStorage.getItem('duburi_session_v44') || localStorage.getItem('duburi_admin_v36_session');
  var sess = null;
  try {
    if (raw) {
      sess = JSON.parse(raw);
      if (sess && sess.expiresAt && Date.now() > sess.expiresAt) sess = null;
    }
  } catch (_) { sess = null; }

  if (sess && sess.mode !== 'cloud') {
    try {
      var uRaw = localStorage.getItem('duburi_users_v44');
      if (uRaw) {
        var uList = JSON.parse(uRaw);
        if (Array.isArray(uList)) {
          var match = uList.find(function(u){ return u && u.email && sess.email && u.email.toLowerCase() === sess.email.toLowerCase(); });
          if (match) {
            if (match.is_blocked) { sess = null; }
            else { sess.role = match.role || sess.role; sess.name = match.name || sess.name; }
          }
        }
      }
    } catch (_) {}
  }

  var role = sess ? (sess.role || (sess.email && window.DUBURI_CONFIG && sess.email.toLowerCase() === String(window.DUBURI_CONFIG.ADMIN_EMAIL || '').toLowerCase() ? 'admin' : 'user')) : '';
  var isStaff = role === 'admin' || role === 'moderator' || role === 'writer';

  var uState = window.duburiUnreadState || null;
  var unreadMessages = 0;
  var unreadReplies = 0;
  var unreadNotifs = 0;

  if (sess && uState && uState.loaded) {
    unreadMessages = Number(uState.unread_messages) || 0;
    unreadNotifs = Number(uState.unread_notifications) || 0;
    unreadReplies = Number(uState.unread_replies) || 0;
  } else if (sess) {
    try {
      var cRaw = localStorage.getItem('duburi_comments_v44');
      if (cRaw) {
        var comments = JSON.parse(cRaw);
        if (Array.isArray(comments)) {
          if (role === 'admin' || role === 'moderator') {
            var unreadRoots = {};
            comments.forEach(function(c){
              if (c && c.author_role !== 'admin' && c.author_role !== 'moderator' && c.is_read_by_admin === false) {
                unreadRoots[c.root_id || c.id] = true;
              }
            });
            unreadReplies = Object.keys(unreadRoots).length;
          } else {
            var myRootIds = {};
            comments.forEach(function(c){
              if (!c.parent_id && c.author_email && sess.email && c.author_email.toLowerCase() === sess.email.toLowerCase()) {
                myRootIds[c.id] = true;
              }
            });
            comments.forEach(function(c){
              if (c.parent_id && myRootIds[c.root_id] && (c.author_role === 'admin' || c.author_role === 'moderator') && c.is_read_by_user === false) {
                unreadReplies++;
              }
            });
          }
        }
      }
    } catch (_) {}
  }

  var totalUnread = unreadMessages + unreadNotifs + unreadReplies;
  var badgeText = totalUnread > 99 ? '99+' : String(totalUnread);
  var msgBadgeText = unreadMessages > 99 ? '99+' : String(unreadMessages);

  var onStudioSub = String(window.location.hostname || '').toLowerCase() === 'studio.duburi.org';
  var mainBase = onStudioSub ? 'https://beta.duburi.org/' : '';
  var signInHref = onStudioSub
    ? (mainBase + 'account.html?redirect=' + encodeURIComponent(window.location.href))
    : 'account.html';
  var signUpHref = onStudioSub
    ? (mainBase + 'account.html?mode=signup&redirect=' + encodeURIComponent(window.location.href))
    : 'account.html?mode=signup';
  var dashHref = !sess ? signInHref : (mainBase + (isStaff ? 'admin.html' : 'account.html'));
  var deskMsgHref = mainBase + 'messages.html';
  var mobMsgHref = mainBase + 'messages.html';
  var profHref = !sess ? signInHref : (mainBase + (isStaff ? 'admin.html?view=settings' : 'account.html?tab=profile'));
  var bellHref = !sess ? signInHref : (mainBase + 'notifications.html');

  var displayName = sess && sess.name ? String(sess.name).trim() : (isStaff ? 'Admin' : 'Member');
  var firstWord = displayName.split(/\s+/)[0].slice(0, 14);
  var initial = (displayName.charAt(0) || 'D').toUpperCase();

  function doHeaderSignOut() {
    localStorage.removeItem('duburi_session_v44');
    localStorage.removeItem('duburi_admin_v36_session');
    localStorage.removeItem('duburi_worker_session_v81');
    localStorage.removeItem('duburi_worker_session_token_v82');
    try { fetch('/api/auth/session', { method: 'DELETE', credentials: 'include' }).catch(function(){}); } catch (_) {}
    window.location.href = onStudioSub ? '/' : 'index.html';
  }

  var notifBadgeNum = unreadNotifs;
  var notifBadgeTxt = notifBadgeNum > 99 ? '99+' : String(notifBadgeNum);
  document.querySelectorAll('[data-notif-wrap]').forEach(function(wrapEl){
    if (!sess) {
      wrapEl.hidden = true;
      return;
    }
    wrapEl.hidden = false;
    var bellBtn = wrapEl.querySelector('[data-notif-bell]');
    if (bellBtn) {
      bellBtn.setAttribute('aria-label', notifBadgeNum > 0 ? ('Notifications (' + notifBadgeNum + ' unread)') : 'Notifications');
    }
    var bEl = wrapEl.querySelector('[data-unread-badge]');
    if (bEl) {
      bEl.textContent = notifBadgeTxt;
      bEl.hidden = notifBadgeNum <= 0;
    }
  });

  document.querySelectorAll('[data-account-nav]').forEach(function(el){
    var parent = el.parentElement;
    var wrap = (parent && parent.classList.contains('nav-account-wrap')) ? parent : null;

    if (!sess) {
      if (wrap) {
        var oldMenu = wrap.querySelector('.nav-account-dropdown');
        if (oldMenu) oldMenu.remove();
        wrap.classList.remove('is-open');
      }
      el.setAttribute('href', signInHref);
      el.classList.remove('is-signed-in');
      el.classList.add('btn', 'btn--coral', 'btn--sm');
      el.innerHTML = '<span>Sign In</span><span aria-hidden="true">&rarr;</span>';
    } else {
      if (!wrap && parent) {
        wrap = document.createElement('div');
        wrap.className = 'nav-account-wrap';
        parent.insertBefore(wrap, el);
        wrap.appendChild(el);
      }
      el.setAttribute('href', dashHref);
      el.classList.remove('btn', 'btn--coral', 'btn--sm');
      el.classList.add('is-signed-in');
      var deskAvatar = role === 'admin'
        ? '<span class="nav-account-btn__avatar nav-account-btn__avatar--logo" aria-hidden="true">' + DUBURI_MINI_SVG + '</span>'
        : '<span class="nav-account-btn__avatar" aria-hidden="true">' + escTxt(initial) + '</span>';
      el.innerHTML =
        '<span class="nav-account-btn__dot-wrap">' +
          deskAvatar +
          (totalUnread > 0 ? '<span class="nav-account-btn__count-badge" aria-label="' + totalUnread + ' unread">' + badgeText + '</span>' : '') +
        '</span>' +
        '<span class="nav-account-btn__name">' + escTxt(firstWord) + '</span>' +
        '<svg class="nav-account-btn__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

      if (wrap) {
        var menu = wrap.querySelector('.nav-account-dropdown');
        if (!menu) {
          menu = document.createElement('div');
          menu.className = 'nav-account-dropdown';
          menu.setAttribute('role', 'menu');
          wrap.appendChild(menu);
        }
        if (!wrap.dataset.dropBound) {
          wrap.dataset.dropBound = '1';
          el.addEventListener('click', function(){
            wrap.classList.remove('is-open');
          });
          document.addEventListener('click', function(ev){
            if (!wrap.contains(ev.target)) wrap.classList.remove('is-open');
          });
          wrap.addEventListener('click', function(ev){
            var soBtn = ev.target.closest('[data-nav-drop-signout]');
            if (soBtn) {
              ev.preventDefault();
              doHeaderSignOut();
              return;
            }
            var lnk = ev.target.closest('a.nav-drop__item');
            if (!lnk) return;
            var href = lnk.getAttribute('href') || '';
            var curPath = window.location.pathname.split('/').pop() || 'index.html';
            if ((curPath === 'account.html' || curPath === 'account') && href.startsWith('account.html') && typeof window.duburiSwitchMemberView === 'function') {
              var u = new URL(href, window.location.href);
              var t = (u.searchParams.get('tab') || 'overview').toLowerCase();
              ev.preventDefault();
              wrap.classList.remove('is-open');
              window.duburiSwitchMemberView(t);
              try { history.replaceState(null, '', href); } catch (_) {}
            } else if ((curPath === 'admin.html' || curPath === 'admin') && href.startsWith('admin.html') && typeof window.duburiSwitchAdminView === 'function') {
              var u2 = new URL(href, window.location.href);
              var v2 = (u2.searchParams.get('view') || 'writings').toLowerCase();
              ev.preventDefault();
              wrap.classList.remove('is-open');
              window.duburiSwitchAdminView(v2);
              try { history.replaceState(null, '', href); } catch (_) {}
            }
          });
        }
        menu.innerHTML =
          '<div class="nav-drop__head">' +
            '<strong>' + escTxt(displayName) + '</strong>' +
            '<span>' + escTxt(sess.email || '') + '</span>' +
          '</div>' +
          '<a href="' + dashHref + '" class="nav-drop__item" role="menuitem"><span>Dashboard</span></a>' +
          '<a href="' + deskMsgHref + '" class="nav-drop__item" role="menuitem">' +
            '<span>Messages</span>' +
            (unreadMessages > 0 ? '<span class="nav-drop__badge">' + msgBadgeText + '</span>' : '') +
          '</a>' +
          '<a href="' + profHref + '" class="nav-drop__item" role="menuitem"><span>Profile</span></a>' +
          '<button type="button" class="nav-drop__item nav-drop__item--danger" data-nav-drop-signout role="menuitem"><span>Sign Out</span></button>';
      }
    }
  });

  document.querySelectorAll('[data-mobile-account-box]').forEach(function(box){
    if (!sess) {
      box.innerHTML =
        '<div class="mob-auth-card">' +
          '<a href="' + signInHref + '" class="btn btn--coral mob-auth-card__signin">Sign In &rarr;</a>' +
          '<a href="' + signUpHref + '" class="mob-auth-card__signup">New to Duburi? <span>Create Account</span></a>' +
        '</div>';
    } else {
      var roleLabel = role === 'admin' ? 'Admin' : (role === 'moderator' ? 'Moderator' : (role === 'writer' ? 'Writer' : 'Member'));
      var mobAvatar = role === 'admin'
        ? '<span class="mob-profile-avatar mob-profile-avatar--logo" aria-hidden="true">' + DUBURI_MINI_SVG + '</span>'
        : '<span class="mob-profile-avatar" aria-hidden="true">' + escTxt(initial) + '</span>';
      var dashLbl = isStaff ? 'Admin Dashboard' : 'Dashboard';
      var msgPill = unreadMessages > 0 ? ' <span class="mob-acc-badge">' + msgBadgeText + '</span>' : '';

      box.innerHTML =
        '<div class="mob-profile-card">' +
          '<div class="mob-profile-head">' +
            '<span class="mob-profile-avatar-wrap">' +
              mobAvatar +
              (totalUnread > 0 ? '<span class="mob-profile-unread-dot" aria-label="' + totalUnread + ' unread"></span>' : '') +
            '</span>' +
            '<div class="mob-profile-info">' +
              '<div class="mob-profile-name">' + escTxt(displayName) + '</div>' +
              '<div class="mob-profile-role">' + escTxt(roleLabel) + (sess.email ? (' &middot; ' + escTxt(sess.email)) : '') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mob-profile-menu" role="navigation" aria-label="Account actions">' +
            '<a href="' + dashHref + '" class="mob-profile-menu__item">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>' +
              '<span>' + dashLbl + '</span>' +
              '<span class="mob-profile-menu__arr" aria-hidden="true">&rarr;</span>' +
            '</a>' +
            '<a href="' + mobMsgHref + '" class="mob-profile-menu__item">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>' +
              '<span>Messages' + msgPill + '</span>' +
              '<span class="mob-profile-menu__arr" aria-hidden="true">&rarr;</span>' +
            '</a>' +
            '<a href="' + profHref + '" class="mob-profile-menu__item">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>' +
              '<span>Profile</span>' +
              '<span class="mob-profile-menu__arr" aria-hidden="true">&rarr;</span>' +
            '</a>' +
            '<button type="button" class="mob-profile-menu__item mob-profile-menu__item--out" data-mob-signout>' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>' +
              '<span>Sign Out</span>' +
            '</button>' +
          '</div>' +
        '</div>';
      var outBtn = box.querySelector('[data-mob-signout]');
      if (outBtn) {
        outBtn.addEventListener('click', doHeaderSignOut);
      }
    }
  });
}

async function syncCrossSubdomainCookieSession() {
  var h = String(window.location.hostname || '').toLowerCase();
  var isDuburiHost = (h === 'duburi.org' || h.endsWith('.duburi.org'));
  if (!isDuburiHost) return;
  var isStudioHost = (h === 'studio.duburi.org');
  var hasLocal = Boolean(localStorage.getItem('duburi_session_v44') || localStorage.getItem('duburi_admin_v36_session'));
  // Always verify cookie session on studio.duburi.org; on main duburi.org also verify when logged in to upgrade cookie domain
  if (!isStudioHost && !hasLocal) return;
  try {
    var res = await fetch('/api/auth/session', {
      method: 'GET',
      credentials: 'include',
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) return;
    var data = await res.json().catch(function () { return null; });
    if (!data || !data.ok) return;

    if (data.authenticated && data.user && data.user.email) {
      var u = data.user;
      var synced = {
        id: u.id || ('u-' + String(u.email).toLowerCase()),
        name: u.name || 'Member',
        email: String(u.email).toLowerCase(),
        role: String(u.role || 'user').toLowerCase(),
        permissions: Array.isArray(u.permissions) ? u.permissions : [],
        mode: 'cloud',
        syncedAt: Date.now()
      };
      localStorage.setItem('duburi_session_v44', JSON.stringify(synced));
      syncHeaderAccountNav();
      try { window.dispatchEvent(new CustomEvent('duburi:session-synced', { detail: synced })); } catch (_) {}
    } else if (isStudioHost && hasLocal) {
      localStorage.removeItem('duburi_session_v44');
      localStorage.removeItem('duburi_admin_v36_session');
      localStorage.removeItem('duburi_worker_session_v81');
      localStorage.removeItem('duburi_worker_session_token_v82');
      syncHeaderAccountNav();
      try { window.dispatchEvent(new CustomEvent('duburi:session-synced', { detail: null })); } catch (_) {}
    }
  } catch (_) {}
}

window.duburiSyncAccountNav = syncHeaderAccountNav;
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    syncHeaderAccountNav();
    syncCrossSubdomainCookieSession();
  });
} else {
  syncHeaderAccountNav();
  syncCrossSubdomainCookieSession();
}
window.addEventListener('storage', syncHeaderAccountNav);
})();
/* ==========================================================================
   v76 — PUBLIC PODCAST AUDIO DELIVERY VIA WORKER ROUTE (/api/audio/...)
   ========================================================================== */
(function () {
  'use strict';

  function toWorkerAudioUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || s.startsWith('/media/')) return s;
    let clean = s.replace(/^\/+/, '');
    if (clean.startsWith('api/audio/')) clean = clean.slice('api/audio/'.length);
    else if (clean.startsWith('media/')) clean = clean.slice('media/'.length);
    return '/media/' + clean.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  }

  window.duburiAudioUrl = toWorkerAudioUrl;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n <= 0) return '';
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function hydrateR2AudioElements() {
    document.querySelectorAll('[data-r2-audio]').forEach(function (el) {
      const key = el.getAttribute('data-r2-audio');
      const streamUrl = toWorkerAudioUrl(key);
      if (!streamUrl) return;
      if (el.tagName === 'AUDIO' || el.tagName === 'SOURCE') {
        el.setAttribute('src', streamUrl);
      } else if (el.tagName === 'A') {
        el.setAttribute('href', streamUrl);
      }
    });
  }

  async function initPodcastEpisodesFeed() {
    const section = document.getElementById('duburi-podcasts-section');
    const host = document.getElementById('duburi-podcasts-list');
    if (!section || !host) return;
    try {
      const res = await fetch('/api/audio', { headers: { 'Accept': 'application/json' } });
      if (!res.ok) return;
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (!ct.includes('application/json')) return;
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.episodes) || !data.episodes.length) return;

      host.innerHTML = data.episodes.map(function (ep) {
        const streamUrl = toWorkerAudioUrl(ep.url || ep.key);
        const sizeTxt = formatBytes(ep.size);
        return (
          '<article class="podcast-ep-card">' +
            '<div class="podcast-ep-card__head">' +
              '<span class="podcast-ep-card__badge">Audio Episode</span>' +
              (sizeTxt ? '<span class="podcast-ep-card__meta">' + esc(sizeTxt) + '</span>' : '') +
            '</div>' +
            '<h3 class="podcast-ep-card__title">' + esc(ep.title || 'Podcast Episode') + '</h3>' +
            '<audio class="podcast-ep-card__player" controls preload="metadata" src="' + esc(streamUrl) + '">Your browser does not support audio playback.</audio>' +
            '<div class="podcast-ep-card__foot">' +
              '<a href="' + esc(streamUrl) + '" class="podcast-ep-card__link" target="_blank" rel="noopener">Direct Audio Stream &#8599;</a>' +
            '</div>' +
          '</article>'
        );
      }).join('');
      section.hidden = false;
    } catch (_) {}
  }

  document.addEventListener('DOMContentLoaded', function () {
    hydrateR2AudioElements();
    initPodcastEpisodesFeed();
  });
})();
/* ==========================================================================
   v79 — MOBILE DASHBOARD HORIZONTAL DRAG-MENU SCROLL HINT & AUTO-CENTER
   ========================================================================== */
(function () {
  'use strict';

  function initMobileStudioScroll() {
    document.querySelectorAll('[data-mob-scroll-wrap]').forEach(function (wrap) {
      const track = wrap.querySelector('[data-mob-scroll-track]');
      const nextBtn = wrap.querySelector('[data-mob-scroll-next]');
      if (!track) return;

      const syncHint = function () {
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        const hasMoreRight = maxScroll > 6 && (track.scrollLeft < maxScroll - 8);
        const hasMoreLeft = track.scrollLeft > 8;
        wrap.classList.toggle('has-more-right', hasMoreRight);
        wrap.classList.toggle('has-more-left', hasMoreLeft);
        if (nextBtn) nextBtn.hidden = !hasMoreRight;
      };

      track.addEventListener('scroll', syncHint, { passive: true });
      window.addEventListener('resize', syncHint, { passive: true });

      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          track.scrollBy({ left: Math.max(160, Math.round(track.clientWidth * 0.62)), behavior: 'smooth' });
        });
      }

      track.addEventListener('click', function (e) {
        const tab = e.target.closest('.studio-mobile-tab');
        if (!tab) return;
        try {
          tab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        } catch (_) {}
      });

      syncHint();
      setTimeout(syncHint, 220);
      setTimeout(syncHint, 800);
    });
  }

  document.addEventListener('DOMContentLoaded', initMobileStudioScroll);
})();
/* ==========================================================================
   v85 — LIVE HOMEPAGE D1 TOTAL COUNTS (COURSES, WRITINGS, BOOKS)
   ========================================================================== */
(function () {
  'use strict';

  async function initHomepageD1Counts() {
    const cEls = document.querySelectorAll('[data-stat-courses]');
    const wEls = document.querySelectorAll('[data-stat-writings]');
    const bEls = document.querySelectorAll('[data-stat-books]');
    if (!cEls.length && !wEls.length && !bEls.length) return;

    function applyCounts(courses, writings, books) {
      const cNum = Number.isFinite(Number(courses)) ? Number(courses) : 0;
      const wNum = Number.isFinite(Number(writings)) ? Number(writings) : 0;
      const bNum = Number.isFinite(Number(books)) ? Number(books) : 0;
      cEls.forEach(el => { el.textContent = String(cNum); });
      wEls.forEach(el => { el.textContent = String(wNum); });
      bEls.forEach(el => { el.textContent = String(bNum); });

      // Hide any 0-count category in the hero sanctuary bar (and clean up separators between visible items)
      const countByKey = { courses: cNum, writings: wNum, books: bNum };
      document.querySelectorAll('[data-sanctuary-stats]').forEach(function (bar) {
        const items = Array.from(bar.querySelectorAll('[data-stat-item]'));
        let visibleCount = 0;
        items.forEach(function (item) {
          const key = item.getAttribute('data-stat-item') || '';
          const show = (countByKey[key] || 0) > 0;
          item.hidden = !show;
          if (show) visibleCount++;
        });
        const seps = Array.from(bar.querySelectorAll('.sanctuary-depth__sep'));
        seps.forEach(function (sep) { sep.hidden = true; });
        let seenVisible = false;
        Array.from(bar.children).forEach(function (child) {
          if (child.hasAttribute('data-stat-item') && !child.hidden) {
            if (seenVisible) {
              const prev = child.previousElementSibling;
              if (prev && prev.classList.contains('sanctuary-depth__sep')) prev.hidden = false;
            }
            seenVisible = true;
          }
        });
        bar.hidden = visibleCount === 0;
      });
    }

    // 1. Fetch real live totals from D1 via GET /api/stats
    try {
      const res = await fetch('/api/stats', { headers: { 'Accept': 'application/json' } });
      const ct = (res.headers.get('Content-Type') || '').toLowerCase();
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok) {
          applyCounts(data.courses, data.writings, data.books);
          return;
        }
      }
    } catch (_) {}

    // 2. Fallback for local/static preview when Worker D1 isn't running
    let localWritings = 0;
    let localBooks = 1;
    try {
      const wRaw = localStorage.getItem('duburi_writings_v38_items');
      if (wRaw) {
        const wArr = JSON.parse(wRaw);
        if (Array.isArray(wArr)) localWritings = wArr.filter(w => w && w.status !== 'draft').length;
      }
      const bRaw = localStorage.getItem('duburi_books_v57_store');
      if (bRaw) {
        const bArr = JSON.parse(bRaw);
        if (Array.isArray(bArr)) localBooks = bArr.filter(b => b && b.status !== 'draft').length;
      }
    } catch (_) {}
    applyCounts(6, localWritings, localBooks);
  }

  document.addEventListener('DOMContentLoaded', initHomepageD1Counts);
})();
/* ==========================================================================
   v98 — UNIFIED LIQUID-SMOOTH MOTION ENGINE (PAGE TRANSITIONS, VIEW GLIDES,
         PROGRESS BAR, MODAL OPEN/CLOSE & TAB SWITCHES — ZERO STACKING TRAPS)
   ========================================================================== */
(function () {
  'use strict';

  const reduceMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // 1. Shared helper: smoothly animate any panel/view/editor/thread in
  window.duburiAnimateIn = function (el) {
    if (!el || reduceMotion) return;
    el.classList.remove('duburi-view-enter');
    void el.offsetWidth;
    el.classList.add('duburi-view-enter');
    clearTimeout(el._duburiAnimT);
    el._duburiAnimT = setTimeout(function () {
      el.classList.remove('duburi-view-enter');
    }, 460);
  };

  // 2. Shared helpers: smoothly open & close any centered .admin-modal
  window.duburiOpenModal = function (el) {
    if (!el) return;
    clearTimeout(el._duburiCloseT);
    if (el.parentElement !== document.body) {
      document.body.appendChild(el);
    }
    el.classList.remove('is-closing');
    el.hidden = false;
    document.documentElement.classList.add('has-open-modal');
    if (!reduceMotion) {
      el.classList.remove('is-opening');
      void el.offsetWidth;
      el.classList.add('is-opening');
    }
  };

  window.duburiCloseModal = function (el) {
    if (!el || el.hidden) return;
    clearTimeout(el._duburiCloseT);
    if (reduceMotion) {
      el.hidden = true;
      el.classList.remove('is-opening', 'is-closing');
      document.documentElement.classList.remove('has-open-modal');
      return;
    }
    el.classList.remove('is-opening');
    el.classList.add('is-closing');
    el._duburiCloseT = setTimeout(function () {
      el.hidden = true;
      el.classList.remove('is-closing');
      if (!document.querySelector('.admin-modal:not([hidden])')) {
        document.documentElement.classList.remove('has-open-modal');
      }
    }, 210);
  };

  // Ensure any modal inside <main> is promoted directly to <body> on load (bulletproof stacking!)
  function promoteModalsToBody() {
    document.querySelectorAll('.admin-modal').forEach(function (m) {
      if (m.parentElement && m.parentElement !== document.body) {
        document.body.appendChild(m);
      }
    });
  }

  // 3. Top hairline navigation progress bar (gives instant tactile feedback on every page click)
  function triggerNavProgressBar() {
    let bar = document.getElementById('duburi-nav-progress');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'duburi-nav-progress';
      bar.className = 'duburi-nav-progress';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
    bar.classList.remove('is-running');
    void bar.offsetWidth;
    bar.classList.add('is-running');
  }

  // 4. Smooth Page Entrance (clears transform after animation so position:fixed NEVER breaks!)
  function revealPageSmoothly() {
    const html = document.documentElement;
    html.classList.remove('is-page-leaving');
    const bar = document.getElementById('duburi-nav-progress');
    if (bar) bar.classList.remove('is-running');

    if (reduceMotion) {
      html.classList.remove('duburi-pre-enter');
      return;
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        html.classList.remove('duburi-pre-enter');
        const main = document.getElementById('main-content');
        if (main) {
          main.classList.add('duburi-page-enter');
          setTimeout(function () {
            main.classList.remove('duburi-page-enter');
          }, 480);
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      promoteModalsToBody();
      revealPageSmoothly();
    });
  } else {
    promoteModalsToBody();
    revealPageSmoothly();
  }

  window.addEventListener('pageshow', function () {
    revealPageSmoothly();
  });

  // 5. Smooth Cross-Page Navigation Glide on ALL internal links
  document.addEventListener('click', function (e) {
    if (reduceMotion) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    if (a.hasAttribute('data-open-book-overlay') || a.hasAttribute('data-get-access')) return;
    const rawHref = (a.getAttribute('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) return;
    let targetUrl;
    try { targetUrl = new URL(rawHref, window.location.href); } catch (_) { return; }
    if (targetUrl.origin !== window.location.origin) return;
    if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search) return;

    triggerNavProgressBar();

    // Always run a silky 175ms exit glide on <main> (steady header) so every click feels liquid-smooth!
    e.preventDefault();
    document.documentElement.classList.add('is-page-leaving');
    setTimeout(function () {
      window.location.href = targetUrl.href;
    }, 175);
  });

  // 6. Smoothly animate homepage [data-tabs] & Featured tabs on switch
  document.addEventListener('click', function (e) {
    const ecoTab = e.target.closest('.eco-tab[aria-controls]');
    if (ecoTab) {
      const panelId = ecoTab.getAttribute('aria-controls');
      setTimeout(function () {
        const panel = panelId ? document.getElementById(panelId) : null;
        if (panel) window.duburiAnimateIn(panel);
      }, 15);
    }
    const featTab = e.target.closest('.home-feat-tab');
    if (featTab) {
      setTimeout(function () {
        document.querySelectorAll('.home-feat-panel:not([hidden])').forEach(function (p) {
          window.duburiAnimateIn(p);
        });
      }, 15);
    }
  });
})();

/* ==========================================================================
   SHARED CORE UTILITIES (window.DuburiCore — Loaded First Across All Pages)
   ========================================================================== */
(function () {
  'use strict';
  const SESSION_KEY = 'duburi_session_v44';
  const LEGACY_SESSION_KEY = 'duburi_admin_v36_session';
  const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toBnDigits(n) {
    return String(n == null ? '' : n).replace(/\d/g, function (d) { return BN_DIGITS[Number(d)]; });
  }

  function makeSlug(str, fallback) {
    const fb = fallback || 'item';
    const base = String(str || '').toLowerCase().trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 68);
    return base || (fb + '-' + Date.now().toString(36));
  }

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || localStorage.getItem(LEGACY_SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.email) return null;
      if (s.expiresAt && Date.now() > s.expiresAt) return null;
      return s;
    } catch (_) {
      return null;
    }
  }

  function showToast(msg, isError) {
    let el = document.getElementById('duburi-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'duburi-toast';
      el.className = 'duburi-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = String(msg || '');
    el.classList.toggle('duburi-toast--err', Boolean(isError));
    el.classList.add('is-visible');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('is-visible'); }, isError ? 4600 : 3200);
  }

  function validateAvifWebpFile(file, maxBytes) {
    const limit = Number(maxBytes) || (5 * 1024 * 1024);
    if (!file) return { ok: false, error: 'No file selected.' };
    const name = String(file.name || '').toLowerCase();
    const mime = String(file.type || '').toLowerCase();
    const extOk = name.endsWith('.avif') || name.endsWith('.webp');
    const mimeOk = mime === 'image/avif' || mime === 'image/webp' ||
      ((mime === '' || mime === 'application/octet-stream') && extOk);
    if (!extOk || !mimeOk) {
      return { ok: false, error: 'Only .avif and .webp images are allowed (PNG & JPG are blocked for fast loading).' };
    }
    if (file.size > limit) {
      return { ok: false, error: 'Image must be under ' + Math.round(limit / (1024 * 1024)) + ' MB.' };
    }
    return { ok: true };
  }

  function whenNearViewport(el, cb, rootMargin) {
    if (typeof cb !== 'function') return;
    if (!el || typeof window.IntersectionObserver !== 'function') { cb(); return; }
    var target = el;
    while (target && target.hidden && target.previousElementSibling) {
      target = target.previousElementSibling;
    }
    if (!target || target.hidden) {
      var next = el.nextElementSibling;
      while (next && next.hidden) next = next.nextElementSibling;
      target = (next && !next.hidden) ? next : null;
    }
    if (!target) { cb(); return; }
    var done = false;
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          if (done) return;
          done = true;
          try { io.disconnect(); } catch (_) {}
          cb();
          return;
        }
      }
    }, { rootMargin: rootMargin || '500px 0px' });
    io.observe(target);
  }

  window.DuburiCore = {
    escHtml: escHtml,
    toBnDigits: toBnDigits,
    makeSlug: makeSlug,
    clampNum: clampNum,
    getSession: getSession,
    showToast: showToast,
    validateAvifWebpFile: validateAvifWebpFile,
    whenNearViewport: whenNearViewport
  };
})();
