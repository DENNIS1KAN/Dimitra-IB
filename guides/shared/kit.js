/* Small tools every figure uses, whatever the subject. */
{const{el}=RTS,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const sub=f=>f.replace(/(\d+)/g,'<sub>$1</sub>'),sup=(n,s)=>n?`<sup>${n>1?n:''}${s}</sup>`:'';
/* stepper: label, value, min, max, callback */
const step=(label,v,a,b,f)=>{const o=el('output',{textContent:v}),m=el('button',{textContent:'−'}),p=el('button',{textContent:'+'});m.setAttribute('aria-label','Less: '+label);p.setAttribute('aria-label','More: '+label);const s=x=>{v=Math.max(a,Math.min(b,x));o.textContent=v;m.disabled=v==a;p.disabled=v==b};m.onclick=()=>{s(v-1);f(v)};p.onclick=()=>{s(v+1);f(v)};s(v);const d=el('div',{},el('span',{innerHTML:label}),el('div',{className:'st'},m,o,p));d.set=x=>s(x);return d};
const btns=(names,f,on=0)=>{const d=el('div',{className:'row'});names.forEach((n,i)=>{const b=el('button');b.innerHTML=n;b.onclick=()=>{[...d.children].forEach((x,j)=>x.setAttribute('aria-pressed',j==i));f(i)};b.setAttribute('aria-pressed',i==on);d.append(b)});return d};
/* animation helper: runs only while visible */
const loop=(cv,fn)=>{let on=true,go=!still,last=0,live=true;const io=new IntersectionObserver(e=>on=e[0].isIntersecting);io.observe(cv);const t=n=>{if(!live)return;if(on&&go)fn(Math.min(.033,(n-last)/1000));last=n;requestAnimationFrame(t)};requestAnimationFrame(t);RTS.stop.push(()=>{live=false;io.disconnect()});return{get go(){return go},toggle(){go=!go;return go}}};
const fit=(cv,w,h)=>{const r=Math.round(cv.clientWidth*Math.min(3,devicePixelRatio))||w;if(cv.width!=r){cv.width=r;cv.height=Math.round(r*h/w)}const c=cv.getContext('2d');c.setTransform(r/w,0,0,r/w,0,0);c.clearRect(0,0,w,h);return c};
/* a region that is read out when it changes */
const live=(p={})=>{const e=el('div',p);e.setAttribute('aria-live','polite');return e};
/* the standard figure card: title, one line of instruction */
const H=(h,t,p)=>{h.className='w';h.append(el('h3',{textContent:t}));if(p)h.append(el('p',{innerHTML:p}))};
const watch=(e,f)=>{const ro=new ResizeObserver(f);ro.observe(e);RTS.stop.push(()=>ro.disconnect())};
/* A labelled drawing. Shapes carry data-p="0", "1"... in the order of `parts` ([name, what it does]).
   Tap a shape or a name to read about it; "Quiz me" asks for each part in turn. */
const tap=(h,{title,hint='Tap a part of the drawing, or a name.',vb,svg,parts,label,quiz=true,start=0,max})=>{H(h,title,hint);
 const g=el('div',{className:'tapd'}),fig=el('div'),side=el('div'),out=live({className:'tapt'});fig.innerHTML=`<svg viewBox="${vb}" role="img" aria-label="${label||title}"${max?` style="max-width:${max}px;margin-inline:auto"`:''}>${svg}</svg>`;
 let ask=null;const names=btns(parts.map(p=>p[0]),i=>pick(i),start),mark=i=>fig.querySelectorAll('[data-p]').forEach(e=>e.classList.toggle('on',e.dataset.p==i));
 const show=i=>{mark(i);[...names.children].forEach((b,j)=>b.setAttribute('aria-pressed',j==i));out.innerHTML=`<h4>${parts[i][0]}</h4><p>${parts[i][1]}</p>`};
 const next=()=>{ask.miss=0;if(!ask.left.length){const{ok,n}=ask;stop();out.innerHTML=`<h4>${ok} of ${n} first time</h4><p>${ok==n?'You know this drawing.':'Tap the parts you missed and read them again.'}</p>`;return}out.innerHTML=`<h4>Find: ${parts[ask.left[0]][0]}</h4><p>Tap it on the drawing. ${ask.n-ask.left.length+1} of ${ask.n}.</p>`;mark(-1)};
 const stop=()=>{ask=null;names.hidden=false;q.textContent='Quiz me';mark(-1)};
 const pick=i=>{if(!ask)return show(i);if(i==ask.left[0]){if(!ask.miss)ask.ok++;mark(i);out.innerHTML=`<h4>Right: ${parts[i][0]}</h4><p>${parts[i][1]}</p>`;ask.left.shift();ask.wait=1;clearTimeout(ask.t);const a=ask;ask.t=setTimeout(()=>{if(ask==a){ask.wait=0;next()}},1700)}else if(!ask.wait){ask.miss=1;out.innerHTML=`<h4>Find: ${parts[ask.left[0]][0]}</h4><p>That is the ${parts[i][0][0].toLowerCase()+parts[i][0].slice(1)}. Try again.</p>`}};
 const q=el('button',{textContent:'Quiz me'});q.onclick=()=>{if(ask){stop();show(start);return}const o=parts.map((_,i)=>i).filter(i=>fig.querySelector(`[data-p="${i}"]`));for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]]}ask={left:o,n:o.length,ok:0,miss:0};names.hidden=true;q.textContent='Stop the quiz';next()};
 fig.onclick=e=>{const s=e.target.closest('[data-p]');if(s)pick(+s.dataset.p)};side.append(names,out);if(quiz)side.append(el('div',{className:'row'},q));g.append(fig,side);h.append(g);show(start);RTS.stop.push(()=>{ask=null})};
/* A process, one frame at a time: [title, text, svg]. */
const steps=(h,{title,hint='',vb='0 0 340 220',frames,label})=>{H(h,title,hint);let i=0;const g=el('div',{className:'tapd'}),fig=el('div'),out=live({className:'tapt'}),no=el('p',{style:'margin:0;font-weight:700;color:var(--mute);font-size:14.5px'}),b=el('button',{textContent:'Back'}),n=el('button',{className:'go',textContent:'Next step'});
 const draw=()=>{const[t,p,s]=frames[i];fig.innerHTML=`<svg viewBox="${vb}" role="img" aria-label="${(label||title)+', step '+(i+1)}">${s||''}</svg>`;no.textContent=`Step ${i+1} of ${frames.length}`;out.innerHTML=`<h4>${t}</h4><p>${p}</p>`;b.disabled=!i;n.textContent=i==frames.length-1?'Start again':'Next step'};
 b.onclick=()=>{i--;draw()};n.onclick=()=>{i=(i+1)%frames.length;draw()};g.append(fig,el('div',{},no,out,el('div',{className:'row'},b,n)));h.append(g);draw()};
/* svg shorthands */
const tx=(x,y,s,a='middle',c='')=>`<text x="${x}" y="${y}" text-anchor="${a}"${c?` class="${c}"`:''}>${s}</text>`;
const arrow=(x1,y1,x2,y2,col='var(--strong)',w=3)=>{const a=Math.atan2(y2-y1,x2-x1),p=d=>`${(x2-11*Math.cos(a+d)).toFixed(1)} ${(y2-11*Math.sin(a+d)).toFixed(1)}`;return`<path d="M${x1} ${y1}L${x2} ${y2}M${p(.45)}L${x2} ${y2}L${p(-.45)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`};
/* a labelled slider: returns {el, v} */
const slide=(label,min,max,v,f,unit='',st=1)=>{const id='sl'+Math.random().toString(36).slice(2,8),o=el('span'),i=el('input',{type:'range',id}),d=el('div'),l=el('label',{htmlFor:id});i.min=min;i.max=max;i.step=st;i.value=v;l.append(label+': ',o);const s={el:d,get v(){return+i.value},set(x){i.value=x;t()}},t=()=>o.textContent=(typeof unit=='function'?unit(+i.value):i.value+unit);t();i.oninput=()=>{t();f()};d.append(l,i);return s};
RTS.h={sub,sup,step,btns,loop,fit,still,live,H,watch,tap,steps,tx,arrow,slide};
}
