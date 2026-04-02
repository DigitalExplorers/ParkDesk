export const COUNTRY_CODES = [
  { code: '+1', country: 'US/CA' },
  { code: '+44', country: 'UK' },
  { code: '+91', country: 'IN' },
  { code: '+61', country: 'AU' },
  { code: '+81', country: 'JP' },
  { code: '+49', country: 'DE' },
  { code: '+33', country: 'FR' },
  { code: '+86', country: 'CN' },
  { code: '+971', country: 'UAE' },
];

const TIMEZONE_PREFIX_MAP: { prefix: string; code: string }[] = [
  { prefix: 'America/', code: '+1' },
  { prefix: 'Europe/London', code: '+44' },
  { prefix: 'Asia/Kolkata', code: '+91' },
  { prefix: 'Asia/Calcutta', code: '+91' },
  { prefix: 'Australia/', code: '+61' },
  { prefix: 'Asia/Tokyo', code: '+81' },
  { prefix: 'Europe/Berlin', code: '+49' },
  { prefix: 'Europe/Paris', code: '+33' },
  { prefix: 'Asia/Shanghai', code: '+86' },
  { prefix: 'Asia/Dubai', code: '+971' },
];

export const getCountryCodeFromTimezone = (): string => {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const match = TIMEZONE_PREFIX_MAP.find(item => timeZone.startsWith(item.prefix));
    return match ? match.code : '+1';
  } catch (e) {
    return '+1';
  }
};
