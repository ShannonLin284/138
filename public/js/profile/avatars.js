// The doodles a player can pick as their avatar.
// Keep the ids in step with AVATARS in server/lib/validate.js.
export const AVATARS = Object.freeze([
  { id: 'chz', label: 'Cheese wedge' },
  { id: 'fish', label: 'Goldfish' },
  { id: 'pick', label: 'Pickle' },
  { id: 'py', label: 'Python' },
  { id: 'java', label: 'Java' },
  { id: 'star', label: 'Star' },
]);

export const DEFAULT_AVATAR = 'chz';

/** An avatar drawn from the page's shared SVG doodles. */
export function avatarSvg(id, className = 'av') {
  const known = AVATARS.some((avatar) => avatar.id === id) ? id : DEFAULT_AVATAR;
  return `<svg class="${className}" viewBox="0 0 100 100" aria-hidden="true"><use href="#s-${known}" width="100" height="100"/></svg>`;
}
