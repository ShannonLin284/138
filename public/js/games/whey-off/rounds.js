// The five Whey Off rounds. Each factory takes a seeded random function R
// (so everyone gets the same cheese each day) and a `board`, the game's handle
// for the screen:
//   board.stage      the square picture area
//   board.controls   the panel where sliders and buttons go
//   board.isLive(r)  is round r still on screen and not locked in?
//   board.isLocked() has the current round been locked in?
//   board.refreshLock() re-check whether "Lock it in" can be pressed
//   board.lockIn()   lock the round in right now (used by the hold round)
// Each returns { name, ask, hint, ready, mount(), get(), reveal(guess) }.
import { $ } from '../../core/dom.js';
import { tone } from '../../core/sound.js';

const INK = '#3a0a2a';
const rad = d => d * Math.PI / 180, clamp01 = x => Math.max(0, Math.min(1, x)), pct = x => Math.round(100 * clamp01(x)), f1 = n => n.toFixed(1);

const slider = (id, label, min, max, step, val, unit, out = true, trk = '') =>
 `<label for="${id}">${label}${out ? ` <output class="read" id="${id}o">${val}${unit}</output>` : ''}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"${trk ? ` style="--trk:${trk}"` : ''}>`;
const bind = (id, unit, cb) => { const i = $('#' + id), o = $('#' + id + 'o'); i.addEventListener('input', () => { if (o) o.textContent = i.value + unit; cb && cb(+i.value); }); };
const off = (e, unit) => e < .05 ? 'Spot on!' : `That's ${+e.toFixed(2)}${unit} whey off.`;

/* round 1: how wide is the wedge */
export function wedgeRound(R, board) {
 const { stage, controls } = board;
 const A = 20 + (R() * 141 | 0), s = R() * 360 | 0, holes = [];
 while (holes.length < 9) { const x = R() * 2 - 1, y = R() * 2 - 1; if (x * x + y * y < .7) holes.push([150 + x * 105, 150 + y * 105, 5 + R() * 8]); }
 const draw = gu => {
  const c = 150, r = 112, m = rad(s + A / 2);
  const P = (a, d = 0, rr = r) => `${f1(c + d * Math.cos(m) + rr * Math.cos(rad(a)))} ${f1(c + d * Math.sin(m) + rr * Math.sin(rad(a)))}`;
  const body = `M${c} ${c}L${P(s + A)}A${r} ${r} 0 1 1 ${P(s + 360)}Z`;
  const piece = `M${P(0, 26, 0)}L${P(s, 26)}A${r} ${r} 0 0 1 ${P(s + A, 26)}Z`;
  const yours = gu == null ? '' : `<path d="M${P(s, 26, 150)}L${P(0, 26, 0)}L${P(s + gu, 26, 150)}" fill="none" stroke="#ff2d8a" stroke-width="5" stroke-dasharray="10 7" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 300 300" role="img" aria-label="A round cheese with one wedge pulled out"><defs><clipPath id="wc"><path d="${body}"/></clipPath></defs><path d="${body}" fill="#ffd23f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#wc)" fill="#f0a800">${holes.map(h => `<circle cx="${f1(h[0])}" cy="${f1(h[1])}" r="${f1(h[2])}"/>`).join('')}</g><path d="${piece}" fill="#ffe27a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${yours}</svg>`;
 };
 return { name: 'Wedge', ask: 'How wide is the missing wedge?', hint: 'Someone pulled a slice out of the wheel. Guess its angle in degrees.', ready: true,
  mount() { stage.innerHTML = draw(); controls.innerHTML = slider('g', 'Your guess', 5, 180, 1, 90, '°'); bind('g', '°'); },
  get: () => +$('#g').value,
  reveal(gu) { stage.innerHTML = draw(gu); const e = Math.abs(gu - A); return { score: pct(1 - e / 35), msg: `The wedge was ${A}°. You said ${gu}°. ${off(e, '°')} Your guess is the dashed pink line.` }; } };
}

/* round 2: count the holes from one peek */
export function holesRound(R, board) {
 const { stage, controls } = board;
 const want = 12 + (R() * 28 | 0), Hs = []; let tries = 0;
 while (Hs.length < want && tries++ < 5000) {
  const r = 6 + R() * 11, x = 52 + r + R() * (196 - 2 * r), y = 62 + r + R() * (176 - 2 * r);
  if (Hs.every(h => (h[0] - x) ** 2 + (h[1] - y) ** 2 > (h[2] + r + 5) ** 2)) Hs.push([x, y, r]);
 }
 const N = Hs.length;
 const cloth = `<defs><pattern id="cl" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 7h14M7 0v14" stroke="#ead9b0" stroke-width="3"/></pattern></defs><g transform="rotate(4 150 150)"><rect x="24" y="34" width="252" height="232" rx="26" fill="#fffaf0"/><rect x="24" y="34" width="252" height="232" rx="26" fill="url(#cl)" stroke="${INK}" stroke-width="5"/></g><text x="150" y="182" font-family="Chewy,cursive" font-size="100" text-anchor="middle" fill="#ff2d8a" stroke="${INK}" stroke-width="2">?</text>`;
 const draw = show => `<svg viewBox="0 0 300 300" role="img" aria-label="${show ? 'A slice of Swiss cheese full of holes' : 'A slice of Swiss cheese hidden under a cloth'}"><g transform="rotate(-5 150 150)"><rect x="40" y="50" width="220" height="200" rx="22" fill="#ffd23f" stroke="${INK}" stroke-width="5"/>${show ? Hs.map(h => `<circle cx="${f1(h[0])}" cy="${f1(h[1])}" r="${f1(h[2])}" fill="#e09a00" stroke="#c27f00" stroke-width="2"/>`).join('') : ''}</g>${show ? '' : cloth}</svg>`;
 const r = { name: 'Holes', ask: 'How many holes in this Swiss?', hint: 'You get one 3-second peek under the cloth. Then count from memory.', ready: false, peeked: false,
  mount() {
   stage.innerHTML = draw(false);
   controls.innerHTML = `<button class="btn" type="button" id="peek"${r.peeked ? ' disabled' : ''}>${r.peeked ? 'Peek used' : 'Peek for 3 seconds'}</button>` + slider('g', 'Holes counted', 0, 60, 1, 20, '');
   bind('g', ''); $('#g').disabled = !r.ready;
   $('#peek').onclick = () => {
    if (r.peeked) return; r.peeked = true; $('#peek').disabled = true; $('#peek').textContent = 'Peeking...';
    stage.innerHTML = draw(true) + '<div class="peekbar"></div>'; tone('triangle', 600, 900, .1, .1);
    setTimeout(() => { if (!board.isLive(r)) return; stage.innerHTML = draw(false); $('#peek').textContent = 'Peek used'; $('#g').disabled = false; r.ready = true; board.refreshLock(); $('#g').focus(); }, 3000);
   };
  },
  get: () => +$('#g').value,
  reveal(gu) { stage.innerHTML = draw(true); const e = Math.abs(gu - N); return { score: pct(1 - e / N * 2), msg: `There were ${N} holes. You counted ${gu}. ${e ? `That's ${e} hole${e > 1 ? 's' : ''} whey off.` : 'Spot on!'}` }; } };
 return r;
}

/* round 3: cut an exact share */
export function cutRound(R, board) {
 const { stage, controls } = board;
 const T = 10 + (R() * 81 | 0), spots = Array.from({length: 7}, () => [44 + R() * 212, 146 + R() * 70, 3 + R() * 6]);
 let v = 0, drag = false;
 const X = p => 30 + 240 * p / 100;
 const draw = () => `<svg viewBox="0 0 300 300" role="img" aria-label="A block of cheese with a knife above it"><path d="M30 130L54 96H294L270 130Z" fill="#ffe27a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M270 130L294 96V196L270 230Z" fill="#f0b400" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><rect x="30" y="130" width="240" height="100" fill="#ffd23f" stroke="${INK}" stroke-width="5"/>${spots.map(d => `<ellipse cx="${f1(d[0])}" cy="${f1(d[1])}" rx="${f1(d[2])}" ry="${f1(d[2] * .8)}" fill="#f0a800"/>`).join('')}<rect id="shade" x="30" y="130" width="0" height="100" fill="#ff2d8a" opacity=".22"/><g id="real"></g><g id="knife"><rect x="-9" y="24" width="18" height="44" rx="6" fill="#8a4b2a" stroke="${INK}" stroke-width="4"/><path d="M-6 68H6V250L-6 238Z" fill="#dfe6ea" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g></svg>`;
 const upd = () => { $('#knife').setAttribute('transform', `translate(${f1(X(v))} 0)`); $('#shade').setAttribute('width', f1(240 * v / 100)); };
 const r = { name: 'Cut', ask: `Cut off exactly ${T}% of the block`, hint: 'Drag the knife across the cheese, or use the slider. The pink part is what you cut off.', ready: true,
  mount() {
   stage.innerHTML = draw(); controls.innerHTML = slider('g', 'Knife position', 0, 100, .5, 0, '', false); upd();
   bind('g', '', x => { v = x; upd(); });
   const fromPtr = e => { const b = stage.getBoundingClientRect(); v = Math.round(Math.max(0, Math.min(100, ((e.clientX - b.left) / b.width * 300 - 30) / 2.4)) * 2) / 2; $('#g').value = v; upd(); };
   stage.onpointerdown = e => { if (board.isLocked()) return; drag = true; stage.setPointerCapture(e.pointerId); fromPtr(e); };
   stage.onpointermove = e => { if (drag && !board.isLocked()) fromPtr(e); };
   stage.onpointerup = stage.onpointercancel = () => { drag = false; };
  },
  get: () => v,
  reveal(gu) { $('#real').innerHTML = `<line x1="${f1(X(T))}" x2="${f1(X(T))}" y1="88" y2="262" stroke="#2f6b1a" stroke-width="6" stroke-linecap="round"/><text x="${f1(X(T))}" y="288" font-family="Chewy,cursive" font-size="24" text-anchor="middle" fill="#2f6b1a">${T}%</text>`; const e = Math.abs(gu - T); return { score: pct(1 - e / 12), msg: `The green line is ${T}%. You cut ${gu}%. ${off(e, ' points')}` }; } };
 return r;
}

/* round 4: remember a cheese colour */
export function colourRound(R, board) {
 const { stage, controls } = board;
 const H = R() * 360 | 0, L = 38 + (R() * 32 | 0), S = 78;
 const c = (h, l, d = 0) => `hsl(${h} ${S}% ${Math.max(6, l - d)}%)`;
 const wedge = (fill, side, q) => `<path d="M30 240L250 240L250 110Z" fill="${fill}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M250 110L280 92V222L250 240Z" fill="${side}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${q ? `<text x="200" y="226" font-family="Chewy,cursive" font-size="70" text-anchor="middle" fill="#ff2d8a" stroke="${INK}" stroke-width="2">?</text>` : [[190, 215, 10], [225, 190, 8], [236, 226, 5], [150, 226, 6], [218, 152, 5]].map(h => `<circle cx="${h[0]}" cy="${h[1]}" r="${h[2]}" fill="rgb(0 0 0/.18)"/>`).join('')}`;
 const svgW = (inner, label) => `<svg viewBox="0 0 300 300" role="img" aria-label="${label}">${inner}</svg>`;
 const hueTrk = `linear-gradient(90deg,${[0, 60, 120, 180, 240, 300, 360].map(h => c(h, 55)).join(',')})`;
 const lTrk = h => `linear-gradient(90deg,${c(h, 15)},${c(h, 55)},${c(h, 88)})`;
 let h = 200, l = 55;
 const r = { name: 'Colour', ask: 'Remember this cheese’s colour', hint: 'Peek for 3 seconds, then mix the colour back from memory with the two sliders.', ready: false, peeked: false,
  mount() {
   const live = () => { stage.innerHTML = svgW(wedge(c(h, l), c(h, l, 14)), 'Your mixed cheese colour'); $('#l').style.setProperty('--trk', lTrk(h)); };
   stage.innerHTML = svgW(wedge('#fff', '#eee', true), 'A mystery cheese, hidden');
   controls.innerHTML = `<button class="btn" type="button" id="peek"${r.peeked ? ' disabled' : ''}>${r.peeked ? 'Peek used' : 'Peek for 3 seconds'}</button>` + slider('h', 'Colour', 0, 359, 1, h, '', false, hueTrk) + slider('l', 'Lightness', 15, 88, 1, l, '', false, lTrk(h));
   bind('h', '', x => { h = x; live(); }); bind('l', '', x => { l = x; live(); });
   $('#h').disabled = $('#l').disabled = !r.ready; if (r.ready) live();
   $('#peek').onclick = () => {
    if (r.peeked) return; r.peeked = true; $('#peek').disabled = true; $('#peek').textContent = 'Peeking...';
    stage.innerHTML = svgW(wedge(c(H, L), c(H, L, 14)), 'The mystery cheese') + '<div class="peekbar"></div>'; tone('triangle', 600, 900, .1, .1);
    setTimeout(() => { if (!board.isLive(r)) return; r.ready = true; $('#peek').textContent = 'Peek used'; $('#h').disabled = $('#l').disabled = false; live(); board.refreshLock(); $('#h').focus(); }, 3000);
   };
  },
  get: () => [h, l],
  reveal([gh, gl]) {
   const lab = (x, t) => `<text x="${x}" y="228" font-family="Chewy,cursive" font-size="20" text-anchor="middle" fill="${INK}">${t}</text>`;
   stage.innerHTML = svgW(`<g transform="translate(6 70) scale(.45)">${wedge(c(H, L), c(H, L, 14))}</g><g transform="translate(152 70) scale(.45)">${wedge(c(gh, gl), c(gh, gl, 14))}</g>${lab(78, 'the real one')}${lab(224, 'your mix')}`, 'The real cheese colour next to your mix');
   const dh = Math.min(Math.abs(gh - H), 360 - Math.abs(gh - H)), e = Math.hypot(dh / 18, (gl - L) / 12), sc = pct(1 - e / 3.5);
   return { score: sc, msg: sc >= 90 ? 'Practically twins. Left is the real cheese, right is your mix.' : sc >= 60 ? 'Close enough to fool a mouse. Left is the real cheese, right is yours.' : 'Whey off! Left is the real cheese, right is your mix.' };
  } };
 return r;
}

/* round 5: hold the press for a set time, no clock */
export function holdRound(R, board) {
 const { stage, controls } = board;
 const T = [1.38, 1.83, 2.5, 2.76, 3.18, 3.8][R() * 6 | 0], k = .9 + R() * .8;
 const len = t => 200 * (1 - Math.exp(-t / k)) + (t > 0 ? 6 * Math.sin(t * 7) : 0);
 const draw = L => { const by = 70 + L, mid = (58 + by) / 2, w = Math.max(8, 80 - L * .34);
  const cr = y => `<rect x="84" y="${f1(y)}" width="132" height="26" rx="8" fill="#e0a85a" stroke="${INK}" stroke-width="4"/>${[104, 130, 156, 182, 200].map(x => `<circle cx="${x}" cy="${f1(y + 13)}" r="2.5" fill="#9a5f22"/>`).join('')}`;
  return `<svg viewBox="0 0 300 300" role="img" aria-label="Two crackers stretching a string of melted cheese"><path d="M108 56Q${f1(150 - w / 2)} ${f1(mid)} 108 ${f1(by)}H192Q${f1(150 + w / 2)} ${f1(mid)} 192 56Z" fill="#fff6c8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${cr(32)}${cr(by)}</svg>`; };
 const r = { name: 'Stretch', ask: `Hold the press for ${T} seconds`, hint: 'No clock. Press and hold the button, and let go when it feels right. You get one go.', ready: false, auto: true, held: null,
  mount() {
   stage.innerHTML = draw(r.held == null ? 0 : len(r.held));
   controls.innerHTML = `<button class="btn hot hold" type="button" id="hold"${r.held != null ? ' disabled' : ''}>Press and hold</button>`;
   const b = $('#hold'); let t0 = 0, fr = 0;
   const start = e => { if (t0 || r.held != null || board.isLocked()) return; e.preventDefault(); t0 = performance.now(); b.textContent = 'Stretching...'; b.classList.add('on'); tone('sine', 220, 330, .2, .08);
    const f = () => { const t = (performance.now() - t0) / 1000; stage.innerHTML = draw(len(t)); if (t > 12) stop(); else fr = requestAnimationFrame(f); }; f(); };
   const stop = () => { if (!t0 || r.held != null) return; cancelAnimationFrame(fr); r.held = (performance.now() - t0) / 1000; t0 = 0; b.classList.remove('on'); b.disabled = true; b.textContent = 'Snap!'; r.ready = true; board.lockIn(); };
   b.onpointerdown = e => { try { b.setPointerCapture(e.pointerId); } catch (x) {} start(e); };
   b.onpointerup = b.onpointercancel = stop;
   b.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); };
   b.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') stop(); };
   b.oncontextmenu = e => e.preventDefault();
  },
  get: () => r.held,
  reveal(gu) { stage.innerHTML = draw(len(gu)); const e = Math.abs(gu - T); return { score: pct(1 - e / T * 2.5), msg: `The target was ${T} seconds. You held for ${gu.toFixed(2)}. ${off(e, ' seconds')}` }; } };
 return r;
}

/** The rounds in the order they are played. */
export const ROUNDS = [wedgeRound, holesRound, cutRound, colourRound, holdRound];
