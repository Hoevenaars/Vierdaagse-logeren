/** Public social profiles for Vierdaagse Logeren.
 *  These URLs are safe for the website. Tokens stay in server env or local studio storage.
 */

export const INSTAGRAM_ACCOUNT = Object.freeze({
  username: 'vierdaagselogeren',
  url: 'https://www.instagram.com/vierdaagselogeren/',
  label: 'Instagram',
});

export const SOCIAL_PROFILES = Object.freeze([INSTAGRAM_ACCOUNT.url]);

export function instagramProfileLabel(locale = 'nl') {
  if (locale === 'de') return 'Vierdaagse Logeren auf Instagram';
  if (locale === 'en') return 'Vierdaagse Logeren on Instagram';
  return 'Instagram van Vierdaagse Logeren';
}
