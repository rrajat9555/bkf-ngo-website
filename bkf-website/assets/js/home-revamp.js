
(()=>{const q=(s,c=document)=>c.querySelector(s),qa=(s,c=document)=>[...c.querySelectorAll(s)];qa('.current-year').forEach(e=>e.textContent=new Date().getFullYear());const nav=q('.nav-toggle'),menu=q('.nav-menu');if(nav&&menu)nav.addEventListener('click',()=>{menu.classList.toggle('open');nav.setAttribute('aria-expanded',menu.classList.contains('open'))});qa('.nav-menu a').forEach(a=>a.addEventListener('click',()=>menu?.classList.remove('open')));
const slides=qa('.hero-slide'),dots=qa('.hero-dot');let hi=0;function show(i){slides.forEach((s,n)=>s.classList.toggle('active',n===i));dots.forEach((d,n)=>d.classList.toggle('active',n===i));hi=i}if(slides.length){setInterval(()=>show((hi+1)%slides.length),4800);dots.forEach((d,i)=>d.addEventListener('click',()=>show(i)))}
const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');obs.unobserve(e.target)}}),{threshold:.12});qa('.reveal').forEach(e=>obs.observe(e));
const countObs=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target,t=+el.dataset.target,d=1500,s=performance.now();function f(n){let p=Math.min((n-s)/d,1);el.textContent=Math.floor(t*(1-Math.pow(1-p,3)))+(el.dataset.suffix||'');p<1&&requestAnimationFrame(f)}requestAnimationFrame(f);countObs.unobserve(el)}),{threshold:.4});qa('[data-target]').forEach(e=>countObs.observe(e));
qa('[data-carousel]').forEach(car=>{const vp=q('.carousel-viewport',car),track=q('.carousel-track',car),cards=qa('.carousel-card',track),prev=q('[data-prev]',car),next=q('[data-next]',car),dotsBox=q('.carousel-dots',car);if(!vp||!cards.length)return;let idx=car.dataset.direction==='ltr'?cards.length-1:0,timer;const visible=()=>innerWidth<781?1:innerWidth<1181?2:Math.min(4,cards.length);const max=()=>Math.max(0,cards.length-visible());function go(n,smooth=true){idx=Math.max(0,Math.min(max(),n));const gap=parseFloat(getComputedStyle(track).gap)||18;const w=cards[0].getBoundingClientRect().width+gap;vp.scrollTo({left:idx*w,behavior:smooth?'smooth':'auto'});if(dotsBox)qa('button',dotsBox).forEach((b,i)=>b.classList.toggle('active',i===idx))}if(dotsBox){dotsBox.innerHTML='';for(let i=0;i<=max();i++){let b=document.createElement('button');b.setAttribute('aria-label','Go to slide '+(i+1));b.addEventListener('click',()=>go(i));dotsBox.append(b)}}prev?.addEventListener('click',()=>go(idx-1));next?.addEventListener('click',()=>go(idx+1));const step=()=>{if(car.dataset.direction==='ltr'){idx=idx<=0?max():idx-1}else{idx=idx>=max()?0:idx+1}go(idx)};function start(){clearInterval(timer);timer=setInterval(step,Math.max(1400,+car.dataset.interval||2200))}car.addEventListener('mouseenter',()=>clearInterval(timer));car.addEventListener('mouseleave',start);addEventListener('resize',()=>go(Math.min(idx,max()),false));go(idx,false);start()});

// Speed up an externally injected slider when its controls are available in the page DOM.
// If Trustindex renders inside a cross-origin iframe, its internal speed remains controlled by Trustindex.
function accelerateExternalSlider(selector, interval=2400){
  const root=q(selector); if(!root)return;
  let timer;
  const findNext=()=>qa('button,a,[role="button"]',root).find(el=>{
    const key=((el.getAttribute('aria-label')||'')+' '+(el.getAttribute('title')||'')+' '+(typeof el.className==='string'?el.className:'')).toLowerCase();
    const r=el.getBoundingClientRect();
    return r.width>0&&r.height>0&&/(next|arrow.?right|right.?arrow)/.test(key);
  });
  const tick=()=>{const next=findNext(); if(next)next.click()};
  const start=()=>{clearInterval(timer);timer=setInterval(tick,interval)};
  root.addEventListener('mouseenter',()=>clearInterval(timer));
  root.addEventListener('mouseleave',start);
  root.addEventListener('focusin',()=>clearInterval(timer));
  root.addEventListener('focusout',start);
  start();
}
accelerateExternalSlider('.instagram-shell',2400);

})();
