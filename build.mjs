import {edition} from './edition.mjs';
import {mkdir,writeFile,cp,access} from 'node:fs/promises';
import {dirname} from 'node:path';
const site={name:'Alexe Andrei',roles:['Filmmaker','Editor','Cinematographer'],location:'Bucharest, Romania',copyrightYear:2026,bio:'I believe cinematography is one of the most complex and complete forms of expression. I love taking ideas further, exploring their depth, and finding the strongest way to bring them to life.',
  editing:'Editing is at the center of my work. I also develop concepts, shoot, and carry a project through to its final frame.',positioning:'From concept to final frame.',services:['Editing','Concept development','Filming & cinematography','Short-form content','Documentary','Events & social campaigns']};
const filters=["Editing","Cinematography","Documentary","Commercial","Short Form","Long Form"];
// Provisional tags by project number. Format is included separately for every entry.
const tagsByProject={
  "01": ["Editing","Cinematography"],
  "02": ["Editing","Cinematography"],
  "03": ["Editing","Cinematography"],
  "04": [],
  "05": ["Editing","Cinematography","Documentary"],
  "06": ["Editing","Cinematography"],
  "07": ["Editing"],
  "08": ["Editing","Cinematography"],
  "09": [],
  "10": ["Editing","Cinematography","Commercial"],
  "11": ["Editing","Cinematography","Commercial"],
  "12": ["Editing","Commercial"],
  "13": ["Editing","Cinematography","Commercial"],
  "14": ["Editing","Cinematography","Commercial"],
  "15": ["Editing","Cinematography","Commercial"],
  "16": ["Editing","Cinematography","Commercial"],
  "17": ["Editing","Commercial"],
  "18": ["Editing","Cinematography","Commercial"],
  "19": ["Editing","Cinematography","Commercial"],
  "20": ["Editing","Cinematography","Commercial"],
  "21": ["Editing","Cinematography","Commercial"]
};
for(const [id,tags] of Object.entries(tagsByProject)){
  if(tags.some(tag=>!filters.slice(0,4).includes(tag)))throw Error('Invalid tag for '+id);
}
const projects=Array.from({length:21},(_,i)=>{
 const short=i>=9, n=String(i+1).padStart(2,'0'), order=[4,5,9].indexOf(i);
 return {slug:'project-'+n,title:'Project '+n,format:short?'Short Form':'Long Form',status:'published',selected:order>=0,selectionOrder:order+1,width:short?9:16,height:short?16:9,thumbnail:true,roles:[],categories:[],tags:tagsByProject[n]||[],stills:[]};
});
const base='/andrei-portfolio/',url=p=>base+p,a=p=>url('assets/'+p);
const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const pages=edition({site,projects,filters,url,a,e});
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
