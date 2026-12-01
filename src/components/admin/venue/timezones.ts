import type { Locale } from '@/i18n';

/**
 * About thirty IANA time zones, enough for the places restaurants here are run from. The id is what is stored; the label is made
 * from a city, the country in the person's language, and the zone's offset from UTC right now (so London reads +0 in winter and
 * +1 in summer). A restaurant saved with a zone that is not here still shows it, as one extra option.
 */
const ZONES: { id: string; city: string; region: string | null }[] = [
  { id: 'Asia/Kolkata', city: 'Kolkata', region: 'IN' },
  { id: 'Asia/Colombo', city: 'Colombo', region: 'LK' },
  { id: 'Asia/Kathmandu', city: 'Kathmandu', region: 'NP' },
  { id: 'Asia/Dhaka', city: 'Dhaka', region: 'BD' },
  { id: 'Asia/Karachi', city: 'Karachi', region: 'PK' },
  { id: 'Asia/Dubai', city: 'Dubai', region: 'AE' },
  { id: 'Asia/Riyadh', city: 'Riyadh', region: 'SA' },
  { id: 'Asia/Qatar', city: 'Doha', region: 'QA' },
  { id: 'Asia/Bangkok', city: 'Bangkok', region: 'TH' },
  { id: 'Asia/Singapore', city: 'Singapore', region: 'SG' },
  { id: 'Asia/Kuala_Lumpur', city: 'Kuala Lumpur', region: 'MY' },
  { id: 'Asia/Hong_Kong', city: 'Hong Kong', region: 'HK' },
  { id: 'Asia/Tokyo', city: 'Tokyo', region: 'JP' },
  { id: 'Asia/Seoul', city: 'Seoul', region: 'KR' },
  { id: 'Australia/Sydney', city: 'Sydney', region: 'AU' },
  { id: 'Pacific/Auckland', city: 'Auckland', region: 'NZ' },
  { id: 'Europe/London', city: 'London', region: 'GB' },
  { id: 'Europe/Dublin', city: 'Dublin', region: 'IE' },
  { id: 'Europe/Paris', city: 'Paris', region: 'FR' },
  { id: 'Europe/Berlin', city: 'Berlin', region: 'DE' },
  { id: 'Europe/Rome', city: 'Rome', region: 'IT' },
  { id: 'Africa/Cairo', city: 'Cairo', region: 'EG' },
  { id: 'Africa/Nairobi', city: 'Nairobi', region: 'KE' },
  { id: 'Africa/Lagos', city: 'Lagos', region: 'NG' },
  { id: 'Africa/Johannesburg', city: 'Johannesburg', region: 'ZA' },
  { id: 'America/New_York', city: 'New York', region: 'US' },
  { id: 'America/Chicago', city: 'Chicago', region: 'US' },
  { id: 'America/Denver', city: 'Denver', region: 'US' },
  { id: 'America/Los_Angeles', city: 'Los Angeles', region: 'US' },
  { id: 'America/Toronto', city: 'Toronto', region: 'CA' },
  { id: 'America/Sao_Paulo', city: 'São Paulo', region: 'BR' },
  { id: 'UTC', city: 'UTC', region: null },
];

const INTL_TAG: Record<Locale, string> = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' };

/** "UTC+5:30", "UTC-4", "UTC": the zone's offset right now. Empty when the browser cannot say. */
function offsetLabel(zone: string, at: Date): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' }).formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? '';
    return part === 'GMT' ? 'UTC' : part.replace('GMT', 'UTC').replace('−', '-');
  } catch {
    return '';
  }
}

export interface ZoneOption {
  value: string;
  label: string;
}

/** The select's options, in the order above. `saved` is added at the end when it is not one of them, so it is never silently replaced. */
export function zoneOptions(locale: Locale, saved: string | null, now: Date = new Date()): ZoneOption[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([INTL_TAG[locale]], { type: 'region' });
  } catch {
    names = null;
  }
  const label = (city: string, region: string | null, id: string) => {
    let country: string | undefined;
    try {
      country = region ? names?.of(region) : undefined;
    } catch {
      country = undefined;
    }
    const place = country && country !== region ? `${city}, ${country}` : city;
    const offset = offsetLabel(id, now);
    return offset && id !== 'UTC' ? `${place} (${offset})` : place;
  };
  const options = ZONES.map((z) => ({ value: z.id, label: label(z.city, z.region, z.id) }));
  if (saved && !ZONES.some((z) => z.id === saved)) {
    const offset = offsetLabel(saved, now);
    options.push({ value: saved, label: offset ? `${saved} (${offset})` : saved });
  }
  return options;
}
