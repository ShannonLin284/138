// The little dark pill that pops up at the bottom of the screen.
import { $ } from './dom.js';

const SHOW_MS = 2200;
let hideTimer = 0;

export function say(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('on');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => toast.classList.remove('on'), SHOW_MS);
}
