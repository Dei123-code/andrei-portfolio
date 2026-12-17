import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {indexCatalog,search} from '../assets/search.js';

const read=file=>readFileSync(file,'utf8');
const records=JSON.parse(read('projects.json'));
const redirects={'short-form/index.html':'vertical','long-form/index.html':'horizontal'};
for(const [path,id] of Object.entries(redirects)){
  assert.ok(read('public/'+path).includes('0;url=/andrei-portfolio/'+id+'/'));
}
const pages=readdirSync('public',{recursive:true}).filter(p=>p.endsWith('.html') && !Object.hasOwn(redirects,p));
const catalogPath=read('public/index.html').match(/data-catalog="\/andrei-portfolio\/(assets\/projects-[a-f0-9]+\.json)"/)[1];
const catalog=JSON.parse(read('public/'+catalogPath)), index=indexCatalog(catalog);
assert.equal(catalog.length,records.length);
assert.ok(!existsSync('public/assets/feedback.js'));
for(const page of pages){
  const html=read('public/'+page);
  assert.doesNotMatch(html,/data-feedback|feedback\.js|data-rating-for|work-score|rate this film|name="score"|comments|not rated yet/i,page);
  assert.doesNotMatch(html,/(short|long)[ -]form/i,page);
  for(const name of ['Vertical','Horizontal']){
    assert.ok(html.includes('data-key="'+name.toLowerCase()+'"'),page);
  }
  assert.equal((html.match(/class="open-search"/g)||[]).length,2,page);
  assert.equal((html.match(/id="project-search"/g)||[]).length,1,page);
  assert.ok(html.includes(catalogPath));
}
for(const film of records){
  const path='work/'+film.slug+'/';
  const page=read('public/'+path+'index.html');
  assert.ok(page.includes('class="film-story"'));
  assert.ok(page.indexOf('class="film-story"')<page.indexOf('class="next-project"'));
  const entry=catalog.find(p=>p.href==='/andrei-portfolio/'+path);
  assert.equal(entry.description,film.description);
  const description=film.description.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  assert.ok(page.includes('<p class="film-description">'+description+'</p>'));
  assert.ok(page.includes('data-media-src="/andrei-portfolio/media/'+film.slug+'.mp4"'));
  assert.ok(page.includes('/'+film.driveId+'/preview'));
  assert.ok(search(index,film.title).some(p=>p.href==='/andrei-portfolio/'+path));
}
for(const [query,n] of [['gRiViTA',6],['Salvamnot',7],['salvamnt',7],['graffi',1],['writing',1],['reportage',1],['vertical commercial',12],['horizontal documentary',5],['university assignments',1]]){
  assert.ok(search(index,query).some(p=>p.href.endsWith('/project-'+String(n).padStart(2,'0')+'/')),query);
}
assert.equal(search(index,'zzyyqqxx').length,0);
console.log('Verified navigation and search on '+pages.length+' pages, descriptions and player links for '+records.length+' projects.');

const intro=JSON.parse(read('intro.json'));
const home=read('public/index.html');
const strip=home.split('id="vertical-films"')[1].split('</section>')[0];
assert.ok(!strip.includes('<details'));
const stripIds=[...strip.matchAll(/data-project-url="\/andrei-portfolio\/work\/([^/]+)\/"/g)].map(m=>m[1]);
assert.deepEqual(stripIds.slice(0,4),['project-14','project-17','project-11','project-20']);
for(const [format,ratio] of [['Vertical','9:16'],['Horizontal','16:9']]){
  const slugs=records.filter(p=>p.ratio===ratio).map(p=>p.slug).sort();
  if(format==='Vertical')assert.deepEqual(stripIds.sort(),slugs);
  const results=search(index,format).map(p=>p.href.split('/').at(-2)).sort();
  assert.deepEqual(results,slugs);
  assert.ok(read('public/work/index.html').includes('data-filter="'+format+'"'));
  assert.equal((read('public/'+format.toLowerCase()+'/index.html').match(/data-film-link/g)||[]).length,slugs.length);
}
console.log('Verified orientation filters, archive routes, search, legacy links and vertical project order.');
const carousel=home.split('data-intro role=')[1].split('</figure>')[0];
assert.deepEqual(Object.keys(intro).sort(),records.filter(p=>p.ratio==='16:9').map(p=>p.slug).sort());
const slides=carousel.split('class="intro-slide inline-film"').slice(1);
assert.equal(slides.length,Object.keys(intro).length);
for(const [i,slug] of Object.keys(intro).entries()){
  const film=records.find(p=>p.slug===slug);
  const [m,s]=film.duration.split(':').map(Number);
  assert.ok(intro[slug]>=0 && intro[slug]+7.5<60*m+s);
  assert.ok(slides[i].includes('/intro/'+slug+'.mp4?v='+intro[slug]));
  assert.ok(slides[i].includes('/media/'+slug+'.mp4"'));
  assert.ok(slides[i].includes('/stills/'+slug+'.webp"'));
  assert.ok(slides[i].includes('/work/'+slug+'/"'));
  assert.equal(slides[i].includes('hidden inert'),i!==0);
}
for(const file of pages){
  const html=read('public/'+file);
  assert.ok(html.includes('class="mast-email" href="/andrei-portfolio/work/">Archive'));
  assert.ok(html.includes('data-sequence-link="contact">Contact'));
  assert.equal(html.includes('/assets/intro.js?'),file==='index.html');
}
console.log('Verified mobile Archive and Contact, preview timestamps and '+slides.length+' matching landscape slides.');
