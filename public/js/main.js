// The app's front door: sets up each part of the page, then starts routing.
import { defineRoute, navigate, startRouter } from './core/router.js';
import { initSoundToggle } from './core/sound.js';
import { initWheyOff, openWheyOff } from './games/whey-off/whey-off.js';
import { initCountdown } from './home/countdown.js';
import { initPoster } from './home/poster.js';
import { initHub } from './hub/hub.js';
import { migrateLegacySaves } from './progress/device-saves.js';
import { initProfile, openProfile } from './profile/profile-page.js';
import { loadSession } from './profile/session.js';

migrateLegacySaves();

initSoundToggle();
initPoster();
initCountdown({ onFinished: () => navigate('games') });
initHub();
initWheyOff();
initProfile();

defineRoute('home', 'home');
defineRoute('games', 'hub');
defineRoute('whey-off', 'play', openWheyOff);
defineRoute('profile', 'profile', openProfile);

// Find out who is playing before showing a page, so Whey Off loads the right saves.
await loadSession();
startRouter({ fallback: 'home' });
