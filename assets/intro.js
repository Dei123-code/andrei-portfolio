const rail = document.querySelector('[data-intro]');
const screen = rail.querySelector('.intro-screen');
const slides = [...screen.children];
const tools = rail.querySelector('.intro-tools');
const motion = tools.querySelector('.intro-motion');
const nameLink = rail.querySelector('figcaption a');
const position = rail.querySelector('[data-position]');
const reel = rail.querySelector('[data-reel]');
const scaleIndex = document.querySelector('[data-scale-index]');
const status = rail.querySelector('[data-intro-status]');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection?.saveData;
const interval = 6200;
const pad = n=>String(n).padStart(2,'0');
let active=0, visible=false, paused=!!(reduce.matches || saveData);
let advance, warmup, transition, gesture, blockTap=false;

function isFilmOpen(){
  return !slides[active].querySelector('.film-poster');
}
function canRun(){
  return visible && !paused && !document.hidden && !gesture &&
    !isFilmOpen() && !document.querySelector('dialog[open]');
}
function preview(slide){
  const windowEl=slide.querySelector('.slate-window');
  if(!windowEl || slide.dataset.failed)return;
  let clip=windowEl.querySelector('video');
  if(clip)return clip;
  clip=document.createElement('video');
  clip.muted=true;
  clip.defaultMuted=true;
  clip.playsInline=true;
  clip.preload='auto';
  clip.tabIndex=-1;
  clip.setAttribute('aria-hidden','true');
  clip.addEventListener('playing',()=>clip.classList.add('ready'));
  clip.addEventListener('error',()=>{
    slide.dataset.failed='true';
    clip.remove();
  },{once:true});
  windowEl.querySelector('.film-still').after(clip);
  clip.src=slide.dataset.excerpt;
  return clip;
}
function release(slide){
  const clip=slide.querySelector('.slate-window video');
  if(!clip)return;
  clip.pause();
  clip.removeAttribute('src');
  clip.load();
  clip.remove();
}
function sync(){
  clearTimeout(advance);
  clearTimeout(warmup);
  const playing=isFilmOpen();
  const stopped=paused||playing;
  motion.setAttribute('aria-label',stopped?'Resume carousel':'Pause carousel');
  motion.classList.toggle('is-paused',stopped);
  const slide=slides[active];
  if(!canRun()){
    slide.querySelector('.slate-window video')?.pause();
    return;
  }
  // Start only the visible excerpt. Preload its successor near the transition.
  const clip=preview(slide);
  if(clip){
    if(clip.ended)clip.currentTime=0;
    clip.play().catch(()=>{}); // The film still remains visible if autoplay is blocked.
  }
  const remaining=Math.max(1400,interval-(clip?.currentTime||0)*1000);
  if(!saveData)warmup=setTimeout(()=>{
    if(canRun())preview(slides[(active+1)%slides.length]);
  },Math.max(0,remaining-1800));
  advance=setTimeout(()=>{if(canRun())move(1,false)},remaining);
}
function move(step,manual=true){
  if(slides.length<2)return;
  const previous=slides[active];
  if(isFilmOpen())previous.dispatchEvent(new Event('intro:reset'));
  transition?.cancel();
  previous.inert=true;
  previous.querySelector('.slate-window video')?.pause();
  active=(active+step+slides.length)%slides.length;
  const slide=slides[active];
  const button=slide.querySelector('.film-poster');
  slide.hidden=false;
  slide.inert=false;
  for(const other of slides){
    if(other===previous || other===slide)continue;
    other.hidden=true;
    release(other);
  }
  const hidePrevious=()=>{
    if(previous!==slides[active]){previous.hidden=true;release(previous)}
  };
  if(!reduce.matches && slide.animate){
    transition=slide.animate([{opacity:0},{opacity:1}],{
      duration:manual?480:1050,easing:'cubic-bezier(.42,0,.25,1)'
    });
    transition.onfinish=hidePrevious;
  }else hidePrevious();
  position.textContent=pad(active+1)+' / '+pad(slides.length);
  reel.textContent=scaleIndex.textContent=String(active+1).padStart(3,'0');
  scaleIndex.parentElement.style.setProperty('--mark',100*active/(slides.length-1)+'%');
  nameLink.href=button.dataset.projectUrl;
  nameLink.querySelector('[data-film-name]').textContent=button.dataset.filmTitle;
  if(manual)status.textContent=button.dataset.filmTitle+', '+(active+1)+' of '+slides.length;
  sync();
}
function pause(value){
  paused=value;
  sync();
}

tools.hidden=slides.length<2;
tools.querySelector('.intro-back').onclick=()=>move(-1);
tools.querySelector('.intro-next').onclick=()=>move(1);
motion.onclick=()=>{
  if(isFilmOpen()){
    slides[active].dispatchEvent(new Event('intro:reset'));
    pause(false);
  }else pause(!paused);
};
rail.addEventListener('keydown',event=>{
  if(event.target.closest('.movie') || event.altKey || event.metaKey || event.ctrlKey)return;
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  const refocus=event.target.closest('.film-poster');
  move(event.key==='ArrowRight'?1:-1);
  if(refocus)slides[active].querySelector('.film-poster').focus({preventScroll:true});
});
rail.addEventListener('focusin',event=>{
  if(event.target.matches(':focus-visible') && !event.target.closest('.movie'))pause(true);
});
screen.addEventListener('pointerdown',event=>{
  if(!event.isPrimary || event.pointerType==='mouse' || !event.target.closest('.film-poster'))return;
  blockTap=false;
  gesture={x:event.clientX,y:event.clientY,id:event.pointerId};
  sync();
});
screen.addEventListener('pointerup',event=>{
  if(!gesture || gesture.id!==event.pointerId)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  gesture=null;
  if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.25){
    blockTap=true;
    setTimeout(()=>{blockTap=false},450);
    move(dx<0?1:-1);
  }else sync();
});
screen.addEventListener('pointercancel',()=>{gesture=null;sync()});
screen.addEventListener('click',event=>{
  if(blockTap && event.detail){event.preventDefault();event.stopPropagation();return}
  if(!event.target.closest('.film-poster'))return;
  release(slides[active]);
  setTimeout(sync,0);
},true);
for(const dialog of document.querySelectorAll('dialog')){
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
}
reduce.addEventListener('change',()=>{if(reduce.matches)pause(true)});
document.addEventListener('visibilitychange',sync);
window.addEventListener('pageshow',sync);
new IntersectionObserver(([entry])=>{
  visible=entry.intersectionRatio>=.25;
  sync();
},{threshold:.25}).observe(screen);
sync();
