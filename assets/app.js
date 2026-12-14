document.documentElement.classList.add('js');

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const narrowScreen = matchMedia('(max-width: 900px)');
const saveData = !!navigator.connection?.saveData;
const requestedPreviews = new Set();
const status = document.querySelector('[data-global-status]');
const announce = message => { if (status) status.textContent = message; };
const dialog = document.querySelector('[data-film-dialog]');
const canAutoplay = () => !reducedMotion.matches && !saveData && !document.hidden && !dialog?.open;

// Tags are generated from the same data as the static project pages.
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const projectCards = [...document.querySelectorAll('[data-project]')];
const filterStatus = document.querySelector('[data-filter-status]');
const filterEmpty = document.querySelector('[data-filter-empty]');
const tags = new Map(projectCards.map(card => [card, JSON.parse(card.dataset.tags || '[]')]));
const archiveFormats = {work:'All','short-form':'Short Form','long-form':'Long Form'};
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
    else card.querySelectorAll('video').forEach(stopVideo);
  }
  for (const button of filterButtons) button.setAttribute('aria-pressed', String(button.dataset.filter === chosen));
  if (archiveNav.length) {
    const current = chosen === 'Short Form' ? 'short-form' : chosen === 'Long Form' ? 'long-form' : 'work';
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
  applyFilter(new URL(location.href).searchParams.get('filter') || 'All');
  addEventListener('popstate', () => applyFilter(new URL(location.href).searchParams.get('filter') || 'All'));
}

// Previews load on intent and remain muted. No media URL means no request.
function loadVideo(video) {
  if (video.dataset.src && !video.getAttribute('src')) {
    video.src = video.dataset.src;
    video.load();
  }
}
function stopVideo(video) {
  requestedPreviews.delete(video);
  video.pause();
  video.parentElement?.classList.remove('is-playing');
}
async function startPreview(video) {
  if (!canAutoplay()) return;
  for (const other of requestedPreviews) if (other !== video) stopVideo(other);
  requestedPreviews.add(video);
  loadVideo(video);
  video.muted = true;
  try {
    await video.play();
    if (!requestedPreviews.has(video) || !canAutoplay()) stopVideo(video);
    else video.parentElement?.classList.add('is-playing');
  } catch { stopVideo(video); }
}
let keyboardInput = false;
document.addEventListener('keydown', event => { if (event.key === 'Tab') keyboardInput = true; });
document.addEventListener('pointerdown', () => { keyboardInput = false; });
document.querySelectorAll('.project-link').forEach(link => {
  const video = link.querySelector('.preview-video');
  if (!video) return;
  link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse' && finePointer.matches) startPreview(video); });
  link.addEventListener('pointerleave', () => stopVideo(video));
  link.addEventListener('focusin', () => { if (keyboardInput) startPreview(video); });
  link.addEventListener('focusout', event => { if (!link.contains(event.relatedTarget)) stopVideo(video); });
  video.addEventListener('error', () => stopVideo(video));
});

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) document.querySelectorAll('.preview-video').forEach(stopVideo);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) document.querySelectorAll('.preview-video').forEach(stopVideo);
});
// A play control never navigates. Keep the Drive preview inside this document.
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

  function closePlayer() {
    if (!trigger) return;
    clearTimeout(loadTimer);
    screen.replaceChildren();
    if (nativeModal && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    document.documentElement.classList.remove('film-open');
    trigger.focus({preventScroll:true});
    trigger = null;
  }

  function loadPlayer() {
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
        const frame = makeFrame(button);
        frame.className = 'drive-player';
        frame.style.setProperty('--ratio', button.dataset.filmRatio);
        inline.replaceChildren(frame);
        frame.focus({preventScroll:true});
        return;
      }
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
