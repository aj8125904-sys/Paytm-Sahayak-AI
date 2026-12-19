/**
 * Real-world Indian city distance calculator (Haversine via Open-Meteo geocoding)
 * plus structured carrier/operator cards with deep official booking links.
 * Honestly marks dynamic seats & fares as live on official portals (never fakes confirmed bookings).
 */

export interface CityCoords {
  name: string;
  lat: number;
  lon: number;
}

export interface TravelOptionCard {
  id: string;
  operator: string;
  code: string;
  serviceType: string;
  estimatedDuration: string;
  fareBandInr: string;
  availabilityNote: string;
  portalLabel: string;
  portalUrl: string;
}

export interface TravelRouteMeta {
  originCity: string;
  destinationCity: string;
  distanceKm: number | null;
  estimatedDuration: string;
}

const KNOWN_CITIES: Record<string, CityCoords> = {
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
  indore: { name: 'Indore', lat: 22.7196, lon: 75.8577 },
  bhopal: { name: 'Bhopal', lat: 23.2599, lon: 77.4126 },
  surat: { name: 'Surat', lat: 21.1702, lon: 72.8311 },
  nagpur: { name: 'Nagpur', lat: 21.1458, lon: 79.0882 },
  guwahati: { name: 'Guwahati', lat: 26.1445, lon: 91.7362 },
};

export function cleanPlaceName(raw: string): string {
  return raw.replace(/\s*\([^)]*\)\s*/g, '').trim();
}

export async function geocodeCity(raw: string): Promise<CityCoords | null> {
  const cleaned = cleanPlaceName(raw);
  if (!cleaned) return null;
  const known = KNOWN_CITIES[cleaned.toLowerCase()];
  if (known) return known;

  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleaned)}&count=1&countryCode=IN&format=json`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: Array<{ name: string; latitude: number; longitude: number }> };
    const first = data.results?.[0];
    if (!first) return null;
    return { name: first.name, lat: first.latitude, lon: first.longitude };
  } catch {
    return null;
  }
}

export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)));
}

function formatHours(hours: number): string {
  const totalMin = Math.max(25, Math.round(hours * 60));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function buildTravelRouteMeta(
  mode: 'flight' | 'bus' | 'train' | 'hotel',
  origin: CityCoords | null,
  dest: CityCoords | null,
  fallbackFrom: string,
  fallbackTo: string
): TravelRouteMeta {
  const originCity = origin?.name || cleanPlaceName(fallbackFrom) || 'Origin';
  const destinationCity = dest?.name || cleanPlaceName(fallbackTo) || 'Destination';

  if (mode === 'hotel' || !origin || !dest) {
    return {
      originCity,
      destinationCity: mode === 'hotel' ? originCity : destinationCity,
      distanceKm: null,
      estimatedDuration: mode === 'hotel' ? 'Flexible check-in' : 'Check live portal',
    };
  }

  const distanceKm = haversineKm(origin, dest);
  let estHours = 2;
  if (mode === 'flight') {
    estHours = distanceKm / 720 + 0.55; // cruise speed + taxi/climb
  } else if (mode === 'train') {
    estHours = (distanceKm * 1.18) / 72; // realistic rail track factor & express avg speed
  } else {
    estHours = (distanceKm * 1.24) / 48; // highway factor & intercity bus avg speed
  }

  return {
    originCity,
    destinationCity,
    distanceKm,
    estimatedDuration: formatHours(estHours),
  };
}

export function buildStructuredTravelOptions(
  mode: 'flight' | 'bus' | 'train' | 'hotel',
  originCity: string,
  destinationCity: string,
  distanceKm: number | null,
  travelDate: string,
  passengers: number
): TravelOptionCard[] {
  const km = distanceKm ?? 800;
  const pax = Math.max(1, passengers);
  const routeQ = encodeURIComponent(`${mode} ${originCity} to ${destinationCity} ${travelDate}`);
  const fmt = (n: number) => `₹${Math.round(n * pax).toLocaleString('en-IN')}`;

  if (mode === 'flight') {
    const low = Math.max(2200, km * 3.1);
    const high = Math.max(4600, km * 5.8);
    const dur = formatHours(km / 720 + 0.55);
    return [
      {
        id: 'fl-6e',
        operator: 'IndiGo',
        code: '6E · Non-stop / 1-stop',
        serviceType: 'Economy Saver',
        estimatedDuration: `~${dur}`,
        fareBandInr: `${fmt(low)} – ${fmt(high * 0.85)}`,
        availabilityNote: 'Check live seats',
        portalLabel: 'IndiGo Official',
        portalUrl: 'https://www.goindigo.in/',
      },
      {
        id: 'fl-ai',
        operator: 'Air India',
        code: 'AI · Full Service',
        serviceType: 'Economy + Meal',
        estimatedDuration: `~${dur}`,
        fareBandInr: `${fmt(low * 1.12)} – ${fmt(high)}`,
        availabilityNote: 'Check live seats',
        portalLabel: 'Air India Official',
        portalUrl: 'https://www.airindia.com/',
      },
      {
        id: 'fl-qp',
        operator: 'Akasa Air',
        code: 'QP · Direct Corridor',
        serviceType: 'Saver / Flexi',
        estimatedDuration: `~${dur}`,
        fareBandInr: `${fmt(low * 0.96)} – ${fmt(high * 0.82)}`,
        availabilityNote: 'Check live seats',
        portalLabel: 'Paytm Flights',
        portalUrl: 'https://tickets.paytm.com/flights/',
      },
      {
        id: 'fl-gf',
        operator: 'Google Flights Live',
        code: 'All Airlines Compare',
        serviceType: `${travelDate} live grid`,
        estimatedDuration: `~${dur}`,
        fareBandInr: 'Live dynamic fares',
        availabilityNote: 'Compare all seats',
        portalLabel: 'Open Google Flights',
        portalUrl: `https://www.google.com/travel/flights?q=${routeQ}`,
      },
    ];
  }

  if (mode === 'train') {
    const dur = formatHours((km * 1.18) / 72);
    const sl = Math.max(260, km * 0.65);
    const ac3 = Math.max(720, km * 1.65);
    const ac2 = Math.max(1150, km * 2.35);
    return [
      {
        id: 'tr-vb',
        operator: 'Vande Bharat / Shatabdi',
        code: 'CC · EC Chair Car',
        serviceType: 'Daytime Express',
        estimatedDuration: `~${dur}`,
        fareBandInr: `${fmt(ac3 * 0.9)} – ${fmt(ac2 * 1.1)}`,
        availabilityNote: 'Check IRCTC quota',
        portalLabel: 'Paytm Trains',
        portalUrl: 'https://tickets.paytm.com/trains/',
      },
      {
        id: 'tr-raj',
        operator: 'Rajdhani / Superfast',
        code: '3A · 2A · 1A AC',
        serviceType: 'Reserved Overnight',
        estimatedDuration: `~${dur}`,
        fareBandInr: `${fmt(ac3)} – ${fmt(ac2)}`,
        availabilityNote: 'Check live WL/CNF',
        portalLabel: 'IRCTC eTicketing',
        portalUrl: 'https://www.irctc.co.in/',
      },
      {
        id: 'tr-sl',
        operator: 'Mail / Express Sleeper',
        code: 'SL · 3E Economy',
        serviceType: 'Budget Reserved',
        estimatedDuration: `~${formatHours((km * 1.2) / 56)}`,
        fareBandInr: `${fmt(sl)} – ${fmt(ac3 * 0.85)}`,
        availabilityNote: 'Live PNR & seats',
        portalLabel: 'ConfirmTkt Live',
        portalUrl: 'https://www.confirmtkt.com/',
      },
    ];
  }

  if (mode === 'bus') {
    const dur = formatHours((km * 1.24) / 48);
    const nonAc = Math.max(250, km * 1.1);
    const volvo = Math.max(650, km * 2.2);
    return [
      {
        id: 'bs-volvo',
        operator: 'Volvo Multi-Axle AC',
        code: 'AC Seater / Sleeper',
        serviceType: 'Highway Express',
        estimatedDuration: `~${dur}`,
        fareBandInr: `${fmt(volvo * 0.85)} – ${fmt(volvo * 1.35)}`,
        availabilityNote: 'Pick live seat map',
        portalLabel: 'Paytm Bus',
        portalUrl: 'https://tickets.paytm.com/bus/',
      },
      {
        id: 'bs-sleeper',
        operator: 'AC Sleeper Operators',
        code: '2+1 Berth Coaches',
        serviceType: 'Overnight Intercity',
        estimatedDuration: `~${dur}`,
        fareBandInr: `${fmt(volvo * 0.9)} – ${fmt(volvo * 1.4)}`,
        availabilityNote: 'Check boarding points',
        portalLabel: 'redBus Official',
        portalUrl: 'https://www.redbus.in/',
      },
      {
        id: 'bs-rtc',
        operator: 'State RTC / Non-AC',
        code: 'Express Seater',
        serviceType: 'Budget Public Bus',
        estimatedDuration: `~${formatHours((km * 1.26) / 42)}`,
        fareBandInr: `${fmt(nonAc)} – ${fmt(nonAc * 1.6)}`,
        availabilityNote: 'Compare live timings',
        portalLabel: 'AbhiBus Official',
        portalUrl: 'https://www.abhibus.com/',
      },
    ];
  }

  return [
    {
      id: 'ht-budget',
      operator: `Budget & Transit Stays (${originCity})`,
      code: '3★ Verified',
      serviceType: 'Room Only / Wi-Fi',
      estimatedDuration: 'Check-in 12:00 PM',
      fareBandInr: `${fmt(1400)} – ${fmt(2900)} / night`,
      availabilityNote: 'Live rooms',
      portalLabel: 'Google Hotels',
      portalUrl: `https://www.google.com/travel/hotels/${encodeURIComponent(originCity)}`,
    },
    {
      id: 'ht-biz',
      operator: `Business & Boutique (${originCity})`,
      code: '4★ Rated',
      serviceType: 'Breakfast Included',
      estimatedDuration: 'Free cancel options',
      fareBandInr: `${fmt(3200)} – ${fmt(6800)} / night`,
      availabilityNote: 'Live inventory',
      portalLabel: 'MakeMyTrip Hotels',
      portalUrl: 'https://www.makemytrip.com/hotels/',
    },
    {
      id: 'ht-lux',
      operator: `Premium & Chains (${originCity})`,
      code: '5★ Hotels',
      serviceType: 'Pay at hotel / Pool',
      estimatedDuration: 'Flexible dates',
      fareBandInr: `${fmt(7500)} – ${fmt(16500)} / night`,
      availabilityNote: 'Check real rates',
      portalLabel: 'Booking.com',
      portalUrl: 'https://www.booking.com/',
    },
  ];
}
