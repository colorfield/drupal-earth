const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** "mexico_city" -> "Mexico City". */
const titleCase = (key: string) => key.split(/[_-]/).map(capitalize).join(' ')

/** Short display names for countries whose official name is unwieldy. */
const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States',
  GB: 'United Kingdom',
  IR: 'Iran',
  KR: 'South Korea',
  MD: 'Moldova',
  VE: 'Venezuela',
  BO: 'Bolivia',
  SH: 'Saint Helena',
  RU: 'Russia',
  SY: 'Syria',
  PS: 'Palestine',
  SZ: 'Eswatini',
}

export function countryName(code: string, official: string): string {
  return COUNTRY_NAMES[code] ?? official
}

const CONTRIBUTION_LABELS: Record<string, string> = {
  irc: 'IRC',
  drupalorg: 'Drupal.org',
  drupalcon: 'DrupalCon',
  stackexchange: 'Stack Exchange',
  'drupalcon-north-america-2021-individual-sponsor': 'DrupalCon North America 2021 sponsor',
  'discover-drupal-mentor': 'Discover Drupal mentor',
}

export function contributionLabel(key: string): string {
  return CONTRIBUTION_LABELS[key] ?? capitalize(key.replace(/[_-]/g, ' '))
}

const EVENT_CITIES: Record<string, string> = {
  sf: 'San Francisco',
  dc: 'Washington, D.C.',
  losangeles: 'Los Angeles',
  neworleans: 'New Orleans',
  latinamerica: 'Latin America',
  northamerica: 'North America',
  szeged_hungary: 'Szeged',
  oscms: 'OSCMS Summit',
}

/** "portland_2013" -> "Portland 2013". */
export function eventName(key: string): string {
  const match = /^(.*)_(\d{4})$/.exec(key)
  if (!match) return titleCase(key)
  const [, city, year] = match
  return `${EVENT_CITIES[city] ?? titleCase(city)} ${year}`
}
