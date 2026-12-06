import { $, $$ } from './main.js';
import { getFlavour, setFlavour, bindFlavourSwitch, reduced } from './palette.js';
import { fizz } from './fizz.js';
import { wall, crate, notes, ugc, ingredientList } from './components.js';
import { storyUI } from './story-ui.js';

const hero = $('[data-hero]');
const poster = $('[data-poster]');
const heroCanvas = $('[data-hero-canvas]');
const posterFor = (f, kind = 'can') => `./posters/${kind}-${f.handle}.webp`;

/* ---------- hero: poster first, 3D on the first sign of a person ---------- */
let heroCan = null, heroLoading = null;
function loadHero3D() {
  if (heroLoading || reduced()) return heroLoading;
  heroLoading = import('../three/hero.js').then(({ mountHeroCan }) => mountHeroCan(heroCanvas, getFlavour(), {
    onReady: () => requestAnimationFrame(() => hero.classList.add('is-3d')),
  })).then((api) => { heroCan = api; return api; }).catch((e) => { console.warn('3D unavailable, keeping poster', e); });
  return heroLoading;
}

const setPoster = (f) => { const big = posterFor(f); poster.srcset = `${big.replace('.webp', '-480.webp')} 480w, ${big.replace('.webp', '-640.webp')} 640w, ${big} 900w`; poster.src = big.replace('.webp', '-640.webp'); };
// the HTML already points at the default flavour; only swap (and re-request) when a stored flavour differs
if (!poster.currentSrc.includes(getFlavour().handle) && !poster.src.includes(getFlavour().handle)) setPoster(getFlavour());
if (!reduced()) {
  // poster is the first paint; the WebGL can boots on the first sign of a person (mouse, touch, scroll, key)
  ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'wheel', 'keydown'].forEach((ev) => addEventListener(ev, loadHero3D, { once: true, passive: true }));
} else {
  // reduced motion: static poster, with an explicit opt-in to 3D
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn btn-ghost view3d'; b.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-cube"/></svg> View in 3D';
  b.addEventListener('click', () => { b.remove(); import('../three/hero.js').then(({ mountHeroCan }) => mountHeroCan(heroCanvas, getFlavour(), { spin: false, onReady: () => hero.classList.add('is-3d') }).then((api) => { heroCan = api; })); });
  $('.chips-wrap').after(b);
}

bindFlavourSwitch($('[data-flavour-switch]'), (handle, btn) => {
  setFlavour(handle, { source: btn });
  fizz(btn);
});
document.addEventListener('flavourchange', ({ detail: { flavour, dir } }) => {
  if (heroCan) heroCan.setFlavour(flavour, dir);
  else {
    setPoster(flavour);
    if (!reduced()) poster.animate([{ transform: 'rotateY(80deg) scale(.95)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
    loadHero3D();
  }
  poster.alt = `A can of Tangent Tonic ${flavour.name}`;
  storyFlavour(flavour);
});

/* ---------- what's in the can: the page-wide pour ---------- */
// the hero can leans on the tangent line by --tilt (CSS); the pour starts from the same lean
const heroTilt = () => (parseFloat(getComputedStyle(hero).getPropertyValue('--tilt')) || 0) * Math.PI / 180;
const storySec = $('[data-story]');
const pin = $('[data-story-pin]');
const list = $('[data-ing-list]');
const storyPoster = $('[data-story-poster]');
const pourCanvas = $('[data-pour]');
const ui = storyUI(storySec);
let story = null;
ingredientList(list, getFlavour(), { expanded: reduced() });
storyPoster.src = posterFor(getFlavour(), 'pour');

function storyFlavour(f) {
  ingredientList(list, f, { expanded: reduced() || !story });
  ui.reset();
  storyPoster.src = posterFor(f, 'pour');
  story?.setFlavour(f);
}

if (!reduced()) {
  // the pour layer loads on the first scroll (it takes the hero can over from there)
  let started = false;
  const load = () => {
    if (started) return; started = true;
    import('../three/pour.js').then(({ mountPour }) => mountPour(pourCanvas, getFlavour(), {
      hero: $('[data-hero-can]'),
      heroTilt: heroTilt(),
      heroApi: () => heroCan,
      lander: $('[data-lander]'),
      catcher: $('[data-catcher]'),
      pin,
      onCatch: ui.setBeat,
      onProgress: ui.progress,
      onLand: (on) => storySec.classList.toggle('is-landed', on),
    })).then((api) => {
      story = api;
      storySec.classList.add('is-live');
      ingredientList(list, getFlavour());
    }).catch((e) => { console.warn('3D unavailable, keeping the poster', e); document.documentElement.classList.add('no-pour'); });
  };
  addEventListener('scroll', load, { once: true, passive: true });
}

/* ---------- the rest ---------- */
wall($('[data-wall]'));
crate($('[data-box]'));
notes($('[data-notes]'));
ugc($('[data-ugc]'));
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('[data-notes] [data-reveal], [data-ugc] [data-reveal], [data-wall] [data-reveal]').forEach((el) => io.observe(el));

/* ---------- sticky CTA once the hero CTA scrolls away (hidden during the pour and at the footer) ---------- */
const stickyHome = $('[data-sticky-home]');
const heroCta = $('.hero-ctas .btn-primary');
let pastHero = false, atFooter = false, inPour = false;
const syncSticky = () => {
  const on = pastHero && !atFooter && !inPour;
  stickyHome.classList.toggle('is-on', on);
  stickyHome.setAttribute('aria-hidden', !on);
  $('[data-sticky-link]').tabIndex = on ? 0 : -1;
};
new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting && e.boundingClientRect.top < 0; syncSticky(); }).observe(heroCta);
new IntersectionObserver(([e]) => { atFooter = e.isIntersecting; syncSticky(); }).observe($('.site-footer'));
new IntersectionObserver(([e]) => { inPour = e.isIntersecting; syncSticky(); }, { rootMargin: '0px 0px -40% 0px' }).observe(pin);
