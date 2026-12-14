import {edition} from './edition.mjs';
import {mkdir,writeFile,cp,access,readFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const site={name:'Alexe Andrei',roles:['Filmmaker','Editor','Cinematographer'],location:'Bucharest, Romania',copyrightYear:2026,bio:'I believe cinematography is one of the most complex and complete forms of expression. I love taking ideas further, exploring their depth, and finding the strongest way to bring them to life.',
  editing:'Editing is at the center of my work. I also develop concepts, shoot, and carry a project through to its final frame.',positioning:'From concept to final frame.',services:['Editing','Concept development','Filming & cinematography','Short-form content','Documentary','Events & social campaigns']};
const filters=["Editing","Cinematography","Documentary","Commercial","Short Form","Long Form"];
const records=JSON.parse(await readFile('projects.json','utf8'));
const ids=new Set();
const projects=records.map(p=>{
 if(!/^[a-zA-Z0-9_-]+$/.test(p.driveId)||ids.has(p.driveId)||!p.title||!p.description)throw Error(p.slug);
 if(!['16:9','9:16'].includes(p.ratio)||!['Short Form','Long Form'].includes(p.format)||p.tags.some(t=>!filters.includes(t)))throw Error(p.slug);
 ids.add(p.driveId);
 const [width,height]=p.ratio.split(':').map(Number);
 return {...p,status:'published',selected:!!p.selectionOrder,width,height,drive:'https://drive.google.com/file/d/'+p.driveId};
});
const versions=new Map();
for(const file of ['styles.css','cinema.css','app.js','cinema.js']){
 const digest=createHash('sha256').update(await readFile('assets/'+file)).digest('hex');
 versions.set(file,'?v='+digest.slice(0,12));
}
const base='/andrei-portfolio/',url=p=>base+p,a=p=>url('assets/'+p)+(versions.get(p)||'');
const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const stills=new Set(projects.map(p=>a('stills/'+p.slug+'.webp')));
const pages=edition({site,projects,filters,url,a,e});
await cp('assets','public/assets',{recursive:true});
for(const {route,html} of pages){
 const file='public/'+route+(route.endsWith('.html')?'':'index.html');
 if(/mailto:|@|<video|undefined/i.test(html))throw Error(file);
 for (const [,src,id] of html.matchAll(/data-media-src="([^"]+)" data-embed-src="https:\/\/drive\.google\.com\/file\/d\/([^/]+)\/preview"/g)){
   const film=projects.find(p=>p.driveId===id);
   if(!film || src!==url('media/'+film.slug+'.mp4'))throw Error('Mismatched playback file');
 }
 for(const [,src] of html.matchAll(/<img [^>]*src="([^"]+)"/g)){
   if(!stills.has(src) && src!==a('aa-symbol.svg') && !(src===a('portrait.jpeg') && ['','about/'].includes(route)))throw Error(src);
 }
 await mkdir(dirname(file),{recursive:true});
 await writeFile(file,html);
}
let count=0;
for(const {html} of pages)for(const [,target] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
 if(target.startsWith('https://')){
   const match=target.match(/^https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)\/(preview|view)$/);
   if(!match||!ids.has(match[1]))throw Error('Invalid Drive target');
   continue;
 }
 if(projects.some(p=>target===url('media/'+p.slug+'.mp4')))continue;
 const [resource,id]=target.split('#');
 const path=resource.split('?')[0];
 if(path){if(!path.startsWith(base))throw Error(path);await access('public/'+path.slice(base.length)+(path.endsWith('/')?'index.html':''));}
 if(id&&!(path?pages[0].html:html).includes('id="'+id+'"'))throw Error(target);
 count++;
}
console.log(pages.length,'pages checked,',count,'links and assets');
