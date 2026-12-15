/* Progressive enhancement only. Every fact is already in the server-rendered HTML; without this file the site still reads and links. */
(function(){
  const root=document.documentElement; root.classList.remove('no-js'); root.classList.add('js');
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- saved places (localStorage) ---- */
  const KEY='impacs_saved'; let saved=new Set();
  try{saved=new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));}catch(e){}
  function paintSaves(){
    $$('.save').forEach(b=>{b.hidden=false;const on=saved.has(b.dataset.slug);b.setAttribute('aria-pressed',on);
      const l=$('.sl',b); if(l)l.textContent=on?'Saved':'Save';
      if(!b.classList.contains('btn')) b.setAttribute('aria-label',(on?'Remove from saved: ':'Save ')+(b.getAttribute('aria-label')||'').replace(/^(Save |Remove from saved: )/,''));});
    $$('[data-saved-count]').forEach(n=>{n.textContent=saved.size;n.hidden=!saved.size;});
    renderSaved();
  }
  function renderSaved(){
    const list=$('#saved-list'); if(!list)return;
    let n=0; $$('.card',list).forEach(c=>{const on=saved.has(c.dataset.slug);c.hidden=!on;if(on)n++;});
    const e=$('#saved-empty'); if(e)e.hidden=n>0;
    const c=$('#saved-count'); if(c)c.textContent=n?n+(n===1?' saved place':' saved places'):'';
  }
  document.addEventListener('click',e=>{const b=e.target.closest('.save'); if(!b)return; e.preventDefault();
    const s=b.dataset.slug; saved.has(s)?saved.delete(s):saved.add(s);
    try{localStorage.setItem(KEY,JSON.stringify([...saved]));}catch(err){}
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); paintSaves();});
  paintSaves();

  /* ---- share (place pages) ---- */
  document.addEventListener('click',async e=>{const b=e.target.closest('.share'); if(!b)return;
    const d={title:b.dataset.title,url:location.href};
    try{ if(navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); const s=$('span',b); if(s){const t=s.textContent;s.textContent='Link copied';setTimeout(()=>s.textContent=t,1800);} } }catch(err){}});

  /* ---- explorer: filters, view toggle, card<->pin sync ---- */
  const ex=$('.explorer'); if(ex){
    const cards=$$('.card[data-slug]',ex), pins=$$('.pin[data-slug]',ex);
    const count=$('#count',ex), showbtn=$('#showbtn',ex), fdet=$('#fdet',ex), bar=$('#activebar',ex);
    const tags=new Set(); let area='', price='', open=false;
    const labelOf=el=>(el.childNodes[0]?.textContent||el.textContent).trim();
    const dayIdx=()=>{const f=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
      const g=t=>f.find(x=>x.type===t).value; return {d:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(g('weekday')),m:(+g('hour'))*60+(+g('minute'))};};
    function isOpen(c){ if(!c.dataset.hrs)return false; const {d,m}=dayIdx(); const days=c.dataset.hrs.split(';');
      const t=s=>{const [h,mi]=s.split(':');return (+h)*60+(+mi);};
      const inDay=(i,after)=>{const v=days[i]; if(!v||v==='-')return false; return v.split(',').some(r=>{const [a,b]=r.split('-').map(t);
        if(after) return b<a && m<b;                       // yesterday's late close, e.g. 18:00-02:00
        return b<a ? m>=a : (m>=a && m<b);});};
      return inDay(d,false)||inDay((d+6)%7,true); }
    const nFilters=()=>tags.size+(area?1:0)+(price?1:0)+(open?1:0);
    const match=(c,skip)=>{const t=(c.dataset.tags||'').split(' ');
      for(const x of tags){ if(skip!=='tag:'+x && !t.includes(x))return false; }
      if(area&&skip!=='area'&&c.dataset.area!==area)return false;
      if(price&&skip!=='price'&&c.dataset.price!==price)return false;
      if(open&&skip!=='open'&&!isOpen(c))return false; return true;};
    function sync(){ // keep every chip for the same filter (quick row + sheet) in step
      $$('[data-tag]',ex).forEach(b=>b.setAttribute('aria-pressed',tags.has(b.dataset.tag)));
      $$('[data-area]:not(.card)',ex).forEach(b=>b.setAttribute('aria-pressed',b.dataset.area===area));
      $$('[data-price]',ex).filter(b=>b.tagName==='BUTTON').forEach(b=>b.setAttribute('aria-pressed',b.dataset.price===price));
      $$('[data-open]',ex).forEach(b=>b.setAttribute('aria-pressed',open));}
    function apply(){
      let n=0;
      cards.forEach(c=>{const ok=match(c); c.classList.toggle('hide',!ok); if(ok)n++;
        const p=pins.find(p=>p.dataset.slug===c.dataset.slug); if(p)p.classList.toggle('hide',!ok);});
      const k=nFilters(); sync();
      if(count)count.textContent=n+(n===1?' place':' places')+(k?' match your filters':' in London');
      if(showbtn){showbtn.textContent=n?('Show '+n+(n===1?' place':' places')):'No places match';}
      const nb=$('#fnb',ex); if(nb){nb.textContent=k;nb.hidden=!k;}
      if(bar){bar.hidden=!k; const na=$('#nact',bar); if(na)na.textContent=k;
        const names=[...tags].map(t=>labelOf($('[data-tag="'+t+'"]',ex))); if(area)names.push(area); if(price)names.push(price); if(open)names.push('Open now');
        $('#actlist',bar).textContent=names.join(' · ');}
      const empty=$('#empty',ex); if(empty){empty.hidden=n!==0; if(n===0)buildEmpty();}
    }
    function buildEmpty(){ // chips that remove one filter, with the count that removal would give
      const box=$('#emptychips',ex); if(!box)return; box.innerHTML='';
      const opts=[...[...tags].map(t=>['tag:'+t,labelOf($('[data-tag="'+t+'"]',ex)),()=>tags.delete(t)])];
      if(area)opts.push(['area',area,()=>{area='';}]); if(price)opts.push(['price',price,()=>{price='';}]); if(open)opts.push(['open','Open now',()=>{open=false;}]);
      opts.forEach(([skip,label,undo])=>{const n=cards.filter(c=>match(c,skip)).length;
        const b=document.createElement('button');b.type='button';b.className='chip';
        b.textContent='Remove “'+label+'” · '+n+(n===1?' place':' places'); b.disabled=!n;
        b.addEventListener('click',()=>{undo();apply();}); box.appendChild(b);});
    }
    $$('[data-tag]',ex).forEach(ch=>ch.addEventListener('click',()=>{const t=ch.dataset.tag; tags.has(t)?tags.delete(t):tags.add(t); apply();}));
    $$('[data-area]:not(.card)',ex).forEach(ch=>ch.addEventListener('click',()=>{area=area===ch.dataset.area?'':ch.dataset.area; apply();}));
    $$('button[data-price]',ex).forEach(ch=>ch.addEventListener('click',()=>{price=price===ch.dataset.price?'':ch.dataset.price; apply();}));
    $$('[data-open]',ex).forEach(ch=>ch.addEventListener('click',()=>{open=!open; apply();}));
    $$('[data-clear]',ex).forEach(b=>b.addEventListener('click',()=>{tags.clear();area='';price='';open=false;apply();}));
    $$('.seg button',ex).forEach(b=>b.addEventListener('click',()=>{
      ex.dataset.view=b.dataset.view; $$('.seg button',ex).forEach(x=>x.setAttribute('aria-pressed',x===b));}));
    // filter sheet (native <details>): inline on desktop, bottom sheet on phones/tablets
    if(fdet){
      const mq=matchMedia('(min-width:900px)'); const place=()=>{ if(mq.matches)fdet.open=true; else if(fdet.dataset.auto)fdet.open=false; fdet.dataset.auto='1'; };
      place(); mq.addEventListener('change',place);
      const close=()=>{ if(!mq.matches){fdet.open=false;} };
      $('.fp-x',fdet)&&$('.fp-x',fdet).addEventListener('click',close);
      showbtn&&showbtn.addEventListener('click',()=>{close();$('#list',ex).scrollIntoView({behavior:calm?'auto':'smooth',block:'start'});});
      fdet.addEventListener('click',e=>{ if(e.target===fdet)close(); });
      document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&fdet.open&&!mq.matches)close(); });
    }
    const hi=(slug,on)=>{cards.forEach(c=>c.classList.toggle('on',on&&c.dataset.slug===slug));
      pins.forEach(p=>p.classList.toggle('on',on&&p.dataset.slug===slug));};
    cards.forEach(c=>{c.addEventListener('mouseenter',()=>hi(c.dataset.slug,true));c.addEventListener('mouseleave',()=>hi(c.dataset.slug,false));});
    pins.forEach(p=>{p.addEventListener('mouseenter',()=>hi(p.dataset.slug,true));p.addEventListener('mouseleave',()=>hi(p.dataset.slug,false));});
    apply();
  }

  /* ---- Surprise me: 600ms dice flip, then a random place. Without JS the link goes to the build-time place of the day. ---- */
  const rnd=$('#random'); if(rnd)rnd.addEventListener('click',e=>{e.preventDefault();
    const l=$$('.card a[href*="/place/"]'); const go=()=>{ if(l.length)location.href=l[Math.floor(Math.random()*l.length)].href; else location.href=rnd.href; };
    const d=$('.dice',rnd); if(calm||!d){go();return;} d.classList.add('roll'); setTimeout(go,600);});

  /* ---- scroll reveal for cards (never hides anything without JS; skipped under reduced motion) ---- */
  if(!calm && 'IntersectionObserver' in window){
    const io=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);} }),{rootMargin:'0px 0px -6% 0px'});
    $$('.card').forEach((c,i)=>{ const r=c.getBoundingClientRect(); if(r.top>innerHeight*.9){ c.classList.add('rv'); c.style.setProperty('--d',((i%8)*45)+'ms'); io.observe(c);} });
    // confirmed tick draws once, the first time it is seen
    const tio=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting){en.target.classList.add('drawn');tio.unobserve(en.target);} }),{threshold:.6});
    $$('.b-own').forEach(b=>{b.classList.add('draw');tio.observe(b);});
  }

  /* ---- ticker: duplicate the (already server-rendered) items once for a seamless loop ---- */
  const tk=$('.tk-track'); if(tk && !calm){ [...tk.children].forEach(li=>{const c=li.cloneNode(true);c.setAttribute('aria-hidden','true');$$('a',c).forEach(a=>a.tabIndex=-1);tk.appendChild(c);}); }

  /* ---- owner flow: steps header, signature pad, receipt ---- */
  const steps=$$('.steps3 a'); if(steps.length && 'IntersectionObserver' in window){
    const so=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting) steps.forEach(a=>a.classList.toggle('on',a.dataset.step===en.target.id)); }),{rootMargin:'-30% 0px -60% 0px'});
    ['s-check','s-confirm','s-sign'].forEach(id=>{const s=document.getElementById(id); s&&so.observe(s);});
    steps[0].classList.add('on');
  }
  const cv=$('#sig'); if(cv){
    const ctx=cv.getContext('2d'); const strokes=[]; let cur=null;
    const wrap=cv.parentElement;
    function redraw(){const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;
      ctx.setTransform(d,0,0,d,0,0);ctx.lineWidth=2.6;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#113082';
      strokes.forEach(s=>{ctx.beginPath();s.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();});
      wrap.classList.toggle('has',strokes.length>0||!!cur);}
    redraw();window.addEventListener('resize',redraw);
    const pt=e=>{const r=cv.getBoundingClientRect();return [Math.round(e.clientX-r.left),Math.round(e.clientY-r.top),Math.round(e.timeStamp)];};
    cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);cur=[pt(e)];ctx.beginPath();ctx.moveTo(cur[0][0],cur[0][1]);wrap.classList.add('has');});
    cv.addEventListener('pointermove',e=>{if(!cur)return;const p=pt(e);cur.push(p);ctx.lineTo(p[0],p[1]);ctx.stroke();});
    const end=()=>{if(cur&&cur.length>2)strokes.push(cur);cur=null;redraw();check();};
    cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
    const send=$('#sign'),nm=$('#signer'),typed=$('#typed'),warn=$('#warn');
    let warned=false;
    function check(){send.disabled=!((strokes.length||typed.checked)&&nm.value.trim().length>2);}
    $('#clear').addEventListener('click',()=>{strokes.length=0;redraw();check();});
    $('#undo').addEventListener('click',()=>{strokes.pop();redraw();check();});
    nm.addEventListener('input',check); typed.addEventListener('change',check); check();
    $$('.claim').forEach(c=>$$('button',c).forEach(b=>b.addEventListener('click',()=>{$$('button',c).forEach(x=>x.setAttribute('aria-pressed',x===b));warned=false;warn.hidden=true;send.textContent='Confirm and sign';})));
    $('#all').addEventListener('click',()=>{$$('.fact-row input[data-key]').forEach(i=>i.checked=true);});
    send.addEventListener('click',async()=>{
      const answers=$$('.claim').map(c=>({claim:c.dataset.claim,answer:(c.querySelector('button[aria-pressed=true]')||{dataset:{}}).dataset.ans||'unanswered'}));
      const open=answers.filter(a=>a.answer==='unanswered').length;
      if(open && !warned){warned=true;
        warn.textContent='You have '+open+(open===1?' unanswered item':' unanswered items')+' in step 1. If you sign now, '+(open===1?'it stays':'they stay')+' unanswered and the matching facts remain unconfirmed. Go back to answer, or tap the button again to sign anyway.';
        warn.hidden=false; send.textContent='Sign anyway'; warn.scrollIntoView({behavior:calm?'auto':'smooth',block:'center'}); return;}
      const confirmed=$$('.fact-row input[data-key]').filter(i=>i.checked).map(i=>i.dataset.key).sort();
      const payload={passport:'monmouth-coffee-borough',version:8,confirmed_facts:confirmed,disputes:answers,signer:nm.value.trim(),role:$('#role').value,signed_at:new Date().toISOString(),signature:strokes.length?'drawn':'typed_name',signature_strokes:strokes.length,demo:true};
      const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)));
      const hash=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
      $('#attest').textContent=JSON.stringify({...payload,payload_hash_sha256:hash},null,2);
      const rc=$('#rc'); const row=(k,v)=>{const d=document.createElement('div');const a=document.createElement('dt');a.textContent=k;const b=document.createElement('dd');b.textContent=v;d.append(a,b);rc.appendChild(d);};
      rc.innerHTML=''; row('Signed by',payload.signer+' ('+payload.role+')'); row('When',new Date(payload.signed_at).toLocaleString('en-GB'));
      row('Facts confirmed',confirmed.length+' of '+$$('.fact-row input[data-key]').length);
      row('Answers',answers.map(a=>a.claim+': '+a.answer).join(', ')); row('Signature',payload.signature==='drawn'?'drawn with finger':'typed name'); row('Receipt code',hash.slice(0,10)+'…'+hash.slice(-6));
      const done=$('#done'); done.hidden=false; warn.hidden=true; done.scrollIntoView({behavior:calm?'auto':'smooth',block:'start'});
    });
  }
})();
