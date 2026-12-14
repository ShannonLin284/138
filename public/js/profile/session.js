// Who is playing right now. Other modules read the state with getSession()
// and hear about changes (log in, log out, profile edits) via onSessionChange().
//
// status is one of:
//   'loading'    still asking the server
//   'guest'      server is up, nobody logged in
//   'signed-in'  state.user is the player
//   'offline'    no server: guest play only, progress stays on this device
import { api, ServerUnavailableError } from '../api/client.js';

const listeners = new Set();
let state = Object.freeze({ status: 'loading', user: null });

export const getSession = () => state;
export const isSignedIn = () => state.status === 'signed-in';

/** Calls `listener(state)` on every change. Returns a function to stop listening. */
export function onSessionChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setSession(status, user = null) {
  state = Object.freeze({ status, user });
  listeners.forEach((listener) => listener(state));
}

export async function loadSession() {
  try {
    const { user } = await api.getSession();
    setSession(user ? 'signed-in' : 'guest', user);
  } catch (error) {
    if (!(error instanceof ServerUnavailableError)) console.warn('Could not load the session', error);
    setSession('offline');
  }
}

export async function signUp(details) {
  const { user } = await api.signUp(details);
  setSession('signed-in', user);
  return user;
}

export async function logIn(username, password) {
  const { user } = await api.logIn(username, password);
  setSession('signed-in', user);
  return user;
}

export async function logOut() {
  await api.logOut();
  setSession('guest');
}

export async function updateProfile(changes) {
  const { user } = await api.updateProfile(changes);
  setSession('signed-in', user);
  return user;
}
