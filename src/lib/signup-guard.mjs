const hits = new Map();

export function clientKey(request) {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
  return ip.slice(0, 80);
}

export function rateLimit(key, limit = 8, windowMs = 10 * 60 * 1000, now = Date.now()) {
  const current = hits.get(key) || [];
  const recent = current.filter(stamp => now - stamp < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function resetRateLimit() {
  hits.clear();
}
