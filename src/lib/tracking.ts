import { readAttribution } from './lead-attribution.mjs';
import type { TRACK_EVENTS } from './track-events.mjs';

export type TrackEvent = (typeof TRACK_EVENTS)[number];

export function currentAttribution() {
  if (typeof location === 'undefined') return null;
  return readAttribution(location.href, typeof document !== 'undefined' ? document.referrer : '');
}

export function trackBrowserEvent(event: TrackEvent, payload: Record<string, string | number | null | undefined> = {}): void {
  const attribution = currentAttribution();
  const body = JSON.stringify({
    event,
    ...payload,
    path: typeof location !== 'undefined' ? location.pathname : undefined,
    attribution,
  });

  try {
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
      return;
    }
  } catch {
    // Fall through to fetch.
  }

  void fetch('/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

export function bootMeasurement(): void {
  if (typeof window === 'undefined' || typeof location === 'undefined') return;
  const browser = window as Window & { __vlMeasurement?: boolean };
  if (browser.__vlMeasurement) return;
  browser.__vlMeasurement = true;
  if (/^\/(?:admin|studio|api)(?:\/|$)/.test(location.pathname)) return;
  trackBrowserEvent('page_view');
  if (isLanding()) trackBrowserEvent('landing');
}

function isLanding(): boolean {
  try {
    const url = new URL(location.href);
    if (url.searchParams.get('vl_entry') || url.searchParams.get('vl_fp')) return false;
    if (!document.referrer) return true;
    return new URL(document.referrer).origin !== url.origin;
  } catch {
    return true;
  }
}

export function bindFormFunnel(form: HTMLFormElement, kind: 'walker' | 'provider'): void {
  const marked = form as HTMLFormElement & { __vlFunnel?: boolean };
  if (marked.__vlFunnel) return;
  marked.__vlFunnel = true;
  let started = false;
  form.addEventListener('focusin', () => {
    if (started) return;
    started = true;
    trackBrowserEvent('form_started', { kind });
    if (kind === 'provider') trackBrowserEvent('provider_form_start');
  });
}
