/** Fact-safe copy. Rewrites wording. Does not invent prices, availability or places. */

const PRICE = /€\s?\d+|\b\d+\s?(euro|eur)\b|\b(prijs|prijzen|tarief|korting|goedkoop|price|prices|cheap|discount|preis|preise|günstig|rabatt)\b/i;
const AVAILABILITY = /\b(beschikbaar\w*|volgeboekt\w*|uitverkocht|nog plek|available|availability|sold out|fully booked|verfügbar|ausgebucht)\b/i;
const REVIEW = /\b(review|★★★★|sterren|gasten zeggen|wij vonden|guests say|bewertung|gäste sagen)\b/i;
const CONTACT = /\b(\+31|0\d{1,3}[- ]?\d{6,8}|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})\b/i;
const COMMERCIAL = /\b(beste|goedkoop|goedkoper|goedkoopste|nummer 1|garantie|altijd plek|best price|cheap|cheaper|cheapest|guaranteed|beste preis|günstig|günstiger|immer frei)\b/i;
const TIME = /\b(20\d{2}|januari|februari|maart|april|mei|juni|juli|augustus|january|february|march|april|may|june|july|august|januar|februar|märz|mai|juni|juli)\b/i;

export function extractFacts(source) {
  const text = String(source || '');
  return {
    prices: text.match(new RegExp(PRICE, 'gi')) || [],
    availability: AVAILABILITY.test(text),
    contacts: text.match(new RegExp(CONTACT, 'gi')) || [],
  };
}

function sentences(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
}

export function findUnconfirmedClaims(text, source) {
  const sourceFacts = extractFacts(source);
  const warnings = [];
  for (const price of String(text).match(new RegExp(PRICE, 'gi')) || []) {
    if (!sourceFacts.prices.map((item) => item.toLowerCase()).includes(price.toLowerCase())) {
      warnings.push(`Onbevestigde prijsclaim: ${price}`);
    }
  }
  if (AVAILABILITY.test(text) && !sourceFacts.availability) warnings.push('Beschikbaarheid zonder bron.');
  if (REVIEW.test(text) && !REVIEW.test(source)) warnings.push('Review of ervaring zonder bron.');
  if (CONTACT.test(text) && extractFacts(text).contacts.some((item) => !sourceFacts.contacts.includes(item))) {
    warnings.push('Contactgegeven zonder bron.');
  }
  if (COMMERCIAL.test(text)) warnings.push('Commerciële claim is niet verifieerbaar.');
  if (TIME.test(text)) warnings.push('Tijdsgevoelige claim; controleer actualiteit.');
  return warnings;
}

function tidy(text) {
  let value = String(text || '').replace(/\s+/g, ' ').trim();
  value = value.replace(/\s+([,.!?])/g, '$1');
  if (value && !/[.!?]$/.test(value)) value += '.';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function optimizeCopy(source, audience = 'walker', platform = 'instagram', requiredTail = '', language = 'nl') {
  if (process.env.SOCIAL_AI_PROVIDER) {
    throw new Error('Een betaalde AI-provider mag niet stilzwijgend worden ingeschakeld.');
  }
  const original = String(source || '').trim();
  if (!original) {
    return {
      caption: '',
      headline: '',
      cta: '',
      hashtags: [],
      warnings: ['Tekst ontbreekt.'],
      needsInput: true,
      sourceText: original,
      sources: [],
      mode: 'fallback',
    };
  }
  const kept = [];
  const warnings = [];
  for (const sentence of sentences(original)) {
    const claimWarnings = findUnconfirmedClaims(sentence, original);
    if (claimWarnings.length) warnings.push(...claimWarnings);
    else kept.push(tidy(sentence));
  }
  if (!kept.length) {
    return {
      caption: '',
      headline: '',
      cta: '',
      hashtags: [],
      warnings: warnings.length ? warnings : ['Onvoldoende bevestigde informatie.'],
      needsInput: true,
      sourceText: original,
      sources: [{ type: 'owner_text', text: original }],
      mode: 'fallback',
    };
  }
  const lang = language === 'en' || language === 'de' ? language : 'nl';
  const cta = audience === 'provider'
    ? (lang === 'en' ? 'List your stay on VierdaagseLogeren.nl.' : lang === 'de' ? 'Biete deinen Schlafplatz auf VierdaagseLogeren.nl an.' : 'Bied je slaapplek aan op VierdaagseLogeren.nl.')
    : (lang === 'en' ? 'Compare stays on VierdaagseLogeren.nl.' : lang === 'de' ? 'Vergleiche Unterkünfte auf VierdaagseLogeren.nl.' : 'Vergelijk campings op VierdaagseLogeren.nl.');
  const hashtags = audience === 'provider'
    ? ['#VierdaagseLogeren', lang === 'en' ? '#listyourstay' : lang === 'de' ? '#unterkunftanbieten' : '#slaapplekaanbieden']
    : ['#VierdaagseLogeren', '#Vierdaagse'];
  let body = kept.join(' ');
  const limit = platform === 'instagram' ? 180 : 400;
  if (requiredTail && !body.includes(requiredTail)) body = `${body} ${requiredTail}`.trim();
  if (requiredTail && body.length > limit) {
    const withoutTail = body.replace(requiredTail, '').trim();
    const sentences = withoutTail.split(/(?<=[.!?])\s+/).filter(Boolean);
    let head = '';
    for (const sentence of sentences) {
      const next = `${head ? `${head} ` : ''}${sentence} ${requiredTail}`.trim();
      if (next.length > limit) break;
      head = head ? `${head} ${sentence}` : sentence;
    }
    body = `${head} ${requiredTail}`.trim();
  }
  if (body.length > limit) {
    const sentences = body.split(/(?<=[.!?])\s+/);
    let keptBody = '';
    for (const sentence of sentences) {
      const next = keptBody ? `${keptBody} ${sentence}` : sentence;
      if (next.length > limit) break;
      keptBody = next;
    }
    body = keptBody || body.slice(0, limit);
  }
  const caption = `${body} ${cta} ${hashtags.join(' ')}`.trim();
  const headline = kept[0].replace(/[.!?]$/, '');
  return {
    caption,
    headline,
    cta,
    hashtags,
    warnings,
    needsInput: false,
    sourceText: original,
    sources: [{ type: 'owner_text', text: original }],
    mode: 'fallback',
  };
}
