export type Currency = 'inr' | 'usd';

const INDIA_TIME_ZONES = ['Asia/Kolkata', 'Asia/Calcutta'];

/** Best-effort guess from the browser's timezone — no geo-IP, no user-facing toggle. */
export function detectDefaultCurrency(): Currency {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return INDIA_TIME_ZONES.includes(timeZone) ? 'inr' : 'usd';
  } catch {
    return 'usd';
  }
}
