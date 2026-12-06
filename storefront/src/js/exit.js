// Exit intent, desktop only, once per session, on product pages or with something in the cart:
// a cheaper way in (the 4-can sampler) or 10% off a first order for an email. Native <dialog>
// (real focus handling, Esc closes). Never on touch devices, never on scroll-up.
import { addToCart, claimOffer, cartCount } from './cart.js';
import { lineFor } from '../data/catalog.js';

const desktop = () => matchMedia('(pointer: fine) and (min-width: 1024px)').matches;
const seen = () => { try { return sessionStorage.getItem('tt-exit') === '1'; } catch (e) { return true; } };

export function initExit({ page }) {
  if (!desktop() || seen() || /[?&]capture/.test(location.search)) return;
  const armedAt = Date.now() + 6000; // give people a moment first
  const onOut = (e) => {
    if (e.relatedTarget || e.clientY > 8 || Date.now() < armedAt) return;
    if (page !== 'product' && !cartCount()) return;
    document.removeEventListener('mouseout', onOut);
    open();
  };
  document.addEventListener('mouseout', onOut);
}

export function open() {
  try { sessionStorage.setItem('tt-exit', '1'); } catch (e) { /* ignore */ }
  const d = document.createElement('dialog');
  d.className = 'exit';
  d.setAttribute('aria-labelledby', 'exit-title');
  d.innerHTML = `
    <button type="button" class="icon-btn exit-x" data-exit-close><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg><span class="sr-only">Close</span></button>
    <p class="eyebrow">Before you go</p>
    <h2 id="exit-title">Two easy ways in.</h2>
    <div class="exit-grid">
      <section class="exit-card">
        <h3>The 4-can sampler</h3>
        <p>One can of each flavour for $14. Find your favourite before you commit to a case.</p>
        <button type="button" class="btn btn-primary" data-exit-sampler>Add the sampler, $14</button>
      </section>
      <section class="exit-card">
        <h3>10% off your first order</h3>
        <p>We’ll send the code and the occasional new flavour. No daily emails.</p>
        <form class="exit-form" data-exit-form novalidate>
          <label for="exit-email">Email</label>
          <div class="exit-field"><input id="exit-email" type="email" name="email" autocomplete="email" required aria-describedby="exit-msg"><button type="submit" class="btn btn-primary">Get 10% off</button></div>
          <p id="exit-msg" class="exit-msg" aria-live="polite"></p>
        </form>
      </section>
    </div>
    <p class="exit-fine">No thanks closes this; we won’t ask again this visit.</p>`;
  document.body.appendChild(d);
  d.showModal();
  const close = () => { d.close(); d.remove(); };
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-exit-close]')) close();
    if (e.target.closest('[data-exit-sampler]')) { close(); addToCart(lineFor('sampler'), { suggest: false }); }
  });
  d.querySelector('[data-exit-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const i = d.querySelector('#exit-email'), m = d.querySelector('#exit-msg');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value.trim())) { i.setAttribute('aria-invalid', 'true'); m.textContent = 'That email doesn’t look right. Check for a typo?'; i.focus(); return; }
    i.removeAttribute('aria-invalid');
    const o = claimOffer();
    m.innerHTML = `Done. Code <strong>${o.code}</strong> is held for you for 15 minutes and is already applied in your cart.`;
  });
}
