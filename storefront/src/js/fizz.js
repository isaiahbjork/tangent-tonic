// A short burst of SVG bubbles from an element. Skipped under reduced motion.
import { gsap } from 'gsap';
import { reduced } from './palette.js';

export function fizz(from, count = 16) {
  if (reduced() || !from) return;
  const r = from.getBoundingClientRect();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'fizz');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', 240); svg.setAttribute('height', 240); svg.setAttribute('viewBox', '0 0 240 240');
  svg.style.left = `${r.left + r.width / 2 - 120}px`;
  svg.style.top = `${r.top + r.height / 2 - 120}px`;
  document.body.appendChild(svg);
  const tl = gsap.timeline({ onComplete: () => svg.remove() });
  for (let i = 0; i < count; i++) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const rad = 2 + Math.random() * 7;
    c.setAttribute('cx', 120); c.setAttribute('cy', 120); c.setAttribute('r', rad);
    c.setAttribute('fill', i % 3 ? 'none' : 'var(--art-pop)');
    c.setAttribute('stroke', 'var(--display)'); c.setAttribute('stroke-width', 2);
    svg.appendChild(c);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 50 + Math.random() * 70;
    tl.fromTo(c, { attr: { cx: 120, cy: 120 }, opacity: 1, scale: 0.3, transformOrigin: 'center' },
      { attr: { cx: 120 + Math.cos(a) * d, cy: 120 + Math.sin(a) * d }, scale: 1, opacity: 0, duration: 0.6 + Math.random() * 0.5, ease: 'power2.out' }, Math.random() * 0.12);
  }
}
