(() => {
  'use strict';
  const rail=document.querySelector('[data-rail]');
  if (!rail) return;
  const links=[...rail.querySelectorAll('.rail-link')];
  const mobile=[...document.querySelectorAll('.section-navigation [data-sequence-link]')];
  const destinations=['landing','work','contact'];
  const map=Object.fromEntries(links.map(a=>[a.dataset.key,a.getAttribute('href')]));
  const labels={landing:'INTRO',work:'WORK',contact:'CONTACT'};
  const large=matchMedia('(min-width: 901px)'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const meter=document.querySelector('[data-scroll-meter]'), value=document.querySelector('[data-scroll-progress]');
  const home=rail.dataset.home==='true', sections=home?destinations.map(id=>document.getElementById(id)):[];
  let active=destinations.indexOf(rail.dataset.current), heading=0, previousY=scrollY, lastPercent=-1;
  let offset=[], range=0, raf=0, timer=0, hovering=false, keyboard=false, pressed=false, hold='balanced', byKeys=false;
  let priorSignature='', frameKey='', rendering=false;
  const idle=500;
  function render(){
    const mode=large.matches?(heading>0?'down':heading<0?'up':hovering||keyboard||pressed?hold:'idle'):'idle';
    const signature=active+'/'+mode+'/'+large.matches;
    if(signature===priorSignature)return;
    priorSignature=signature;
    const focused=keyboard&&rail.contains(document.activeElement)?document.activeElement.dataset.key:null;
    rendering=true;
    rail.dataset.open=mode; rail.dataset.current=destinations[active];
    const order=mode==='up'?[0,-1,-2]:[0,1,2];
    const slots=mode==='up'?[0,-1,-2]:mode==='down'?[0,1,2]:[0,1,-1];
    links.forEach((a,i)=>{
      const k=destinations[(active+order[i]+3)%3];
      a.dataset.key=k;a.setAttribute('href',map[k]);a.style.setProperty('--slot',slots[i]);
      a.tabIndex=mode==='idle'&&i!==0?-1:0;
      if(i!==0&&mode==='idle')a.setAttribute('aria-hidden','true');else a.removeAttribute('aria-hidden');
      if(i===0)a.setAttribute('aria-current',home?'location':'page');else a.removeAttribute('aria-current');
      const label=a.firstElementChild;
      if(label.textContent!==labels[k]){
        label.textContent=labels[k];
        if(i===0 && !reduced.matches && large.matches && label.animate) {
          label.getAnimations().forEach(x=>x.cancel());
          label.animate([{opacity:.6},{opacity:1}],{duration:150,easing:'ease-out'});
        }
      }
    });
    if(focused&&document.activeElement.dataset.key!==focused)links.find(a=>a.dataset.key===focused)?.focus({preventScroll:true});
    rendering=false;
    if(frameKey!==destinations[active]){
      frameKey=destinations[active];
      mobile.forEach(a=>{if(a.dataset.sequenceLink===frameKey)a.setAttribute('aria-current',home?'location':'page');else a.removeAttribute('aria-current');});
    }
  }
  function sectionAt(y){
    if(home){
      let next=0;
      for(let i=1;i<offset.length;i++)if(y+innerHeight*.42>=offset[i])next=i;
      if(range>0&&y>=range-2)next=2;
      active=next;
    }
    render();
  }
  function progressAt(y){
    const progress=range>0?Math.min(1,Math.max(0,y/range)):0, pct=Math.round(progress*100);
    if(pct!==lastPercent){
      lastPercent=pct;
      meter?.setAttribute('aria-valuenow',pct);
      meter?.style.setProperty('--scroll-progress',progress);
      if(value)value.textContent=String(pct).padStart(3,'0')+'%';
    }
  }
  function measure(){
    range=Math.max(0,document.documentElement.scrollHeight-innerHeight);
    offset=sections.map(el=>el?el.getBoundingClientRect().top+scrollY:Infinity);
    sectionAt(Math.max(0,scrollY));progressAt(Math.max(0,scrollY));
  }
  // Direction responds to the scroll event itself: quick reversals survive coalesced painting.
  // Cached section offsets avoid layout reads; render() only mutates for a changed state.
  function onScroll(){
    const y=Math.max(0,Math.min(range,scrollY)), diff=y-previousY;
    if(Math.abs(diff)>=1){
      previousY=y;
      if(large.matches){
        heading=diff>0?1:-1;hold=heading>0?'down':'up';
        clearTimeout(timer);
        timer=setTimeout(()=>{ heading=0;render(); },idle);
      }
    }
    sectionAt(y);
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;progressAt(Math.max(0,scrollY));});
  }
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',measure,{passive:true});
  if(window.ResizeObserver)new ResizeObserver(measure).observe(document.body);
  document.fonts?.ready.then(measure);
  addEventListener('pageshow',()=>{previousY=scrollY;measure();});
  large.addEventListener('change',()=>{clearTimeout(timer);heading=0;hovering=keyboard=pressed=false;hold='balanced';previousY=scrollY;measure();});
  rail.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){if(!heading&&!keyboard)hold='balanced';hovering=true;render();}});
  rail.addEventListener('pointerleave',()=>{hovering=false;render();});
  document.addEventListener('pointerdown',e=>{byKeys=false;keyboard=false;if(!rail.contains(e.target))pressed=false;render();},{passive:true});
  rail.addEventListener('pointerup',e=>{if(e.pointerType==='touch'&&rail.dataset.open==='idle'){pressed=true;hold='balanced';render();rail.dataset.firstTouch='yes';}});
  rail.addEventListener('click',e=>{
    if(rail.dataset.firstTouch){delete rail.dataset.firstTouch;e.preventDefault();return;}
    if(pressed){pressed=false;render();}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Tab'||e.key.startsWith('Arrow')){byKeys=true;if(rail.contains(document.activeElement)){keyboard=true;render();}}
    if(e.key==='Escape'&&pressed){pressed=false;render();}
  });
  rail.addEventListener('focusin',e=>{
    if(rendering)return;
    if(byKeys || e.target.matches(':focus-visible')){
      if(!heading&&!hovering&&!keyboard)hold='balanced';
      keyboard=true;render();
    }
  });
  rail.addEventListener('focusout',e=>{if(!rendering&&!rail.contains(e.relatedTarget)){keyboard=false;render();}});
  rail.addEventListener('keydown',e=>{
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();const key=document.activeElement.dataset.key;
    const i=destinations.indexOf(key);
    const to=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowDown'?1:-1)+3)%3;
    links.find(a=>a.dataset.key===destinations[to])?.focus({preventScroll:true});
  });
  measure();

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

