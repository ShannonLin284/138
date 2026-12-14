// The START!!! button: 3-2-1 countdown with fireworks, raining goldfish and
// a big splash, drawn on a full-screen canvas.
import { $, prefersReducedMotion as reduce } from '../core/dom.js';
import { noise, tone } from '../core/sound.js';

const pal = ['#ff2d8a', '#ffd23f', '#ff8c1a', '#6db33f', '#3b77d8', '#ffffff', '#e6399b'];
let onFinished = () => {};

/* particles */
const cv = $('#fx'), g = cv.getContext('2d'); let P = [], raf = 0, W = 0, H = 0;
function size() { const r = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); }
function fishAt(p) {
 g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(p.s / 50, p.s / 50);
 g.fillStyle = '#ff8c1a'; g.strokeStyle = '#c2185b'; g.lineWidth = 3;
 g.beginPath(); g.ellipse(8, 0, 30, 17, 0, 0, 7); g.fill(); g.stroke();
 g.beginPath(); g.moveTo(-18, 0); g.lineTo(-36, -16); g.lineTo(-32, 0); g.lineTo(-36, 16); g.closePath(); g.fill(); g.stroke();
 g.fillStyle = '#3a0a2a'; g.beginPath(); g.arc(24, -5, 3.5, 0, 7); g.fill();
 g.beginPath(); g.arc(28, 4, 4, .2, 2.4); g.stroke(); g.restore();
}
function loop() {
 g.clearRect(0, 0, W, H);
 P = P.filter(p => p.life-- > 0 && p.y < H + 120);
 for (const p of P) {
  p.vy += p.gr; p.vx *= p.dr; p.vy *= p.dr; p.x += p.vx; p.y += p.vy; p.r += p.vr || 0;
  if (p.t === 'fish') fishAt(p);
  else { g.globalAlpha = Math.min(1, p.life / 30); g.fillStyle = p.c; g.beginPath();
   if (p.t === 'drop') g.ellipse(p.x, p.y, p.s * .6, p.s, Math.atan2(p.vy, p.vx) + 1.57, 0, 7); else g.arc(p.x, p.y, p.s, 0, 7);
   g.fill(); g.globalAlpha = 1; }
 }
 raf = P.length ? requestAnimationFrame(loop) : 0;
}
const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
function burst() {
 const x = W * (.15 + Math.random() * .7), y = H * (.12 + Math.random() * .45), c = pal[Math.random() * pal.length | 0], n = reduce ? 20 : 90;
 for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 7;
  P.push({t: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: .06, dr: .975, s: 2 + Math.random() * 3, c: Math.random() < .3 ? '#fff' : c, life: 50 + Math.random() * 40}); }
 noise(.6, 2500, .35, 0, 200); go();
}
function fishRain() {
 const n = reduce ? 15 : 90;
 for (let i = 0; i < n; i++) P.push({t: 'fish', x: Math.random() * W, y: -60 - Math.random() * H * 1.2, vx: (Math.random() - .5) * 2, vy: 3 + Math.random() * 5, gr: .12, dr: 1, s: 30 + Math.random() * 50, r: Math.random() * 6, vr: (Math.random() - .5) * .15, life: 400});
 for (let i = 0; i < 10; i++) tone('square', 900 + Math.random() * 600, 300, .12, .07, i * .11);
 go();
}
function splash() {
 const n = reduce ? 40 : 260;
 for (let i = 0; i < n; i++) { const a = -1.57 + (Math.random() - .5) * 2.4, v = 8 + Math.random() * 16;
  P.push({t: 'drop', x: W / 2 + (Math.random() - .5) * W * .5, y: H + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: .45, dr: .99, s: 4 + Math.random() * 9, c: Math.random() < .3 ? '#e6f6ff' : '#4fb0ff', life: 200}); }
 noise(1.3, 4000, .5, 0, 300); $('#wave').classList.add('up'); go();
}

/* the big sequence */
let running = false; const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 700) : ms));
const ov = $('#ov'), num = $('#num'), shout = $('#shout');
function step(n, bg, text, fx) {
 ov.style.background = bg; num.textContent = n; shout.textContent = text;
 num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
 tone('sawtooth', 120, 60, .5, .25); fx();
}
async function launch() {
 if (running) return; running = true; scrollTo(0, 0);
 if (!$('#home').hidden) {
  document.body.classList.add('launch');
  tone('sine', 200, 900, .25, .3); tone('sine', 900, 150, .3, .3, .25); tone('sine', 150, 1100, .3, .3, .55); tone('triangle', 1100, 80, .9, .3, .9);
  if (!reduce) $('#home').classList.add('shake');
  await wait(1900);
  $('#home').classList.remove('shake');
 }
 ov.hidden = false; P = [];
 step(3, '#1b0630', 'THREE!!! KABOOM!!!', () => { burst(); [300, 600, 850, 1100, 1300].forEach(d => setTimeout(burst, reduce ? 0 : d)); });
 await wait(1700);
 step(2, '#ff7ac1', 'TWO!!! IT IS RAINING GOLDFISH!!!', fishRain);
 await wait(1700);
 step(1, '#bfe6ff', 'ONE!!! SPLASH!!!!!', splash);
 if (!reduce) document.body.classList.add('shake');
 await wait(1500);
 document.body.classList.remove('shake', 'launch'); $('#wave').classList.remove('up');
 ov.hidden = true; P = []; running = false;
 onFinished();
 tone('square', 523, 523, .12, .12); tone('square', 659, 659, .12, .12, .12); tone('square', 784, 784, .12, .12, .24); tone('square', 1047, 1047, .4, .12, .36);
}

/**
 * Wires START!!! and "Do the countdown again".
 * @param {{ onFinished: () => void }} options what to do once the splash lands
 */
export function initCountdown(options) {
 onFinished = options.onFinished;
 addEventListener('resize', size); size();
 $('#start').addEventListener('click', launch);
 $('#again').addEventListener('click', launch);
}
