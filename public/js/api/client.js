// Talks to the 138 server. Every function returns the parsed JSON answer or
// throws: ApiError when the server said no, ServerUnavailableError when there
// is no server at all (the page was opened as a plain file, or from a host
// that only serves the frontend).

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message || 'Something went wrong.');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export class ServerUnavailableError extends Error {
  constructor() {
    super('The 138 server isn’t reachable right now.');
    this.name = 'ServerUnavailableError';
  }
}

const API_ROOT = '/api';

async function request(method, path, body) {
  if (location.protocol === 'file:') throw new ServerUnavailableError();

  let response;
  try {
    response = await fetch(API_ROOT + path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ServerUnavailableError();
  }

  if (response.status === 204) return null;
  // A static host answers /api/... with an HTML 404 page: that means no server.
  if (!response.headers.get('content-type')?.includes('application/json')) throw new ServerUnavailableError();

  const payload = await response.json();
  if (!response.ok) throw new ApiError(response.status, payload.error?.code, payload.error?.message);
  return payload;
}

const enc = encodeURIComponent;

export const api = {
  getSession: () => request('GET', '/auth/session'),
  signUp: ({ username, password, displayName, avatar }) =>
    request('POST', '/auth/signup', { username, password, displayName, avatar }),
  logIn: (username, password) => request('POST', '/auth/login', { username, password }),
  logOut: () => request('POST', '/auth/logout'),

  updateProfile: (changes) => request('PATCH', '/me', changes),

  listSaves: (gameId) => request('GET', `/games/${enc(gameId)}/saves`),
  getSave: (gameId, slot) => request('GET', `/games/${enc(gameId)}/saves/${enc(slot)}`),
  putSave: (gameId, slot, data) => request('PUT', `/games/${enc(gameId)}/saves/${enc(slot)}`, { data }),
};
