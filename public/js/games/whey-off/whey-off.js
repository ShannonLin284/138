// Whey Off: the game controller. It runs one "run" of five rounds, shows each
// round, scores it, and saves progress after every round so a refresh (or a
// different device, when signed in) picks up where the player left off.
import { $, escapeHtml } from '../../core/dom.js';
import { tone } from '../../core/sound.js';
import { say } from '../../core/toast.js';
import { progress, setMergeRule } from '../../progress/progress-store.js';
import { getSession, onSessionChange } from '../../profile/session.js';
import { dayNumber, rng, slotForSeed, todaySeed } from './daily.js';
import { ROUNDS } from './rounds.js';
import { ROUND_COUNT, isValidRun, pickFurtherRun, titleFor, totalPoints } from './scoring.js';

export const GAME_ID = 'whey-off';
const PICKLE_THRESHOLD = 70;
const INK = '#3a0a2a';
const rad = d => d * Math.PI / 180, f1 = n => n.toFixed(1);

let el = null;      // the elements we draw into, found once in initWheyOff()
let board = null;   // the handle the rounds use to talk to the game
let run = null;     // the run on screen
let loadTicket = 0; // makes a slow load give up if a newer one started
let lastSaveWhere = null;

/* ---------- runs ---------- */

/** A fresh run. Daily runs use today's date as the seed; practice runs a random one. */
function createRun(daily) {
  const seed = daily ? todaySeed() : (Math.random() * 1e9 | 0);
  const random = rng(seed);
  return {
    daily, seed,
    rounds: ROUNDS.map((makeRound) => makeRound(random, board)),
    i: 0,            // which round is on screen
    log: [],         // one { s: score, p: points } per finished round
    pickle: -1,      // the round the pickle was used on, or -1
    armed: false,    // is the pickle armed for this round?
    locked: false,   // has this round been locked in?
    done: false,
    cur: null,       // the current round object
  };
}

/** Puts a saved run's results back onto a fresh run. */
function restoreRun(target, saved) {
  target.log = saved.log.map(({ s, p }) => ({ s, p }));
  target.pickle = Number.isInteger(saved.pickle) ? saved.pickle : -1;
  target.i = Math.min(target.log.length, ROUND_COUNT - 1);
  target.done = target.log.length === ROUND_COUNT;
}

const toSaveData = (r) => ({ seed: r.seed, day: dayNumber(r.seed), log: r.log, pickle: r.pickle, done: r.done, total: totalPoints(r.log) });

async function saveProgress(r) {
  if (!r.daily) return;
  try {
    lastSaveWhere = await progress.save(GAME_ID, slotForSeed(r.seed), toSaveData(r));
  } catch (error) {
    console.warn('Could not save Whey Off progress', error);
    lastSaveWhere = null;
    say('Hmm, that round didn’t save. Keep playing, we’ll try again next round.');
  }
}

async function startDailyRun() {
  const ticket = ++loadTicket;
  const fresh = createRun(true);
  el.ask.textContent = 'Slicing today’s cheese...';
  el.num.textContent = ''; el.hint.textContent = ''; el.controls.innerHTML = ''; el.result.innerHTML = ''; el.actions.hidden = true;

  let saved = null;
  try {
    saved = await progress.get(GAME_ID, slotForSeed(fresh.seed));
  } catch (error) {
    console.warn('Could not load saved Whey Off progress', error);
    say('Couldn’t load your saved cheese, starting fresh.');
  }
  if (ticket !== loadTicket) return; // something newer took over

  run = fresh;
  lastSaveWhere = null;
  if (isValidRun(saved)) restoreRun(run, saved);
  if (run.done) showEnd(); else showRound();
}

function startPracticeRun() {
  ++loadTicket;
  run = createRun(false);
  showRound();
}

/** Called whenever the Whey Off page is opened. */
export function openWheyOff() {
  if (!run || (run.daily && run.seed !== todaySeed())) startDailyRun();
  else if (run.done) showEnd();
  else showRound();
}

/* ---------- a round ---------- */

const statusLine = () => run.daily ? `Day ${dayNumber(run.seed)} · five cheesy eyeball tests` : 'Practice cheese · this one doesn’t count';

function refreshLockButton() {
  el.lock.disabled = !run.cur?.ready || run.locked;
}

function clearStagePointerHandlers() {
  el.stage.onpointerdown = el.stage.onpointermove = el.stage.onpointerup = el.stage.onpointercancel = null;
}

function renderDots() {
  el.dots.innerHTML = Array.from({ length: ROUND_COUNT }, (_, i) =>
    `<i class="${i < run.log.length ? 'done' : i === run.i && !run.done ? 'on' : ''}"></i>`).join('');
}

function showRound() {
  const round = run.cur = run.rounds[run.i];
  run.locked = false; run.armed = false;
  clearStagePointerHandlers();
  el.sub.textContent = statusLine();
  el.num.textContent = `Round ${run.i + 1} of ${ROUND_COUNT} · ${round.name}`;
  el.ask.textContent = round.ask;
  el.hint.textContent = round.hint;
  el.result.innerHTML = '';
  el.actions.hidden = false;
  el.lock.hidden = !!round.auto;
  el.pickle.hidden = run.pickle >= 0;
  setPickleButton(false);
  round.mount();
  refreshLockButton();
  renderDots();
}

function setPickleButton(armed) {
  el.pickle.setAttribute('aria-pressed', armed);
  el.pickle.querySelector('span').textContent = armed ? 'Pickle armed!' : 'Pickle it';
}

function togglePickle() {
  if (!run || run.pickle >= 0 || run.locked || run.done) return;
  run.armed = !run.armed;
  setPickleButton(run.armed);
  tone('square', run.armed ? 500 : 300, run.armed ? 900 : 200, .15, .1);
  if (run.armed) say(`Pickled! ${PICKLE_THRESHOLD}+ doubles this round, under ${PICKLE_THRESHOLD} scores zero.`);
}

/** Applies the pickle rule to a raw 0-100 score. */
function pointsFor(score, pickled) {
  if (!pickled) return { points: score, note: '' };
  return score >= PICKLE_THRESHOLD
    ? { points: score * 2, note: 'Pickle power! This round counts double.' }
    : { points: 0, note: `The pickle wilted. Under ${PICKLE_THRESHOLD} on a pickled round scores zero.` };
}

function lockIn() {
  const round = run.cur;
  if (run.locked || !round?.ready) return;
  run.locked = true;

  const { score, msg } = round.reveal(round.get());
  const { points, note } = pointsFor(score, run.armed);
  if (run.armed) run.pickle = run.i;
  run.log.push({ s: score, p: points });
  saveProgress(run);

  el.controls.querySelectorAll('input,button').forEach((control) => { control.disabled = true; });
  el.actions.hidden = true;
  const isLast = run.i === ROUND_COUNT - 1;
  el.result.innerHTML = `<div class="pts">+${points}</div><p>${msg}</p>${note ? `<p class="hand note">${note}</p>` : ''}<button class="btn hot" type="button" id="next">${isLast ? 'See my cheese wheel' : 'Next round'}</button>`;
  tone('square', 260 + score * 6, 300 + score * 9, .25, .1);
  if (score >= 90) tone('square', 1047, 1047, .2, .08, .2);

  const next = $('#next');
  next.onclick = () => (isLast ? finishRun() : (run.i++, showRound()));
  next.focus({ preventScroll: true });
  renderDots();
}

async function finishRun() {
  run.done = true;
  showEnd();
  tone('square', 523, 523, .12, .12); tone('square', 784, 784, .3, .12, .14);
  await saveProgress(run);
  showSaveNote();
}

/* ---------- the end screen ---------- */

function cheeseWheelSvg(total) {
  const P = (a, r) => `${f1(150 + r * Math.cos(rad(a)))} ${f1(150 + r * Math.sin(rad(a)))}`;
  const slices = run.log.map((x, i) => { const a0 = -90 + i * 72 + 2, a1 = a0 + 68, r = 50 + 82 * Math.min(1, x.s / 100), m = a0 + 34;
    return `<path d="M150 150L${P(a0, r)}A${f1(r)} ${f1(r)} 0 0 1 ${P(a1, r)}Z" fill="${i === run.pickle ? (x.p ? '#9fdc6f' : '#cfd8c4') : '#ffd23f'}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><text x="${f1(150 + (r + 14) * Math.cos(rad(m)))}" y="${f1(156 + (r + 14) * Math.sin(rad(m)))}" font-family="Chewy,cursive" font-size="17" text-anchor="middle" fill="${INK}">${x.s}</text>`; }).join('');
  return `<svg viewBox="0 0 300 300" role="img" aria-label="Your cheese wheel: ${total} points"><circle cx="150" cy="150" r="132" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="6 8" opacity=".5"/>${slices}<circle cx="150" cy="150" r="46" fill="#fff" stroke="${INK}" stroke-width="4"/><text x="150" y="160" font-family="Chewy,cursive" font-size="36" text-anchor="middle" fill="#ff2d8a">${total}</text><text x="150" y="182" font-family="Nunito,sans-serif" font-weight="800" font-size="12" text-anchor="middle" fill="${INK}">points</text></svg>`;
}

const scoreEmoji = (s) => s >= 90 ? '🧀' : s >= 70 ? '🟨' : s >= 40 ? '🟧' : '🟥';

function shareText(total, title) {
  const label = run.daily ? 'Day ' + dayNumber(run.seed) : '(practice)';
  return `Whey Off ${label}\n${run.log.map((x, i) => scoreEmoji(x.s) + (i === run.pickle ? '🥒' : '')).join('')}\n${total} points · ${title}`;
}

function copyResult(text) {
  const fallback = () => {
    if (!$('#copybox')) el.result.insertAdjacentHTML('beforeend', '<textarea class="copy" id="copybox" readonly aria-label="Your result to copy"></textarea>');
    const box = $('#copybox'); box.value = text; box.select(); say('Copy it from the box');
  };
  try { navigator.clipboard.writeText(text).then(() => say('Copied! Go brag about your cheese.'), fallback); } catch { fallback(); }
}

/** Under the end screen: where today's result was saved. */
function showSaveNote() {
  const note = $('#savenote');
  if (!note || !run?.daily) return;
  const { user } = getSession();
  const where = lastSaveWhere ?? progress.where();
  note.innerHTML = where === 'account' && user
    ? `Saved to your profile, ${escapeHtml(user.displayName)}. <a href="#profile">See your stats</a>`
    : `Saved on this device. <a href="#profile">Make a profile</a> to keep your cheese everywhere.`;
}

function showEnd() {
  const total = totalPoints(run.log), title = titleFor(total);
  run.cur = null;
  clearStagePointerHandlers();
  el.sub.textContent = statusLine();
  el.num.textContent = run.daily ? `Day ${dayNumber(run.seed)} · all done` : 'Practice · all done';
  el.ask.textContent = `${total} points: ${title}`;
  el.hint.textContent = run.daily ? 'A new cheese drops tomorrow. Bigger slices mean better guesses.' : 'That one was just practice. Bigger slices mean better guesses.';
  el.controls.innerHTML = `<div class="rows">${run.log.map((x, i) => `<div class="rowb"><span>${run.rounds[i].name}${i === run.pickle ? ' (pickled)' : ''}</span><span class="trk"><i style="width:${Math.min(100, x.s)}%"></i></span><b>${x.p}</b></div>`).join('')}</div>`;
  el.actions.hidden = true;
  el.result.innerHTML = `<div class="acts"><button class="btn hot" type="button" id="share">Copy my result</button><button class="btn" type="button" id="prac">Play a practice cheese</button></div>${run.daily ? '<p class="hand note" id="savenote"></p>' : ''}`;
  el.stage.innerHTML = cheeseWheelSvg(total);
  renderDots();
  showSaveNote();

  $('#share').onclick = () => copyResult(shareText(total, title));
  $('#prac').onclick = () => { startPracticeRun(); scrollTo({ top: 0 }); };
}

/* ---------- setup ---------- */

export function initWheyOff() {
  el = {
    stage: $('#gstage'), controls: $('#rctl'), lock: $('#lock'), pickle: $('#pickle'), result: $('#rres'),
    actions: $('#acts'), dots: $('#dots'), sub: $('#gsub'), num: $('#rnum'), ask: $('#rask'), hint: $('#rhint'),
  };
  board = {
    stage: el.stage,
    controls: el.controls,
    isLive: (round) => run?.cur === round && !run.locked,
    isLocked: () => !!run?.locked,
    refreshLock: refreshLockButton,
    lockIn,
  };
  el.pickle.addEventListener('click', togglePickle);
  el.lock.addEventListener('click', lockIn);

  // If the same day is saved on the device and in the account, keep the one that got further.
  setMergeRule(GAME_ID, pickFurtherRun);

  // A different player means different progress: reload today's run.
  let playerId = getSession().user?.id ?? null;
  onSessionChange(({ user }) => {
    const nextId = user?.id ?? null;
    if (nextId === playerId) return;
    playerId = nextId;
    if (run?.daily) run = null;
    if (!$('#play').hidden) openWheyOff();
  });
}
