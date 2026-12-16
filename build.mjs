import {edition} from './edition.mjs';
import {mkdir,writeFile,cp,access,readFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
const site={name:'Alexe Andrei',roles:['Filmmaker','Editor','Cinematographer'],location:'Bucharest, Romania',copyrightYear:2026,bio:'I believe cinematography is one of the most complex and complete forms of expression. I love taking ideas further, exploring their depth, and finding the strongest way to bring them to life.',
  editing:'Editing is at the center of my work. I also develop concepts, shoot, and carry a project through to its final frame.',positioning:'From concept to final frame.',services:['Editing','Concept development','Filming & cinematography','Vertical video','Documentary','Events & social campaigns']};
site.contact={
  phone:'0746 974 695',
  email:'andrewhasavision@gmail.com',
  instagram:'dei._.123'
};
const {phone,email,instagram}=site.contact;
site.contact.links={
  phone:'tel:+40'+phone.replace(/\s/g,'').slice(1),
  email:'mailto:'+email,
  instagram:'https://www.instagram.com/'+instagram+'/'
};
const contactLinks=new Set(Object.values(site.contact.links));
const filters=["Editing","Cinematography","Documentary","Commercial","Vertical","Horizontal"];
const records=JSON.parse(await readFile('projects.json','utf8'));
const ids=new Set();
const projects=records.map(p=>{
 if(!/^[a-zA-Z0-9_-]+$/.test(p.driveId)||ids.has(p.driveId)||!p.title||!p.description)throw Error(p.slug);
 if(!['16:9','9:16'].includes(p.ratio)||p.tags.some(t=>!filters.includes(t)))throw Error(p.slug);
 ids.add(p.driveId);
 const [width,height]=p.ratio.split(':').map(Number);
 return {...p,format:width>height?'Horizontal':'Vertical',status:'published',selected:!!p.selectionOrder,width,height,drive:'https://drive.google.com/file/d/'+p.driveId};
});
site.intro=JSON.parse(await readFile('intro.json','utf8'));
const versions=new Map();
for(const file of ['styles.css','cinema.css','app.js','cinema.js','search.js','feedback.js','portfolio.css','intro.css','intro.js']){
 const digest=createHash('sha256').update(await readFile('assets/'+file)).digest('hex');
 versions.set(file,'?v='+digest.slice(0,12));
}
const base='/andrei-portfolio/',url=p=>base+p,a=p=>url('assets/'+p)+(versions.get(p)||'');
const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const stills=new Set(projects.map(p=>a('stills/'+p.slug+'.webp')));
// The catalog is generated from the same public fields used on project pages.
const catalog=JSON.stringify(projects.filter(p=>p.status==='published').map(({slug,title,description,kind,format,tags,roles,year})=>({
  title,description,kind,format,tags,roles,year,href:url('work/'+slug+'/'),thumbnail:a('stills/'+slug+'.webp')
})));
const catalogName='projects-'+createHash('sha256').update(catalog).digest('hex').slice(0,12)+'.json';
site.catalog=a(catalogName);
const pages=edition({site,projects,filters,url,a,e});
await cp('assets','public/assets',{recursive:true});
await writeFile('public/assets/'+catalogName,catalog);
for(const {route,html} of pages){
 const file='public/'+route+(route.endsWith('.html')?'':'index.html');
 if(/<video|undefined|contact details coming soon/i.test(html))throw Error(file);
 if(route==='' || route==='contact/'){
   for(const href of contactLinks)if(!html.includes('href="'+href+'"'))throw Error('Missing contact link in '+file);
 }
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
 if(contactLinks.has(target)){count++;continue;}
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

// Keep bookmarked archive links working on static hosts.
for(const [oldPath,route] of [['short-form','vertical'],['long-form','horizontal']]){
 const target=url(route+'/');
 await mkdir('public/'+oldPath,{recursive:true});
 await writeFile('public/'+oldPath+'/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${target}"><title>Film archive</title></head><body style="background:#0a0a0a;color:#f1eee7"><a style="color:inherit" href="${target}">Open film archive</a></body></html>`);
}
