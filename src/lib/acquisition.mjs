export const ACQUISITION_STATUSES = [
  'nieuw',
  'gekwalificeerd',
  'klaar_voor_benadering',
  'benaderd',
  'reactie_ontvangen',
  'geinteresseerd',
  'aangemeld',
  'geactiveerd',
  'niet_geinteresseerd',
  'niet_meer_benaderen',
];

export function normalizeProspectKey(prospect) {
  const website = String(prospect.website || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
  const name = String(prospect.company_name || prospect.name || '').trim().toLowerCase();
  const town = String(prospect.town || '').trim().toLowerCase();
  return website || `${name}|${town}`;
}

export function dedupeProspects(prospects) {
  const seen = new Set();
  const unique = [];
  for (const prospect of prospects || []) {
    const key = normalizeProspectKey(prospect);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(prospect);
  }
  return unique;
}

export function parseProspectCsv(text) {
  const lines = String(text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(item => item.trim().toLowerCase());
  return lines.slice(1).map(line => {
    const cells = line.split(',').map(item => item.trim());
    const row = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] || '';
    });
    return {
      company_name: row.company_name || row.bedrijfsnaam || row.name || '',
      website: row.website || '',
      accommodation_type: row.accommodation_type || row.type || 'other',
      town: row.town || row.plaats || '',
      source: row.source || row.herkomst || 'csv',
    };
  }).filter(row => row.company_name);
}

export function draftOutreach(prospect, stats, locale = 'nl') {
  const name = prospect.contact_name || prospect.company_name || 'heer/mevrouw';
  const town = prospect.town || 'jullie omgeving';
  const demand = stats?.available
    ? `Op dit moment zoeken ${stats.groups} groepen in totaal ${stats.beds} slaapplaatsen.`
    : 'Op dit moment ontvangen wij zoekaanvragen van lopers waarvoor we passende accommodaties zoeken.';
  if (locale !== 'nl') {
    return {
      subject: 'Four Days Marchers are looking for accommodation nearby',
      body: `Hello ${name},\n\nVia Vierdaagse Logeren we help walkers who still need accommodation during the Nijmegen Four Days Marches.\n\n${demand} ${prospect.company_name} may be a suitable fit.\n\nRegistration is free and you decide which requests are interesting.\n\nhttps://www.vierdaagselogeren.nl/verblijf-aanbieden/\n\nKind regards,\nNick\nVierdaagse Logeren`,
      send: false,
    };
  }
  return {
    subject: 'Vierdaagselopers zoeken accommodatie in jullie omgeving',
    body: `Hoi ${name},\n\nVia Vierdaagse Logeren helpen wij wandelaars die tijdens de Nijmeegse Vierdaagse nog een accommodatie zoeken.\n\n${demand} ${prospect.company_name} in ${town} lijkt daar mogelijk goed bij aan te sluiten.\n\nWe brengen lopers en accommodatieaanbieders met elkaar in contact. Aanmelden is gratis en jullie bepalen zelf welke aanvragen interessant zijn.\n\nMocht je tijdens de Vierdaagse nog een slaapplek beschikbaar hebben, dan kunnen jullie je hier vrijblijvend aanmelden:\n\nhttps://www.vierdaagselogeren.nl/verblijf-aanbieden/\n\nGroet,\n\nNick\nVierdaagse Logeren`,
    send: false,
    legalNote: 'Concept. Niet versturen zonder geldige grondslag, toestemming of toepasselijke wettelijke uitzondering.',
  };
}
