const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* Warm, lightweight placeholders: only pending, visible photographs shimmer.
   Loaded photos appear immediately and keep their original intrinsic dimensions. */
const skeletonObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle('is-skeleton-visible', entry.isIntersecting);
}) : null;
function updatePhotoSkeleton(img) {
  const frame=img.parentElement;
  const pending=Boolean(img.getAttribute('src')) && !img.complete;
  frame.classList.toggle('is-photo-loading',pending);
  if(pending){
    if(skeletonObserver)skeletonObserver.observe(frame);
    else frame.classList.add('is-skeleton-visible');
  }else{
    skeletonObserver?.unobserve(frame);
    frame.classList.remove('is-skeleton-visible');
  }
}
function watchPhotoSkeleton(img) {
  img.addEventListener('load',()=>updatePhotoSkeleton(img));
  img.addEventListener('error',()=>updatePhotoSkeleton(img));
  updatePhotoSkeleton(img);
}
document.querySelectorAll('.project-slide > img, .portfolio-image > img, .editorial-frames .photo > img, .carpet-image > img, .contact-photo > img').forEach(watchPhotoSkeleton);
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
// A tap beyond the open mobile navigation dismisses it without opening a photo underneath.
document.addEventListener('click', event => {
  if (!menu?.open || !window.matchMedia('(max-width:850px)').matches || header.contains(event.target)) return;
  event.preventDefault(); event.stopPropagation(); menu.open = false;
}, true);
window.matchMedia('(max-width:850px)').addEventListener('change', event => {
  if (!event.matches && menu?.open) menu.open = false;
});

/* Featured landscape projects: gentle automatic rotation with manual controls. */
const referenceHero = document.querySelector('.reference-hero');
if (referenceHero) {
  // Photo parallax: the image travels at 80% of page speed, while the
  // title, hit targets and next section retain their native document positions.
  let parallaxFrame=0;
  let previousOffset=-1;
  const contactPhoto=document.querySelector('.contact-studio .contact-photo');
  contactPhoto?.classList.add('has-scroll-parallax');
  let previousContactOffset=null;
  const updateContactParallax=()=>{
    if(!contactPhoto)return;
    const rect=contactPhoto.getBoundingClientRect();
    const viewport=window.innerHeight;
    const progress=Math.max(-1,Math.min(1,(viewport/2-rect.top-rect.height/2)/((viewport+rect.height)/2)));
    // The 13% image overscan covers a full +/-6% vertical shift, with no gaps.
    const offset=reducedMotion.matches?0:progress*rect.height*.06;
    if(offset!==previousContactOffset){
      contactPhoto.style.setProperty('--contact-parallax',offset.toFixed(2)+'px');
      previousContactOffset=offset;
    }
  };
  const updateHeroParallax = () => {
    parallaxFrame=0;
    updateContactParallax();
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

  const slides = [...referenceHero.querySelectorAll('[data-project-slide]')];
  const previous = referenceHero.querySelector('.hero-back');
  const next = referenceHero.querySelector('.hero-forward');
  const status = referenceHero.querySelector('[data-hero-status]');
  let active = 0;
  let start;
  let swipeTime = 0;
  let cleanup;
  let transitionTimer;
  let autoplayTimer;
  let heroVisible = true;
  const autoplayDelay = 4000;
  const canAutoplay = () => !reducedMotion.matches && !document.hidden &&
    heroVisible && !referenceHero.contains(document.activeElement) &&
    !document.querySelector('.mobile-menu[open], .viewer[open], .project-dialog[open]') &&
    !header.matches(':focus-within') && !referenceHero.querySelector('.hero-arrow:hover');
  const scheduleAutoplay = () => {
    clearTimeout(autoplayTimer);
    if (slides.length < 2) return;
    autoplayTimer = setTimeout(() => {
      if (canAutoplay()) show(active+1, 1, true);
      else scheduleAutoplay();
    }, autoplayDelay);
  };
  const show = (i, direction=0, automatic=false) => {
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
    status.setAttribute('aria-live', automatic ? 'off' : 'polite');
    status.textContent = slides[active].querySelector('img').alt + ' · ' + (active+1) + ' / ' + slides.length;
    scheduleAutoplay();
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
    const visibility = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting && entry.intersectionRatio >= .5;
      scheduleAutoplay();
    }, {threshold:[0,.5]});
    visibility.observe(referenceHero);
    document.addEventListener('visibilitychange', scheduleAutoplay);
    reducedMotion.addEventListener('change',scheduleAutoplay);
    referenceHero.addEventListener('focusin',scheduleAutoplay);
    referenceHero.addEventListener('focusout',scheduleAutoplay);
    menu?.addEventListener('toggle',scheduleAutoplay);
    document.querySelectorAll('.project-dialog, .viewer').forEach(dialog=>{
      dialog.addEventListener('close',scheduleAutoplay);
    });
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

/* Enlarge the selected photo within its dedicated project gallery. */
const projectDialog = document.querySelector('.project-dialog');
if (projectDialog) {
  const picture=projectDialog.querySelector('.modal-photo img');
  watchPhotoSkeleton(picture);
  picture.addEventListener('load',()=>{
    if(!projectDialog.classList.contains('is-closing')&&picture.naturalWidth&&picture.naturalHeight)
      projectDialog.style.setProperty('--gallery-aspect',String(picture.naturalWidth/picture.naturalHeight));
  });
  const counter=projectDialog.querySelector('.modal-count');
  const dots=projectDialog.querySelector('.modal-dots');
  const prev=projectDialog.querySelector('.modal-previous');
  const next=projectDialog.querySelector('.modal-next');
  const close=projectDialog.querySelector('.modal-close');
  let group=[], frame=0, opener=null, gesture, projectTitle='', modalSwipeTime=0;
  let request=0;
  let galleryGeneration=0, frameCache=new Map();
  let closeTimer=0;
  const closing=()=>projectDialog.classList.contains('is-closing');
  const format=n=>String(n).padStart(2,'0');
  // Show dots only on desktop, when the complete pagination fits one line. The modal
  // changes size with the photograph, so check both its width and the viewport.
  function updateDotsVisibility() {
    if(!dots||!projectDialog.open)return;
    const mobile=matchMedia('(max-width:850px), (pointer:coarse) and (hover:none)').matches;
    const limit=projectDialog.clientWidth-16;
    const step=parseFloat(getComputedStyle(dots).getPropertyValue('--dot-step'))||18;
    const hide=mobile||group.length<2||group.length*step>limit;
    if(hide&&dots.contains(document.activeElement))next.focus({preventScroll:true});
    dots.hidden=hide;
  }
  const gallerySizeObserver=new ResizeObserver(updateDotsVisibility);
  gallerySizeObserver.observe(projectDialog);
  window.addEventListener('resize',updateDotsVisibility,{passive:true});

  // Retain already downloaded images for the open gallery. A direct click can
  // promote a background request instead of issuing a second image request.
  function loadFrame(index, priority='low') {
    const photo=group[(index+group.length)%group.length];
    const url=new URL(photo.getAttribute('href'),document.baseURI).href;
    const cache=frameCache;
    let entry=cache.get(url);
    if(entry){
      if(priority==='high'&&!entry.ready)entry.image.fetchPriority='high';
      return entry;
    }
    const image=new Image();
    image.decoding='async';
    image.fetchPriority=priority;
    entry={image,ready:false,promise:null};
    cache.set(url,entry);
    entry.promise=new Promise(resolve=>{
      let settled=false;
      const finish=()=>{
        if(settled)return;
        settled=true;
        entry.ready=Boolean(image.naturalWidth);
        if(!entry.ready&&cache.get(url)===entry)cache.delete(url);
        resolve(entry.ready);
      };
      image.onload=finish;
      image.onerror=finish;
      image.src=url;
      if(image.complete)finish();
    });
    return entry;
  }

  // Warm only the selected project's remaining frames, with two background
  // workers. The generation guard stops scheduling when the gallery closes.
  function warmProject(generation) {
    if(navigator.connection?.saveData)return;
    const count=group.length;
    const queue=[];
    for(let distance=1;distance<count;distance++){
      const left=(count-distance)%count;
      const right=(frame+distance)%count;
      const back=(frame+left)%count;
      if(!queue.includes(right))queue.push(right);
      if(!queue.includes(back))queue.push(back);
    }
    let position=0;
    async function worker(){
      while(generation===galleryGeneration&&projectDialog.open&&position<queue.length){
        const index=queue[position++];
        await loadFrame(index,'low').promise;
      }
    }
    void worker();
    void worker();
  }

  function select(index, immediately=false) {
    if(!group.length||closing())return;
    const target=(index+group.length)%group.length;
    const seq=++request;
    frame=target;
    const entry=loadFrame(target,'high');
    function render() {
      if(seq!==request)return;
      counter.textContent=format(target+1)+' / '+format(group.length);
      if(dots){
        const focusWithin=dots.contains(document.activeElement);
        if(dots.children.length!==group.length){
          dots.replaceChildren(...group.map((_,i)=>{
            const dot=document.createElement('button');
            dot.type='button';
            dot.dataset.frame=String(i);
            dot.setAttribute('aria-label','Фотография '+(i+1)+' из '+group.length);
            return dot;
          }));
        }
        [...dots.children].forEach((dot,i)=>{
          const current=i===target;
          dot.classList.toggle('is-current',current);
          dot.tabIndex=current?0:-1;
          if(current)dot.setAttribute('aria-current','true');
          else dot.removeAttribute('aria-current');
        });
        if(focusWithin)dots.children[target].focus({preventScroll:true});
      }
      if(group[target].dataset.aspect)projectDialog.style.setProperty('--gallery-aspect',group[target].dataset.aspect);
      picture.src=group[target].href;
      updatePhotoSkeleton(picture);
      picture.alt=projectTitle+' · '+(target+1);
      picture.style.opacity='1';
      if(!immediately&&!reducedMotion.matches)picture.animate([{opacity:.85},{opacity:1}],{duration:150,easing:'ease-out'});
      for(const i of [target+1,target-1])loadFrame(i,'low');
    }
    if(immediately||entry.ready){render();return;}
    entry.promise.then(render);
  }
  const casePhotos = [...document.querySelectorAll('.editorial-frames .photo')];
  for (const link of casePhotos) {
    link.addEventListener('click', event => {
      if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||event.button!==0||!projectDialog.showModal)return;
      event.preventDefault();
      if(projectDialog.open)return;
      group=casePhotos;
      frameCache=new Map();
      const generation=++galleryGeneration;
      opener=link;
      projectTitle=(document.querySelector('.case h1')?.textContent || link.querySelector('img').alt).trim();
      projectDialog.setAttribute('aria-label', 'Фотографии проекта: '+projectTitle);
      modalSwipeTime=0;
      select(group.indexOf(link),true);
      projectDialog.showModal();
      updateDotsVisibility();
      requestAnimationFrame(()=>warmProject(generation));
    });
  }
  dots?.addEventListener('click',event=>{
    const dot=event.target.closest('button[data-frame]');
    if(dot && Number(dot.dataset.frame)!==frame)select(Number(dot.dataset.frame));
  });
  prev.addEventListener('click',()=>select(frame-1));
  next.addEventListener('click',()=>select(frame+1));
  // Keep the native dialog in the top layer and the page locked throughout the exit.
  // Stop pending frame swaps immediately, but retain the picture until the fade ends.
  function finishClose() {
    clearTimeout(closeTimer);
    closeTimer=0;
    if(projectDialog.open)projectDialog.close();
  }
  function requestClose() {
    if(!projectDialog.open||closing())return;
    if(reducedMotion.matches){finishClose();return;}
    request++;
    galleryGeneration++;
    gesture=undefined;
    projectDialog.classList.add('is-closing');
    // Allow slower frames to complete the CSS animation; this is only a safety net.
    closeTimer=setTimeout(finishClose,800);
  }
  projectDialog.addEventListener('animationend',e=>{
    if(closing()&&e.target===projectDialog&&e.animationName==='gallery-dialog-out')finishClose();
  });
  close.addEventListener('click',requestClose);
  projectDialog.addEventListener('cancel',e=>{e.preventDefault();requestClose();});
  projectDialog.addEventListener('click',e=>{if(Date.now()-modalSwipeTime>350 && (e.target===projectDialog||e.target.matches('.project-dialog-stage,.modal-photo')))requestClose();});
  projectDialog.addEventListener('close',()=>{
    clearTimeout(closeTimer);
    closeTimer=0;
    projectDialog.classList.remove('is-closing');
    request++;
    galleryGeneration++;
    frameCache.clear();
    picture.removeAttribute('src');
    updatePhotoSkeleton(picture);
    opener?.focus({preventScroll:true});
  });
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
