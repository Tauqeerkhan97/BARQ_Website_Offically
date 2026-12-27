import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Calendar, Search, Users, X } from 'lucide-react';
import type { AreaRecord } from '../data/areasData';
import { normalizeSearchText } from '../data/areasData';
import type { Language, PageId, SharedTripRecord } from '../types';
import { getTranslations } from '../lib/i18n';
import { fetchActiveSharedTrips, requestSeatsOnTrip } from '../lib/dbService';
import { formatReadableError } from '../lib/firebase';
import { isValidPakMobile, normalizePakMobile } from '../lib/validation';
import { StatusText } from '../components/StatusText';

interface Props {
  lang: Language;
  user: User | null;
  areas: AreaRecord[];
  onSignIn: () => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string, tone?: 'ok' | 'err') => void;
}

export function SharedRidesPage({
  lang,
  user,
  areas,
  onSignIn,
  onNavigate,
  onToast,
}: Props) {
  const t = getTranslations(lang);
  const [trips, setTrips] = useState<SharedTripRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Join modal state
  const [activeTrip, setActiveTrip] = useState<SharedTripRecord | null>(null);
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [passengerName, setPassengerName] = useState(user?.displayName || '');
  const [passengerMobile, setPassengerMobile] = useState('');
  const [note, setNote] = useState('');
  const [joinErr, setJoinErr] = useState('');
  const [joining, setJoining] = useState(false);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const rows = await fetchActiveSharedTrips();
      rows.sort((a, b) => `${a.departureDate} ${a.departureTime}`.localeCompare(`${b.departureDate} ${b.departureTime}`));
      setTrips(rows);
    } catch (err) {
      setLoadError(formatReadableError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  useEffect(() => {
    if (user?.displayName && !passengerName) {
      setPassengerName(user.displayName);
    }
  }, [user, passengerName]);

  // Expand route query across spelling aliases
  const expandedTerms = useMemo(() => {
    const q = normalizeSearchText(routeFilter);
    if (!q) return [];
    const terms = new Set<string>([q]);
    for (const a of areas) {
      const nameNorm = normalizeSearchText(a.name);
      const aliasMatch = a.aliases.some((al) => normalizeSearchText(al).includes(q));
      if (nameNorm.includes(q) || aliasMatch) {
        terms.add(nameNorm);
        a.aliases.forEach((al) => terms.add(normalizeSearchText(al)));
      }
    }
    return Array.from(terms);
  }, [routeFilter, areas]);

  const filteredTrips = useMemo(() => {
    return trips.filter((trip) => {
      if (dateFilter && trip.departureDate !== dateFilter) return false;
      if (expandedTerms.length > 0) {
        const hay = normalizeSearchText(
          `${trip.originLabel} ${trip.destinationLabel} ${trip.originLandmark} ${trip.destinationLandmark}`
        );
        if (!expandedTerms.some((term) => hay.includes(term))) return false;
      }
      return true;
    });
  }, [trips, dateFilter, expandedTerms]);

  const openJoin = (trip: SharedTripRecord) => {
    if (!user) {
      onSignIn();
      return;
    }
    setActiveTrip(trip);
    setSeatsRequested(1);
    setPassengerName(user.displayName || '');
    setJoinErr('');
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeTrip) return;

    if (seatsRequested < 1 || seatsRequested > activeTrip.remainingSeats) {
      setJoinErr(
        lang === 'ur'
          ? `1 سے ${activeTrip.remainingSeats} تک سیٹیں منتخب کریں۔`
          : `Choose between 1 and ${activeTrip.remainingSeats} seats.`
      );
      return;
    }
    if (passengerName.trim().length < 2) {
      setJoinErr(lang === 'ur' ? 'اپنا نام درج کریں۔' : 'Enter your name.');
      return;
    }
    if (!isValidPakMobile(passengerMobile)) {
      setJoinErr(
        lang === 'ur' ? 'درست پاکستانی موبائل نمبر درج کریں۔' : 'Enter a valid Pakistani mobile number.'
      );
      return;
    }

    setJoining(true);
    setJoinErr('');
    try {
      await requestSeatsOnTrip({
        trip: activeTrip,
        passengerUid: user.uid,
        passengerName: passengerName.trim(),
        passengerMobile: normalizePakMobile(passengerMobile),
        seatsRequested,
        note: note.trim(),
      });
      setActiveTrip(null);
      setNote('');
      onToast(
        lang === 'ur'
          ? 'سیٹ کی درخواست بھیج دی گئی۔ مالک کی منظوری کا انتظار کریں۔'
          : 'Seat request sent. Waiting for the trip owner to accept or reject.'
      );
    } catch (err) {
      setJoinErr(formatReadableError(err));
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0B0C]">
            {t.nav.sharedRides}
          </h1>
          <p className="text-sm sm:text-base text-[#5A5D66]">
            {lang === 'ur'
              ? 'روٹ اور تاریخ کے لحاظ سے دستیاب مشترکہ سفر تلاش کریں اور سیٹ کی درخواست بھیجیں۔'
              : 'Search posted trips by route or date, then send a seat request for the verified owner to accept or reject.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('offer-seats')}
          className="px-5 py-2.5 rounded-xl bg-barq-gradient text-white text-sm font-semibold whitespace-nowrap self-start sm:self-auto"
        >
          {t.nav.offerSeats}
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#E4E6EA] bg-[#F5F6F7] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search
            className={`w-4 h-4 text-[#5A5D66] absolute top-1/2 -translate-y-1/2 ${
              lang === 'ur' ? 'right-3.5' : 'left-3.5'
            }`}
            aria-hidden="true"
          />
          <input
            type="text"
            value={routeFilter}
            onChange={(e) => setRouteFilter(e.target.value)}
            placeholder={
              lang === 'ur' ? 'روٹ یا علاقہ تلاش کریں (مثلاً Batal / Battal)...' : 'Search route or alias (e.g., Batal, Township)...'
            }
            className={`w-full min-h-[44px] rounded-xl border border-[#E4E6EA] bg-white text-sm ${
              lang === 'ur' ? 'pr-10 pl-4' : 'pl-10 pr-4'
            }`}
          />
        </div>
        <div className="md:col-span-4 relative">
          <Calendar
            className={`w-4 h-4 text-[#5A5D66] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
              lang === 'ur' ? 'right-3.5' : 'left-3.5'
            }`}
            aria-hidden="true"
          />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className={`w-full min-h-[44px] rounded-xl border border-[#E4E6EA] bg-white text-sm tabular-nums ${
              lang === 'ur' ? 'pr-10 pl-3' : 'pl-10 pr-3'
            }`}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setRouteFilter('');
            setDateFilter('');
          }}
          className="md:col-span-2 min-h-[44px] rounded-xl border border-[#E4E6EA] bg-white text-sm font-semibold text-[#0B0B0C] hover:bg-[#F1F2F4]"
        >
          {t.common.clear}
        </button>
      </div>

      {/* States */}
      {loading ? (
        <div className="py-16 text-center text-sm text-[#5A5D66]">{t.common.loading}</div>
      ) : loadError ? (
        <div className="rounded-2xl border border-[#E4E6EA] p-8 text-center space-y-3">
          <p className="text-sm text-[#C81E1E]">{loadError}</p>
          <button
            type="button"
            onClick={loadTrips}
            className="px-5 py-2.5 rounded-xl bg-[#0B0B0C] text-white text-sm font-semibold"
          >
            {t.common.retry}
          </button>
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E6EA] p-12 text-center space-y-3">
          <Users className="w-8 h-8 mx-auto text-[#8A8F99]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
            {lang === 'ur' ? 'ابھی کوئی مشترکہ سفر دستیاب نہیں' : 'No shared trips match right now'}
          </h2>
          <p className="text-sm text-[#5A5D66] max-w-md mx-auto">
            {lang === 'ur'
              ? 'اپنا فلٹر صاف کریں یا اگر آپ کے پاس گاڑی ہے تو اپنی خالی سیٹیں شیئر کریں۔'
              : 'Clear your filters, request a direct ride instead, or offer empty seats on your own upcoming trip.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('request-ride')}
              className="px-5 py-2.5 rounded-xl bg-barq-gradient text-white text-sm font-semibold"
            >
              {t.nav.requestRide}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('offer-seats')}
              className="px-5 py-2.5 rounded-xl border border-[#E4E6EA] text-sm font-semibold text-[#0B0B0C]"
            >
              {t.nav.offerSeats}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredTrips.map((trip) => {
            const isOwn = user?.uid === trip.ownerUid;
            const full = trip.remainingSeats <= 0;
            return (
              <div
                key={trip.id}
                className="rounded-2xl border border-[#E4E6EA] bg-white p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
                      {trip.originLabel} → {trip.destinationLabel}
                    </h2>
                    <StatusText status={trip.status} lang={lang} size="xs" />
                  </div>
                  <div className="text-xs text-[#5A5D66] flex flex-wrap gap-x-2 gap-y-1 tabular-nums">
                    <span>{trip.departureDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{trip.departureTime}</span>
                    <span aria-hidden="true">·</span>
                    <span>{trip.ownerDisplayName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{trip.vehicleSummary}</span>
                  </div>
                  {(trip.originLandmark || trip.destinationLandmark) && (
                    <p className="text-xs text-[#5A5D66]">
                      {trip.originLandmark && `${trip.originLandmark}`}
                      {trip.originLandmark && trip.destinationLandmark && ' → '}
                      {trip.destinationLandmark && `${trip.destinationLandmark}`}
                    </p>
                  )}
                  {trip.notes && <p className="text-sm text-[#141518]">{trip.notes}</p>}
                </div>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#F1F2F4]">
                  <span className="text-sm font-semibold text-[#0B0B0C] tabular-nums">
                    {trip.remainingSeats} / {trip.totalSeats}{' '}
                    {lang === 'ur' ? 'سیٹیں خالی' : 'seats free'}
                  </span>
                  {isOwn ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('my-bookings')}
                      className="text-xs font-semibold text-[#5A5D66] hover:text-[#0B0B0C]"
                    >
                      {lang === 'ur' ? 'اپنی درخواستیں دیکھیں' : 'Manage requests'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={full}
                      onClick={() => openJoin(trip)}
                      className="px-4 py-2 rounded-xl bg-[#0B0B0C] text-white text-xs font-semibold hover:bg-[#1F2024] disabled:opacity-40 whitespace-nowrap"
                    >
                      {full
                        ? lang === 'ur'
                          ? 'مکمل'
                          : 'Full'
                        : lang === 'ur'
                          ? 'سیٹ کی درخواست کریں'
                          : 'Request seat'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Join Modal */}
      {activeTrip && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
                  {lang === 'ur' ? 'سیٹ کی درخواست' : 'Request a seat'}
                </h2>
                <p className="text-xs text-[#5A5D66] mt-0.5 tabular-nums">
                  {activeTrip.originLabel} → {activeTrip.destinationLabel} · {activeTrip.departureDate}{' '}
                  {activeTrip.departureTime}
                </p>
              </div>
              <button
                type="button"
                aria-label={t.nav.close}
                onClick={() => setActiveTrip(null)}
                className="p-1.5 rounded-lg text-[#5A5D66] hover:bg-[#F5F6F7]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'کتنی سیٹیں؟' : 'Seats needed'}
                </label>
                <select
                  value={seatsRequested}
                  onChange={(e) => setSeatsRequested(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm bg-white tabular-nums"
                >
                  {Array.from({ length: activeTrip.remainingSeats }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? t.common.seat : t.common.seats}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'آپ کا نام' : 'Your name'}
                </label>
                <input
                  type="text"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'موبائل نمبر' : 'Mobile number'}
                </label>
                <input
                  type="tel"
                  value={passengerMobile}
                  onChange={(e) => setPassengerMobile(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'پیغام (اختیاری)' : 'Pickup note (optional)'}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm"
                />
              </div>

              {joinErr && <p className="text-xs font-medium text-[#C81E1E]">{joinErr}</p>}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTrip(null)}
                  className="flex-1 min-h-[44px] rounded-xl border border-[#E4E6EA] text-sm font-semibold text-[#0B0B0C]"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={joining}
                  className="flex-1 min-h-[44px] rounded-xl bg-barq-gradient text-white text-sm font-semibold disabled:opacity-60"
                >
                  {joining ? t.common.loading : t.common.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
