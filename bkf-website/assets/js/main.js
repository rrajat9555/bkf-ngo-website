
const toggle = document.querySelector('.nav-toggle');
const menu = document.querySelector('.nav-menu');
if (toggle && menu) {
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
}

document.getElementById('year')?.append(new Date().getFullYear());

const revealItems = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.13 });
revealItems.forEach(item => revealObserver.observe(item));

const counters = document.querySelectorAll('[data-count]');
const countObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = Number(el.dataset.count || 0);
    const suffix = target >= 100 ? '+' : '';
    let current = 0;
    const step = Math.max(1, Math.floor(target / 55));
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        el.textContent = target + suffix;
        clearInterval(timer);
      } else {
        el.textContent = current + suffix;
      }
    }, 22);
    countObserver.unobserve(el);
  });
}, { threshold: 0.4 });
counters.forEach(counter => countObserver.observe(counter));

const modal = document.querySelector('.image-modal');
if (modal) {
  const modalImg = modal.querySelector('img');
  document.querySelectorAll('.gallery-item img, .masonry.small img').forEach(img => {
    img.addEventListener('click', () => {
      modalImg.src = img.src;
      modalImg.alt = img.alt;
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    });
  });
  modal.querySelector('.modal-close')?.addEventListener('click', () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  });
  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  });
}


// Member page tabs
const tabButtons = document.querySelectorAll('[data-tab]');
tabButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const panel = button.closest('.tabs-panel');
    if (!panel) return;
    panel.querySelectorAll('.tab-btn').forEach((btn) => btn.classList.remove('active'));
    panel.querySelectorAll('.tab-content').forEach((content) => content.classList.remove('active'));
    button.classList.add('active');
    const target = panel.querySelector(`#${button.dataset.tab}`);
    if (target) target.classList.add('active');
  });
});

document.addEventListener('DOMContentLoaded',()=>{document.querySelectorAll('.current-year').forEach(e=>e.textContent=new Date().getFullYear());document.querySelectorAll('.nav-toggle').forEach(btn=>{const menu=btn.parentElement.querySelector('.nav-menu');if(menu)btn.addEventListener('click',()=>{menu.classList.toggle('open');btn.setAttribute('aria-expanded',menu.classList.contains('open'))})})});
