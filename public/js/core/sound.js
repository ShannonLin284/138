// Sound effects, made on the spot with the Web Audio API (no audio files).
import { $ } from './dom.js';

let audio = null;
let soundOn = true;

function audioContext() {
  if (!soundOn) return null;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch {
    audio = null;
  }
  return audio;
}

/** A beep that slides from frequency f1 to f2. */
export function tone(type, f1, f2, dur, vol = 0.2, delay = 0) {
  const a = audioContext(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}

/** A burst of filtered static: fireworks and splashes. */
export function noise(dur, freq, vol = 0.3, delay = 0, sweep = 0) {
  const a = audioContext(); if (!a) return;
  const t = a.currentTime + delay, n = a.sampleRate * dur | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'lowpass';
  f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(a.destination); s.start(t);
}

/** Hooks up the speaker button in the header. */
export function initSoundToggle() {
  $('#snd').addEventListener('click', (event) => {
    soundOn = !soundOn;
    const button = event.currentTarget;
    button.setAttribute('aria-pressed', soundOn);
    button.setAttribute('aria-label', soundOn ? 'Sound on' : 'Sound off');
  });
}
