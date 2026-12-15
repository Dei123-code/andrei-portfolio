// Normalize both the catalog and the query, including Romanian diacritics.
const normalize = value => value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim();

export function indexCatalog(projects){
  return projects.map(project=>{
    const title=normalize(project.title);
    const meta=normalize([project.format,project.kind,...project.tags,...project.roles,project.year].join(' '));
    const description=normalize(project.description);
    return {project,title,meta,description,words:(title+' '+meta+' '+description).split(' ')};
  });
}

// One substitution, insertion, deletion or adjacent transposition on a word or prefix.
function near(term,word){
  if(term.length<4 || word.length<term.length-1)return false;
  let i=0;
  while(i<term.length && word[i]===term[i])i++;
  const rest=term.slice(i+1);
  return word.startsWith(rest,i+1) || word.startsWith(rest,i) ||
    word.startsWith(term.slice(i),i+1) ||
    (word[i]===term[i+1] && word[i+1]===term[i] && word.startsWith(term.slice(i+2),i+2));
}
export function search(index,query){
  const q=normalize(query);
  if(!q)return query.trim()?[]:index.map(x=>x.project);
  const tokens=q.split(' ');
  const hits=[];
  for(const entry of index){
    let score=entry.title===q?100:entry.title.includes(q)?30:0;
    for(const word of tokens){
      const weight=entry.title.includes(word)?12:entry.meta.includes(word)?7:
        entry.description.includes(word)?3:entry.words.some(w=>near(word,w))?1:0;
      if(!weight){score=0;break}
      score+=weight;
    }
    if(score)hits.push({score,project:entry.project});
  }
  return hits.sort((a,b)=>b.score-a.score).map(hit=>hit.project);
}

function initSearch(panel){
  const input=panel.querySelector('input'),results=panel.querySelector('ul'),status=panel.querySelector('[role=status]');
  let index,loading;
  function show(){
    if(!index)return;
    const matches=search(index,input.value);
    status.textContent=matches.length ? matches.length+' '+(matches.length===1?'project':'projects'):'No projects found.';
    const rows=matches.map(project=>{
      const li=document.createElement('li'),a=document.createElement('a'),img=document.createElement('img');
      a.href=project.href;
      img.src=project.thumbnail;img.alt='';img.loading='lazy';img.decoding='async';
      const text=document.createElement('span'),title=document.createElement('strong'),meta=document.createElement('small');
      title.textContent=project.title;
      meta.textContent=[project.kind,project.format,project.year].filter(Boolean).join(' / ');
      text.append(title,meta);a.append(img,text);li.append(a);return li;
    });
    results.replaceChildren(...rows);results.scrollTop=0;
  }
  async function open(){
    if(panel.open){input.focus();return}
    if(document.querySelector('dialog[open]'))return;
    panel.showModal();
    document.documentElement.classList.add('searching');
    input.value='';input.focus({preventScroll:true});
    if(!index){
      status.textContent='Loading projects…';
      try{
        loading??=fetch(panel.dataset.catalog).then(r=>{if(!r.ok)throw Error();return r.json()}).then(indexCatalog);
        index=await loading;
      }catch{loading=null;status.textContent='Unable to load projects. Close and reopen to retry.';return}
    }
    show();
  }
  document.querySelectorAll('.open-search').forEach(button=>button.addEventListener('click',open));
  document.addEventListener('keydown',event=>{
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&!event.altKey){
      event.preventDefault();open();
    }
  });
  input.addEventListener('input',show);
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();panel.close();return}
    const links=[...results.querySelectorAll('a')];
    if(!links.length)return;
    const i=links.indexOf(document.activeElement);
    if(event.key==='Enter'&&event.target===input){event.preventDefault();links[0].click()}
    if(!['ArrowDown','ArrowUp'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='ArrowDown')(links[i+1]||input).focus();
    else (i===-1?links.at(-1):links[i-1]||input).focus();
  });
  panel.querySelector('button').onclick=()=>panel.close();
  panel.addEventListener('click',event=>{if(event.target===panel)panel.close()});
  panel.addEventListener('close',()=>document.documentElement.classList.remove('searching'));
  window.addEventListener('pagehide',()=>{if(panel.open)panel.close()});
}
if(typeof document!=='undefined')initSearch(document.querySelector('#project-search'));
