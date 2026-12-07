const showcase = document.querySelector('.showcase');

if (showcase) {
  const stage = showcase.querySelector('.stage');
  const slides = [...showcase.querySelectorAll('.slide')];
  const label = showcase.querySelector('.slide-info .label');
  const title = showcase.querySelector('.slide-info a');
  const note = showcase.querySelector('.slide-note');
  const picker = showcase.querySelector('.slide-picker');
  const pickers = slides.map((slide, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Кадр ' + (index + 1) + ': ' + slide.querySelector('img').alt);
    button.setAttribute('aria-current', String(index === 0));
    button.addEventListener('click', () => move(index - requested));
    picker.append(button);
    return button;
  });
  const count = showcase.querySelector('.slide-count span');
  const progress = showcase.querySelector('.progress span');
  const controls = showcase.querySelector('.slide-controls');
  const [previous, next] = controls.querySelectorAll('button');
  let current = 0;
  let requested = 0;
  let touchStart;

  function load(index) {
    const image = slides[index]?.querySelector('img');
    if (image?.dataset.src) {
      image.src = image.dataset.src;
      delete image.dataset.src;
    }
    return image;
  }

  function updateControls() {
    previous.setAttribute('aria-disabled', String(requested === 0));
    next.setAttribute('aria-disabled', String(requested === slides.length - 1));
  }

  async function move(direction) {
    const target = requested + direction;
    if (!direction || target < 0 || target >= slides.length) return;
    requested = target;
    updateControls();

    const image = load(target);
    try {
      await image.decode();
    } catch {
      if (target === requested) {
        requested = current;
        updateControls();
      }
      return;
    }
    if (target !== requested) return;
    const slide = slides[target];
    slides[current].classList.remove('is-active');
    slides[current].setAttribute('aria-hidden', 'true');
    slide.classList.add('is-active');
    slide.setAttribute('aria-hidden', 'false');
    current = target;

    label.textContent = slide.dataset.category;
    note.textContent = slide.dataset.note;
    pickers.forEach((button, index) => {
      button.setAttribute('aria-current', String(index === current));
    });
    title.firstChild.textContent = slide.dataset.title + ' ';
    title.href = slide.dataset.project;
    count.textContent = String(current + 1).padStart(2, '0');
    progress.style.width = ((current + 1) / slides.length * 100) + '%';

    load(current - 1);
    load(current + 1);
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  controls.hidden = picker.hidden = slides.length < 2;
  progress.style.width = (100 / slides.length) + '%';
  updateControls();
  addEventListener('load', () => load(1), { once: true });

  stage.addEventListener('pointerdown', (event) => {
    touchStart = event.pointerType === 'touch' && event.isPrimary
      ? [event.clientX, event.clientY]
      : undefined;
  });
  stage.addEventListener('pointercancel', () => { touchStart = undefined; });
  stage.addEventListener('pointerup', (event) => {
    if (!touchStart) return;
    const horizontal = event.clientX - touchStart[0];
    const vertical = event.clientY - touchStart[1];
    touchStart = undefined;
    if (Math.abs(horizontal) > 40 && Math.abs(horizontal) > Math.abs(vertical) * 1.4) {
      move(-Math.sign(horizontal));
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
        || document.querySelector('.mobile-menu[open]')
        || showcase.getBoundingClientRect().top < -12) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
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
menu.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
menu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => { menu.open = false; });
});

const viewer = document.querySelector('.viewer');

if (viewer) {
  const photos = [...document.querySelectorAll('.photo')];
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('figcaption');
  let current = 0;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    image.src = photo.href;
    image.alt = photo.querySelector('img').alt;
    caption.textContent = image.alt + ' · ' + (current + 1) + ' / ' + photos.length;
  }

  photos.forEach((photo, index) => {
    photo.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return;
      event.preventDefault();
      showPhoto(index);
      viewer.showModal();
    });
  });
  viewer.querySelector('.dismiss').addEventListener('click', () => viewer.close());
  viewer.querySelector('.previous').addEventListener('click', () => showPhoto(current - 1));
  viewer.querySelector('.next').addEventListener('click', () => showPhoto(current + 1));
  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
}
