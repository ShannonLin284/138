// Checks for everything a player can send us. Each function returns the
// cleaned-up value or throws a 400 error with a message we can show the player.
import { badRequest } from './http-error.js';

// Keep in step with public/js/profile/avatars.js
export const AVATARS = Object.freeze(['chz', 'fish', 'pick', 'py', 'java', 'star']);

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/i;
const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/; // game ids and save slots
export const MAX_SAVE_BYTES = 16 * 1024;

const asText = (value) => (typeof value === 'string' ? value.trim() : '');

export function validateUsername(value) {
  const username = asText(value);
  if (!USERNAME_PATTERN.test(username)) {
    throw badRequest('Usernames are 3 to 20 letters, numbers or underscores.', 'invalid_username');
  }
  return username;
}

export function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 200) {
    throw badRequest('Passwords need at least 8 characters.', 'invalid_password');
  }
  return value;
}

export function validateDisplayName(value) {
  const name = asText(value).replace(/\s+/g, ' ');
  if (name.length < 1 || name.length > 30) {
    throw badRequest('Display names are 1 to 30 characters.', 'invalid_display_name');
  }
  return name;
}

export function validateAvatar(value) {
  if (!AVATARS.includes(value)) throw badRequest('Pick one of the cheese-approved avatars.', 'invalid_avatar');
  return value;
}

export function validateGameId(value) {
  if (!ID_PATTERN.test(String(value))) throw badRequest('That game id looks wrong.', 'invalid_game');
  return value;
}

export function validateSlot(value) {
  if (!ID_PATTERN.test(String(value))) throw badRequest('That save slot looks wrong.', 'invalid_slot');
  return value;
}

/** Save data must be a plain JSON object, and not a huge one. */
export function validateSaveData(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw badRequest('Save data must be a JSON object.', 'invalid_save');
  }
  const json = JSON.stringify(value);
  if (Buffer.byteLength(json) > MAX_SAVE_BYTES) {
    throw badRequest('That save is too big.', 'save_too_big');
  }
  return json;
}
