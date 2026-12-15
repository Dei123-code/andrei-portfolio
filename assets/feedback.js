const api='https://alexe-andrei-film-feedback.andreialexandrualexe.chatgpt.site/api/';
// Only the random edit token is kept in this browser. Scores and comments live on the server.
function identity(){
  const key='aa.portfolio.voter.v1';
  let token;
  try{token=localStorage.getItem(key)}catch{}
  if(!/^[a-f0-9]{64}$/.test(token)){
    token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
    try{localStorage.setItem(key,token)}catch{return {token,temporary:true}}
  }
  return {token,temporary:false};
}
async function request(path,data){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const options={signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'};
    if(data){options.method='POST';options.body=JSON.stringify(data)}
    const res=await fetch(api+path,options);
    const json=await res.json();
    if(!res.ok){
      const error=new Error();error.notice=json.error;throw error;
    }
    return json;
  }finally{clearTimeout(timer)}
}
function scoreText(n){return Number(n).toFixed(1)}
async function archive(){
  const entries=document.querySelectorAll('[data-rating-for]');
  if(!entries.length)return;
  try{
    const values=await request('ratings');
    const scores=new Map(values.map(row=>[row.film,row]));
    for(const node of entries){
      const data=scores.get(node.dataset.ratingFor);
      node.hidden=!data?.votes;
      if(data?.votes){
        node.textContent='★ '+scoreText(data.average);
        node.setAttribute('aria-label',scoreText(data.average)+' out of 5');
      }
    }
  }catch{ /* The archive remains usable without feedback. */ }
}

function filmFeedback(section){
  const $=selector=>section.querySelector(selector);
  const film=section.dataset.feedback,{token,temporary}=identity();
  const stars=$('.star-control'),radios=[...stars.querySelectorAll('input')],personal=$('[data-personal]');
  const notice=$('[data-score-message]'),average=$('[data-average]'),count=$('[data-count]');
  const details=$('details'),form=$('form'),formMessage=$('[data-form-message]');
  const list=$('.comments'),more=$('[data-more]'),listMessage=$('[data-comment-message]');
  let saved=0,desired=0,saving=false,timer,loading=false,revision=0;
  function paint(value){
    stars.style.setProperty('--score',value*10+'%');
    personal.textContent=value?String(value/2):'';
  }
  function select(value){
    for(const input of radios)input.checked=Number(input.value)===value;
    paint(value);
  }
  function render(row){
    saved=row.mine;
    average.textContent=row.votes?'★ '+scoreText(row.average)+' / 5 · '+row.votes+(row.votes===1?' vote':' votes'):'Not rated yet';
    count.textContent='('+row.comments+')';
  }
  function note(){notice.textContent=temporary?'Browser storage unavailable. You can edit your vote during this visit.':''}
  async function loadSummary(){
    if(saving||desired!==saved)return;
    const ticket=++revision;
    try{
      const data=await request('summary',{film,token});
      if(ticket!==revision||saving||desired!==saved)return;
      render(data);desired=saved;select(saved);note();
      radios.forEach(r=>r.disabled=false);
    }catch{
      if(ticket!==revision)return;
      average.textContent='Ratings unavailable';
      const retry=document.createElement('button');retry.type='button';retry.textContent='Retry';
      retry.onclick=loadSummary;notice.replaceChildren(retry);
    }
  }
  async function save(){
    if(saving)return;
    if(desired===saved){note();return}
    saving=true;
    const ticks=desired;
    notice.textContent='Saving…';
    try{
      const data=await request('vote',{film,token,ticks});
      render(data);
      if(desired===ticks){
        select(saved);notice.textContent=temporary?'Rating saved for this browser session.':'Rating saved.';
      }
    }catch(error){
      if(desired===ticks){desired=saved;select(saved);notice.textContent=error.notice||'Could not confirm your rating. Please retry.'}
    }finally{
      saving=false;
      if(desired!==saved)save();
    }
  }
  for(const input of radios){
    input.onpointerenter=event=>{if(event.pointerType==='mouse'&&!input.disabled)paint(Number(input.value))};
    input.onchange=()=>{
      revision++;desired=Number(input.value);paint(desired);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        stars.querySelectorAll('svg')[Math.ceil(desired/2)-1].animate?.(
          [{transform:'scale(1)'},{transform:'scale(1.16)'},{transform:'scale(1)'}],{duration:240});
      }
      clearTimeout(timer);timer=setTimeout(save,160);
    };
  }
  stars.onpointerleave=()=>paint(desired);
  function comment(name,body,stamp,reply=false){
    const block=document.createElement(reply?'div':'li');
    if(reply)block.className='owner-reply';
    const by=document.createElement('strong'),time=document.createElement('time'),text=document.createElement('p');
    by.textContent=name;const date=new Date(stamp*1000);
    time.dateTime=date.toISOString();
    time.textContent=date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
    text.textContent=body;
    block.append(by,time,text);
    return block;
  }
  async function loadComments(append){
    if(loading)return;
    loading=true;more.hidden=true;
    if(!append)list.replaceChildren();
    listMessage.textContent='Loading comments…';
    try{
      const data=await request('comments?film='+encodeURIComponent(film)+'&offset='+list.children.length);
      for(const row of data.items){
        const li=comment(row.name,row.body,row.published);
        if(row.reply)li.append(comment('Alexe Andrei · Filmmaker',row.reply,row.replied,true));
        list.append(li);
      }
      listMessage.textContent=list.children.length?'':'No comments yet.';
      more.hidden=!data.more;more.textContent='Load more';
    }catch{listMessage.textContent='Unable to load comments.';more.hidden=false;more.textContent='Retry'}
    finally{loading=false}
  }
  details.ontoggle=()=>{if(details.open){loadComments(false);loadSummary()}};
  more.onclick=()=>loadComments(true);
  form.onsubmit=async event=>{
    event.preventDefault();
    const button=form.querySelector('button');
    if(button.disabled)return;
    const values=Object.fromEntries(new FormData(form));
    if(!values.name.trim()||!values.body.trim()){formMessage.textContent='Enter a name and a comment.';return}
    button.disabled=true;formMessage.textContent='Submitting…';
    try{
      await request('comment',{film,token,...values});
      form.reset();formMessage.textContent='Thank you. Your comment is awaiting review.';
    }catch(error){formMessage.textContent=error.notice||'Unable to confirm submission. Please try again later.'}
    finally{button.disabled=false}
  };
  loadSummary();
  window.addEventListener('pageshow',e=>{if(e.persisted){loadSummary();if(details.open)loadComments(false)}});
}
const section=document.querySelector('[data-feedback]');
if(section)filmFeedback(section);
else{archive();window.addEventListener('pageshow',e=>{if(e.persisted)archive()})}
