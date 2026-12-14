// The games hub: one card per game, plus the vault of 134 games to come.
import { $ } from '../core/dom.js';
import { tone } from '../core/sound.js';
import { say } from '../core/toast.js';

// Paste the Cheese Quiz link here when you have it, e.g. 'https://example.com/cheese-quiz'
const QUIZ_URL = '';
const TOTAL_GAMES = 138;
const NOT_YET_QUIPS = ['still aging in the cave', 'needs more cheese', 'the pickles are thinking about it', 'a goldfish ate the code', 'not melted yet', 'brie patient'];

const GAMES = [
 {n: 4, name: 'Whey Off', tag: 'new · play today', live: true, desc: 'A daily cheese eyeball test. Judge a wedge, count Swiss holes from memory, cut an exact share, remix a colour and hold the press for just the right time.',
  art: `<svg viewBox="0 0 300 170"><rect width="300" height="170" fill="#fff3a8"/><path d="M110 85L166.2 111.2A62 62 0 1 1 166.2 58.8Z" fill="#ffd23f" stroke="#3a0a2a" stroke-width="4" stroke-linejoin="round"/><circle cx="88" cy="62" r="9" fill="#f0a800"/><circle cx="96" cy="112" r="11" fill="#f0a800"/><circle cx="70" cy="92" r="6" fill="#f0a800"/><path d="M130 85L186.2 58.8A62 62 0 0 1 186.2 111.2Z" fill="#ffe27a" stroke="#3a0a2a" stroke-width="4" stroke-linejoin="round"/><path d="M155 73.3A28 28 0 0 1 155 96.7" fill="none" stroke="#ff2d8a" stroke-width="4" stroke-dasharray="5 4"/><text x="250" y="104" font-family="Chewy,cursive" font-size="50" text-anchor="middle" fill="#ff2d8a" stroke="#3a0a2a" stroke-width="1.5">?°</text></svg>`},
 {n: 1, name: 'Cheddar Breaker', tag: 'in the oven', desc: 'Bounce a wheel of cheese around a maze of blocks. Smash only the blocks that match your colour, and never touch the mouldy ones.',
  art: `<svg viewBox="0 0 300 170"><rect width="300" height="170" fill="#fff3a8"/>${[0,1,2,3,4,5,6,7].map(i => [0,1,2].map(j => `<rect x="${14+i*35}" y="${14+j*26}" width="30" height="21" rx="5" fill="${['#ff2d8a','#6db33f','#3b77d8','#ff8c1a'][(i+j)%4]}" stroke="#3a0a2a" stroke-width="3"/>`).join('')).join('')}<rect x="120" y="128" width="30" height="21" rx="5" fill="#7a8f3a" stroke="#3a0a2a" stroke-width="3"/><circle cx="210" cy="118" r="16" fill="#ffd23f" stroke="#e6399b" stroke-width="4"/><circle cx="205" cy="114" r="3" fill="#f0a800"/><circle cx="215" cy="122" r="4" fill="#f0a800"/><path d="M196 104l-30-26" stroke="#e6399b" stroke-width="3" stroke-dasharray="5 5"/></svg>`},
 {n: 2, name: 'Curdle', tag: 'in the oven', desc: 'Guess the secret five-letter cheese word in six tries. Cheddar tiles for the right spot, pickle tiles for the wrong spot.',
  art: `<svg viewBox="0 0 300 170"><rect width="300" height="170" fill="#fff3a8"/>${[['B','R','I','E','S'],['G','O','U','D','A']].map((w,j) => w.map((l,i) => `<rect x="${28+i*50}" y="${22+j*66}" width="44" height="54" rx="8" fill="${j ? '#ffd23f' : ['#6db33f','#ccc','#ccc','#6db33f','#ccc'][i]}" stroke="#3a0a2a" stroke-width="3"/><text x="${50+i*50}" y="${61+j*66}" font-family="Chewy,cursive" font-size="32" text-anchor="middle" fill="#3a0a2a">${l}</text>`).join('')).join('')}</svg>`},
 {n: 3, name: 'The Cheese Quiz', tag: 'the original', desc: 'The one that started it all. Which cheese are you, really? Find out in our classic quiz.', quiz: true,
  art: `<svg viewBox="0 0 300 170"><rect width="300" height="170" fill="#fff3a8"/><use href="#s-chz" x="70" y="20" width="160" height="130"/><text x="150" y="112" font-family="Chewy,cursive" font-size="70" text-anchor="middle" fill="#e6399b" stroke="#3a0a2a" stroke-width="2">?</text><use href="#s-star" x="22" y="20" width="34" height="34"/><use href="#s-star" x="240" y="110" width="28" height="28"/></svg>`}
];

function renderCards() {
const safeUrl = /^https?:\/\//i.test(QUIZ_URL) ? QUIZ_URL.replace(/"/g, '%22') : '';
$('#cards').innerHTML = GAMES.map(x => `<article class="card${x.live ? ' live' : ''}"><span class="no">#${x.n}</span><div class="art">${x.art}</div><span class="tag${x.live ? ' new' : ''}">${x.tag}</span><h3>${x.name}</h3><p>${x.desc}</p>${
 x.live ? `<a class="btn hot" href="#whey-off">Play today's cheese</a>`
 : x.quiz ? (safeUrl ? `<a class="btn" href="${safeUrl}" target="_blank" rel="noopener">Take the quiz</a>` : `<span class="btn" aria-disabled="true">Link coming soon</span>`)
 : `<button class="btn soon" type="button" data-n="${x.n}">Coming soon</button>`}</article>`).join('');
}

function renderVault() {
 const first = GAMES.length + 1;
 $('#tiles').innerHTML = Array.from({ length: TOTAL_GAMES - GAMES.length }, (_, i) => `<button class="tile" type="button" data-n="${i + first}" aria-label="Game ${i + first}, not made yet">${i + first}</button>`).join('');
}

/** Clicking a game that isn't made yet gives it a wiggle and a quip. */
function handleNotYetClicks() {
 document.addEventListener('click', (event) => {
  const tile = event.target.closest('.tile, .soon'); if (!tile) return;
  const n = tile.dataset.n; tile.classList.remove('wig'); void tile.offsetWidth; tile.classList.add('wig');
  tone('square', 300, 120, .15, .1); say(`Game #${n}: ${NOT_YET_QUIPS[n % NOT_YET_QUIPS.length]}`);
 });
}

export function initHub() {
 renderCards();
 renderVault();
 handleNotYetClicks();
}
