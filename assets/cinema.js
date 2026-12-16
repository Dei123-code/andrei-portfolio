(() => {
  'use strict';
  const rail=document.querySelector('[data-rail]');
  if(!rail)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const home=rail.dataset.home==='true';
  const links=[...rail.querySelectorAll('a[data-key]')];
  const topLinks=[...document.querySelectorAll('.top-nav a[data-key]')];
  const mobile=[...document.querySelectorAll('[data-sequence-link]')];
  const sections=home?links.map(a=>document.getElementById(a.dataset.key)).filter(Boolean):[];
  const meter=document.querySelector('[data-scroll-meter]');
  const labels=[rail.querySelector('[data-percent]'),document.querySelector('[data-scroll-progress]')];
  let prev='',last=-1,frame=0;
  function paint(){
    frame=0;
    const max=Math.max(0,document.documentElement.scrollHeight-innerHeight);
    const y=Math.max(0,Math.min(scrollY,max));
    const pct=Math.round(max?100*y/max:0);
    if(pct!==last){
      for(const label of labels)label.textContent=String(pct).padStart(3,'0')+'%';
      meter.setAttribute('aria-valuenow',pct);
      meter.style.setProperty('--scroll-progress',pct/100);
      last=pct;
    }
    let key=rail.dataset.current;
    if(home){
      key='landing';
      for(const section of sections)if(section.getBoundingClientRect().top<=innerHeight*.42)key=section.id;
      if(max>0&&y>=max-2)key='contact';
    }
    if(key===prev)return;
    prev=key;rail.dataset.current=key;
    const mobileKey=['vertical','horizontal'].includes(key)?'work':key==='about'?(home?'work':'landing'):key;
    for(const a of [...links,...topLinks,...mobile]){
      if(a.dataset.key===key||a.dataset.sequenceLink===mobileKey)a.setAttribute('aria-current',home?'location':'page');
      else a.removeAttribute('aria-current');
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
  for(const name of ['scroll','resize','pageshow','hashchange'])addEventListener(name,schedule,{passive:true});
  if(window.ResizeObserver)new ResizeObserver(schedule).observe(document.body);
  document.fonts?.ready.then(schedule);
  rail.addEventListener('keydown',e=>{
    if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    const i=links.indexOf(document.activeElement);
    if(i<0)return;
    e.preventDefault();
    links[e.key==='Home'?0:e.key==='End'?links.length-1:(i+links.length+(e.key==='ArrowDown'?1:-1))%links.length].focus({preventScroll:true});
  });
  paint();

  // Keep the original two-panel transition and original mark, both centred on the same axis.
  const shutter=document.querySelector('.page-shutter'); let leaving=false,exitTimer=0;
  const storageKey='alexe.page-transition';
  try{
    const arrival=JSON.parse(sessionStorage.getItem(storageKey)||'null');sessionStorage.removeItem(storageKey);
    if(arrival?.path===location.pathname&&Date.now()-arrival.at<5000&&!reduced.matches){
      document.body.classList.add('page-enter');setTimeout(()=>document.body.classList.remove('page-enter'),420);
    }
  }catch{}
  if(shutter)document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||reduced.matches)return;
    const a=event.target.closest('a[href]'); if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;
    const href=a.getAttribute('href');
    if(!href || href.startsWith('#') || /^[a-z]+:/i.test(href))return;
    let dest;try{dest=new URL(a.href,location.href);}catch{return;}
    if(dest.origin!==location.origin||dest.pathname===location.pathname)return;
    event.preventDefault();if(leaving)return;leaving=true;
    try{sessionStorage.setItem(storageKey,JSON.stringify({path:dest.pathname,at:Date.now()}));}catch{}
    document.body.classList.add('is-leaving');
    exitTimer=setTimeout(()=>location.assign(dest.href),185);
    setTimeout(()=>{leaving=false;document.body.classList.remove('is-leaving');},1400);
  });
  addEventListener('pageshow',e=>{if(e.persisted){clearTimeout(exitTimer);leaving=false;document.body.classList.remove('page-enter','is-leaving');}});
})();

