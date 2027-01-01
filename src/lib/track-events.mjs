export const TRACK_EVENTS = [
  'landing',
  'page_view',
  'form_started',
  'form_submitted',
  'signup_completed',
  'impression',
  'result_click',
  'provider_view',
  'outbound_booking_click',
  'lead',
  'alert',
  'provider_page_view',
  'provider_cta_click',
  'provider_form_start',
  'provider_form_error',
  'provider_form_submit',
  'provider_verified',
  'provider_activated',
  'match_created',
  'match_accepted',
  'match_completed',
  'cta_click',
];

export const FUNNEL_EVENTS = ['landing', 'form_started', 'form_submitted', 'signup_completed'];

export function isTrackEvent(value) {
  return TRACK_EVENTS.includes(value);
}

export function isBotAgent(userAgent) {
  return /bot|crawl|spider|slurp|facebookexternalhit|preview|pingdom|lighthouse/i.test(String(userAgent || ''));
}
