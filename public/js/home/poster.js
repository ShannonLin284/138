// The home poster's living details: the wobbly hand-drawn outline and doodles.
import { $, prefersReducedMotion } from '../core/dom.js';

const DOODLE_KINDS = ['fish', 'chz', 'pick', 'star', 'fish', 'chz'];
const DOODLE_COUNT = 12;

/** Re-seeds the SVG wobble filter so the big 138 looks freshly sketched. */
function startWobble() {
  if (prefersReducedMotion) return;
  const turbulence = $('#turb');
  let seed = 1;
  setInterval(() => turbulence.setAttribute('seed', (seed = seed % 4 + 1)), 140);
}

function sprinkleDoodles() {
  $('#sprinkle').innerHTML = Array.from({ length: DOODLE_COUNT }, (_, i) => {
    const kind = DOODLE_KINDS[i % DOODLE_KINDS.length], size = 24 + Math.random() * 30;
    return `<svg viewBox="0 0 100 80" style="left:${Math.random() * 94}%;top:${Math.random() * 92}%;width:${size}px;height:${size}px;rotate:${Math.random() * 360 | 0}deg"><use href="#s-${kind}"/></svg>`;
  }).join('');
}

export function initPoster() {
  startWobble();
  sprinkleDoodles();
}
