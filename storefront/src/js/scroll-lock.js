// Page scroll lock for drawers and dialogs. overflow:hidden alone doesn't hold on iOS Safari and doesn't stop
// Lenis (which drives the wheel itself), so: pin <body> at its current offset, pause Lenis, keep the
// scrollbar's width so nothing shifts, and restore the exact position on release. The drawer's own
// scroll areas carry overscroll-behavior: contain (CSS) so a fling never chains to the page.
let depth = 0, y = 0;
export function lockScroll() {
  if (depth++) return;
  y = scrollY;
  const bar = innerWidth - document.documentElement.clientWidth;
  const b = document.body.style;
  document.documentElement.classList.add('no-scroll');
  b.position = 'fixed'; b.top = `-${y}px`; b.left = '0'; b.right = '0'; b.width = '100%';
  if (bar > 0) b.paddingRight = `${bar}px`;
  window.__lenis?.stop();
}
export function unlockScroll() {
  if (!depth || --depth) return;
  const b = document.body.style;
  b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = ''; b.paddingRight = '';
  document.documentElement.classList.remove('no-scroll');
  const html = document.documentElement.style, prev = html.scrollBehavior;
  html.scrollBehavior = 'auto';
  scrollTo(0, y);
  html.scrollBehavior = prev;
  window.__lenis?.start();
}
