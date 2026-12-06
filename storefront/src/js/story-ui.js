// The page side of the pour (shared with the theme's 3D bundle): the big numbered beat for the newest
// ingredient in the can, the photo rail, and the closing stamps once everything is in.
export function storyUI(sec) {
  const list = sec.querySelector('[data-ing-list]');
  const beat = sec.querySelector('[data-beat]');
  let shown = -2;
  const items = () => [...list.querySelectorAll('.ing')];
  // before the first ingredient leaves the can, the beat introduces the six (so the stage is never empty)
  function intro() {
    const n = items().length;
    beat.querySelector('.beat-num').textContent = String(n).padStart(2, '0');
    beat.querySelector('.beat-name').textContent = 'ingredients, in pouring order';
    beat.querySelector('.beat-amt').textContent = 'Keep scrolling';
    beat.querySelector('.beat-line').textContent = 'Watch each one go in. Nothing else does.';
  }
  function setBeat(i, set) {
    items().forEach((li, k) => { li.classList.toggle('is-active', k === i); li.classList.toggle('is-done', k <= i || set.has(k)); });
    if (!beat || i === shown) return;
    shown = i;
    const li = items()[i];
    beat.classList.add('is-on');
    beat.classList.toggle('is-intro', !li);
    if (!li) intro();
    else {
      beat.querySelector('.beat-num').textContent = String(i + 1).padStart(2, '0');
      beat.querySelector('.beat-name').textContent = li.dataset.name;
      beat.querySelector('.beat-amt').textContent = li.dataset.amount;
      beat.querySelector('.beat-line').textContent = li.dataset.line;
    }
    beat.classList.remove('is-swap'); void beat.offsetWidth; beat.classList.add('is-swap');
  }
  function progress(p) { sec.classList.toggle('is-stamped', p > 0.86); }
  function reset() { shown = -2; items().forEach((li) => li.classList.remove('is-active', 'is-done')); if (beat) setBeat(-1, new Set()); sec.classList.remove('is-stamped'); }
  return { setBeat, progress, reset };
}
