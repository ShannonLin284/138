// The #profile page: sign up / log in for guests, and for players their
// profile card, an edit form and their Whey Off record. Also keeps the
// header's profile link showing who is signed in.
import { ApiError, ServerUnavailableError } from '../api/client.js';
import { $, escapeHtml } from '../core/dom.js';
import { tone } from '../core/sound.js';
import { say } from '../core/toast.js';
import { dateFromSeed, dayNumber, todaySeed } from '../games/whey-off/daily.js';
import { summarizeRuns } from '../games/whey-off/scoring.js';
import { GAME_ID as WHEY_OFF } from '../games/whey-off/whey-off.js';
import { progress } from '../progress/progress-store.js';
import { AVATARS, DEFAULT_AVATAR, avatarSvg } from './avatars.js';
import { getSession, logIn, logOut, onSessionChange, signUp, updateProfile } from './session.js';

let renderTicket = 0;

/* ---------- small html builders ---------- */

const shortDate = (seed) => dateFromSeed(seed).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const monthYear = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

function avatarPicker(idPrefix, selected = DEFAULT_AVATAR) {
  return `<fieldset class="avpick"><legend>Pick your avatar</legend><div class="avopts">${AVATARS.map(({ id, label }) =>
    `<label class="avopt" for="${idPrefix}-av-${id}"><input type="radio" name="avatar" id="${idPrefix}-av-${id}" value="${id}"${id === selected ? ' checked' : ''}>${avatarSvg(id)}<span>${label}</span></label>`).join('')}</div></fieldset>`;
}

const field = (id, label, input, help = '') =>
  `<div class="field"><label for="${id}">${label}</label>${input}${help ? `<p class="help">${help}</p>` : ''}</div>`;

function statsPanel(stats, heading) {
  if (!stats) return `<section class="panel"><h3>${heading}</h3><p>We couldn’t fetch your record just now. Try again in a moment.</p></section>`;
  if (!stats.daysPlayed) return `<section class="panel"><h3>${heading}</h3><p class="hand big-hand">No finished cheese yet.</p><a class="btn hot" href="#whey-off">Play today’s Whey Off</a></section>`;
  const tile = (value, label) => `<div class="stat"><b>${value}</b><span>${label}</span></div>`;
  return `<section class="panel"><h3>${heading}</h3>
   <div class="stats">${tile(stats.daysPlayed, stats.daysPlayed === 1 ? 'day played' : 'days played')}${tile(stats.best, 'best score')}${tile(stats.streak, stats.streak === 1 ? 'day streak' : 'day streak')}${tile(stats.average, 'average')}</div>
   <p class="hand note">Best title so far: <strong>${stats.bestTitle}</strong></p>
   <h4>Recent cheese</h4>
   <ol class="history">${stats.recent.map((r) => `<li><span>Day ${dayNumber(r.seed)} · ${shortDate(r.seed)}${r.pickled ? ' 🥒' : ''}</span><em>${r.title}</em><b>${r.total}</b></li>`).join('')}</ol>
  </section>`;
}

function guestHtml(stats) {
  return `<div class="authgrid">
   <form class="panel" id="signup-form">
    <h3>New here? Make a profile</h3>
    ${field('su-user', 'Username', '<input id="su-user" name="username" autocomplete="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+">', '3 to 20 letters, numbers or underscores.')}
    ${field('su-name', 'Display name', '<input id="su-name" name="displayName" maxlength="30" placeholder="What we shout when you win">')}
    ${field('su-pass', 'Password', '<input id="su-pass" name="password" type="password" autocomplete="new-password" required minlength="8">', 'At least 8 characters.')}
    ${avatarPicker('su')}
    <p class="form-error" role="alert"></p>
    <button class="btn hot" type="submit">Make my profile</button>
   </form>
   <form class="panel" id="login-form">
    <h3>Back again? Log in</h3>
    ${field('li-user', 'Username', '<input id="li-user" name="username" autocomplete="username" required>')}
    ${field('li-pass', 'Password', '<input id="li-pass" name="password" type="password" autocomplete="current-password" required>')}
    <p class="form-error" role="alert"></p>
    <button class="btn hot" type="submit">Log in</button>
    <p class="hand note">Anything you played as a guest moves into your profile when you log in.</p>
   </form>
  </div>
  ${statsPanel(stats, 'Your cheese on this device')}`;
}

function signedInHtml(user, stats) {
  return `<div class="profgrid">
   <section class="panel me">
    ${avatarSvg(user.avatar, 'av av-big')}
    <h3>${escapeHtml(user.displayName)}</h3>
    <p class="muted">@${escapeHtml(user.username)} · cheese fan since ${monthYear(user.createdAt)}</p>
    <details class="edit"><summary>Edit profile</summary>
     <form id="edit-form">
      ${field('ed-name', 'Display name', `<input id="ed-name" name="displayName" required maxlength="30" value="${escapeHtml(user.displayName)}">`)}
      ${avatarPicker('ed', user.avatar)}
      <p class="form-error" role="alert"></p>
      <button class="btn hot" type="submit">Save changes</button>
     </form>
    </details>
    <button class="btn" type="button" id="logout">Log out</button>
   </section>
   ${statsPanel(stats, 'Your Whey Off record')}
  </div>`;
}

function offlineHtml(stats) {
  return `<section class="panel">
    <h3>The profile kitchen is closed</h3>
    <p>Profiles need the 138 server running. For now you’re playing as a guest, and your Whey Off results are saved on this device.</p>
    <p class="help">Running it yourself? In the project folder type <code>npm start</code>, then open <code>http://localhost:3138</code>.</p>
   </section>
   ${statsPanel(stats, 'Your cheese on this device')}`;
}

/* ---------- forms ---------- */

function friendlyError(error) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof ServerUnavailableError) return 'Can’t reach the 138 server. Is it running?';
  console.error(error);
  return 'Something went wrong. Try again?';
}

/** Runs `submit(values)` when the form is sent, with a busy button and inline errors. */
function handleForm(form, submit) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]'), errorBox = form.querySelector('.form-error');
    errorBox.textContent = '';
    button.disabled = true;
    try {
      await submit(Object.fromEntries(new FormData(form)));
    } catch (error) {
      errorBox.textContent = friendlyError(error);
      tone('square', 300, 120, .15, .1);
    } finally {
      if (form.isConnected) button.disabled = false;
    }
  });
}

const cheer = () => { tone('square', 523, 523, .12, .12); tone('square', 784, 784, .25, .12, .12); };

function bindGuestForms() {
  handleForm($('#signup-form'), async ({ username, password, displayName, avatar }) => {
    const user = await signUp({ username, password, displayName: displayName.trim() || username, avatar });
    cheer(); say(`Welcome to the cheese club, ${user.displayName}!`);
  });
  handleForm($('#login-form'), async ({ username, password }) => {
    const user = await logIn(username, password);
    cheer(); say(`Welcome back, ${user.displayName}!`);
  });
}

function bindSignedIn() {
  handleForm($('#edit-form'), async ({ displayName, avatar }) => {
    await updateProfile({ displayName, avatar });
    say('Profile saved. Looking sharp, cheddar.');
  });
  $('#logout').addEventListener('click', async () => {
    try { await logOut(); say('Logged out. Your cheese is safe in your profile.'); }
    catch (error) { say(friendlyError(error)); }
  });
}

/* ---------- page ---------- */

async function renderProfilePage() {
  const ticket = ++renderTicket;
  const session = getSession();
  const body = $('#profbody');
  if (session.status === 'loading') { body.innerHTML = '<p class="hand big-hand">Warming up the cheese...</p>'; return; }

  let stats = null;
  try { stats = summarizeRuns(await progress.list(WHEY_OFF), todaySeed()); } catch (error) { console.warn(error); }
  if (ticket !== renderTicket || getSession() !== session) return; // a newer render is on its way

  if (session.status === 'signed-in') {
    $('#profsub').textContent = 'Your saves follow you to any device you log in on.';
    body.innerHTML = signedInHtml(session.user, stats);
    bindSignedIn();
  } else if (session.status === 'guest') {
    $('#profsub').textContent = 'Make a profile to keep your cheese safe and see your streaks.';
    body.innerHTML = guestHtml(stats);
    bindGuestForms();
  } else {
    $('#profsub').textContent = 'Playing as a guest today.';
    body.innerHTML = offlineHtml(stats);
  }
}

/** The header link: your avatar and name when signed in, "Log in" otherwise. */
function renderHeaderLink({ status, user }) {
  const link = $('#me-link');
  link.innerHTML = status === 'signed-in'
    ? `${avatarSvg(user.avatar, 'av av-nav')}<span class="me-name">${escapeHtml(user.displayName)}</span>`
    : status === 'guest' ? 'Log in' : 'Profile';
}

export const openProfile = renderProfilePage;

export function initProfile() {
  renderHeaderLink(getSession());
  onSessionChange((session) => {
    renderHeaderLink(session);
    if (!$('#profile').hidden) renderProfilePage();
  });
}
