/* Progressive enhancement only. All facts are already in the server-rendered HTML. */
(function(){
  document.documentElement.classList.remove('no-js');document.documentElement.classList.add('js');
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];

  /* ---- saved places (localStorage) ---- */
  const KEY='impacs_saved'; const saved=new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));
  function paintSaves(){ $$('.save').forEach(b=>{b.hidden=false;const on=saved.has(b.dataset.slug);b.setAttribute('aria-pressed',on);b.textContent=b.classList.contains('btn')?(on?'♥ Saved':'♡ Save'):(on?'♥':'♡');}); }
  document.addEventListener('click',e=>{const b=e.target.closest('.save'); if(!b)return; e.preventDefault();
    const s=b.dataset.slug; saved.has(s)?saved.delete(s):saved.add(s); localStorage.setItem(KEY,JSON.stringify([...saved])); paintSaves();});
  paintSaves();

  /* ---- explorer: filters, view toggle, card<->pin sync ---- */
  const ex=$('.explorer'); if(ex){
    const cards=$$('.card[data-slug]',ex), pins=$$('.pin[data-slug]',ex), count=$('#count',ex);
    const active=new Set(); let area='';
    function apply(){
      let n=0;
      cards.forEach(c=>{
        const tags=(c.dataset.tags||'').split(' ');
        const ok=[...active].every(t=>tags.includes(t)) && (!area||c.dataset.area===area);
        c.classList.toggle('hide',!ok); if(ok)n++;
        const p=pins.find(p=>p.dataset.slug===c.dataset.slug); if(p)p.classList.toggle('hide',!ok);
      });
      if(count)count.textContent=n+(n===1?' place':' places')+(active.size||area?' match your filters':' in London');
      const empty=$('#empty',ex); if(empty)empty.hidden=n!==0;
    }
    $$('.chip[data-tag]',ex).forEach(ch=>ch.addEventListener('click',()=>{
      const t=ch.dataset.tag, on=ch.getAttribute('aria-pressed')!=='true';
      ch.setAttribute('aria-pressed',on); on?active.add(t):active.delete(t); apply();}));
    $$('.chip[data-area]',ex).forEach(ch=>ch.addEventListener('click',()=>{
      const on=ch.getAttribute('aria-pressed')!=='true';
      $$('.chip[data-area]',ex).forEach(x=>x.setAttribute('aria-pressed',false));
      ch.setAttribute('aria-pressed',on); area=on?ch.dataset.area:''; apply();}));
    const reset=$('#reset',ex); if(reset)reset.addEventListener('click',()=>{active.clear();area='';
      $$('.chip',ex).forEach(x=>x.setAttribute('aria-pressed',false));apply();});
    $$('.seg button',ex).forEach(b=>b.addEventListener('click',()=>{
      ex.dataset.view=b.dataset.view; $$('.seg button',ex).forEach(x=>x.setAttribute('aria-pressed',x===b));}));
    const hi=(slug,on)=>{cards.forEach(c=>c.classList.toggle('on',on&&c.dataset.slug===slug));
      pins.forEach(p=>p.classList.toggle('on',on&&p.dataset.slug===slug));};
    cards.forEach(c=>{c.addEventListener('mouseenter',()=>hi(c.dataset.slug,true));c.addEventListener('mouseleave',()=>hi(c.dataset.slug,false));});
    pins.forEach(p=>{p.addEventListener('mouseenter',()=>hi(p.dataset.slug,true));p.addEventListener('mouseleave',()=>hi(p.dataset.slug,false));});
    apply();
  }
  const rnd=$('#random'); if(rnd)rnd.addEventListener('click',e=>{e.preventDefault();
    const l=$$('.card a[href*="/place/"]'); if(l.length)location.href=l[Math.floor(Math.random()*l.length)].href;});

  /* ---- owner confirmation demo: signature pad + attestation hash ---- */
  const cv=$('#sig'); if(cv){
    const ctx=cv.getContext('2d'); const strokes=[]; let cur=null;
    function fit(){const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;
      ctx.scale(d,d);ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#113082';
      strokes.forEach(s=>{ctx.beginPath();s.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();});}
    fit();window.addEventListener('resize',fit);
    const pt=e=>{const r=cv.getBoundingClientRect();return [Math.round(e.clientX-r.left),Math.round(e.clientY-r.top),Math.round(e.timeStamp)];};
    cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);cur=[pt(e)];ctx.beginPath();ctx.moveTo(cur[0][0],cur[0][1]);});
    cv.addEventListener('pointermove',e=>{if(!cur)return;const p=pt(e);cur.push(p);ctx.lineTo(p[0],p[1]);ctx.stroke();});
    const end=()=>{if(cur&&cur.length>2)strokes.push(cur);cur=null;check();};
    cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
    $('#clear').addEventListener('click',()=>{strokes.length=0;ctx.clearRect(0,0,cv.width,cv.height);check();});
    const send=$('#sign'),nm=$('#signer'); function check(){send.disabled=!(strokes.length&&nm.value.trim().length>2);}
    nm.addEventListener('input',check); check();
    send.addEventListener('click',async()=>{
      const confirmed=$$('.fact-row input').filter(i=>i.checked).map(i=>i.dataset.key).sort();
      const disputes=$$('.claim').map(c=>({claim:c.dataset.claim,answer:(c.querySelector('button[aria-pressed=true]')||{}).dataset?.ans||'unanswered'}));
      const payload={passport:'monmouth-coffee-borough',version:8,confirmed_facts:confirmed,disputes,signer:nm.value.trim(),role:$('#role').value,signed_at:new Date().toISOString(),signature_strokes:strokes.length};
      const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)));
      const hash=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
      $('#attest').textContent=JSON.stringify({...payload,facts_hash_sha256:hash},null,2);$('#done').style.display='block';$('#done').scrollIntoView({behavior:'smooth'});
    });
    $$('.claim').forEach(c=>$$('button',c).forEach(b=>b.addEventListener('click',()=>{$$('button',c).forEach(x=>x.setAttribute('aria-pressed',x===b));})));
  }
})();
