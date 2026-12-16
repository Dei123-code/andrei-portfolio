export const chapters = [
  { id: 'landing', label: 'Intro' },
  { id: 'work', label: 'Work' },
  { id: 'vertical', label: 'Vertical' },
  { id: 'horizontal', label: 'Horizontal' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' }
];

function destination(id, home, url) {
  if(home)return '#'+id;
  return id==='landing'?url(''):url(id+'/');
}

const magnifier='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="M16 16l5 5"/></svg>';
const searchButton=`<button class="open-search" type="button" aria-label="Search projects" aria-haspopup="dialog" aria-controls="project-search" aria-keyshortcuts="Meta+k Control+k">${magnifier}</button>`;
function searchOverlay(catalog){
  return `<dialog id="project-search" aria-label="Search projects" data-catalog="${catalog}">
    <div class="search-panel">
      <div class="search-row">${magnifier}
        <input type="search" aria-label="Search projects" placeholder="Search projects" autocomplete="off" spellcheck="false" aria-controls="search-results" autofocus>
        <button type="button" aria-label="Close search"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5l14 14M5 19L19 5"/></svg></button>
      </div>
      <p class="search-total" role="status"></p>
      <ul id="search-results"></ul>
    </div>
  </dialog>`;
}

function topNavigation(home, active, url) {
  const links=chapters.slice(1).map(({id,label})=>{
    const current=id===active?' aria-current="page"':'';
    return `<a href="${destination(id,home,url)}" data-key="${id}"${current}>${label}</a>`;
  });
  return `<nav class="top-nav" aria-label="Main navigation">${links.join('')}${searchButton}</nav>`;
}

export function sequenceMarkup({ home, active, url }) {
  const current = home ? 'landing' : active || 'work';
  const dest = id => destination(id,home,url);
  const links=chapters.map(({id,label},i)=>`<a href="${dest(id)}" data-key="${id}"${id===current?' aria-current="'+(home?'location':'page')+'"':''}><span>0${i+1}</span>${label}</a>`).join('');
  const mobileLinks=chapters.filter(c=>['landing','work','contact'].includes(c.id)).map(({id,label})=>`<a href="${home?'':url('')}#${id}" data-sequence-link="${id}">${label}</a>`).join('');
  return `<nav class="sequence" data-rail data-home="${home}" data-current="${current}" aria-label="Portfolio navigation">
    <div class="seq-title">A / The Sequence</div>
    <div class="seq-status"><span>Scroll</span><strong data-percent>000%</strong></div>
    <div class="seq-links">${links}</div>
    <div class="seq-end" aria-hidden="true"><span>01</span><i></i><span>Out / 06</span></div>
  </nav>
  <nav class="section-navigation" aria-label="Mobile section navigation">${mobileLinks}${searchButton}</nav>`;
}

export function scrollMeterMarkup() {
  return '<div class="scroll-meter" data-scroll-meter role="progressbar" aria-label="Page scroll progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="scroll-meter-track" aria-hidden="true"><span class="scroll-meter-thumb"></span></span><span class="scroll-meter-value" data-scroll-progress aria-hidden="true">000%</span></div>';
}

export function edition({site,projects,filters,e,url,a,mediaUrl,externalUrl,origin}) {
  const live=projects.filter(p=>p.status==='published');
  const selected=live.filter(p=>p.selected).sort((a,b)=>(a.selectionOrder??99)-(b.selectionOrder??99));
  const pending=projects.filter(p=>p.status==='draft');
  const intro=Object.keys(site.intro).map(slug=>{
    const film=live.find(p=>p.slug===slug && p.width>p.height);
    if(!film)throw Error('Missing landscape project: '+slug);
    return film;
  });
  const number=n=>String(n).padStart(2,'0');
  const projectUrl=p=>url('work/'+p.slug+'/');
  const arrow=`<span class="arrow" aria-hidden="true">↗</span>`;
  const link=(path,label)=>`<a class="text-link" href="${path}">${label} ${arrow}</a>`;
  const logo=`<img src="${a('aa-symbol.svg')}" width="805" height="690" alt="">`;

  const para=s=>String(s).split(/\n\s*\n/).map(t=>`<p>${e(t)}</p>`).join('');
  const shell=(title,description,route,active,body,draft=false)=>{
    const full=title?title+' — '+site.name:site.name+' — Film & Editing';
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#0a0a0a">
    <title>${e(full)}</title><meta name="description" content="${e(description)}"><meta name="robots" content="${site.allowIndexing&&!draft?'index,follow':'noindex,nofollow'}">
    <meta property="og:type" content="website"><meta property="og:site_name" content="Alexe Andrei"><meta property="og:title" content="${e(full)}"><meta property="og:description" content="${e(description)}">
    <link rel="icon" href="${a('aa-symbol.svg')}" type="image/svg+xml"><link rel="stylesheet" href="${a('styles.css')}"><link rel="stylesheet" href="${a('cinema.css')}"><script src="${a('app.js')}" defer></script><script src="${a('cinema.js')}" defer></script><link rel="stylesheet" href="${a('portfolio.css')}">
    <script type="module" src="${a('search.js')}"></script>
    ${route===''?`<link rel="stylesheet" href="${a('intro.css')}"><script type="module" src="${a('intro.js')}"></script>`:''}
    ${body.includes('data-feedback')||body.includes('data-rating-for')?`<script type="module" src="${a('feedback.js')}"></script>`:''}</head>
    <body id="top" class="has-responsive-navigation" data-page="${e(active||'home')}"><a class="skip-link" href="#main-content">Skip to content</a>
    <header class="mast"><a class="brand" href="${url('')}" aria-label="Alexe Andrei — home">${logo}</a><div class="mast-inner"><span class="mast-title">Film &amp; Editing</span><a class="mast-email" href="${url('work/')}">Archive ${arrow}</a>${topNavigation(route==='',active,url)}</div></header>
    ${sequenceMarkup({home:route==='',active,url})}<main id="main-content" tabindex="-1">${body}</main>
    <footer class="site-footer wrap"><a class="footer-brand" href="${url('')}" aria-label="Alexe Andrei — home">${logo}</a><span>© ${e(site.copyrightYear)} Alexe Andrei</span><a href="#top">Back to top ↑</a></footer>
    ${searchOverlay(site.catalog)}${body.includes('data-film-link')?dialog:''}${scrollMeterMarkup()}<div class="page-shutter" aria-hidden="true"><span class="shutter-panel shutter-top"></span><span class="shutter-panel shutter-bottom"></span><span class="shutter-center">${logo}</span></div><p class="sr-only" role="status" data-global-status></p></body></html>`;
  };

  function launch(p,cls,contents){
    return `<button type="button" class="${cls}" data-film-link data-media-src="${url('media/'+p.slug+'.mp4')}" data-embed-src="${p.drive}/preview" data-film-title="${e(p.title)}" data-film-ratio="${p.width/p.height}" data-project-url="${projectUrl(p)}" aria-label="Play ${e(p.title)}">${contents}</button>
      <noscript><iframe class="drive-player" style="--ratio:${p.width}/${p.height}" src="${p.drive}/preview" title="${e(p.title)} — Google Drive player" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></noscript>`;
  }
  function cover(p,{priority=false,archive=false}={}){
    const loading=priority?'loading="eager" fetchpriority="high"':'loading="lazy"';
    return `<span class="slate-window" style="aspect-ratio:${p.width}/${p.height}" aria-hidden="true">
      <img class="film-still" src="${a('stills/'+p.slug+'.webp')}" width="${p.width*90}" height="${p.height*90}" alt="" ${loading} decoding="async">
      <span class="play-cue">${archive?'Play film':e(p.duration)}</span>
    </span>`;
  }
  function player(p){
    return `<div class="inline-film">${launch(p,'film-poster',cover(p,{priority:true}))}</div>`;
  }
  const dialog=`<dialog class="film-dialog" role="dialog" aria-modal="true" aria-labelledby="film-title" data-film-dialog>
    <div class="film-toolbar"><h2 id="film-title"></h2><button type="button" class="film-close" data-film-close autofocus>Close <span aria-hidden="true">×</span></button></div>
    <div class="film-screen" data-film-screen></div>
    <div class="film-footer"><p role="status" data-film-status></p><a class="film-details" data-film-details>Project details ${arrow}</a><button type="button" class="film-retry" data-film-retry hidden>Reload player</button><a class="film-fallback" data-film-fallback target="_blank" rel="noopener noreferrer">Open in Drive ${arrow}</a></div>
  </dialog>`;
  function projectCard(p,i){
    return `<article class="project-entry ${p.height>p.width?'portrait-format':'landscape-format'}">
      ${launch(p,'project-link',cover(p))}
      <a class="project-link" href="${projectUrl(p)}"><div class="project-caption"><p class="kicker"><span class="index">${number(i+1)}</span>${labelsFor(p).map(e).join(' / ')}</p><h3>${e(p.title)}</h3><span class="project-enter">Project details ${arrow}</span></div></a></article>`;
  }
  function archiveList(items){
    return items.length?`<details class="development"><summary>In development <span>${number(items.length)}</span></summary><ul>${items.map(p=>`<li><a href="${projectUrl(p)}">${e(p.title)} <span>Project notes ${arrow}</span></a></li>`).join('')}</ul></details>`:'';
  }
  const reelAction='<button type="button" class="hero-cta reel-pending" disabled>Watch Showreel <small>Coming soon</small><svg aria-hidden="true" width="17" height="19" viewBox="0 0 17 19" fill="none" stroke="currentColor"><path d="M3 2L14 9.5 3 17Z"/></svg></button>';
  function carousel(){
    const first=intro[0];
    const control=(name,label,paths)=>`<button type="button" class="intro-${name}" aria-label="${label}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg></button>`;
    return `<figure class="hero-figure" data-intro role="region" aria-label="Featured films" aria-roledescription="carousel">
      <div class="intro-screen">
        ${intro.map((p,i)=>`<div class="intro-slide inline-film" data-excerpt="${url('intro/'+p.slug+'.mp4')}?v=${site.intro[p.slug]}" ${i?'hidden inert':''}>
          ${launch(p,'film-poster',cover(p,{priority:i===0}))}
        </div>`).join('')}
      </div>
      <div class="frame-guides" aria-hidden="true">
        <span>AA / Reel <span data-reel>001</span></span>
        <i></i>
      </div>
      <figcaption>
        <div class="intro-label">
          <span class="kicker">Selected work <span data-position>01 / ${number(intro.length)}</span></span>
          <a href="${projectUrl(first)}"><span data-film-name>${e(first.title)}</span> ${arrow}</a>
        </div>
        <div class="intro-tools" hidden>
          ${control('back','Previous film','<path d="M15 5l-7 7 7 7"/>')}
          ${control('motion','Pause carousel','<path class="pause-icon" d="M9 5v14m6-14v14"/><path class="play-icon" d="M6 4l13 8-13 8Z"/>')}
          ${control('next','Next film','<path d="M9 5l7 7-7 7"/>')}
        </div>
        <span class="sr-only" role="status" data-intro-status></span>
      </figcaption>
    </figure>`;
  }
  function hero(){

    return `<section class="hero wrap" id="landing" aria-labelledby="hero-title">
      ${carousel()}
      <div class="hero-copy">
        <div class="reel-scale" aria-hidden="true">A / <span data-scale-index>001</span><i></i></div>
        <p class="kicker location">${e(site.location.replace(', ',' / '))} — Film &amp; Editing</p>
        <h1 id="hero-title">Alexe <br>Andrei<span class="period">.</span></h1>
        <p class="roles">${site.roles.map(e).join(' / ')}</p>
        <div class="hero-actions"><a class="hero-cta" href="#work">Explore Work <span class="arrow" aria-hidden="true">↓</span></a>${reelAction}</div>
      </div>
    </section>`;
  }
  function contact(full=false){
    const tag=full?'h1':'h2';
    const {phone,email,instagram,links}=site.contact;
    return `<section id="contact" class="contact wrap ${full?'standalone':''}">
      <p class="kicker chapter-mark">06 / Contact</p><${tag}>Have a story?</${tag}>
      <address class="contact-list">
        <a href="${e(links.phone)}"><span class="kicker">Phone</span><span>${e(phone)}</span>${arrow}</a>
        <a href="${e(links.email)}"><span class="kicker">Email</span><span>${e(email)}</span>${arrow}</a>
        <a href="${e(links.instagram)}" target="_blank" rel="noopener noreferrer"><span class="kicker">Instagram</span><span>@${e(instagram)}</span>${arrow}</a>
      </address>
      <div class="contact-foot"><span>${e(site.location)}</span>
        <a class="text-link contact-cta" href="${e(links.email)}">Email me ${arrow}</a>
        ${full?link(url('work/'),'Explore work'):''}${link(url('about/'),'About')}
      </div>
    </section>`;
  }
  function history(title,items){
    return items?.length?`<section class="case-text"><h2 class="kicker">${e(title)}</h2><dl>${items.map(i=>`<div><dt>${e(i.year||'')}</dt><dd>${e(i.title)}. ${e(i.description||'')}</dd></div>`).join('')}</dl></section>`:'';
  }
  function about(full=false){
    const tag=full?'h1':'h2';
    return `<section class="about wrap ${full?'standalone':''}" id="about" aria-labelledby="about-title">
      <figure class="portrait-card">
        <div class="portrait-view">
          <img class="portrait-photo" src="${a('portrait.jpeg')}" width="791" height="994" alt="Black-and-white portrait of Alexe Andrei" decoding="async" loading="${full?'eager':'lazy'}">
          <div class="viewfinder" aria-hidden="true">
            <span>Portrait / A01</span><i></i><i></i>
            <img class="portrait-mark" src="${a('aa-symbol.svg')}" width="805" height="690" alt="">
          </div>
        </div>
        <figcaption><span>Black &amp; white</span><span>Bucharest / RO</span></figcaption>
      </figure>
      <div class="about-copy">
        <p class="kicker chapter-mark">05 / About</p>
        <${tag} id="about-title">I’m Andrei.</${tag}>
        <p class="bio">${e(site.bio)}</p>
        <p class="bio-editing">${e(site.editing)}</p>
        <div class="about-info">
          <div><p class="kicker">What I do</p><ul>${site.services.map(s=>`<li>${e(s)}</li>`).join('')}</ul></div>
          <div><p class="kicker">Based in</p><p>${e(site.location)}</p>
          <p class="kicker">How I work</p><p>From concept to final frame.<br>Independent productions &amp; collaborations.</p>
          ${full?link(url('work/'),'Explore work'):link(url('about/'),'More about me')}</div>
        </div>
      </div>
    </section>`;
  }
  function work(){
    const lead=selected[0], pair=selected.slice(1);
    return `<section class="work wrap" id="work" aria-labelledby="work-title"><div class="section-title"><div><p class="kicker chapter-mark">02 / Portfolio</p><h2 id="work-title">Selected work<span class="period">.</span></h2></div>${link(url('work/'),'Full archive')}</div>
    ${lead?`<div class="lead-project">${projectCard(lead,0)}</div>`:''}${pair.length?`<div class="project-pair">${pair.map((p,i)=>projectCard(p,i+1)).join('')}</div>`:''}
</section>`;
  }
  function formatSection(type,slugs){
    const id=type.toLowerCase();
    const films=live.filter(p=>p.format===type);
    const picks=slugs.map(slug=>{
      const film=films.find(p=>p.slug===slug);
      if(!film)throw Error(`Missing ${type} selection: ${slug}`);
      return film;
    });
    const more=films.filter(p=>!picks.includes(p));
    const scrollable=type==='Vertical';
    const controls=`<div class="strip-actions" hidden>
      <span class="strip-count" aria-hidden="true"></span>
      ${['Previous','Next'].map((direction,i)=>`<button type="button" aria-label="${direction} vertical project" aria-controls="vertical-films" data-step="${i?1:-1}"><svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M1 9h23m-7-7 7 7-7 7"/></svg></button>`).join('')}
    </div>`;
    return `<section class="format-selection wrap" id="${id}" aria-labelledby="${id}-title">
      <div class="section-title">
        <div><p class="kicker chapter-mark">${type==='Vertical'?'03':'04'} / Portfolio</p><h2 id="${id}-title">${type}<span class="period">.</span></h2></div>
        ${scrollable?controls:''}
      </div>
      ${scrollable?`<div class="format-grid film-strip" id="vertical-films" tabindex="0" role="region" aria-labelledby="vertical-title">${[...picks,...more].map(projectCard).join('')}</div>`:
        `<div class="format-grid">${picks.map(projectCard).join('')}</div>`}
      ${!scrollable && more.length?`<details class="more-films">
        <summary class="text-link"><span>Show all ${films.length} ${e(type)} projects</span><span>Show fewer projects</span></summary>
        <div class="format-grid">${more.map((p,i)=>projectCard(p,picks.length+i)).join('')}</div>
      </details>`:''}
    </section>`;
  }
  function labelsFor(p){
    const labels=new Set(p.tags);
    return [p.format,...filters.filter(tag=>labels.has(tag)&&tag!==p.format)];
  }
  function archiveCard(p){
    const labels=labelsFor(p);
    const id=String(projects.indexOf(p)+1).padStart(3,'0');
    return `<article class="film-entry ${p.height>p.width?'portrait-format':'landscape-format'}" data-project data-tags="${e(JSON.stringify(labels))}">
      ${launch(p,'film-index-link',`
        <span class="film-slate" aria-hidden="true">
          <span class="slate-label"><b>AA / ${id}</b><span>${e(p.format)}</span><span>${e(p.duration)}</span></span>
          ${cover(p,{archive:true})}
          <span class="slate-scale">${p.width}:${p.height}<i></i><b></b></span>
        </span>
      `)}
      <a class="film-index-link" href="${projectUrl(p)}">
        <div class="film-index-caption"><h2>${e(p.title)}</h2><span>${e(p.year||'')}</span>${arrow}</div>
        <p class="film-tags">${labels.map(e).join(' / ')}<span class="work-score" data-rating-for="${p.slug}" hidden></span></p>
      </a>
    </article>`;
  }
  function workArchive(){
    const buttons=['All',...filters].map(f=>`<button type="button" aria-controls="film-index" data-filter="${e(f)}" aria-pressed="${f==='All'}">${e(f)}${f==='All'?`<small>${number(live.length)}</small>`:''}</button>`).join('');
    return `<section class="film-archive wrap" aria-labelledby="archive-title">
      <header class="archive-intro">
        <div><p class="kicker chapter-mark">02 / Film archive</p><h1 id="archive-title">Work.</h1></div>
        <p>Select a frame to play a film.<br>Open its title for credits and project notes.</p>
      </header>
      <div class="index-filters" aria-label="Filter projects" role="group">${buttons}</div>
      <p class="index-count" role="status" data-filter-status aria-live="polite">${live.length} entries</p>
      <div id="film-index">${live.map(archiveCard).join('')}</div>
      <p class="empty-state" data-filter-empty hidden>No projects in this category yet.</p>
    </section>`;
  }
  function archive(type=''){
    if(!type)return workArchive();
    const list=live.filter(p=>p.format===type);
    return `<section class="archive wrap standalone"><p class="kicker chapter-mark">${type==='Vertical'?'03':'04'} / Film archive</p><h1>${e(type)}<span class="period">.</span></h1>
    ${link(url('work/'),'All work')}<div class="archive-grid">${list.map(projectCard).join('')}</div>${archiveList(pending.filter(p=>p.format===type))}</section>`;
  }
  function feedback(p){
    return `<section class="film-feedback" aria-label="Ratings and comments" data-feedback="${p.slug}">
      <div class="score-row">
        <p data-average aria-live="polite">Loading ratings…</p>
        <div class="rate-actions">
          <span id="rate-label">Rate this film</span>
          <div class="star-control" role="radiogroup" aria-labelledby="rate-label">
            <span class="star-art" aria-hidden="true">${'<svg viewBox="0 0 24 24"><path d="m12 2 3 6.6 7.3.8-5.4 5 1.5 7.1-6.4-3.6-6.4 3.6 1.5-7.1-5.4-5L9 8.6Z"/></svg>'.repeat(5)}</span>
            ${Array.from({length:10},(_,i)=>`<input type="radio" name="score" value="${i+1}" aria-label="${(i+1)/2} ${i===1?'star':'stars'}" disabled>`).join('')}
          </div>
          <output data-personal></output>
        </div>
      </div>
      <p class="feedback-message" role="status" data-score-message></p>
      <details class="discussion">
        <summary>Comments <span data-count></span></summary>
        <form class="comment-form">
          <label>Name or pseudonym<input name="name" autocomplete="nickname" maxlength="48" required></label>
          <label>Comment<textarea name="body" rows="3" maxlength="1200" required></textarea></label>
          <label class="sr-only" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
          <div><p>Comments appear after review. Please leave out links.</p><button type="submit">Submit comment</button></div>
          <p role="status" data-form-message></p>
        </form>
        <ul class="comments"></ul><p data-comment-message role="status"></p>
        <button type="button" data-more hidden>Load more</button>
      </details>
    </section>`;
  }
  function project(p,index){
    const next=live[(index+1)%live.length];
    const pairs=[['Format',p.format],['Running time',p.duration],['My role',p.roles.join(' / ')],['Client',p.client],['Year',p.year]].filter(([,v])=>v);
    return `<article class="case wrap standalone drive-case">
      <a class="back-link" href="${url('work/')}">← Back to archive</a>
      <div class="film-layout ${p.height>p.width?'film-vertical':'film-wide'}">
        <header class="film-heading"><p class="kicker chapter-mark">${number(index+1)} / ${e(p.kind)}</p><h1>${e(p.title)}</h1></header>
        <figure class="case-cover">${player(p)}<figcaption class="external-drive"><a class="text-link" href="${p.drive}/view" target="_blank" rel="noopener noreferrer">Open in Google Drive ${arrow}</a></figcaption></figure>
        <div class="film-story"><p class="film-description">${e(p.description)}</p>
          <dl class="metadata">${pairs.map(([k,v])=>`<div><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
          <p class="film-tags">${labelsFor(p).map(e).join(' / ')}</p>
        </div>
      </div>
      ${feedback(p)}
      <div class="next-project"><span class="kicker">Next project</span>${link(projectUrl(next),e(next.title))}</div></article>`;
  }
  const description='Alexe Andrei is a filmmaker, editor and cinematographer based in Bucharest, Romania. From concept to final frame.';
  const home=hero()+work()
    +formatSection('Vertical',['project-14','project-17','project-11','project-20'])
    +formatSection('Horizontal',['project-07','project-02','project-03','project-04'])
    +about()+contact();
  const pages=[
    ['', '', '',description,home],
    ['work/','work','Work','The editing and cinematography archive of Alexe Andrei.',archive()],
    ['vertical/','vertical','Vertical','Vertical films, campaigns and edits by Alexe Andrei.',archive('Vertical')],
    ['horizontal/','horizontal','Horizontal','Horizontal films and documentaries by Alexe Andrei.',archive('Horizontal')],
    ['about/','about','About','Meet Alexe Andrei, a filmmaker and editor based in Bucharest.',about(true)],
    ['contact/','contact','Contact','Contact Alexe Andrei for film and editing.',contact(true)]
  ];
  const cases=projects.map((p,i)=>['work/'+p.slug+'/','work',p.title,p.description||('Project notes for '+p.title+'.'),project(p,i),p.status==='draft']);
  const missing=['404.html','','Page not found','Return to the film archive.',`<section class="standalone wrap"><p class="kicker">404 / Off the timeline</p><h1>Frame missing.</h1>${link(url(''),'Back to home')}</section>`,true];
  return [...pages,...cases,missing].map(([route,active,title,desc,body,draft])=>({route,draft,html:shell(title,desc,route,active,body,draft)}));
}

