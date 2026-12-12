/** Currencies offered in the Money pack. Amounts are shown in the chosen currency; nothing is converted. */
export const CURRENCIES = [
  { code: "USD", label: "USD · US dollar" },
  { code: "EUR", label: "EUR · Euro" },
  { code: "GBP", label: "GBP · British pound" },
  { code: "INR", label: "INR · Indian rupee" },
  { code: "CAD", label: "CAD · Canadian dollar" },
  { code: "AUD", label: "AUD · Australian dollar" },
  { code: "NZD", label: "NZD · New Zealand dollar" },
  { code: "SGD", label: "SGD · Singapore dollar" },
  { code: "AED", label: "AED · UAE dirham" },
  { code: "JPY", label: "JPY · Japanese yen" },
  { code: "CNY", label: "CNY · Chinese yuan" },
  { code: "KRW", label: "KRW · South Korean won" },
  { code: "CHF", label: "CHF · Swiss franc" },
  { code: "SEK", label: "SEK · Swedish krona" },
  { code: "BRL", label: "BRL · Brazilian real" },
  { code: "MXN", label: "MXN · Mexican peso" },
  { code: "ZAR", label: "ZAR · South African rand" },
  { code: "NGN", label: "NGN · Nigerian naira" },
  { code: "PHP", label: "PHP · Philippine peso" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const DEFAULT_CURRENCY: CurrencyCode = "USD";

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && CURRENCIES.some((c) => c.code === value);
}

// A fixed locale keeps server and browser output identical (no hydration mismatch)
const LOCALE = "en";
const formatters = new Map<string, Intl.NumberFormat>();

function formatter(code: string, wholeNumbers: boolean): Intl.NumberFormat {
  const key = `${code}|${wholeNumbers}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
      ...(wholeNumbers ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
    });
    formatters.set(key, f);
  }
  return f;
}

/** "$12.50", "€12.50", "₹1,250.00", "¥1,250". */
export function formatMoney(
  amount: number,
  code: string = DEFAULT_CURRENCY,
  opts: { wholeNumbers?: boolean } = {}
): string {
  const safe = isCurrencyCode(code) ? code : DEFAULT_CURRENCY;
  return formatter(safe, Boolean(opts.wholeNumbers)).format(Number.isFinite(amount) ? amount : 0);
}

/** The symbol alone, e.g. "$", "€", "₹". */
export function currencySymbol(code: string = DEFAULT_CURRENCY): string {
  const safe = isCurrencyCode(code) ? code : DEFAULT_CURRENCY;
  return (
    formatter(safe, true)
      .formatToParts(0)
      .find((p) => p.type === "currency")?.value ?? safe
  );
}

const REGION_TO_CURRENCY: Record<string, CurrencyCode> = {
  US: "USD",
  GB: "GBP",
  UK: "GBP",
  IN: "INR",
  CA: "CAD",
  AU: "AUD",
  NZ: "NZD",
  SG: "SGD",
  AE: "AED",
  JP: "JPY",
  CN: "CNY",
  KR: "KRW",
  CH: "CHF",
  LI: "CHF",
  SE: "SEK",
  BR: "BRL",
  MX: "MXN",
  ZA: "ZAR",
  NG: "NGN",
  PH: "PHP",
  // Eurozone
  AT: "EUR",
  BE: "EUR",
  CY: "EUR",
  DE: "EUR",
  EE: "EUR",
  ES: "EUR",
  FI: "EUR",
  FR: "EUR",
  GR: "EUR",
  HR: "EUR",
  IE: "EUR",
  IT: "EUR",
  LT: "EUR",
  LU: "EUR",
  LV: "EUR",
  MT: "EUR",
  NL: "EUR",
  PT: "EUR",
  SI: "EUR",
  SK: "EUR",
};

const TIMEZONE_TO_CURRENCY: Record<string, CurrencyCode> = {
  "Asia/Kolkata": "INR",
  "Asia/Calcutta": "INR",
  "Europe/London": "GBP",
  "Europe/Belfast": "GBP",
  "Europe/Zurich": "CHF",
  "Europe/Stockholm": "SEK",
  "Asia/Tokyo": "JPY",
  "Asia/Shanghai": "CNY",
  "Asia/Chongqing": "CNY",
  "Asia/Harbin": "CNY",
  "Asia/Urumqi": "CNY",
  "Asia/Seoul": "KRW",
  "Asia/Singapore": "SGD",
  "Asia/Dubai": "AED",
  "Asia/Manila": "PHP",
  "Pacific/Auckland": "NZD",
  "Africa/Johannesburg": "ZAR",
  "Africa/Lagos": "NGN",
  // Canada
  "America/Toronto": "CAD",
  "America/Vancouver": "CAD",
  "America/Montreal": "CAD",
  "America/Edmonton": "CAD",
  "America/Winnipeg": "CAD",
  "America/Halifax": "CAD",
  "America/St_Johns": "CAD",
  "America/Regina": "CAD",
  // Brazil
  "America/Sao_Paulo": "BRL",
  "America/Fortaleza": "BRL",
  "America/Recife": "BRL",
  "America/Manaus": "BRL",
  "America/Belem": "BRL",
  // Mexico
  "America/Mexico_City": "MXN",
  "America/Monterrey": "MXN",
  "America/Cancun": "MXN",
  "America/Tijuana": "MXN",
  "America/Merida": "MXN",
  // Eurozone capitals & major zones
  "Europe/Amsterdam": "EUR",
  "Europe/Athens": "EUR",
  "Europe/Berlin": "EUR",
  "Europe/Bratislava": "EUR",
  "Europe/Brussels": "EUR",
  "Europe/Dublin": "EUR",
  "Europe/Helsinki": "EUR",
  "Europe/Lisbon": "EUR",
  "Europe/Ljubljana": "EUR",
  "Europe/Luxembourg": "EUR",
  "Europe/Madrid": "EUR",
  "Europe/Malta": "EUR",
  "Europe/Nicosia": "EUR",
  "Europe/Paris": "EUR",
  "Europe/Riga": "EUR",
  "Europe/Rome": "EUR",
  "Europe/Tallinn": "EUR",
  "Europe/Vienna": "EUR",
  "Europe/Vilnius": "EUR",
  "Europe/Zagreb": "EUR",
};

/**
 * Best-effort client-side currency detection from the viewer's IANA time zone
 * and browser locale tags, falling back to DEFAULT_CURRENCY ("USD").
 */
export function detectLocalCurrency(
  timeZone?: string,
  locales?: readonly string[]
): CurrencyCode {
  const tz =
    timeZone ??
    (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined);

  if (tz) {
    if (TIMEZONE_TO_CURRENCY[tz]) return TIMEZONE_TO_CURRENCY[tz];
    if (tz.startsWith("Australia/")) return "AUD";
  }

  const localeList =
    locales ??
    (typeof navigator !== "undefined"
      ? navigator.languages?.length
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);

  for (const tag of localeList) {
    const match = /[-_]([A-Za-z]{2})\b/.exec(tag);
    if (match) {
      const region = match[1].toUpperCase();
      if (REGION_TO_CURRENCY[region]) return REGION_TO_CURRENCY[region];
    }
  }

  return DEFAULT_CURRENCY;
}
