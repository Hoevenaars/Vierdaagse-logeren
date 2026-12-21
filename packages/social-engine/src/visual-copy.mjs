/** Short visual headlines and CTAs for the approved V2.2 templates.
 *  Captions keep the source text. The image only carries a compact headline and CTA.
 */

const COPY = Object.freeze({
  nl: {
    walkerCinematic: [
      'Vierdaagse lopen?\nWaar slaap jij?',
      'Waar slaap jij\ntijdens de Vierdaagse?',
      'Een slaapplek\ndicht bij de route.',
    ],
    walkerEditorial: {
      checklist: 'Waar let je op\nbij overnachten?',
      'start-early': 'Wanneer begin je\nmet zoeken?',
      'stay-types': 'Welke slaapplek\npast bij jou?',
      choosing: 'Hoe kies je\neen verblijf?',
    },
    providerCinematic: 'Jouw accommodatie.\nHun Vierdaagse.',
    providerEditorial: 'Zo bied je\nje slaapplek aan.',
    cta: {
      walkerCinematic: 'Vind jouw verblijf',
      walkerEditorial: 'Lees de tips',
      providerCinematic: 'Meld je accommodatie aan',
      providerEditorial: 'Lees hoe het werkt',
    },
    captionCta: {
      walker: 'Vergelijk campings op VierdaagseLogeren.nl.',
      provider: 'Bied je slaapplek aan op VierdaagseLogeren.nl.',
    },
  },
  en: {
    walkerCinematic: [
      'Walking the Four Days?\nWhere will you sleep?',
      'Where will you stay\nduring the marches?',
      'A place to sleep\nclose to the route.',
    ],
    walkerEditorial: {
      checklist: 'What should you check\nbefore you book?',
      'start-early': 'When should you\nstart looking?',
      'stay-types': 'Which stay\nfits your walk?',
      choosing: 'How do you choose\na place to stay?',
    },
    providerCinematic: 'Your accommodation.\nTheir Four Days.',
    providerEditorial: 'How to offer\nyour place to stay.',
    cta: {
      walkerCinematic: 'Find your stay',
      walkerEditorial: 'Read the tips',
      providerCinematic: 'List your stay',
      providerEditorial: 'See how it works',
    },
    captionCta: {
      walker: 'Compare stays on VierdaagseLogeren.nl.',
      provider: 'List your stay on VierdaagseLogeren.nl.',
    },
  },
  de: {
    walkerCinematic: [
      'Vierdaagse laufen?\nWo schläfst du?',
      'Wo schläfst du\nwährend der Vierdaagse?',
      'Ein Schlafplatz\nnah an der Strecke.',
    ],
    walkerEditorial: {
      checklist: 'Worauf achtest du\nbeim Übernachten?',
      'start-early': 'Wann beginnst du\nmit der Suche?',
      'stay-types': 'Welche Unterkunft\npasst zu dir?',
      choosing: 'Wie wählst du\neine Unterkunft?',
    },
    providerCinematic: 'Deine Unterkunft.\nIhre Vierdaagse.',
    providerEditorial: 'So bietest du\ndeinen Schlafplatz an.',
    cta: {
      walkerCinematic: 'Finde deine Unterkunft',
      walkerEditorial: 'Lies die Tipps',
      providerCinematic: 'Unterkunft anmelden',
      providerEditorial: 'So funktioniert es',
    },
    captionCta: {
      walker: 'Vergleiche Unterkünfte auf VierdaagseLogeren.nl.',
      provider: 'Biete deinen Schlafplatz auf VierdaagseLogeren.nl an.',
    },
  },
});

const EDUCATIONAL = new Set(['checklist', 'start-early', 'choosing']);

export function languageOf(value) {
  return value === 'en' || value === 'de' ? value : 'nl';
}

export function variantForContent(audience, angle, topic = '') {
  if (EDUCATIONAL.has(angle)) return 'editorial';
  if (audience === 'informative') return 'editorial';
  if (audience === 'provider' && /over-ons|faq|gids/.test(topic)) return 'editorial';
  return 'cinematic';
}

export function visualHeadline({ audience, angle, topic = '', language = 'nl', index = 0 }) {
  const pack = COPY[languageOf(language)];
  if (audience === 'provider') {
    return variantForContent(audience, angle, topic) === 'editorial' ? pack.providerEditorial : pack.providerCinematic;
  }
  if (variantForContent(audience, angle, topic) === 'editorial') {
    return pack.walkerEditorial[angle] || pack.walkerEditorial.checklist;
  }
  return pack.walkerCinematic[index % pack.walkerCinematic.length];
}

export function visualCta({ audience, angle, topic = '', language = 'nl' }) {
  const pack = COPY[languageOf(language)];
  const variant = variantForContent(audience, angle, topic);
  if (audience === 'provider') return variant === 'editorial' ? pack.cta.providerEditorial : pack.cta.providerCinematic;
  return variant === 'editorial' ? pack.cta.walkerEditorial : pack.cta.walkerCinematic;
}

export function captionCta(audience, language = 'nl') {
  const pack = COPY[languageOf(language)];
  return audience === 'provider' ? pack.captionCta.provider : pack.captionCta.walker;
}
