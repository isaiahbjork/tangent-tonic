import '../styles/main.css';
import Lenis from 'lenis';
import { initCart } from './cart.js';
import { initExit } from './exit.js';
import { initMystery } from './mystery.js';
import { getFlavour, setFlavour, reduced } from './palette.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// palette: head script already painted the stored flavour; sync the module state + listeners
setFlavour(getFlavour().handle, { animate: false });

initCart();
initExit({ page: document.body.dataset.page || (location.pathname.includes('product') ? 'product' : '') });
initMystery();

// mobile menu
const menuBtn = $('[data-menu]');
menuBtn?.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') !== 'true';
  menuBtn.setAttribute('aria-expanded', open);
  document.documentElement.classList.toggle('menu-open', open);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.documentElement.classList.contains('menu-open')) { menuBtn.click(); menuBtn.focus(); }
});

// current page in nav
// (GitHub Pages serves /shop as well as /shop.html, so compare without the extension)
const bare = (u) => u.split('/').pop().split('.html')[0];
const here = bare(location.pathname) || 'index';
$$('.main-nav a').forEach((a) => { if (bare(a.getAttribute('href')) === here) a.setAttribute('aria-current', 'page'); });

// header shadow once scrolled
const header = $('[data-header]');
const onScroll = () => header?.classList.toggle('is-stuck', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// smooth scroll (desktop pointers only, never under reduced motion)
export let lenis = null;
if (!reduced() && matchMedia('(pointer: fine)').matches && !/[?&]capture/.test(location.search)) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  window.__lenis = lenis;
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

// reveal on scroll
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('[data-reveal]').forEach((el) => io.observe(el));

// footer wordmark: letters squash/stretch on the variable width axis near the pointer
const word = $('[data-squash]');
if (word && matchMedia('(pointer: fine)').matches && !reduced()) {
  const letters = $$('span', word);
  let raf = 0, px = -1e4;
  const paint = () => {
    raf = 0;
    letters.forEach((l) => {
      const r = l.getBoundingClientRect();
      const d = Math.abs(px - (r.left + r.width / 2));
      const k = Math.max(0, 1 - d / 320);
      l.style.setProperty('--w', (100 - 25 * k).toFixed(1));
      l.style.setProperty('--s', (1 + 0.22 * k).toFixed(3));
    });
  };
  word.addEventListener('pointermove', (e) => { px = e.clientX; if (!raf) raf = requestAnimationFrame(paint); });
  word.addEventListener('pointerleave', () => { px = -1e4; if (!raf) raf = requestAnimationFrame(paint); });
}

// newsletter (static storefront: validate + confirm locally, nothing is sent)
$$('[data-news]').forEach((form) => form.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = form.querySelector('input'), msg = form.querySelector('.news-msg');
  if (!input.checkValidity()) { input.setAttribute('aria-invalid', 'true'); msg.textContent = 'Enter an email address like name@example.com.'; input.focus(); return; }
  input.removeAttribute('aria-invalid');
  msg.textContent = 'You’re on the list. First email lands the first Tuesday of the month.';
  form.reset();
}));
