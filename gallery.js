const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const track = document.querySelector('.track');

if (track) {
  const covers = [...track.querySelectorAll('.cover')];
  const controls = document.querySelector('.track-controls');
  const [back, forward] = controls.querySelectorAll('button');

  function updateControls() {
    back.setAttribute('aria-disabled', String(track.scrollLeft < 2));
    forward.setAttribute('aria-disabled', String(track.scrollLeft + track.clientWidth >= track.scrollWidth - 2));
  }

  function scrollTrack(direction) {
    const step = covers[1].offsetLeft - covers[0].offsetLeft;
    track.scrollBy({ left: direction * step, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  controls.hidden = false;
  updateControls();
  track.addEventListener('scroll', updateControls, { passive: true });
  window.addEventListener('resize', updateControls);
  back.addEventListener('click', () => scrollTrack(-1));
  forward.addEventListener('click', () => scrollTrack(1));

  document.addEventListener('keydown', (event) => {
    if (track.getBoundingClientRect().bottom < 100 || document.querySelector('.mobile-menu[open]')) return;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      scrollTrack(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
}

const header = document.querySelector('.site-header');

function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 66);
}

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('pageshow', updateHeader);

const menu = header.querySelector('.mobile-menu');
menu?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
menu?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => { menu.open = false; });
});

/* Accessible category disclosures: hover on desktop, explicit toggle on touch and keyboard. */
const navGroups = [...header.querySelectorAll('[data-nav-group]')];
const setNavOpen = (group, open) => {
  group.querySelector('.nav-disclosure').setAttribute('aria-expanded', String(open));
  group.querySelector('.nav-subcategories').hidden = !open;
  group.classList.toggle('is-open', open);
  header.classList.toggle('has-open-subcategory', navGroups.some(g => g.classList.contains('is-open') && g.closest('.desktop-nav')));
};
const closeNavGroups = (except) => navGroups.forEach(g => { if (g !== except) setNavOpen(g, false); });
navGroups.forEach(group => {
  const button = group.querySelector('.nav-disclosure');
  const desktop = group.closest('.desktop-nav');
  const open = () => { closeNavGroups(group); setNavOpen(group, true); };
  button.addEventListener('click', () => group.classList.contains('is-open') ? setNavOpen(group, false) : open());
  if (desktop) {
    group.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') open(); });
    group.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse' && !group.contains(document.activeElement)) setNavOpen(group, false); });
    group.addEventListener('focusout', event => { if (!group.contains(event.relatedTarget) && !group.matches(':hover')) setNavOpen(group, false); });
  }
  group.addEventListener('keydown', event => {
    if (event.key === 'Escape' && group.classList.contains('is-open')) {
      event.preventDefault(); event.stopPropagation(); setNavOpen(group, false); button.focus();
    }
  });
  group.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeNavGroups()));
});
document.addEventListener('pointerdown', event => { if (!event.target.closest('[data-nav-group]')) closeNavGroups(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeNavGroups(); });
menu?.addEventListener('toggle', () => { if (!menu.open) closeNavGroups(); });

const viewer = document.querySelector('.viewer');
const image = viewer.querySelector('img');
const caption = viewer.querySelector('figcaption');
const figure = viewer.querySelector('figure');
let photos = [];
let current = 0;
let touchStart;

function showPhoto(index) {
  current = (index + photos.length) % photos.length;
  const photo = photos[current];
  image.src = photo.href;
  image.alt = photo.querySelector('img')?.alt || photo.textContent;
  const count = (current + 1) + ' / ' + photos.length;
  caption.textContent = photo.querySelector('img') ? image.alt + ' · ' + count : count;
}

for (const link of document.querySelectorAll('.cover, .photo')) {
  link.addEventListener('click', (event) => {
    if (!viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const group = link.dataset.gallery;
    photos = group
      ? [...document.getElementById(group + '-photos').content.querySelectorAll('a')]
      : [...document.querySelectorAll('.photo')];
    showPhoto(group ? 0 : photos.indexOf(link));
    viewer.showModal();
  });
}

viewer.querySelector('.close, .dismiss').addEventListener('click', () => viewer.close());
viewer.querySelector('.previous').addEventListener('click', () => showPhoto(current - 1));
viewer.querySelector('.next').addEventListener('click', () => showPhoto(current + 1));
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showPhoto(current + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
figure.addEventListener('pointerdown', (event) => {
  touchStart = event.pointerType === 'touch' && event.isPrimary ? [event.clientX, event.clientY] : undefined;
});
figure.addEventListener('pointercancel', () => { touchStart = undefined; });
figure.addEventListener('pointerup', (event) => {
  if (!touchStart) return;
  const x = event.clientX - touchStart[0];
  const y = event.clientY - touchStart[1];
  touchStart = undefined;
  if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) showPhoto(current - Math.sign(x));
});


/* Featured landscape projects. No autoplay: each frame remains available to look at. */
const referenceHero = document.querySelector('.reference-hero');
if (referenceHero) {
  // Photo parallax: the image travels at 80% of page speed, while the
  // title, hit targets and next section retain their native document positions.
  let parallaxFrame=0;
  let previousOffset=-1;
  const updateHeroParallax = () => {
    parallaxFrame=0;
    const offset=reducedMotion.matches ? 0 : Math.min(Math.max(window.scrollY,0),referenceHero.offsetHeight)*.2;
    if (offset!==previousOffset) {
      referenceHero.style.setProperty('--hero-parallax', offset.toFixed(2)+'px');
      previousOffset=offset;
    }
  };
  const scheduleHeroParallax = () => {
    if (!parallaxFrame) parallaxFrame=requestAnimationFrame(updateHeroParallax);
  };
  window.addEventListener('scroll',scheduleHeroParallax,{passive:true});
  window.addEventListener('resize',scheduleHeroParallax,{passive:true});
  window.addEventListener('pageshow',scheduleHeroParallax);
  reducedMotion.addEventListener('change',scheduleHeroParallax);
  updateHeroParallax();

  // Camera pan eases toward the last pointer position and settles at the edge.
  const mousePan=window.matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let panX=0,panY=0,targetX=0,targetY=0,panFrame=0,lastPanTime=0;
  const drawPan=(now)=>{
    panFrame=0;
    const dt=lastPanTime ? Math.min(50,now-lastPanTime) : 16.7;
    lastPanTime=now;
    const ease=1-Math.exp(-dt/240);
    panX+=(targetX-panX)*ease;
    panY+=(targetY-panY)*ease;
    if(Math.abs(targetX-panX)<.04)panX=targetX;
    if(Math.abs(targetY-panY)<.04)panY=targetY;
    referenceHero.style.setProperty('--hero-pointer-x',panX.toFixed(2)+'px');
    referenceHero.style.setProperty('--hero-pointer-y',panY.toFixed(2)+'px');
    if(panX!==targetX||panY!==targetY)panFrame=requestAnimationFrame(drawPan);
    else lastPanTime=0;
  };
  const schedulePan=()=>{if(!panFrame)panFrame=requestAnimationFrame(drawPan);};
  const resetPan=()=>{targetX=targetY=0;schedulePan();};
  window.addEventListener('pointermove',event=>{
    if(!mousePan.matches||event.pointerType!=='mouse')return;
    const rect=referenceHero.getBoundingClientRect();
    if(event.clientY<rect.top||event.clientY>rect.bottom){resetPan();return;}
    const nx=Math.max(-1,Math.min(1,(event.clientX-rect.left)/rect.width*2-1));
    const ny=Math.max(-1,Math.min(1,(event.clientY-rect.top)/rect.height*2-1));
    // Keep the last target on window exit, so the camera never springs back.
    targetX=-nx*Math.min(14,rect.width*.008);
    targetY=-ny*Math.min(4,rect.height*.005);
    schedulePan();
  },{passive:true});
  mousePan.addEventListener('change',()=>{
    if(!mousePan.matches){
      cancelAnimationFrame(panFrame);panFrame=0;lastPanTime=0;panX=panY=targetX=targetY=0;
      referenceHero.style.setProperty('--hero-pointer-x','0px');
      referenceHero.style.setProperty('--hero-pointer-y','0px');
    }
  });
  const slides = [...referenceHero.querySelectorAll('[data-project-slide]')];
  const previous = referenceHero.querySelector('.hero-back');
  const next = referenceHero.querySelector('.hero-forward');
  const status = referenceHero.querySelector('[data-hero-status]');
  let active = 0;
  let start;
  let swipeTime = 0;
  let cleanup;
  let transitionTimer;
  const show = (i, direction=0) => {
    if (cleanup) cleanup();
    const previousIndex=active;
    active = (i + slides.length) % slides.length;
    const outgoing=slides[previousIndex], incoming=slides[active];
    slides.forEach((s,j) => {
      s.classList.remove('is-leaving','is-entering','from-right','from-left');
      s.hidden = j !== active;
      s.inert = j !== active;
      if(j===active) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden','true');
    });
    if(direction && previousIndex!==active && !reducedMotion.matches) {
      outgoing.hidden=false;
      outgoing.classList.add('is-leaving');
      incoming.classList.add('is-entering',direction>0?'from-right':'from-left');
      const finish = () => {
        clearTimeout(transitionTimer);
        outgoing.hidden=true;
        outgoing.classList.remove('is-leaving');
        incoming.classList.remove('is-entering','from-right','from-left');
        incoming.removeEventListener('animationend',finish);
        cleanup=undefined;
      };
      cleanup=finish;
      incoming.addEventListener('animationend',finish,{once:true});
      transitionTimer=setTimeout(finish,1500);
    }
    status.textContent = slides[active].querySelector('.project-slide-title').textContent + ' · ' + (active+1) + ' / ' + slides.length;
  };
  if (slides.length > 1) {
    // Only the image area reveals desktop arrows; header and window exits retract them.
    const revealArrows = event => {
      if (event.pointerType === 'mouse') referenceHero.classList.add('has-mouse');
    };
    const hideArrows = () => referenceHero.classList.remove('has-mouse');
    referenceHero.addEventListener('pointerenter', revealArrows);
    referenceHero.addEventListener('pointermove', revealArrows, { passive:true });
    referenceHero.addEventListener('pointerleave', hideArrows);
    header.addEventListener('pointerenter', hideArrows);
    document.addEventListener('pointerout', event => { if (!event.relatedTarget) hideArrows(); });
    document.addEventListener('mouseleave', hideArrows);
    window.addEventListener('blur', hideArrows);
    previous.hidden = next.hidden = false;
    previous.addEventListener('click', () => show(active-1,-1));
    next.addEventListener('click', () => show(active+1,1));
    document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('.mobile-menu[open], .viewer[open], .project-dialog[open]')) return;
      if (referenceHero.getBoundingClientRect().bottom < 100 || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
      if (document.activeElement?.closest('header, .portfolio')) return;
      event.preventDefault();
      const direction=event.key === 'ArrowRight' ? 1 : -1; show(active+direction,direction);
    });
    referenceHero.addEventListener('pointerdown', (event) => {
      start = event.pointerType === 'touch' && event.isPrimary ? [event.clientX,event.clientY] : undefined;
    });
    referenceHero.addEventListener('pointercancel', () => {start=undefined;});
    referenceHero.addEventListener('pointerup', (event) => {
      if (!start) return;
      const dx=event.clientX-start[0], dy=event.clientY-start[1];
      start=undefined;
      if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.3) { swipeTime=Date.now(); show(active-Math.sign(dx),-Math.sign(dx)); }
    });
    referenceHero.addEventListener('click',(event)=>{if(Date.now()-swipeTime<350){event.preventDefault();event.stopPropagation();}},true);
  }
  show(0);
}
const portfolio = document.querySelector('.portfolio');
if (portfolio) {
  const cards = [...portfolio.querySelectorAll('[data-category]')];
  const filters = [...portfolio.querySelectorAll('[data-filter]')];
  const status = portfolio.querySelector('[data-filter-status]');
  const renderFilter = () => {
    const hash=location.hash.slice(1);
    const subcategories = {
      apartments: ['residential','Квартиры'], houses: ['residential','Дома'],
      cafes: ['commercial','Кафе и рестораны'], shops: ['commercial','Магазины'],
      hotels: ['commercial','Отели'], spa: ['commercial','СПА']
    };
    if (!['projects','commercial','residential','top','', ...Object.keys(subcategories)].includes(hash)) return;
    const sub = subcategories[hash];
    const active = sub ? hash : ['commercial','residential'].includes(hash) ? hash : 'all';
    const parent = sub ? sub[0] : active;
    if (active === 'all') delete portfolio.dataset.activeFilter; else portfolio.dataset.activeFilter = active;
    portfolio.querySelector('#portfolio-title').textContent = sub ? sub[1] : 'Проекты';
    cards.forEach(card => {
      card.hidden = active !== 'all' && (sub
        ? !card.dataset.subcategory.split(' ').includes(active)
        : card.dataset.category !== active);
    });
    filters.forEach(link => { if(link.dataset.filter===parent)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current'); });
    header.querySelectorAll('.nav-subcategories a').forEach(link => {
      if (sub && link.hash === '#' + active) link.setAttribute('aria-current','true'); else link.removeAttribute('aria-current');
    });
    status.textContent = 'Проектов: ' + cards.filter(card=>!card.hidden).length;
  };
  window.addEventListener('hashchange',renderFilter);
  renderFilter();
}

/* Open a featured project in an immersive gallery without losing the home page. */
const projectDialog = document.querySelector('.project-dialog');
if (projectDialog) {
  const picture=projectDialog.querySelector('.modal-photo img');
  const counter=projectDialog.querySelector('.modal-count');
  const prev=projectDialog.querySelector('.modal-previous');
  const next=projectDialog.querySelector('.modal-next');
  const close=projectDialog.querySelector('.modal-close');
  let group=[], frame=0, opener=null, gesture, projectTitle='', modalSwipeTime=0;
  let request=0;
  const format=n=>String(n).padStart(2,'0');
  function select(index, immediately=false) {
    if(!group.length)return;
    const target=(index+group.length)%group.length;
    const seq=++request;
    frame=target;
    counter.textContent=format(frame+1)+' / '+format(group.length);
    function render() {
      if(seq!==request)return;
      picture.src=group[target].href;
      picture.alt=projectTitle+' · '+(target+1);
      picture.style.opacity='1';
      if(!immediately&&!reducedMotion.matches)picture.animate([{opacity:.65},{opacity:1}],{duration:280,easing:'ease-out'});
      for(const i of [target+1,target-1]) {const preload=new Image();preload.src=group[(i+group.length)%group.length].href;}
    }
    if(immediately){render();return;}
    const preload=new Image();
    preload.onload=render;preload.onerror=render;preload.src=group[target].href;
    if(preload.complete)render();
  }
  for(const slide of document.querySelectorAll('.project-slide')){
    slide.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||event.button!==0||!projectDialog.showModal)return;
      const slug=slide.getAttribute('href').replace('.html','');
      const template=document.getElementById('hero-gallery-'+slug);
      if(!template)return;
      event.preventDefault();
      group=[...template.content.querySelectorAll('a')];
      if(!group.length)return;
      opener=slide;
      projectTitle=slide.querySelector('.project-slide-title').textContent;
      projectDialog.setAttribute('aria-label', 'Фотографии проекта: '+projectTitle);
      modalSwipeTime=0;
      select(0,true);
      projectDialog.showModal();
    });
  }
  prev.addEventListener('click',()=>select(frame-1));
  next.addEventListener('click',()=>select(frame+1));
  close.addEventListener('click',()=>projectDialog.close());
  projectDialog.addEventListener('click',e=>{if(Date.now()-modalSwipeTime>350 && (e.target===projectDialog||e.target.matches('.project-dialog-stage,.modal-photo')))projectDialog.close();});
  projectDialog.addEventListener('close',()=>{request++;picture.removeAttribute('src');opener?.focus({preventScroll:true});});
  projectDialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(frame+(e.key==='ArrowRight'?1:-1));}});
  const stage=projectDialog.querySelector('.project-dialog-stage');
  stage.addEventListener('pointerdown',e=>{gesture=e.pointerType==='touch'&&e.isPrimary&&!e.target.closest('button')?[e.clientX,e.clientY]:undefined;});
  stage.addEventListener('pointercancel',()=>{gesture=undefined;});
  stage.addEventListener('pointerup',e=>{if(!gesture)return;const x=e.clientX-gesture[0],y=e.clientY-gesture[1];gesture=undefined;if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.25){modalSwipeTime=Date.now();select(frame-Math.sign(x));}});
}


/* Lenis: native page scroll with a gentle easing of wheel input.
   The official MIT distribution is bundled locally, not fetched at runtime.
   Preserve native touch, anchors, reduced motion and scroll inside galleries. */
if (typeof window.Lenis === 'function' && !reducedMotion.matches) {
  const smoothScroll = new window.Lenis({
    autoRaf: true,
    lerp: 0.085,
    smoothWheel: true,
    wheelMultiplier: 1,
    syncTouch: false,
    respectReducedMotion: true,
    anchors: false,
    stopInertiaOnNavigate: true,
    allowNestedScroll: true,
    prevent: element => element.matches('.viewer, .project-dialog, .mobile-menu nav, .track')
  });
  const dialogs = [...document.querySelectorAll('dialog')];
  const syncDialogScroll = () => {
    if (dialogs.some(dialog => dialog.open)) smoothScroll.stop();
    else if (smoothScroll.isStopped) smoothScroll.start();
  };
  const observer = new MutationObserver(syncDialogScroll);
  dialogs.forEach(dialog => observer.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
  syncDialogScroll();
  // Cancel wheel inertia when following a same-page native anchor; leave its hash intact.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const href = new URL(link.href, location.href);
    if (href.origin === location.origin && href.pathname === location.pathname &&
        href.search === location.search && href.hash && smoothScroll.isScrolling === 'smooth') {
      smoothScroll.scrollTo(window.scrollY, { immediate: true, force: true });
    }
  });
}
