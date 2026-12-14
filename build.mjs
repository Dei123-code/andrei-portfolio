import {edition} from './edition.mjs';
import {mkdir,writeFile,cp,access} from 'node:fs/promises';
import {dirname} from 'node:path';
const site={name:'Alexe Andrei',roles:['Filmmaker','Editor','Cinematographer'],location:'Bucharest, Romania',copyrightYear:2026,bio:'I believe cinematography is one of the most complex and complete forms of expression. I love taking ideas further, exploring their depth, and finding the strongest way to bring them to life.',
  editing:'Editing is at the center of my work. I also develop concepts, shoot, and carry a project through to its final frame.',positioning:'From concept to final frame.',services:['Editing','Concept development','Filming & cinematography','Short-form content','Documentary','Events & social campaigns']};
const projects=Array.from({length:21},(_,i)=>{
 const short=i>=9, n=String(i+1).padStart(2,'0'), order=[4,5,9].indexOf(i);
 return {slug:'project-'+n,title:'Project '+n,format:short?'Short Form':'Long Form',status:'published',selected:order>=0,selectionOrder:order+1,width:short?9:16,height:short?16:9,thumbnail:true,roles:[],categories:[],tags:[],stills:[]};
});
const base='/andrei-portfolio/',url=p=>base+p,a=p=>url('assets/'+p);
const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const pages=edition({site,projects,filters:['Short Form','Long Form'],url,a,e});
await cp('assets','public/assets',{recursive:true});
for(const {route,html} of pages){
 const file='public/'+route+(route.endsWith('.html')?'':'index.html');
 if(/mailto:|https?:|@|<video|<iframe|undefined|\.mp4/i.test(html))throw Error(file);
 for(const [,src] of html.matchAll(/<img [^>]*src="([^"]+)"/g)){
   if(src!==a('aa-symbol.svg') && !(src===a('portrait.jpeg') && ['','about/'].includes(route)))throw Error(src);
 }
 await mkdir(dirname(file),{recursive:true});
 await writeFile(file,html);
}
let count=0;
for(const {html} of pages)for(const [,target] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
 const [path,id]=target.split('#');
 if(path){if(!path.startsWith(base))throw Error(path);await access('public/'+path.slice(base.length)+(path.endsWith('/')?'index.html':''));}
 if(id&&!(path?pages[0].html:html).includes('id="'+id+'"'))throw Error(target);
 count++;
}
console.log(pages.length,'pages checked,',count,'links and assets');
