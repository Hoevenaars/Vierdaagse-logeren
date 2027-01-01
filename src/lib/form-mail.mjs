// Every form notification also goes to this inbox, next to OWNER_EMAIL.
import { signupOutcome } from './signup-outcome.mjs';
import { BRAND_SITE, brandAbsoluteUrl, officialBrandAsset } from './brand-assets.mjs';

export const FORM_COPY_EMAIL = 'contact@kopvast.nl';

const SITE = BRAND_SITE;
const LOGO = brandAbsoluteUrl(officialBrandAsset('horizontalPng'));

const COLOR = {
  primary: '#0F6E56',
  sand: '#F5EFE1',
  text: '#04342C',
  muted: '#526058',
  border: '#D9D2C0',
  line: '#E0E5DF',
  surface: '#F7F9F6',
  white: '#FFFFFF',
};

const headingFont = "'Fredoka','Trebuchet MS','Segoe UI',sans-serif";
const bodyFont = "'Inter','Segoe UI',system-ui,sans-serif";

const STAY = {
  other: 'Geen voorkeur',
  camping: 'Tent of caravan',
  camper: 'Camper',
  hotel: 'Hotel',
  bb: 'B&B',
  private: 'Bij iemand thuis / gastgezin',
  group: 'Groepsverblijf',
  holiday_home: 'Vakantiewoning',
};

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

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function filled(value) {
  if (typeof value === 'boolean') return true;
  if (value == null) return false;
  return String(value).trim() !== '';
}

function textValue(value) {
  if (typeof value === 'boolean') return value ? 'Ja' : 'Nee';
  return String(value).trim();
}

function htmlValue(value) {
  return escapeHtml(textValue(value)).replace(/\r\n|\r|\n/g, '<br>');
}

function safeHref(href) {
  if (typeof href !== 'string') return null;
  if (/^mailto:[^\s"'<>]+$/.test(href)) return href;
  try {
    const url = new URL(href);
    if (url.protocol === 'https:' && url.hostname === 'www.vierdaagselogeren.nl') return url.href;
  } catch {}
  return null;
}

function replyHref(address, subject) {
  if (typeof address !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim())) return null;
  return `mailto:${address.trim()}?subject=${encodeURIComponent(`Re: ${subject}`)}`;
}

const chrome = {
  nl: { footer: 'Onafhankelijke verblijfshulp voor wandelaars.', logo: 'Vierdaagse Logeren, naar de website', reply: 'Beantwoord de afzender' },
  en: { footer: 'Independent accommodation help for walkers.', logo: 'Vierdaagse Logeren, go to the website', reply: 'Reply to the sender' },
  de: { footer: 'Unabhängige Unterkunftshilfe für Wanderer.', logo: 'Vierdaagse Logeren, zur Website', reply: 'Absender antworten' },
};

/**
 * @param {{
 *   title: string,
 *   intro?: string,
 *   fields?: Array<{ label: string, value?: unknown }>,
 *   note?: string,
 *   replyTo?: string,
 *   replyLabel?: string,
 *   actions?: Array<{ href: string, label: string }>,
 *   pointsTitle?: string,
 *   points?: string[],
 *   summaryTitle?: string,
 *   locale?: string,
 * }} input
 */
export function renderNotification({ title, intro, fields = [], note, replyTo, replyLabel, actions = [], pointsTitle, points = [], summaryTitle, locale = 'nl' }) {
  const language = locale === 'en' || locale === 'de' ? locale : 'nl';
  const voice = chrome[language];
  const heading = String(title || 'Nieuw bericht').trim();
  const lead = intro ? String(intro).trim() : '';
  const rows = fields.filter(field => field && filled(field.value)).map(field => ({
    label: String(field.label),
    value: field.value,
  }));
  const links = [];
  const reply = replyHref(replyTo, heading);
  if (reply) links.push({ href: reply, label: replyLabel || voice.reply });
  for (const action of actions) {
    const href = safeHref(action?.href);
    if (href && action.label) links.push({ href, label: String(action.label) });
  }
  const aside = note ? String(note).trim() : '';
  const expectations = points.filter(point => String(point || '').trim());

  const lines = [heading];
  if (lead) lines.push(lead);
  if (expectations.length) {
    lines.push('');
    if (pointsTitle) lines.push(pointsTitle);
    lines.push(...expectations.map(point => String(point).trim()));
  }
  if (rows.length) {
    lines.push('');
    if (summaryTitle) lines.push(summaryTitle);
    lines.push(...rows.map(row => `${row.label}: ${textValue(row.value)}`));
  }
  if (aside) lines.push('', aside);
  if (links.length) lines.push('', ...links.map(link => `${link.label}: ${link.href}`));
  lines.push('', 'Vierdaagse Logeren', SITE);
  const text = lines.join('\n');

  const rowHtml = rows.map(row => `<tr>
    <td style="padding:0 0 16px;font-family:${bodyFont};">
      <p style="margin:0 0 4px;font-size:13px;line-height:1.4;font-weight:600;color:${COLOR.primary};">${escapeHtml(row.label)}</p>
      <p style="margin:0;font-size:16px;line-height:1.5;color:${COLOR.text};overflow-wrap:anywhere;">${htmlValue(row.value)}</p>
    </td>
  </tr>`).join('');

  const linkHtml = links.map(link => `<tr>
    <td style="padding:0 12px 12px 0;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td bgcolor="${COLOR.primary}" style="border-radius:8px;background:${COLOR.primary};">
            <a href="${escapeHtml(link.href)}" style="display:inline-block;padding:14px 18px;font-family:${bodyFont};font-size:16px;line-height:1.2;font-weight:600;color:${COLOR.sand};text-decoration:none;">${escapeHtml(link.label)}</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>`).join('');

  const preview = escapeHtml((lead || heading).replace(/\s+/g, ' ').slice(0, 140));
  const home = language === 'nl' ? `${SITE}/` : `${SITE}/${language}/`;
  const pointsHtml = expectations.length ? `<tr><td style="padding:0 32px 8px;font-family:${bodyFont};color:${COLOR.text};">
    ${pointsTitle ? `<h2 style="margin:0 0 10px;font-family:${headingFont};font-size:18px;line-height:1.3;font-weight:600;color:${COLOR.text};">${escapeHtml(pointsTitle)}</h2>` : ''}
    ${expectations.map(point => `<p style="margin:0 0 8px;font-size:16px;line-height:1.5;color:${COLOR.text};">${htmlValue(point)}</p>`).join('')}
  </td></tr>` : '';
  const summaryHtml = rows.length && summaryTitle ? `<tr><td style="padding:8px 32px 0;font-family:${bodyFont};"><h2 style="margin:0 0 12px;font-family:${headingFont};font-size:18px;line-height:1.3;font-weight:600;color:${COLOR.text};">${escapeHtml(summaryTitle)}</h2></td></tr>` : '';
  const html = `<!DOCTYPE html>
<html lang="${language}" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background:${COLOR.sand};">
  <div lang="${language}" dir="ltr">
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preview}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.sand}" style="background:${COLOR.sand};">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.white}" style="width:100%;max-width:560px;background:${COLOR.white};border:1px solid ${COLOR.border};border-radius:12px;">
            <tr><td height="4" bgcolor="${COLOR.primary}" style="height:4px;background:${COLOR.primary};font-size:0;line-height:0;">&nbsp;</td></tr>
            <tr>
              <td style="padding:24px 32px;border-bottom:1px solid ${COLOR.border};">
                <a href="${home}" style="text-decoration:none;">
                  <img src="${LOGO}" width="220" height="71" alt="${escapeHtml(voice.logo)}" style="display:block;border:0;width:220px;height:auto;max-width:220px;">
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 8px;font-family:${bodyFont};color:${COLOR.text};">
                <h1 style="margin:0 0 8px;font-family:${headingFont};font-size:26px;line-height:1.2;font-weight:600;letter-spacing:-0.01em;color:${COLOR.text};">${escapeHtml(heading)}</h1>
                ${lead ? `<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:${COLOR.muted};">${htmlValue(lead)}</p>` : ''}
              </td>
            </tr>
            ${pointsHtml}
            ${summaryHtml}
            ${rows.length ? `<tr><td style="padding:0 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rowHtml}</table></td></tr>` : ''}
            ${links.length ? `<tr><td style="padding:8px 32px 12px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0">${linkHtml}</table></td></tr>` : ''}
            ${aside ? `<tr><td style="padding:0 32px 28px;font-family:${bodyFont};font-size:14px;line-height:1.6;color:${COLOR.muted};">${htmlValue(aside)}</td></tr>` : `<tr><td style="padding-bottom:20px;font-size:0;line-height:0;">&nbsp;</td></tr>`}
            <tr>
              <td bgcolor="${COLOR.surface}" style="padding:20px 32px;background:${COLOR.surface};border-top:1px solid ${COLOR.line};font-family:${bodyFont};">
                <p style="margin:0 0 6px;font-size:13px;line-height:1.5;color:${COLOR.muted};">${escapeHtml(voice.footer)}</p>
                <p style="margin:0;font-size:13px;line-height:1.5;color:${COLOR.muted};">© 2026 Vierdaagse Logeren · <a href="mailto:contact@vierdaagselogeren.nl" style="color:${COLOR.primary};text-decoration:underline;">contact@vierdaagselogeren.nl</a></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;

  return { text, html };
}

function formatWhen(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Amsterdam',
  }).format(date);
}

export function renderSignupNotification(row) {
  const walker = row?.kind === 'walker';
  const subject = walker ? 'Nieuwe verblijfaanvraag' : 'Nieuw accommodatieaanbod';
  const labels = {
    entry_path: 'Pagina',
    referrer_host: 'Herkomst',
    utm_source: 'Bron',
    utm_medium: 'Medium',
    utm_campaign: 'Campagne',
  };
  const fields = [
    { label: 'Soort', value: walker ? 'Loper' : 'Aanbieder' },
    { label: 'Naam', value: row.name },
    { label: 'E-mail', value: row.email },
    { label: 'Telefoon', value: row.phone },
    { label: 'Verblijf', value: STAY[row.accommodation_type] || row.accommodation_type },
    { label: 'Personen', value: row.party_size },
    { label: 'Plaats', value: row.town },
    { label: 'Bericht', value: row.message },
    { label: 'Taal', value: row.locale === 'en' ? 'Engels' : row.locale === 'de' ? 'Duits' : 'Nederlands' },
    { label: 'Partnercontact', value: row.partner_contact_requested ? 'Gewenst' : 'Niet gewenst' },
    { label: 'Toestemmingsversie', value: row.consent_version },
    { label: 'Toestemming op', value: row.consented_at ? formatWhen(row.consented_at) : '' },
  ];
  if (row.attribution && typeof row.attribution === 'object') {
    const first = row.attribution.first && typeof row.attribution.first === 'object' ? row.attribution.first : row.attribution;
    const last = row.attribution.last_non_direct && typeof row.attribution.last_non_direct === 'object' ? row.attribution.last_non_direct : row.attribution.last;
    const pushTouch = (prefix, touch) => {
      if (!touch || typeof touch !== 'object') return;
      const map = {
        source: prefix + 'bron',
        medium: prefix + 'medium',
        campaign: prefix + 'campagne',
        content: prefix + 'content',
        referrer_host: prefix + 'herkomst',
        landing_page: prefix + 'landing',
        channel: prefix + 'kanaal',
      };
      for (const [key, label] of Object.entries(map)) {
        if (touch[key]) fields.push({ label, value: touch[key] });
      }
    };
    if (row.attribution.v === 2) {
      pushTouch('Eerste ', first);
      if (last && JSON.stringify(last) !== JSON.stringify(first)) pushTouch('Laatste ', last);
    } else {
      for (const [key, value] of Object.entries(row.attribution)) {
        fields.push({ label: labels[key] || key, value });
      }
    }
    if (row.attribution_capture) fields.push({ label: 'Attributiestatus', value: row.attribution_capture });
  }
  return {
    subject,
    ...renderNotification({
      title: subject,
      intro: walker
        ? 'Een loper zoekt een verblijf via vierdaagselogeren.nl.'
        : 'Een aanbieder meldt een verblijf aan via vierdaagselogeren.nl.',
      fields,
      replyTo: row.email,
    }),
  };
}

const TEAM = 'contact@vierdaagselogeren.nl';

export function renderSignupConfirmation(row) {
  const outcome = signupOutcome(row?.kind, row?.locale);
  const labels = outcome.labels;
  return {
    subject: outcome.subject,
    to: row.email,
    replyTo: TEAM,
    ...renderNotification({
      locale: row?.locale,
      title: outcome.title,
      intro: outcome.emailIntro(row.name),
      pointsTitle: outcome.pointsTitle,
      points: outcome.points,
      summaryTitle: outcome.summaryTitle,
      fields: [
        { label: labels.name, value: row.name },
        { label: labels.email, value: row.email },
        { label: labels.phone, value: row.phone },
        { label: labels.stay, value: outcome.stayName(row.accommodation_type) },
        { label: labels.people, value: row.party_size },
        { label: labels.town, value: row.town },
        { label: labels.message, value: row.message },
      ],
      note: outcome.note,
      replyTo: TEAM,
      replyLabel: outcome.ask,
      actions: [{ href: outcome.guideHref, label: outcome.guideLabel }],
    }),
  };
}
