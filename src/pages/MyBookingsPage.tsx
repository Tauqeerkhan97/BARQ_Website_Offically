import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { RefreshCw } from 'lucide-react';
import type {
  DriverProfile,
  Language,
  PageId,
  RideRequestContact,
  RideRequestRecord,
  SeatRequestRecord,
  SharedTripRecord,
} from '../types';
import { getTranslations } from '../lib/i18n';
import {
  acceptRideRequestAsDriver,
  adjustSharedTripSeats,
  fetchDriverRideQueues,
  fetchIncomingSeatRequests,
  fetchMyOfferedTrips,
  fetchMyRideRequests,
  fetchMySeatRequests,
  respondToSeatRequestAtomic,
  updateRideRequestStatus,
  updateSharedTripStatus,
} from '../lib/dbService';
import { formatReadableError } from '../lib/firebase';
import { StatusText } from '../components/StatusText';

interface Props {
  lang: Language;
  user: User | null;
  driverProfile: DriverProfile | null;
  onSignIn: () => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string, tone?: 'ok' | 'err') => void;
}

export function MyBookingsPage({
  lang,
  user,
  driverProfile,
  onSignIn,
  onNavigate,
  onToast,
}: Props) {
  const t = getTranslations(lang);
  const [tab, setTab] = useState<'rider' | 'driver'>('rider');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Rider state
  const [myRides, setMyRides] = useState<RideRequestRecord[]>([]);
  const [mySeatReqs, setMySeatReqs] = useState<SeatRequestRecord[]>([]);

  // Driver / owner state
  const [openRides, setOpenRides] = useState<RideRequestRecord[]>([]);
  const [assignedRides, setAssignedRides] = useState<RideRequestRecord[]>([]);
  const [rideContacts, setRideContacts] = useState<Record<string, RideRequestContact>>({});
  const [offeredTrips, setOfferedTrips] = useState<SharedTripRecord[]>([]);
  const [incomingSeats, setIncomingSeats] = useState<SeatRequestRecord[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isVerifiedDriver = driverProfile?.status === 'verified';

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [rides, seats] = await Promise.all([
        fetchMyRideRequests(user.uid),
        fetchMySeatRequests(user.uid),
      ]);
      setMyRides(rides);
      setMySeatReqs(seats);

      if (isVerifiedDriver) {
        const [queues, trips, incoming] = await Promise.all([
          fetchDriverRideQueues(user.uid),
          fetchMyOfferedTrips(user.uid),
          fetchIncomingSeatRequests(user.uid),
        ]);
        setOpenRides(queues.openPending);
        setAssignedRides(queues.assignedToMe);
        setRideContacts(queues.contacts);
        setOfferedTrips(trips);
        setIncomingSeats(incoming);
      }
    } catch (err) {
      setError(formatReadableError(err));
    } finally {
      setLoading(false);
    }
  }, [user, isVerifiedDriver]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#0B0B0C]">{t.nav.myBookings}</h1>
        <p className="text-sm text-[#5A5D66]">{t.common.signInRequired}</p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 rounded-xl bg-[#0B0B0C] text-white text-sm font-semibold"
        >
          {t.nav.signIn}
        </button>
      </div>
    );
  }

  const runAction = async (
    id: string,
    fn: () => Promise<string | void>,
    okMsg: string
  ) => {
    setBusyId(id);
    try {
      const dynamicMsg = await fn();
      onToast(dynamicMsg || okMsg);
      await loadAll();
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0B0C]">
            {t.nav.myBookings}
          </h1>
          <p className="text-sm text-[#5A5D66] mt-1">
            {lang === 'ur'
              ? 'اپنی رائیڈ اور سیٹ کی درخواستوں کا اسٹیٹس دیکھیں۔'
              : 'Track Pending, Accepted, Completed, and Cancelled bookings.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E4E6EA] text-sm font-semibold text-[#0B0B0C] hover:bg-[#F5F6F7]"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          {lang === 'ur' ? 'تازہ کریں' : 'Refresh'}
        </button>
      </div>

      {/* Role view tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#F5F6F7] rounded-xl">
        <button
          type="button"
          onClick={() => setTab('rider')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'rider' ? 'bg-white text-[#0B0B0C] shadow-sm' : 'text-[#5A5D66]'
          }`}
        >
          {lang === 'ur' ? 'بطور مسافر' : 'My rider trips'}
        </button>
        <button
          type="button"
          onClick={() => setTab('driver')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'driver' ? 'bg-white text-[#0B0B0C] shadow-sm' : 'text-[#5A5D66]'
          }`}
        >
          {lang === 'ur' ? 'بطور ڈرائیور / مالک' : 'Driver & owner queue'}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#5A5D66]">{t.common.loading}</div>
      ) : tab === 'rider' ? (
        <div className="space-y-10">
          {/* Ride Requests */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
              {lang === 'ur' ? 'میری رائیڈ درخواستیں' : 'Ride requests'}
            </h2>
            {myRides.length === 0 ? (
              <div className="rounded-2xl border border-[#E4E6EA] p-8 text-center space-y-3">
                <p className="text-sm text-[#5A5D66]">
                  {lang === 'ur' ? 'ابھی کوئی رائیڈ درخواست نہیں۔' : 'You have no ride requests yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('request-ride')}
                  className="px-5 py-2.5 rounded-xl bg-barq-gradient text-white text-sm font-semibold"
                >
                  {t.nav.requestRide}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myRides.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-[#E4E6EA] bg-white p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[#0B0B0C] text-base">
                        {r.pickupLabel} → {r.dropoffLabel}
                      </h3>
                      <StatusText status={r.status} lang={lang} size="xs" />
                    </div>
                    <div className="text-xs text-[#5A5D66] flex flex-wrap gap-x-2 tabular-nums">
                      <span>{r.vehicleType === 'car' ? t.common.car : t.common.bike}</span>
                      <span aria-hidden="true">·</span>
                      <span>{r.rideDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{r.rideTime}</span>
                    </div>
                    {r.assignedDriverName && (
                      <p className="text-xs text-[#0B0B0C]">
                        {lang === 'ur' ? 'ڈرائیور:' : 'Assigned driver:'} {r.assignedDriverName}
                      </p>
                    )}
                    {(r.status === 'Pending' || r.status === 'Accepted') && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() =>
                          runAction(
                            r.id,
                            () => updateRideRequestStatus(r.id, 'Cancelled'),
                            lang === 'ur' ? 'رائیڈ منسوخ کر دی گئی۔' : 'Ride cancelled.'
                          )
                        }
                        className="text-xs font-semibold text-[#C81E1E] hover:underline disabled:opacity-50"
                      >
                        {t.common.cancel}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Seat Requests */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
              {lang === 'ur' ? 'مشترکہ سیٹ کی درخواستیں' : 'Shared ride seat requests'}
            </h2>
            {mySeatReqs.length === 0 ? (
              <div className="rounded-2xl border border-[#E4E6EA] p-8 text-center space-y-3">
                <p className="text-sm text-[#5A5D66]">
                  {lang === 'ur'
                    ? 'آپ نے ابھی کسی مشترکہ سفر کے لیے درخواست نہیں دی۔'
                    : 'No seat requests yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('shared-rides')}
                  className="px-5 py-2.5 rounded-xl border border-[#E4E6EA] text-sm font-semibold text-[#0B0B0C]"
                >
                  {t.nav.sharedRides}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mySeatReqs.map((sr) => (
                  <div
                    key={sr.id}
                    className="rounded-2xl border border-[#E4E6EA] bg-white p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[#0B0B0C] text-base">{sr.routeSummary}</h3>
                      <StatusText status={sr.status} lang={lang} size="xs" />
                    </div>
                    <div className="text-xs text-[#5A5D66] flex flex-wrap gap-x-2 tabular-nums">
                      <span>{sr.departureDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sr.departureTime}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {sr.seatsRequested} {sr.seatsRequested === 1 ? t.common.seat : t.common.seats}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {sr.status === 'Accepted' && (
                        <button
                          type="button"
                          disabled={busyId === sr.id}
                          onClick={() =>
                            runAction(
                              sr.id,
                              async () => {
                                await respondToSeatRequestAtomic(sr, 'Completed', user.uid);
                              },
                              lang === 'ur' ? 'سفر مکمل نشان زد ہو گیا۔' : 'Marked as Completed.'
                            )
                          }
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          {lang === 'ur' ? 'مکمل نشان زد کریں' : 'Mark Completed'}
                        </button>
                      )}
                      {(sr.status === 'Pending' || sr.status === 'Accepted') && (
                        <button
                          type="button"
                          disabled={busyId === sr.id}
                          onClick={() =>
                            runAction(
                              sr.id,
                              async () => {
                                const res = await respondToSeatRequestAtomic(sr, 'Cancelled', user.uid);
                                if (sr.status === 'Accepted' && !res.seatRestored) {
                                  return lang === 'ur'
                                    ? 'درخواست منسوخ ہو گئی۔ مالک چاہے تو سیٹ دوبارہ کھول سکتا ہے۔'
                                    : 'Seat request cancelled. The trip owner can re-open the seat.';
                                }
                              },
                              lang === 'ur' ? 'درخواست منسوخ کر دی گئی۔' : 'Seat request cancelled.'
                            )
                          }
                          className="text-xs font-semibold text-[#C81E1E] hover:underline"
                        >
                          {t.common.cancel}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : !isVerifiedDriver ? (
        <div className="rounded-2xl border border-[#E4E6EA] bg-[#F5F6F7] p-8 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
            {lang === 'ur' ? 'ڈرائیور کی تصدیق درکار ہے' : 'Verified driver access only'}
          </h2>
          <p className="text-sm text-[#5A5D66]">
            {lang === 'ur'
              ? 'جب ایڈمن آپ کے شناختی کارڈ اور لائسنس کی تصدیق کر دے گا تو یہاں کھلی رائیڈز اور سیٹ درخواستیں ظاہر ہوں گی۔'
              : 'Once an admin verifies your driver registration, open ride requests and passenger seat requests appear here.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('drive-with-us')}
            className="px-5 py-2.5 rounded-xl bg-barq-gradient text-white text-sm font-semibold"
          >
            {t.nav.driveWithUs}
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Open Pending Ride Requests */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
              {lang === 'ur' ? 'نئی رائیڈ درخواستیں (قبول کرنے کے لیے)' : 'Open ride requests'}
            </h2>
            {openRides.length === 0 ? (
              <p className="text-sm text-[#5A5D66]">
                {lang === 'ur' ? 'اس وقت کوئی نئی درخواست نہیں۔' : 'No open ride requests right now.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {openRides.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-[#E4E6EA] bg-white p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[#0B0B0C]">
                        {r.pickupLabel} → {r.dropoffLabel}
                      </h3>
                      <span className="text-xs font-semibold text-[#5A5D66]">
                        {r.vehicleType === 'car' ? t.common.car : t.common.bike}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A5D66] tabular-nums">
                      {r.rideDate} · {r.rideTime} · {r.riderName}
                    </p>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() =>
                        runAction(
                          r.id,
                          () =>
                            acceptRideRequestAsDriver(
                              r.id,
                              user.uid,
                              driverProfile?.displayName || user.displayName || 'BARQ Driver'
                            ),
                          lang === 'ur' ? 'رائیڈ قبول کر لی گئی۔' : 'Ride request accepted.'
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-barq-gradient text-white text-xs font-semibold"
                    >
                      {lang === 'ur' ? 'رائیڈ قبول کریں' : 'Accept ride'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* My Assigned Rides */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
              {lang === 'ur' ? 'قبول شدہ رائیڈز' : 'Assigned rides'}
            </h2>
            {assignedRides.length === 0 ? (
              <p className="text-sm text-[#5A5D66]">
                {lang === 'ur' ? 'کوئی قبول شدہ رائیڈ نہیں۔' : 'No assigned rides yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedRides.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-[#E4E6EA] bg-white p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[#0B0B0C]">
                        {r.pickupLabel} → {r.dropoffLabel}
                      </h3>
                      <StatusText status={r.status} lang={lang} size="xs" />
                    </div>
                    <p className="text-xs text-[#5A5D66] tabular-nums">
                      {r.rideDate} · {r.rideTime} · {r.riderName}
                      {rideContacts[r.id]?.riderMobile ? ` · ${rideContacts[r.id].riderMobile}` : ''}
                    </p>
                    {r.status === 'Accepted' && (
                      <div className="flex gap-3">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              r.id,
                              () => updateRideRequestStatus(r.id, 'Completed'),
                              lang === 'ur' ? 'رائیڈ مکمل ہو گئی۔' : 'Ride marked Completed.'
                            )
                          }
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          {lang === 'ur' ? 'مکمل' : 'Mark Completed'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              r.id,
                              () => updateRideRequestStatus(r.id, 'Cancelled'),
                              lang === 'ur' ? 'رائیڈ منسوخ ہو گئی۔' : 'Ride Cancelled.'
                            )
                          }
                          className="text-xs font-semibold text-[#C81E1E] hover:underline"
                        >
                          {t.common.cancel}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Incoming Seat Requests */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
              {lang === 'ur' ? 'مسافروں کی سیٹ درخواستیں' : 'Incoming seat requests'}
            </h2>
            {incomingSeats.length === 0 ? (
              <p className="text-sm text-[#5A5D66]">
                {lang === 'ur' ? 'کوئی سیٹ درخواست موجود نہیں۔' : 'No incoming seat requests yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {incomingSeats.map((sr) => (
                  <div
                    key={sr.id}
                    className="rounded-2xl border border-[#E4E6EA] bg-white p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[#0B0B0C]">{sr.routeSummary}</h3>
                      <StatusText status={sr.status} lang={lang} size="xs" />
                    </div>
                    <p className="text-xs text-[#5A5D66] tabular-nums">
                      {sr.passengerName} · {sr.passengerMobile} · {sr.seatsRequested}{' '}
                      {sr.seatsRequested === 1 ? t.common.seat : t.common.seats}
                    </p>
                    {sr.note && <p className="text-xs text-[#141518]">{sr.note}</p>}
                    <div className="flex flex-wrap gap-2">
                      {sr.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === sr.id}
                            onClick={() =>
                              runAction(
                                sr.id,
                                async () => {
                                  await respondToSeatRequestAtomic(sr, 'Accepted', user.uid);
                                },
                                lang === 'ur'
                                  ? 'سیٹ منظور کر لی گئی اور تعداد اپ ڈیٹ ہو گئی۔'
                                  : 'Seat request accepted and available seats updated.'
                              )
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                          >
                            {lang === 'ur' ? 'منظور کریں' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === sr.id}
                            onClick={() =>
                              runAction(
                                sr.id,
                                async () => {
                                  await respondToSeatRequestAtomic(sr, 'Cancelled', user.uid);
                                },
                                lang === 'ur' ? 'درخواست مسترد کر دی گئی۔' : 'Seat request rejected.'
                              )
                            }
                            className="px-3.5 py-1.5 rounded-lg border border-[#E4E6EA] text-[#C81E1E] text-xs font-semibold"
                          >
                            {lang === 'ur' ? 'مسترد کریں' : 'Reject'}
                          </button>
                        </>
                      )}
                      {sr.status === 'Accepted' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === sr.id}
                            onClick={() =>
                              runAction(
                                sr.id,
                                async () => {
                                  await respondToSeatRequestAtomic(sr, 'Completed', user.uid);
                                },
                                lang === 'ur' ? 'مکمل نشان زد ہو گیا۔' : 'Marked Completed.'
                              )
                            }
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            {lang === 'ur' ? 'مکمل' : 'Mark Completed'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === sr.id}
                            onClick={() =>
                              runAction(
                                sr.id,
                                async () => {
                                  const res = await respondToSeatRequestAtomic(sr, 'Cancelled', user.uid);
                                  if (res.seatRestored) {
                                    return lang === 'ur'
                                      ? 'منسوخ کر کے سیٹیں واپس کھول دی گئیں۔'
                                      : 'Cancelled and seats returned to trip.';
                                  }
                                },
                                lang === 'ur' ? 'درخواست منسوخ کر دی گئی۔' : 'Seat request cancelled.'
                              )
                            }
                            className="text-xs font-semibold text-[#C81E1E] hover:underline"
                          >
                            {t.common.cancel}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* My Offered Trips */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
              {lang === 'ur' ? 'میرے پوسٹ کردہ مشترکہ سفر' : 'My posted shared trips'}
            </h2>
            {offeredTrips.length === 0 ? (
              <p className="text-sm text-[#5A5D66]">
                {lang === 'ur' ? 'آپ نے ابھی کوئی سفر پوسٹ نہیں کیا۔' : 'No shared trips posted yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {offeredTrips.map((trip) => (
                  <div
                    key={trip.id}
                    className="rounded-2xl border border-[#E4E6EA] bg-white p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[#0B0B0C]">
                        {trip.originLabel} → {trip.destinationLabel}
                      </h3>
                      <StatusText status={trip.status} lang={lang} size="xs" />
                    </div>
                    <p className="text-xs text-[#5A5D66] tabular-nums">
                      {trip.departureDate} · {trip.departureTime} · {trip.remainingSeats}/{trip.totalSeats}{' '}
                      {lang === 'ur' ? 'سیٹیں خالی' : 'free'}
                    </p>
                    {(trip.status === 'Pending' || trip.status === 'Accepted') && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="inline-flex items-center gap-1.5 tabular-nums">
                          <button
                            type="button"
                            disabled={busyId === trip.id || trip.remainingSeats <= 0}
                            onClick={() =>
                              runAction(
                                trip.id,
                                () => adjustSharedTripSeats(trip.id, -1),
                                lang === 'ur' ? 'خالی سیٹ کم کر دی گئی۔' : 'Available seats decreased by 1.'
                              )
                            }
                            className="px-2.5 py-1 rounded-lg border border-[#E4E6EA] text-xs font-semibold text-[#0B0B0C] hover:bg-[#F5F6F7] disabled:opacity-40"
                          >
                            {lang === 'ur' ? '−1 سیٹ' : '−1 seat'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === trip.id || trip.remainingSeats >= trip.totalSeats}
                            onClick={() =>
                              runAction(
                                trip.id,
                                () => adjustSharedTripSeats(trip.id, 1),
                                lang === 'ur' ? 'خالی سیٹ بڑھا دی گئی۔' : 'Available seats increased by 1.'
                              )
                            }
                            className="px-2.5 py-1 rounded-lg border border-[#E4E6EA] text-xs font-semibold text-[#0B0B0C] hover:bg-[#F5F6F7] disabled:opacity-40"
                          >
                            {lang === 'ur' ? '+1 سیٹ' : '+1 seat'}
                          </button>
                        </div>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            disabled={busyId === trip.id}
                            onClick={() =>
                              runAction(
                                trip.id,
                                () => updateSharedTripStatus(trip.id, 'Completed'),
                                lang === 'ur' ? 'سفر مکمل نشان زد ہو گیا۔' : 'Trip Completed.'
                              )
                            }
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            {lang === 'ur' ? 'مکمل' : 'Mark Completed'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === trip.id}
                            onClick={() =>
                              runAction(
                                trip.id,
                                () => updateSharedTripStatus(trip.id, 'Cancelled'),
                                lang === 'ur' ? 'سفر منسوخ ہو گیا۔' : 'Trip Cancelled.'
                              )
                            }
                            className="text-xs font-semibold text-[#C81E1E] hover:underline"
                          >
                            {t.common.cancel}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
