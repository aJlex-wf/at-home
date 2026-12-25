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
  const show = (i) => {
    active = (i + slides.length) % slides.length;
    slides.forEach((s,j) => { s.hidden = j !== active; });
    status.textContent = slides[active].querySelector('.project-slide-title').textContent + ' · ' + (active+1) + ' / ' + slides.length;
  };
  if (slides.length > 1) {
    previous.hidden = next.hidden = false;
    previous.addEventListener('click', () => show(active-1));
    next.addEventListener('click', () => show(active+1));
    document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('.mobile-menu[open], .viewer[open]')) return;
      if (referenceHero.getBoundingClientRect().bottom < 100 || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
      if (document.activeElement?.closest('header, .portfolio')) return;
      event.preventDefault();
      show(active + (event.key === 'ArrowRight' ? 1 : -1));
    });
    referenceHero.addEventListener('pointerdown', (event) => {
      start = event.pointerType === 'touch' && event.isPrimary && !event.target.closest('button') ? [event.clientX,event.clientY] : undefined;
    });
    referenceHero.addEventListener('pointercancel', () => {start=undefined;});
    referenceHero.addEventListener('pointerup', (event) => {
      if (!start) return;
      const dx=event.clientX-start[0], dy=event.clientY-start[1];
      start=undefined;
      if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.3) { swipeTime=Date.now(); show(active-Math.sign(dx)); }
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
