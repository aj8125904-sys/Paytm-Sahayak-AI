import { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Bus,
  Clock,
  CloudSun,
  Droplets,
  ExternalLink,
  Info,
  MapPin,
  Plane,
  RefreshCw,
  Search,
  ShieldCheck,
  TrainFront,
  Wind,
} from 'lucide-react';
import { apiSearchLiveTravel } from '../utils/api';
import type { AppRoute, PendingPayment, TravelSearchResponse } from '../types';

interface TravelPageProps {
  onNavigate: (route: AppRoute) => void;
  onStartPracticePayment: (payment: PendingPayment) => void;
}

const MODES: Array<{ id: 'flight' | 'bus' | 'train' | 'hotel'; label: string; Icon: typeof Plane }> = [
  { id: 'flight', label: 'Flights', Icon: Plane },
  { id: 'train', label: 'Trains', Icon: TrainFront },
  { id: 'bus', label: 'Bus', Icon: Bus },
  { id: 'hotel', label: 'Hotels', Icon: Building2 },
];

const POPULAR_ROUTES = [
  { mode: 'flight' as const, label: 'Delhi → Mumbai', from: 'New Delhi (DEL)', to: 'Mumbai (BOM)' },
  { mode: 'flight' as const, label: 'BLR → Kolkata', from: 'Bengaluru (BLR)', to: 'Kolkata (CCU)' },
  { mode: 'train' as const, label: 'Delhi → Jaipur', from: 'New Delhi (NDLS)', to: 'Jaipur (JP)' },
  { mode: 'bus' as const, label: 'Pune → Mumbai', from: 'Pune', to: 'Mumbai' },
];

export function TravelPage({ onNavigate, onStartPracticePayment }: TravelPageProps) {
  const [mode, setMode] = useState<'flight' | 'bus' | 'train' | 'hotel'>('flight');
  const [from, setFrom] = useState('New Delhi (DEL)');
  const [to, setTo] = useState('Mumbai (BOM)');
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10));
  const [passengers, setPassengers] = useState(1);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TravelSearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSwap = () => {
    const tmp = from;
    setFrom(to);
    setTo(tmp);
  };

  const handleSearch = async (override?: { mode: 'flight' | 'bus' | 'train' | 'hotel'; from: string; to: string }) => {
    setError(null);
    setBusy(true);
    const qMode = override?.mode ?? mode;
    const qFrom = override?.from ?? from;
    const qTo = override?.to ?? to;
    if (override) {
      setMode(override.mode);
      setFrom(override.from);
      setTo(override.to);
    }
    try {
      const data = await apiSearchLiveTravel({
        mode: qMode,
        from: qFrom.trim(),
        to: qMode === 'hotel' ? undefined : qTo.trim(),
        date,
        passengers,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync live travel info right now.');
    } finally {
      setBusy(false);
    }
  };

  const openPracticeReview = () => {
    const estAmount = mode === 'flight' ? 4850 : mode === 'train' ? 1240 : mode === 'bus' ? 780 : 3200;
    onStartPracticePayment({
      id: `trav-${Date.now()}`,
      payeeName: `Travel Practice (${mode.toUpperCase()})`,
      bankVerifiedName: 'RAKSHAK TRAVEL SANDBOX',
      upiId: 'travelpractice@ptsbi',
      amount: estAmount * passengers,
      channel: 'P2M',
      category: 'Travel',
      note: `Practice check: ${from}${mode !== 'hotel' ? ` → ${to}` : ''} (${date})`,
      isNewPayee: false,
      risk: {
        score: 12,
        level: 'LOW',
        reasonCodes: ['PRACTICE_SANDBOX'],
        explanation: 'Practice transaction — verify official airline/IRCTC portal before making real bookings.',
        requiresExtraConfirm: false,
      },
      fee: {
        amount: estAmount * passengers,
        channel: 'P2M',
        fee: 0,
        totalPayable: estAmount * passengers,
        ratePercent: 0,
        capped: false,
        frameworkLive: false,
        reason: 'Sandbox practice review — ₹0 real fee and ₹0 money transferred.',
      },
      matchExplanation: 'Simulated checkout check so you can practice verifying amount & recipient safely.',
      source: 'travel',
    });
    onNavigate('/secure-pin');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-6">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#0066CC] dark:text-[#62CFFF] mb-1">
          Live Web-Grounded Search
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#002D62] dark:text-white tracking-tight">
          Real-Time Travel Sync
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Check current flights, trains, buses, and hotels synced via live web search with verifiable source links.
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-4 gap-2">
        {MODES.map(({ id, label, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setResult(null);
              }}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] border-transparent shadow-sm'
                  : 'bg-white dark:bg-[#101522] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#151C2C]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Search Card */}
      <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className={mode === 'hotel' ? 'md:col-span-5' : 'md:col-span-3'}>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">
              {mode === 'hotel' ? 'City / Destination' : 'From'}
            </label>
            <input
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              placeholder="e.g. New Delhi (DEL)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#151C2C] px-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
            />
          </div>

          {mode !== 'hotel' && (
            <>
              <div className="md:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap origin and destination"
                  className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-[#002D62] dark:text-[#62CFFF] hover:scale-105 transition cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>
              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">
                  To
                </label>
                <input
                  type="text"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="e.g. Mumbai (BOM)"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#151C2C] px-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
                />
              </div>
            </>
          )}

          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#151C2C] px-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">
              {mode === 'hotel' ? 'Guests' : 'Travellers'}
            </label>
            <input
              type="number"
              min={1}
              max={9}
              value={passengers}
              onChange={(e) => setPassengers(Math.max(1, Math.min(9, Number(e.target.value) || 1)))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#151C2C] px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B9F5]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {POPULAR_ROUTES.map((r) => (
              <button
                key={`${r.mode}-${r.from}-${r.to}`}
                type="button"
                onClick={() => handleSearch(r)}
                className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-sky-100 dark:hover:bg-sky-950/60 cursor-pointer"
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={busy || !from.trim()}
            onClick={() => handleSearch()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#002D62] hover:bg-[#001f44] dark:bg-[#62CFFF] dark:hover:bg-[#82dbff] disabled:opacity-50 text-white dark:text-[#001B3D] font-bold px-5 py-2.5 text-sm transition cursor-pointer"
          >
            {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {busy ? 'Syncing live data…' : `Search Live ${mode === 'hotel' ? 'Hotels' : mode.charAt(0).toUpperCase() + mode.slice(1) + 's'}`}
          </button>
        </div>
      </div>

      {/* Honest Boundary Notice */}
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
        <p className="leading-relaxed">
          Schedules and approximate fares are retrieved live from the web using grounded search. Final booking and ticketing happen only on official airline, IRCTC, bus, or hotel websites — Rakshak AI never charges your bank account.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="rounded-2xl bg-white dark:bg-[#101522] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="font-display font-bold text-lg text-[#002D62] dark:text-white">
                {result.mode === 'hotel' ? `Live Hotels in ${result.from}` : `${result.from} → ${result.to}`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Date: {result.date} · {result.passengers} traveller(s) · Synced {new Date(result.syncedAt).toLocaleTimeString('en-IN')}
              </p>
            </div>
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${
                result.provider === 'gemini-google-search'
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                  : result.provider === 'official-portals'
                    ? 'bg-sky-100 dark:bg-sky-950/60 text-[#002E6E] dark:text-[#5ED4FF]'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {result.provider === 'gemini-google-search'
                ? 'Live Web Search Grounded'
                : result.provider === 'official-portals'
                  ? 'Official Booking Portals Ready'
                  : 'Search Unavailable'}
            </span>
          </div>

          {/* Route Distance + Est. Duration Chip */}
          {result.routeMeta && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {result.routeMeta.distanceKm !== null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#151C2C] text-[#002D62] dark:text-[#5ED4FF] font-mono tabular-nums">
                  <MapPin className="w-3.5 h-3.5" />
                  {result.routeMeta.distanceKm.toLocaleString('en-IN')} km
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#151C2C] text-slate-700 dark:text-slate-200 font-mono">
                <Clock className="w-3.5 h-3.5" />
                est. {result.routeMeta.estimatedDuration}
              </span>
            </div>
          )}

          {/* Side-by-side Origin → Destination Live Weather */}
          {(result.originWeather || result.destinationWeather) && (
            <div className={`grid gap-3 ${result.originWeather && result.destinationWeather ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
              {[
                result.originWeather ? { label: 'Origin Weather', w: result.originWeather } : null,
                result.destinationWeather ? { label: 'Destination Weather', w: result.destinationWeather } : null,
              ]
                .filter((x): x is { label: string; w: NonNullable<typeof result.destinationWeather> } => Boolean(x))
                .map(({ label, w }) => (
                  <div
                    key={label}
                    className="rounded-xl bg-gradient-to-r from-sky-50 to-indigo-50/70 dark:from-sky-950/40 dark:to-slate-900 border border-sky-200/80 dark:border-sky-800/60 p-3.5 flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#0b101d] border border-sky-200/70 dark:border-sky-800 flex items-center justify-center text-[#0072CE] dark:text-[#5ED4FF] shrink-0">
                        <CloudSun className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#0072CE] dark:text-[#5ED4FF]">
                          {label} · {w.city}
                        </div>
                        <div className="text-sm font-extrabold text-[#002D62] dark:text-white">
                          {w.temperatureC}°C · {w.condition}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-sky-500" />
                        {w.humidityPct}%
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wind className="w-3 h-3 text-slate-500" />
                        {w.windKmh} km/h
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* Structured Corridor Operator Cards */}
          {result.options && result.options.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Corridor Options &amp; Official Portals
                </h3>
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  Indicative bands · live seats on portal
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.options.map((opt) => (
                  <div
                    key={opt.id}
                    className="rounded-xl bg-slate-50 dark:bg-[#151C2C] border border-slate-200/90 dark:border-slate-700/80 p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-extrabold text-[#002D62] dark:text-white leading-tight">
                            {opt.operator}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {opt.code} · {opt.serviceType}
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-[#002E6E] dark:text-[#5ED4FF] whitespace-nowrap shrink-0">
                          {opt.availabilityNote}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs">
                        <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {opt.fareBandInr}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {opt.estimatedDuration}
                        </span>
                      </div>
                    </div>
                    <a
                      href={opt.portalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-[#002D62] hover:bg-[#001f44] dark:bg-[#62CFFF] dark:hover:bg-[#82dbff] text-white dark:text-[#001B3D] text-xs font-bold transition"
                    >
                      <span>{opt.portalLabel}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.ok ? (
            <div className="max-w-none whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {result.summary.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
                part.startsWith('**') && part.endsWith('**') ? (
                  <strong key={idx} className="font-bold text-[#002D62] dark:text-white">
                    {part.slice(2, -2)}
                  </strong>
                ) : (
                  <span key={idx}>{part}</span>
                )
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400">{result.note}</p>
          )}

          {/* Grounded Citations */}
          {result.sources.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Verified Web Sources
              </div>
              <div className="flex flex-wrap gap-2">
                {result.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-[#0066CC] dark:text-[#62CFFF] hover:underline max-w-xs truncate"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{src.title || src.url}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Practice transaction — no money transferred.
            </span>
            <button
              type="button"
              onClick={openPracticeReview}
              className="rounded-xl bg-[#002D62] dark:bg-[#62CFFF] text-white dark:text-[#001B3D] font-bold px-4 py-2.5 text-xs cursor-pointer hover:opacity-90 transition"
            >
              Practice Safe Checkout Review
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
