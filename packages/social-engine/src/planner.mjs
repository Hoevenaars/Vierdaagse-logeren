const SLOT_HOUR = 10;
const PUBLISH_DAYS = new Set([1, 2, 3, 4, 5]);

function amsterdamParts(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

export function amsterdamSlot(day, hour) {
  const stamp = `${day}T${String(hour).padStart(2, '0')}:00:00`;
  const guess = new Date(`${stamp}+01:00`);
  const parts = amsterdamParts(guess);
  const local = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00`;
  if (local.startsWith(day) && Number(parts.hour) === hour) return guess.toISOString();
  return new Date(`${stamp}+02:00`).toISOString();
}

export function planSlots(startDate, endDate, count, existing = []) {
  const taken = new Set(existing.filter(Boolean));
  const slots = [];
  const start = new Date(`${startDate}T00:00:00+01:00`);
  const end = new Date(`${endDate}T23:59:59+01:00`);
  for (let cursor = new Date(start); cursor <= end && slots.length < count; cursor = new Date(cursor.getTime() + 86400000)) {
    const parts = amsterdamParts(cursor);
    const day = `${parts.year}-${parts.month}-${parts.day}`;
    const weekday = new Date(`${day}T12:00:00+01:00`).getUTCDay();
    if (!PUBLISH_DAYS.has(weekday)) continue;
    const iso = amsterdamSlot(day, SLOT_HOUR);
    if (!taken.has(iso)) {
      taken.add(iso);
      slots.push(iso);
    }
  }
  return slots;
}

export function audiencePlan(total, walkerShare = 3, providerShare = 2) {
  const unit = walkerShare + providerShare;
  const weeks = Math.max(1, Math.ceil(total / unit));
  const plan = [];
  for (let i = 0; i < weeks && plan.length < total; i += 1) {
    for (let w = 0; w < walkerShare && plan.length < total; w += 1) plan.push('walker');
    for (let p = 0; p < providerShare && plan.length < total; p += 1) plan.push('provider');
  }
  return plan;
}
