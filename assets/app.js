document.documentElement.classList.add('js');

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const hoverDevice = matchMedia('(any-hover: hover) and (any-pointer: fine)');
let hoverPreview = null;
const status = document.querySelector('[data-global-status]');
const announce = message => { if (status) status.textContent = message; };
const dialog = document.querySelector('[data-film-dialog]');


// Tags are generated from the same data as the static project pages.
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const projectCards = [...document.querySelectorAll('[data-project]')];
const filterStatus = document.querySelector('[data-filter-status]');
const filterEmpty = document.querySelector('[data-filter-empty]');
const tags = new Map(projectCards.map(card => [card, JSON.parse(card.dataset.tags || '[]')]));
const archiveFormats = {work:'All',vertical:'Vertical',horizontal:'Horizontal'};
// Resolve previously shared links without adding a second history entry.
function restoreChapter() {
  const id = location.hash === '#short-form' ? 'vertical' : location.hash === '#long-form' ? 'horizontal' : '';
  const section = id && document.getElementById(id);
  if (!section) return;
  history.replaceState(history.state, '', '#' + id);
  section.scrollIntoView({behavior: 'instant'});
}
restoreChapter();
addEventListener('hashchange',restoreChapter);
const archiveNav = filterButtons.length
  ? [...document.querySelectorAll('nav a[data-key]')].filter(a => Object.prototype.hasOwnProperty.call(archiveFormats, a.dataset.key))
  : [];
function applyFilter(value, updateUrl = false) {
  const chosen = filterButtons.some(button => button.dataset.filter === value) ? value : 'All';
  const animateGrid = updateUrl && !reducedMotion.matches && !document.hidden;
  const previousPositions = animateGrid ? new Map(projectCards.filter(card => !card.hidden).map(card => [card, card.getBoundingClientRect()])) : null;
  if (animateGrid) projectCards.forEach(card => card.getAnimations?.().forEach(animation => animation.cancel()));
  let total = 0;
  for (const card of projectCards) {
    const visible = chosen === 'All' || tags.get(card).includes(chosen);
    card.hidden = !visible;
    if (visible) total += 1;
    else if (hoverPreview && card.contains(hoverPreview.button)) stopPreview();
  }
  for (const button of filterButtons) button.setAttribute('aria-pressed', String(button.dataset.filter === chosen));
  if (archiveNav.length) {
    const current = Object.keys(archiveFormats).find(key=>archiveFormats[key]===chosen) || 'work';
    document.querySelector('[data-rail]').dataset.current = current;
    for (const link of archiveNav) {
      if (link.dataset.key === current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }
  if (filterStatus) filterStatus.textContent = `${total} ${total === 1 ? 'entry' : 'entries'}${chosen === 'All' ? '' : ` / ${chosen}`}`;
  if (filterEmpty) filterEmpty.hidden = total > 0;
  if (animateGrid) {
    projectCards.filter(card => !card.hidden).forEach((card, i) => {
      card.classList.remove('is-ready');
      if (typeof card.animate !== 'function') return;
      const old = previousPositions.get(card);
      const next = card.getBoundingClientRect();
      if (next.top > innerHeight + 60 || next.bottom < 0) return;
      const frames = old ? [
        { transform: `translate(${old.left - next.left}px, ${old.top - next.top}px)` },
        { transform: 'translate(0, 0)' }
      ] : [
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ];
      card.animate(frames, { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)', delay: old ? 0 : Math.min(i * 30, 90), fill: 'backwards' });
    });
  }
  if (updateUrl) {
    const u = new URL(location.href);
    if (chosen === 'All') u.searchParams.delete('filter');
    else u.searchParams.set('filter', chosen);
    try { history.replaceState(null, '', u); } catch { /* Local HTML readers can forbid history writes. */ }
  }
}
filterButtons.forEach(button => button.addEventListener('click', () => applyFilter(button.dataset.filter, true)));
// Inside Work, both navigation menus select the existing archive filters in place.
for (const link of archiveNav) {
  const format = archiveFormats[link.dataset.key];
  const target = new URL(location.pathname, location.href);
  if (format !== 'All') target.searchParams.set('filter',format);
  link.href = target.href;
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    applyFilter(format, true);
    document.querySelector('.index-filters').scrollIntoView({block:'start'});
  });
}
if (filterButtons.length) {
  function restoreFilter(){
    const url=new URL(location.href);
    const filter=url.searchParams.get('filter');
    const chosen=filter==='Short Form'?'Vertical':filter==='Long Form'?'Horizontal':filter;
    if(chosen!==filter){
      url.searchParams.set('filter',chosen);
      history.replaceState(history.state,'',url);
    }
    applyFilter(chosen || 'All');
  }
  restoreFilter();
  addEventListener('popstate', restoreFilter);
}

// Preview just the hovered cover. The Intro carousel owns its own playback.
function mayPreview() {
  return hoverDevice.matches && !reducedMotion.matches && !navigator.connection?.saveData &&
    !document.hidden && !document.querySelector('dialog[open]');
}
function stopPreview() {
  if (!hoverPreview) return;
  const {timer,video} = hoverPreview;
  hoverPreview = null;
  clearTimeout(timer);
  if (!video) return;
  video.pause();
  video.removeAttribute('src');
  video.load();
  video.remove();
}
function queuePreview(button) {
  stopPreview();
  if (!mayPreview()) return;
  const session = {button};
  hoverPreview = session;
  const cancel = () => { if (hoverPreview === session) stopPreview(); };
  session.timer = setTimeout(() => {
    if (hoverPreview !== session || !mayPreview() || !button.matches(':hover')) return cancel();
    const video = document.createElement('video');
    session.video = video;
    video.className = 'preview-video';
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.tabIndex = -1;
    video.setAttribute('aria-hidden','true');
    video.addEventListener('error',cancel,{once:true});
    video.addEventListener('playing', () => {
      if (hoverPreview === session && mayPreview()) video.classList.add('ready');
      else cancel();
    }, {once:true});
    button.querySelector('.film-still').after(video);
    video.src = button.dataset.mediaSrc;
    video.play().catch(cancel);
  },150);
}
for (const button of document.querySelectorAll('[data-film-link][data-media-src]')) {
  if (button.closest('[data-intro]')) continue;
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !event.buttons) queuePreview(button);
  });
  const leave = () => { if (hoverPreview?.button === button) stopPreview(); };
  button.addEventListener('pointerleave', leave);
  button.addEventListener('pointercancel', leave);
}
document.addEventListener('click', stopPreview, true);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' || event.key === 'Tab') stopPreview();
});
for (const modal of document.querySelectorAll('dialog')) {
  new MutationObserver(() => { if (modal.open) stopPreview(); }).observe(modal,{attributes:true,attributeFilter:['open']});
}
reducedMotion.addEventListener('change', stopPreview);
hoverDevice.addEventListener('change', stopPreview);
document.addEventListener('visibilitychange', stopPreview);
window.addEventListener('pagehide', stopPreview);
window.addEventListener('blur', stopPreview);

// Film controls are created only after the visitor selects a title.
const icons = {
  play:'<path d="M6 4l13 8-13 8Z"/>',
  pause:'<path d="M8 4v16M16 4v16"/>',
  muted:'<path d="M2 9h4l5-4v14l-5-4H2Z M16 9l6 6m0-6-6 6"/>',
  sound:'<path d="M2 9h4l5-4v14l-5-4H2Z M15 8a6 6 0 010 8 M18 5a10 10 0 010 14"/>',
  expand:'<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  shrink:'<path d="M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6"/>'
};
function icon(button, name, label) {
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
}
function clock(value) {
  const seconds = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
function mountMovie(host, button, onError) {
  const root = document.createElement('div');
  root.className = 'movie';
  root.style.setProperty('--ratio',button.dataset.filmRatio);
  root.innerHTML = `<video muted playsinline autoplay preload="metadata"></video>
    <div class="movie-controls" role="group" aria-label="Playback controls">
      <button type="button" class="movie-toggle"></button>
      <span class="movie-time"></span>
      <input class="movie-seek" aria-label="Seek" type="range" min="0" max="1" step="0.05" value="0" disabled>
      <span class="movie-end"></span>
      <button type="button" class="movie-audio"></button>
      <button type="button" class="movie-size"></button>
    </div>`;
  const video = root.querySelector('video');
  const toggle = root.querySelector('.movie-toggle');
  const audio = root.querySelector('.movie-audio');
  const size = root.querySelector('.movie-size');
  const bar = root.querySelector('input');
  const time = root.querySelector('.movie-time');
  const end = root.querySelector('.movie-end');
  const controls = root.querySelector('.movie-controls');
  let hideTimer, delay, closed = false, scrubbing = false;
  video.defaultMuted = true;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('aria-label',button.dataset.filmTitle);
  video.poster = button.querySelector('img').src;
  host.replaceChildren(root);

  function wake() {
    clearTimeout(hideTimer);
    root.classList.remove('idle');
    if (!video.paused && !scrubbing) hideTimer = setTimeout(()=>root.classList.add('idle'),2900);
  }
  function updateTime() {
    const duration = video.duration;
    const valid = Number.isFinite(duration) && duration > 0;
    bar.disabled = !valid;
    if (valid) bar.max = duration;
    if (!scrubbing) bar.value = video.currentTime;
    const now = scrubbing ? Number(bar.value) : video.currentTime;
    time.textContent = clock(now);
    end.textContent = valid ? clock(duration) : '–:––';
    bar.setAttribute('aria-valuetext',time.textContent+' of '+end.textContent);
    bar.style.setProperty('--played',(valid ? now/duration*100 : 0)+'%');
  }
  function updatePlay() {
    icon(toggle,video.paused?'play':'pause',video.paused?'Play':'Pause');
    wake();
  }
  function updateAudio() {
    icon(audio,video.muted?'muted':'sound',video.muted?'Unmute':'Mute');
    wake();
  }
  function updateSize() {
    const full = document.fullscreenElement === root || document.webkitFullscreenElement === root;
    icon(size,full?'shrink':'expand',full?'Exit fullscreen':'Fullscreen');
    wake();
  }
  function start() {
    video.play().catch(err=>{
      if(closed || err.name==='AbortError')return;
      if(err.name==='NotSupportedError') fail();
      else updatePlay();
    });
  }
  function switchPlay() {
    if(video.paused)start();
    else video.pause();
  }
  async function fullscreen(){
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else if(document.webkitFullscreenElement) document.webkitExitFullscreen();
      else if(root.requestFullscreen) await root.requestFullscreen();
      else if(root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      else video.webkitEnterFullscreen();
    } catch { if(video.webkitEnterFullscreen && video.readyState)video.webkitEnterFullscreen(); }
  }
  function destroy(){
    if(closed)return;
    closed = true;
    clearTimeout(hideTimer);
    clearTimeout(delay);
    document.removeEventListener('fullscreenchange',updateSize);
    document.removeEventListener('webkitfullscreenchange',updateSize);
    video.pause();
    video.removeAttribute('src');
    video.load();
    root.remove();
  }
  function fail(){
    if(closed)return;
    destroy();
    onError();
  }
  video.addEventListener('error',fail);
  video.addEventListener('loadedmetadata',()=>{clearTimeout(delay);updateTime()});
  video.addEventListener('timeupdate',updateTime);
  video.addEventListener('durationchange',updateTime);
  video.addEventListener('play',updatePlay);
  video.addEventListener('pause',()=>{if(!closed)updatePlay()});
  video.addEventListener('volumechange',updateAudio);
  video.addEventListener('waiting',()=>root.classList.add('buffering'));
  video.addEventListener('playing',()=>{root.classList.remove('buffering');wake()});
  toggle.addEventListener('click',switchPlay);
  video.addEventListener('click',()=>{
    if(root.classList.contains('idle'))wake();
    else switchPlay();
  });
  audio.addEventListener('click',()=>{video.muted=!video.muted;updateAudio()});
  size.hidden=!(root.requestFullscreen || root.webkitRequestFullscreen || video.webkitEnterFullscreen);
  size.addEventListener('click',fullscreen);
  document.addEventListener('fullscreenchange',updateSize);
  document.addEventListener('webkitfullscreenchange',updateSize);
  bar.addEventListener('pointerdown',()=>{scrubbing=true;wake()});
  bar.addEventListener('input',()=>{
    if(!scrubbing)video.currentTime=Number(bar.value);
    updateTime();
    wake();
  });
  function commitSeek(){
    if(!scrubbing)return;
    scrubbing=false;
    if(!bar.disabled)video.currentTime=Number(bar.value);
    wake();
  }
  for(const name of ['change','pointerup','pointercancel','lostpointercapture'])bar.addEventListener(name,commitSeek);
  root.addEventListener('pointermove',wake);
  controls.addEventListener('focusin',wake);
  root.addEventListener('keydown',event=>{
    if(event.altKey || event.ctrlKey || event.metaKey)return;
    if(event.key.toLowerCase()==='m')audio.click();
    else if(event.key.toLowerCase()==='f')size.click();
    else if(event.key.toLowerCase()==='k')switchPlay();
    else return;
    event.preventDefault();
  });
  updatePlay(); updateAudio(); updateSize(); updateTime();
  video.src = button.dataset.mediaSrc;
  delay = setTimeout(()=>{if(!video.readyState)fail()},16000);
  start();
  return destroy;
}

// The embedded Drive player remains available if a web copy cannot play.
function makeFrame(button) {
  const frame = document.createElement('iframe');
  frame.title = button.dataset.filmTitle + ' — Google Drive player';
  frame.allow = 'autoplay; fullscreen; picture-in-picture';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = button.dataset.embedSrc;
  return frame;
}

if (dialog) {
  const screen = dialog.querySelector('[data-film-screen]');
  const title = dialog.querySelector('h2');
  const fallback = dialog.querySelector('[data-film-fallback]');
  const details = dialog.querySelector('[data-film-details]');
  const message = dialog.querySelector('[data-film-status]');
  const close = dialog.querySelector('[data-film-close]');
  const nativeModal = typeof dialog.showModal === 'function';
  const touchLayout = matchMedia('(max-width: 900px), (pointer: coarse)');
  let trigger = null;
  let loadTimer;
  let disposeMovie;
  const retry = dialog.querySelector('[data-film-retry]');

  function closePlayer() {
    if (!trigger) return;
    clearTimeout(loadTimer);
    disposeMovie?.();
    disposeMovie = null;
    screen.replaceChildren();
    if (nativeModal && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    document.documentElement.classList.remove('film-open');
    trigger.focus({preventScroll:true});
    trigger = null;
  }

  function loadPlayer() {
    disposeMovie?.();
    clearTimeout(loadTimer);
    message.textContent = '';
    retry.hidden = true;
    fallback.hidden = true;
    disposeMovie = mountMovie(screen,trigger,driveFallback);
  }

  function driveFallback() {
    retry.hidden = false;
    fallback.hidden = false;
    clearTimeout(loadTimer);
    message.textContent = 'Loading player…';
    const frame = makeFrame(trigger);
    const help = () => { message.textContent = 'Try reloading the player.'; };
    loadTimer = setTimeout(help, 10000);
    frame.addEventListener('error', () => {
      if (!screen.contains(frame)) return;
      clearTimeout(loadTimer);
      help();
    });
    frame.addEventListener('load', () => {
      if (!screen.contains(frame)) return;
      clearTimeout(loadTimer);
      message.textContent = '';
    });
    screen.replaceChildren(frame);
  }

  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closePlayer();
  });
  if (!nativeModal) document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closePlayer();
  });
  close.addEventListener('click', closePlayer);
  dialog.querySelector('[data-film-retry]').addEventListener('click', loadPlayer);
  window.addEventListener('pagehide', closePlayer);

  for (const button of document.querySelectorAll('[data-film-link]')) {
    button.addEventListener('click', () => {
      if (trigger) return;
      const inline = button.closest('.inline-film');
      if (inline && !touchLayout.matches) {
        const dispose=mountMovie(inline,button,()=>{
          const frame = makeFrame(button);
          frame.className = 'drive-player';
          frame.style.setProperty('--ratio', button.dataset.filmRatio);
          inline.replaceChildren(frame);
        });
        if(inline.hasAttribute('data-excerpt')){
          inline.addEventListener('intro:reset',()=>{
            dispose();
            inline.replaceChildren(button);
          },{once:true});
        }
        return;
      }
      document.querySelectorAll('.inline-film video').forEach(video=>video.pause());
      trigger = button;
      title.textContent = button.dataset.filmTitle;
      fallback.href = button.dataset.embedSrc.replace(/\/preview$/, '/view');
      details.href = button.dataset.projectUrl;
      details.hidden = details.pathname === location.pathname;
      dialog.style.setProperty('--film-ratio', button.dataset.filmRatio);
      document.documentElement.classList.add('film-open');
      if (nativeModal) dialog.showModal();
      else {
        dialog.setAttribute('open', '');
        close.focus({preventScroll:true});
      }
      loadPlayer();
    });
  }
}
document.querySelectorAll('[data-copy-email]').forEach(button => {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copyEmail);
      button.textContent = 'Copied';
      announce('Email address copied.');
    } catch {
      announce('Copy is unavailable. Select the email address to copy it.');
      button.textContent = 'Select email to copy';
    }
  });
});

// Let horizontal wheel and touch gestures scroll natively. Never capture vertical page scrolling.
const strip = document.getElementById('vertical-films');
if (strip && strip.children.length > 1) {
  const cards = [...strip.children];
  const actions = document.querySelector('.strip-actions');
  const [back, next] = actions.querySelectorAll('button');
  const count = actions.querySelector('.strip-count');
  const pad = n => String(n).padStart(2, '0');
  let step, visible, frame;
  function firstVisible() {
    return Math.max(0, Math.min(cards.length - visible, Math.round(strip.scrollLeft / step)));
  }
  function updateStrip() {
    frame = 0;
    const start = firstVisible();
    const label = pad(start+1) + '–' + pad(start+visible) + ' / ' + pad(cards.length);
    if (count.textContent === label) return;
    count.textContent = label;
    back.setAttribute('aria-disabled', String(start === 0));
    next.setAttribute('aria-disabled', String(start + visible === cards.length));
  }
  function measureStrip() {
    step = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    if (!step) return;
    visible = Math.min(cards.length, Math.max(1, Math.round((strip.clientWidth - cards[0].getBoundingClientRect().width) / step) + 1));
    actions.hidden = visible === cards.length;
    updateStrip();
  }
  function scrollToCard(index) {
    strip.scrollTo({left:step * index, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
  }
  for (const control of [back, next]) {
    control.addEventListener('click', () => {
      if (control.getAttribute('aria-disabled') === 'true') return;
      scrollToCard(firstVisible() + Number(control.dataset.step));
    });
  }
  strip.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const item = event.target.closest('.project-entry');
    const current = item ? cards.indexOf(item) : firstVisible();
    const last = item ? cards.length - 1 : cards.length - visible;
    const key = event.key;
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(key)) return;
    event.preventDefault();
    const index = key === 'Home' ? 0 : key === 'End' ? last : current + (key === 'ArrowLeft' ? -1 : 1);
    if (index < 0 || index > last) return;
    if (item) {
      const selector = event.target.closest('a') ? 'a.project-link' : 'button.project-link';
      cards[index].querySelector(selector).focus({preventScroll:true});
      const start = firstVisible();
      if (index < start) scrollToCard(index);
      else if (index >= start + visible) scrollToCard(index - visible + 1);
    } else scrollToCard(index);
  });
  strip.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(updateStrip);
  }, {passive:true});
  if (window.ResizeObserver) new ResizeObserver(measureStrip).observe(strip);
  addEventListener('resize',measureStrip);
  addEventListener('pageshow',measureStrip);
  measureStrip();
}
