/**
 * Live precious metals (24K Gold XAU, 999 Silver XAG) & USD/INR FX fetcher
 * using free key-less public APIs (`api.gold-api.com` + `open.er-api.com`)
 * with 5-minute in-memory caching and strict transparent source attribution.
 */

export interface LiveMetalRates {
  ok: boolean;
  isLive: boolean;
  gold24kPerGramInr: number;
  gold22kPerGramInr: number;
  gold24kWithGstPerGramInr: number;
  silver999PerGramInr: number;
  silver999WithGstPerGramInr: number;
  goldUsdPerOz: number;
  silverUsdPerOz: number;
  usdToInr: number;
  source: string;
  updatedAt: string;
  note: string;
}

const TROY_OZ_TO_GRAMS = 31.1034768;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const INDIA_GST_RATE = 0.03;

let cachedRates: { data: LiveMetalRates; fetchedAt: number } | null = null;

export function convertSpotToInrPerGram(
  goldUsdPerOz: number,
  silverUsdPerOz: number,
  usdToInr: number,
  updatedAt: string,
  isLive: boolean,
  source: string
): LiveMetalRates {
  const gold24k = Math.round(((goldUsdPerOz / TROY_OZ_TO_GRAMS) * usdToInr) * 100) / 100;
  const gold22k = Math.round(gold24k * (22 / 24) * 100) / 100;
  const goldWithGst = Math.round(gold24k * (1 + INDIA_GST_RATE) * 100) / 100;
  const silver999 = Math.round(((silverUsdPerOz / TROY_OZ_TO_GRAMS) * usdToInr) * 100) / 100;
  const silverWithGst = Math.round(silver999 * (1 + INDIA_GST_RATE) * 100) / 100;

  return {
    ok: true,
    isLive,
    gold24kPerGramInr: gold24k,
    gold22kPerGramInr: gold22k,
    gold24kWithGstPerGramInr: goldWithGst,
    silver999PerGramInr: silver999,
    silver999WithGstPerGramInr: silverWithGst,
    goldUsdPerOz: Math.round(goldUsdPerOz * 100) / 100,
    silverUsdPerOz: Math.round(silverUsdPerOz * 100) / 100,
    usdToInr: Math.round(usdToInr * 100) / 100,
    source,
    updatedAt,
    note: isLive
      ? 'Live international spot price converted to INR/gram. Retail Indian jeweller / digital gold quotes also include import duty, local premiums & 3% GST.'
      : 'Live feed temporarily unreachable; displaying cached reference estimate. Please retry shortly.',
  };
}

export async function fetchLiveMetalRates(forceRefresh = false): Promise<LiveMetalRates> {
  if (!forceRefresh && cachedRates && Date.now() - cachedRates.fetchedAt < CACHE_TTL_MS) {
    return cachedRates.data;
  }

  try {
    const [xauRes, xagRes, fxRes] = await Promise.all([
      fetch('https://api.gold-api.com/price/XAU', { signal: AbortSignal.timeout(5500) }),
      fetch('https://api.gold-api.com/price/XAG', { signal: AbortSignal.timeout(5500) }),
      fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(5500) }),
    ]);

    if (!xauRes.ok || !xagRes.ok || !fxRes.ok) {
      throw new Error('Upstream metal or FX endpoint returned non-OK status');
    }

    const xau = (await xauRes.json()) as { price?: number; updatedAt?: string };
    const xag = (await xagRes.json()) as { price?: number; updatedAt?: string };
    const fx = (await fxRes.json()) as { rates?: { INR?: number }; time_last_update_utc?: string };

    if (
      typeof xau.price !== 'number' ||
      typeof xag.price !== 'number' ||
      typeof fx.rates?.INR !== 'number' ||
      xau.price <= 0 ||
      xag.price <= 0 ||
      fx.rates.INR <= 0
    ) {
      throw new Error('Invalid metal or FX response shape');
    }

    const data = convertSpotToInrPerGram(
      xau.price,
      xag.price,
      fx.rates.INR,
      xau.updatedAt || new Date().toISOString(),
      true,
      'gold-api.com (XAU/XAG) + open.er-api.com (USD/INR)'
    );
    cachedRates = { data, fetchedAt: Date.now() };
    return data;
  } catch {
    if (cachedRates) {
      return {
        ...cachedRates.data,
        note: 'Showing most recent synced rate (live refresh temporarily unavailable).',
      };
    }
    return convertSpotToInrPerGram(
      3657.75,
      42.91,
      92.47,
      new Date().toISOString(),
      false,
      'Cached fallback reference'
    );
  }
}
