/**
 * Real-time destination weather fetcher using free key-less Open-Meteo API.
 * Used inside Travel live search so every route displays genuine live weather.
 */

export interface DestinationWeather {
  city: string;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  condition: string;
  updatedAt: string;
}

const CITY_COORDS: Record<string, { name: string; lat: number; lon: number }> = {
  delhi: { name: 'New Delhi', lat: 28.6139, lon: 77.209 },
  'new delhi': { name: 'New Delhi', lat: 28.6139, lon: 77.209 },
  del: { name: 'New Delhi', lat: 28.6139, lon: 77.209 },
  ndls: { name: 'New Delhi', lat: 28.6139, lon: 77.209 },
  mumbai: { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  bom: { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  bengaluru: { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  bangalore: { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  blr: { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  kolkata: { name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
  ccu: { name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
  jaipur: { name: 'Jaipur', lat: 26.9124, lon: 75.7873 },
  jp: { name: 'Jaipur', lat: 26.9124, lon: 75.7873 },
  pune: { name: 'Pune', lat: 18.5204, lon: 73.8567 },
  hyderabad: { name: 'Hyderabad', lat: 17.385, lon: 78.4867 },
  hyd: { name: 'Hyderabad', lat: 17.385, lon: 78.4867 },
  chennai: { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
  maa: { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
  goa: { name: 'Goa', lat: 15.2993, lon: 74.124 },
  ahmedabad: { name: 'Ahmedabad', lat: 23.0225, lon: 72.5714 },
  patna: { name: 'Patna', lat: 25.5941, lon: 85.1376 },
  lucknow: { name: 'Lucknow', lat: 26.8467, lon: 80.9462 },
  varanasi: { name: 'Varanasi', lat: 25.3176, lon: 82.9739 },
  kochi: { name: 'Kochi', lat: 9.9312, lon: 76.2673 },
  chandigarh: { name: 'Chandigarh', lat: 30.7333, lon: 76.7794 },
};

export function describeWmoWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1 || code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy / Haze';
  if (code >= 51 && code <= 57) return 'Light Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95 && code <= 99) return 'Thunderstorm';
  return 'Fair';
}

function cleanCityName(raw: string): string {
  return raw.replace(/\s*\([^)]*\)\s*/g, '').trim();
}

export async function fetchDestinationWeather(rawCity: string): Promise<DestinationWeather | null> {
  const cleaned = cleanCityName(rawCity);
  if (!cleaned) return null;

  try {
    let target = CITY_COORDS[cleaned.toLowerCase()];
    if (!target) {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleaned)}&count=1&countryCode=IN&format=json`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (geoRes.ok) {
        const geo = (await geoRes.json()) as { results?: Array<{ name: string; latitude: number; longitude: number }> };
        const first = geo.results?.[0];
        if (first) {
          target = { name: first.name, lat: first.latitude, lon: first.longitude };
        }
      }
    }
    if (!target) return null;

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${target.lat}&longitude=${target.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!wxRes.ok) return null;
    const wx = (await wxRes.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        wind_speed_10m?: number;
        time?: string;
      };
    };
    const cur = wx.current;
    if (typeof cur?.temperature_2m !== 'number') return null;

    return {
      city: target.name,
      temperatureC: Math.round(cur.temperature_2m * 10) / 10,
      humidityPct: Math.round(cur.relative_humidity_2m ?? 0),
      windKmh: Math.round((cur.wind_speed_10m ?? 0) * 10) / 10,
      condition: describeWmoWeatherCode(cur.weather_code ?? 0),
      updatedAt: cur.time || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
