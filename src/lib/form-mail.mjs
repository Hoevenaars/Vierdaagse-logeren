// Every form notification also goes to this inbox, next to OWNER_EMAIL.
export const FORM_COPY_EMAIL = 'contact@kopvast.nl';

export function notificationRecipients(ownerEmail) {
  const owner = typeof ownerEmail === 'string' ? ownerEmail.trim() : '';
  const to = [];
  const seen = new Set();
  for (const address of [owner, FORM_COPY_EMAIL]) {
    const key = address.toLowerCase();
    if (!address || seen.has(key)) continue;
    seen.add(key);
    to.push(address);
  }
  return { to };
}
