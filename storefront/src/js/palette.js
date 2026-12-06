import { gsap } from 'gsap';
import { FLAVOURS, byHandle } from '../data/flavours.js';

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function varsFor(f) {
  const t = f.tokens;
  return {
    '--surface': t.surface, '--on-surface': t.onSurface, '--display': t.display, '--tint': t.tint,
    '--btn': t.btn, '--on-btn': t.onBtn, '--ring': t.ring,
    '--art-deep': f.deep, '--art-pop': f.pop, '--art-base': f.base, '--art-fruit': t.fruit, '--art-fruit2': t.fruit2,
  };
}

let current = byHandle(localStorage.getItem('tt-flavour') || FLAVOURS[0].handle);
export const getFlavour = () => current;

export function setFlavour(handle, { animate = true, persist = true, source } = {}) {
  const f = byHandle(handle);
  const prev = current;
  current = f;
  if (persist) try { localStorage.setItem('tt-flavour', f.handle); } catch (e) { /* private mode */ }
  const root = document.documentElement;
  const vars = varsFor(f);
  root.dataset.flavour = f.handle;
  if (animate && !reduced()) gsap.to(root, { ...vars, duration: 0.75, ease: 'power2.inOut', overwrite: true });
  else { gsap.killTweensOf(root); Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v)); }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', f.tokens.surface);
  const dir = Math.sign(FLAVOURS.indexOf(f) - FLAVOURS.indexOf(prev)) || 1;
  document.dispatchEvent(new CustomEvent('flavourchange', { detail: { flavour: f, prev, dir, source } }));
  return f;
}

// Wires any [role=radiogroup][data-flavour-switch] of buttons with data-flavour
export function bindFlavourSwitch(group, onPick) {
  const btns = [...group.querySelectorAll('[data-flavour]')];
  const sync = (h) => btns.forEach((b) => { const on = b.dataset.flavour === h; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
  sync(current.handle);
  btns.forEach((b, i) => {
    b.addEventListener('click', () => { onPick ? onPick(b.dataset.flavour, b) : setFlavour(b.dataset.flavour, { source: b }); });
    b.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!k) return;
      e.preventDefault();
      const n = btns[(i + k + btns.length) % btns.length];
      n.focus(); n.click();
    });
  });
  document.addEventListener('flavourchange', (e) => sync(e.detail.flavour.handle));
}
