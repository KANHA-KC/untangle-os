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
