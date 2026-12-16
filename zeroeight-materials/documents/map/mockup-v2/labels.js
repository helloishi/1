// In-page label placement (stands in for MapLibre's collision detection).
// Every <text class="lbl"> is tried at its candidate positions (data-c) in priority order (data-prio, low first).
// A label is kept only if none of its glyph boxes hits an obstacle or an already placed label.
// Obstacles: .obst markers (plaques, place dots, group markers), .lobst lines and polygon edges
// (sampled every 3 px), and [data-ovl] overlays (legend, buttons, drawer).
// Ambiguity rule: a label with data-own must sit closer to its own marker (.lmk plaque or .pdot place)
// than to any other marker by at least 4 px, so a reader never pairs a name with the wrong icon.
// data-grp ties multi-line labels together. data-force keeps a label even if it collides.
module.exports = `
(function(){
  function rel(r,s){return {x0:r.left-s.left,y0:r.top-s.top,x1:r.right-s.left,y1:r.bottom-s.top};}
  function hit(a,b,p){return !(a.x1+p<=b.x0||a.x0-p>=b.x1||a.y1+p<=b.y0||a.y0-p>=b.y1);}
  function bdist(a,b){var dx=Math.max(a.x0-b.x1,b.x0-a.x1,0),dy=Math.max(a.y0-b.y1,b.y0-a.y1,0);return Math.hypot(dx,dy);}
  function boxes(t){
    if(!t.querySelector('textPath')){const b=t.getBBox();return [{x0:b.x,y0:b.y+1,x1:b.x+b.width,y1:b.y+b.height-1}];}
    const out=[];const n=t.getNumberOfChars();
    for(let i=0;i<n;i++){try{const e=t.getExtentOfChar(i);out.push({x0:e.x,y0:e.y,x1:e.x+e.width,y1:e.y+e.height});}catch(e){}}
    return out;
  }
  // two-line form for long names in dense places: candidate[3] === 2
  function form(t,c){const l2=t.dataset.l2;if(!l2)return;if(!t.dataset.full)t.dataset.full=t.textContent;
    if(c[3]===2){const ab=JSON.parse(l2);t.textContent='';const ns='http://www.w3.org/2000/svg';const a=document.createElementNS(ns,'tspan');a.textContent=ab[0];const b=document.createElementNS(ns,'tspan');b.setAttribute('x',c[0]);b.setAttribute('dy','13');b.textContent=ab[1];t.appendChild(a);t.appendChild(b);}
    else t.textContent=t.dataset.full;}
  function union(rs){return rs.reduce(function(u,r){return {x0:Math.min(u.x0,r.x0),y0:Math.min(u.y0,r.y0),x1:Math.max(u.x1,r.x1),y1:Math.max(u.y1,r.y1)};},{x0:1e9,y0:1e9,x1:-1e9,y1:-1e9});}
  const report={hidden:0,kept:0,overlay:[],hiddenNames:[],forced:[]};
  document.querySelectorAll('svg[data-map]').forEach(function(svg){
    const s=svg.getBoundingClientRect();
    const host=svg.closest('[data-maphost]')||svg.parentElement;
    const hr=host.getBoundingClientRect();
    const W=+svg.dataset.vw||Math.min(s.width,hr.width), H=Math.min(+svg.dataset.vh||1e9,hr.bottom-s.top);
    const obst=[];
    svg.querySelectorAll('.obst').forEach(function(el){const r=rel(el.getBoundingClientRect(),s);r.id=el.id||'';obst.push(r);});
    svg.querySelectorAll('.lobst').forEach(function(el){
      const L=el.getTotalLength();const lids=(el.dataset.lid||'').split(' ').filter(Boolean).map(function(x){return 'line'+x;});
      for(let d=0;d<=L;d+=3){const p=el.getPointAtLength(d);if(p.x<-20||p.y<-20||p.x>W+20||p.y>H+20)continue;obst.push({x0:p.x-1,y0:p.y-1,x1:p.x+1,y1:p.y+1,id:'line',lids:lids,line:1});}
    });
    const ovl=[];
    host.querySelectorAll('[data-ovl]').forEach(function(el){if(getComputedStyle(el).display==='none')return;const r=rel(el.getBoundingClientRect(),s);if(r.x1-r.x0<1)return;r.id='ovl';r.name=el.dataset.ovl;obst.push(r);ovl.push(r);});
    const markers=[];
    svg.querySelectorAll('.lmk,.pdot').forEach(function(el){const r=rel(el.querySelector('.core')?el.querySelector('.core').getBoundingClientRect():el.getBoundingClientRect(),s);r.id=el.id;r.lmk=el.classList.contains('lmk');markers.push(r);});
    const byId={};markers.forEach(function(m){byId[m.id]=m;});
    const units={};let u=0;
    svg.querySelectorAll('text.lbl').forEach(function(t){const g=t.dataset.grp||('u'+(u++));(units[g]=units[g]||[]).push(t);});
    const pr=function(t){const v=parseFloat(t.dataset.prio);return isNaN(v)?50:v;};
    const list=Object.values(units).sort(function(a,b){return pr(a[0])-pr(b[0]);});
    const placed=[];
    list.forEach(function(un){
      const t0=un[0];const own=(t0.dataset.own||'').split(' ');const pad=+(t0.dataset.pad||2);
      const cands=t0.dataset.c?JSON.parse(t0.dataset.c):[null];
      const mine=byId[own[0]];
      let ok=false;
      // pass 1: lines are obstacles; then a leader line; then (required labels only) lines become soft
      const attempt=function(soft){
      for(const c of cands){
        if(c){t0.setAttribute('x',c[0]);t0.setAttribute('y',c[1]);t0.setAttribute('text-anchor',c[2]);form(t0,c);}
        const rs=[].concat.apply([],un.map(boxes));
        if(!rs.length)continue;
        const inside=rs.every(function(r){return r.x0>=3&&r.x1<=W-3&&r.y0>=3&&r.y1<=H-3;});
        if(!inside)continue;
        const bad=rs.some(function(r){return obst.some(function(o){return !(soft&&o.line)&&own.indexOf(o.id)<0&&!(o.lids&&o.lids.some(function(l){return own.indexOf(l)>=0;}))&&hit(r,o,pad);})||placed.some(function(o){return hit(r,o,o.lbl&&!t0.querySelector('textPath')?((o.two||t0.querySelector('tspan'))?12:Math.max(pad,6)):pad);});});
        const dbg=window.__dbgLabels&&window.__dbgLabels.indexOf(t0.dataset.full||t0.textContent)>=0;
        if(bad){if(dbg){const why=[];rs.forEach(function(r){obst.forEach(function(o){if(own.indexOf(o.id)<0&&hit(r,o,pad))why.push('obst:'+(o.id||('?'+Math.round(o.x0)+','+Math.round(o.y0)))+(o.name?'/'+o.name:''));});placed.forEach(function(o){if(hit(r,o,pad))why.push('label');});});(report.dbg=report.dbg||[]).push(t0.textContent+' '+JSON.stringify(c)+' '+[...new Set(why)].join(','));}continue;}
        if(mine){
          // which icon does the label point at? Measure from the label's attachment point (the end next to its icon)
          const ub=union(rs);const mc=[(mine.x0+mine.x1)/2,(mine.y0+mine.y1)/2];const cy=(ub.y0+ub.y1)/2,cx=(ub.x0+ub.x1)/2;
          const an=c?c[2]:'start';const ap=an==='start'?[ub.x0,cy]:an==='end'?[ub.x1,cy]:(cy<mc[1]?[cx,ub.y1]:[cx,ub.y0]);
          const d0=Math.hypot(ap[0]-mc[0],ap[1]-mc[1]);
          // the far end of the label must not sit next to another icon either ("Palace Theatre [station]")
          const fps=an==='start'?[[ub.x1,cy]]:an==='end'?[[ub.x0,cy]]:[[ub.x0,cy],[ub.x1,cy]];
          const amb=markers.filter(function(m){if(own.indexOf(m.id)>=0)return false;const c2=[(m.x0+m.x1)/2,(m.y0+m.y1)/2];
            if(Math.hypot(ap[0]-c2[0],ap[1]-c2[1])<d0+4)return true;
            if(fps.some(function(f){return Math.hypot(f[0]-c2[0],f[1]-c2[1])<d0+(m.lmk?6:2);}))return true;
            return bdist(ub,m)<(m.lmk?Math.max(8,bdist(ub,mine)+4):5);});
          if(amb.length){if(dbg)(report.dbg=report.dbg||[]).push(t0.textContent+' '+JSON.stringify(c)+' amb:'+amb.map(function(m){return m.id;}).join(','));continue;}
        }
        const two=!!t0.querySelector('tspan');rs.forEach(function(r){r.lbl=!t0.querySelector('textPath');r.two=two;placed.push(r);});if(soft)(report.overLine=report.overLine||[]).push(t0.dataset.full||t0.textContent);return true;
      }return false;};
      ok=attempt(false);
      // last resort for required labels in dense spots: place further out with a thin leader line to the icon
      if(!ok&&t0.dataset.must&&mine&&!t0.dataset.force&&svg.dataset.vw){
        const mc=[(mine.x0+mine.x1)/2,(mine.y0+mine.y1)/2],half=(mine.x1-mine.x0)/2;
        outerL: for(const d of [30,40,52,66]){for(let k=0;k<16;k++){const a=k*Math.PI/8,ca=Math.cos(a),sa=Math.sin(a);
          const px=mc[0]+d*ca,py=mc[1]+d*sa;
          for(const two of t0.dataset.l2?[false,true]:[false]){
            const an=ca>0.35?'start':ca<-0.35?'end':'middle';
            const c=[px,an==='middle'?(sa>0?py+9:py-(two?14:2)):py+(two?-2:4),an,two?2:1];
            t0.setAttribute('x',c[0]);t0.setAttribute('y',c[1]);t0.setAttribute('text-anchor',an);form(t0,c);
            const rs=[].concat.apply([],un.map(boxes));const ub=union(rs);
            if(!rs.every(function(r){return r.x0>=3&&r.x1<=W-3&&r.y0>=3&&r.y1<=H-3;}))continue;
            if(rs.some(function(r){return obst.some(function(o){return !o.line&&own.indexOf(o.id)<0&&hit(r,o,3);})||placed.some(function(o){return hit(r,o,o.lbl?((o.two||two)?12:6):3);});}))continue;
            if(markers.some(function(m){return own.indexOf(m.id)<0&&bdist(ub,m)<(m.lmk?12:5);}))continue;
            const ap=an==='start'?[ub.x0-2,(ub.y0+ub.y1)/2]:an==='end'?[ub.x1+2,(ub.y0+ub.y1)/2]:(sa>0?[(ub.x0+ub.x1)/2,ub.y0-1]:[(ub.x0+ub.x1)/2,ub.y1+1]);
            const L=Math.hypot(ap[0]-mc[0],ap[1]-mc[1]);if(L<half+6)continue;
            const ux=(ap[0]-mc[0])/L,uy=(ap[1]-mc[1])/L;const st=[mc[0]+ux*(half+2),mc[1]+uy*(half+2)];
            const pts=[];for(let q=0;q<=L-half-2;q+=2)pts.push({x0:st[0]+ux*q-1,y0:st[1]+uy*q-1,x1:st[0]+ux*q+1,y1:st[1]+uy*q+1});
            if(pts.some(function(pp){return markers.some(function(m){return own.indexOf(m.id)<0&&hit(pp,m,2);})||placed.some(function(o){return hit(pp,o,1);});}))continue;
            const ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('x1',st[0]);ln.setAttribute('y1',st[1]);ln.setAttribute('x2',ap[0]);ln.setAttribute('y2',ap[1]);ln.setAttribute('stroke','#4A463F');ln.setAttribute('stroke-width','0.9');ln.setAttribute('class','leader');
            svg.insertBefore(ln,t0);rs.forEach(function(r){r.lbl=true;r.two=two;placed.push(r);});pts.forEach(function(r){placed.push(r);});ok=true;(report.leader=report.leader||[]).push(t0.dataset.full||t0.textContent);break outerL;
          }}}
      }
      if(!ok&&t0.dataset.must)ok=attempt(true);
      if(!ok&&t0.dataset.force){const c=cands[0];if(c){t0.setAttribute('x',c[0]);t0.setAttribute('y',c[1]);t0.setAttribute('text-anchor',c[2]);form(t0,c);}[].concat.apply([],un.map(boxes)).forEach(function(r){placed.push(r);});ok=true;report.forced.push(t0.textContent);}
      if(ok)report.kept++;else{report.hidden++;if(t0.dataset.must&&(!mine||((mine.x0+mine.x1)/2>0&&(mine.x0+mine.x1)/2<W&&(mine.y0+mine.y1)/2>0&&(mine.y0+mine.y1)/2<H)))report.hiddenNames.push(t0.dataset.full||t0.textContent);un.forEach(function(t){const hw=t.dataset.hw;t.remove();if(hw)svg.querySelectorAll(hw).forEach(function(e){e.remove();});});}
    });
    // data under overlays (legend, buttons, drawer): report
    svg.querySelectorAll('.data').forEach(function(el){const r=rel(el.getBoundingClientRect(),s);if(r.x1<0||r.y1<0||r.x0>W||r.y0>H)return;ovl.forEach(function(o){if(hit(r,o,0))report.overlay.push((el.getAttribute('class')||'')+' under '+o.name+(window.__dbg?' @'+Math.round(r.x0)+','+Math.round(r.y0):''));});});
  });
  window.__layout=report;window.__laid=true;
})();`;
