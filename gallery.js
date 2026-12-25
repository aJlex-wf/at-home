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
  const slides = [...referenceHero.querySelectorAll('[data-project-slide]')];
  const previous = referenceHero.querySelector('.hero-back');
  const next = referenceHero.querySelector('.hero-forward');
  const status = referenceHero.querySelector('[data-hero-status]');
  let active = 0;
  let start;
  let swipeTime = 0;
  // Sample only the pixels beneath each chevron. No badge, blur or dark spot.
  function syncArrowContrast() {
    const currentSlide=slides[active];
    const img=currentSlide.querySelector('img');
    if (!img.complete || !img.naturalWidth) {
      img.addEventListener('load',syncArrowContrast,{once:true});
      return;
    }
    const rect=img.getBoundingClientRect();
    const scale=Math.max(rect.width/img.naturalWidth,rect.height/img.naturalHeight);
    const ox=(rect.width-img.naturalWidth*scale)/2;
    const oy=(rect.height-img.naturalHeight*scale)/2;
    const canvas=document.createElement('canvas');
    canvas.width=12; canvas.height=14;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const luminance=(r,g,b) => [r,g,b].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
    for(const button of [previous,next]){
      if(button.hidden)continue;
      try{
        // Sample along the actual chevron, not the surrounding rectangle.
        const path=button.querySelector('path');
        const matrix=path.getScreenCTM();
        const length=path.getTotalLength();
        ctx.clearRect(0,0,12,14);
        for(let i=0;i<12;i++){
          const point=path.getPointAtLength(length*i/11).matrixTransform(matrix);
          const sx=(point.x-rect.left-ox)/scale;
          const sy=(point.y-rect.top-oy)/scale;
          const radius=1.5/scale;
          ctx.drawImage(img,Math.max(0,sx-radius),Math.max(0,sy-radius),radius*2,radius*2,i,0,1,1);
        }
        const pixels=ctx.getImageData(0,0,12,1).data;
        const vals=[];
        const shade=getComputedStyle(currentSlide,'::after').backgroundColor.match(/[\d.]+/g)?.map(Number)||[30,25,20,0];
        const alpha=shade[3]??1;
        for(let i=0;i<pixels.length;i+=4) vals.push(luminance(pixels[i]*(1-alpha)+shade[0]*alpha,pixels[i+1]*(1-alpha)+shade[1]*alpha,pixels[i+2]*(1-alpha)+shade[2]*alpha));
        vals.sort((a,b)=>a-b);
        const median=(vals[5]+vals[6])/2;
        // A chevron crossing a sharp light-dark boundary is best inverted locally.
        if(vals[10]-vals[1]>.55){button.classList.remove('sampled-contrast');continue;}
        button.style.setProperty('--adaptive-arrow',median>.20?'#24221e':'#fffdf6');
        button.classList.add('sampled-contrast');
      }catch{button.classList.remove('sampled-contrast');}
    }
  }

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
      previous.classList.remove('sampled-contrast'); next.classList.remove('sampled-contrast');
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
    if(!direction || reducedMotion.matches) syncArrowContrast();
    status.textContent = slides[active].querySelector('.project-slide-title').textContent + ' · ' + (active+1) + ' / ' + slides.length;
  };
  if (slides.length > 1) {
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
      start = event.pointerType === 'touch' && event.isPrimary && !event.target.closest('button') ? [event.clientX,event.clientY] : undefined;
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
    if (!['projects','commercial','residential','top',''].includes(hash)) return;
    const active = ['commercial','residential'].includes(hash) ? hash : 'all';
    if (active === 'all') delete portfolio.dataset.activeFilter; else portfolio.dataset.activeFilter = active;
    cards.forEach(card => { card.hidden = active !== 'all' && card.dataset.category !== active; });
    filters.forEach(link => { if(link.dataset.filter===active)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current'); });
    status.textContent = 'Проектов: ' + cards.filter(card=>!card.hidden).length;
  };
  window.addEventListener('hashchange',renderFilter);
  renderFilter();
}

/* Open a featured project in an immersive gallery without losing the home page. */
const projectDialog = document.querySelector('.project-dialog');
if (projectDialog) {
  const panel=projectDialog.querySelector('.project-dialog-inner');
  const picture=projectDialog.querySelector('.modal-photo img');
  const title=projectDialog.querySelector('#modal-project-title');
  const counter=projectDialog.querySelector('.modal-count');
  const pagination=projectDialog.querySelector('.modal-pagination');
  const prev=projectDialog.querySelector('.modal-previous');
  const next=projectDialog.querySelector('.modal-next');
  const close=projectDialog.querySelector('.modal-close');
  let group=[], frame=0, opener=null, gesture;
  let request=0;
  const format=n=>String(n).padStart(2,'0');
  function select(index, immediately=false) {
    if(!group.length)return;
    const target=(index+group.length)%group.length;
    const seq=++request;
    frame=target;
    counter.textContent=format(frame+1)+' / '+format(group.length);
    pagination.querySelectorAll('button').forEach((el,i)=>{if(i===frame)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current');});
    function render() {
      if(seq!==request)return;
      picture.src=group[target].href;
      picture.alt=title.textContent+' · '+(target+1);
      picture.style.opacity='1';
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
      title.textContent=slide.querySelector('.project-slide-title').textContent;
      pagination.replaceChildren();
      group.forEach((_,i)=>{const dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-label','Фотография '+(i+1));dot.addEventListener('click',()=>select(i));pagination.append(dot);});
      select(0,true);
      projectDialog.showModal();
    });
  }
  prev.addEventListener('click',()=>select(frame-1));
  next.addEventListener('click',()=>select(frame+1));
  close.addEventListener('click',()=>projectDialog.close());
  projectDialog.addEventListener('click',e=>{if(e.target===projectDialog)projectDialog.close();});
  projectDialog.addEventListener('close',()=>{request++;picture.removeAttribute('src');opener?.focus({preventScroll:true});});
  projectDialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(frame+(e.key==='ArrowRight'?1:-1));}});
  const stage=projectDialog.querySelector('.project-dialog-stage');
  stage.addEventListener('pointerdown',e=>{gesture=e.pointerType==='touch'&&e.isPrimary&&!e.target.closest('button')?[e.clientX,e.clientY]:undefined;});
  stage.addEventListener('pointercancel',()=>{gesture=undefined;});
  stage.addEventListener('pointerup',e=>{if(!gesture)return;const x=e.clientX-gesture[0],y=e.clientY-gesture[1];gesture=undefined;if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.25)select(frame-Math.sign(x));});
}
