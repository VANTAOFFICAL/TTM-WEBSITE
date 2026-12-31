/* =============================================
   THE TABOR MARKET — figures.js
   Interactive isometric line figures from Hairline
   (lucasmarkes/hairline, MIT). Loaded as an ES module;
   if it fails the figure blocks simply stay hidden.
   ============================================= */
import * as Hairline from './vendor/hairline.js';

const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('[data-hairline]').forEach(fig => {
  const make = Hairline[fig.dataset.hairline];
  const stage = fig.querySelector('.hl-stage');
  if (typeof make !== 'function' || !stage) return;

  const caption = fig.querySelector('.hl-caption');
  const readout = document.createElement('span');
  readout.className = 'hl-readout';
  if (caption) caption.append(readout);

  fig.classList.add('hl-ready');

  let figure = null;
  const mount = () => {
    if (figure) return;
    figure = make(stage, {
      intensity: 0.6,
      theme: 'dark',
      play: !reduce,
      label: fig.dataset.label || undefined,
      onRead: text => { readout.textContent = text || ''; }
    });
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        mount();
        io.disconnect();
      });
    }, { rootMargin: '300px' });
    io.observe(fig);
  } else {
    mount();
  }
});

window.dispatchEvent(new Event('ttm:figures-ready'));
