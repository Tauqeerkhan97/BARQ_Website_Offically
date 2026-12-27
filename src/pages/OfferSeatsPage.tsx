import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { AreaRecord } from '../data/areasData';
import type { DriverProfile, Language, PageId, SelectedLocation } from '../types';
import { getTranslations } from '../lib/i18n';
import { AreaPicker } from '../components/AreaPicker';
import { createSharedTrip } from '../lib/dbService';
import { formatReadableError } from '../lib/firebase';
import {
  getDefaultTimeInput,
  getTodayDateInput,
  isDateTimeInPast,
} from '../lib/validation';

interface Props {
  lang: Language;
  user: User | null;
  driverProfile: DriverProfile | null;
  areas: AreaRecord[];
  notifiedAreaIds: Set<string>;
  onNotifyMe: (area: AreaRecord) => void;
  onSignIn: () => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string, tone?: 'ok' | 'err') => void;
}

const EMPTY_LOC: SelectedLocation = {
  label: '',
  areaId: '',
  landmark: '',
  lat: 0,
  lng: 0,
};

export function OfferSeatsPage({
  lang,
  user,
  driverProfile,
  areas,
  notifiedAreaIds,
  onNotifyMe,
  onSignIn,
  onNavigate,
  onToast,
}: Props) {
  const t = getTranslations(lang);
  const [origin, setOrigin] = useState<SelectedLocation>(EMPTY_LOC);
  const [destination, setDestination] = useState<SelectedLocation>(EMPTY_LOC);
  const [departureDate, setDepartureDate] = useState(getTodayDateInput());
  const [departureTime, setDepartureTime] = useState(getDefaultTimeInput(45));
  const [totalSeats, setTotalSeats] = useState(3);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const isVerified = driverProfile?.status === 'verified';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (!isVerified || !driverProfile) {
      onNavigate('drive-with-us');
      return;
    }

    const nextErr: Record<string, string> = {};
    const origText = origin.label.trim() || origin.landmark.trim();
    const destText = destination.label.trim() || destination.landmark.trim();
    if (origText.length < 2) {
      nextErr.origin =
        lang === 'ur' ? 'روانگی کا علاقہ یا نشانی درج کریں۔' : 'Enter a starting area, landmark, or pin.';
    }
    if (destText.length < 2) {
      nextErr.destination =
        lang === 'ur' ? 'منزل کا علاقہ یا نشانی درج کریں۔' : 'Enter a destination area, landmark, or pin.';
    }
    if (origText && destText && origText.toLowerCase() === destText.toLowerCase()) {
      nextErr.destination =
        lang === 'ur' ? 'منزل روانگی سے مختلف ہونی چاہیے۔' : 'Destination must be different from origin.';
    }
    if (isDateTimeInPast(departureDate, departureTime)) {
      nextErr.departureTime =
        lang === 'ur' ? 'موجودہ یا آئندہ وقت منتخب کریں۔' : 'Choose a current or upcoming departure time.';
    }
    if (totalSeats < 1 || totalSeats > 4) {
      nextErr.seats = lang === 'ur' ? '1 سے 4 سیٹیں منتخب کریں۔' : 'Select between 1 and 4 free seats.';
    }

    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSubmitting(true);
    try {
      const id = await createSharedTrip({
        ownerUid: user.uid,
        ownerDisplayName: driverProfile.displayName,
        vehicleSummary: `${driverProfile.vehicleColor} ${driverProfile.vehicleModel}`,
        origin: { ...origin, label: origText },
        destination: { ...destination, label: destText },
        departureDate,
        departureTime,
        totalSeats,
        notes,
      });
      setCreatedId(id);
      onToast(
        lang === 'ur' ? 'آپ کا مشترکہ سفر پوسٹ ہو گیا۔' : 'Shared trip posted successfully.'
      );
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdId) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#0B0B0C]">
          {lang === 'ur' ? 'مشترکہ سفر پوسٹ ہو گیا' : 'Shared trip posted'}
        </h1>
        <p className="text-sm text-[#5A5D66]">
          {lang === 'ur'
            ? 'اب مسافر آپ کا روٹ تلاش کر کے سیٹ کی درخواست بھیج سکتے ہیں۔'
            : 'Passengers can now search your route and request seats. You can accept or reject requests in My Bookings.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('my-bookings')}
            className="px-6 py-3 rounded-xl bg-barq-gradient text-white text-sm font-semibold"
          >
            {t.nav.myBookings}
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedId(null);
              setOrigin(EMPTY_LOC);
              setDestination(EMPTY_LOC);
              setNotes('');
            }}
            className="px-6 py-3 rounded-xl border border-[#E4E6EA] text-sm font-semibold text-[#0B0B0C]"
          >
            {lang === 'ur' ? 'ایک اور سفر پوسٹ کریں' : 'Post another trip'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0B0C]">
          {t.nav.offerSeats}
        </h1>
        <p className="text-sm sm:text-base text-[#5A5D66]">
          {lang === 'ur'
            ? 'تصدیق شدہ گاڑی مالکان اپنا روٹ، روانگی کا وقت اور 1 سے 4 خالی سیٹیں پوسٹ کر سکتے ہیں۔'
            : 'Verified car owners can post their route, departure time, and 1 to 4 free seats.'}
        </p>
      </div>

      {!user ? (
        <div className="rounded-2xl border border-[#E4E6EA] bg-[#F5F6F7] p-8 text-center space-y-4">
          <p className="text-sm text-[#141518]">{t.common.signInRequired}</p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 rounded-xl bg-[#0B0B0C] text-white text-sm font-semibold"
          >
            {t.nav.signIn}
          </button>
        </div>
      ) : !isVerified ? (
        <div className="rounded-2xl border border-[#E4E6EA] bg-[#F5F6F7] p-8 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-[#E81D00] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
                {driverProfile?.status === 'pending'
                  ? lang === 'ur'
                    ? 'آپ کی ڈرائیور درخواست زیرِ التواء ہے'
                    : 'Verification pending admin review'
                  : driverProfile?.status === 'rejected'
                    ? lang === 'ur'
                      ? 'آپ کی درخواست مسترد کی گئی — دوبارہ اپ ڈیٹ کریں'
                      : 'Verification needs updates'
                    : lang === 'ur'
                      ? 'پہلے بطور ڈرائیور / گاڑی مالک تصدیق مکمل کریں'
                      : 'Driver verification required before posting seats'}
              </h2>
              <p className="text-sm text-[#5A5D66] leading-relaxed">
                {lang === 'ur'
                  ? 'حفاظت کے لیے صرف ایڈمن سے تصدیق شدہ اکاؤنٹس ہی سیٹیں پیش یا رائیڈز قبول کر سکتے ہیں۔'
                  : 'For passenger safety, only admin-verified accounts can post shared seats or accept ride requests.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('drive-with-us')}
            className="px-6 py-3 rounded-xl bg-barq-gradient text-white text-sm font-semibold"
          >
            {t.nav.driveWithUs}
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E4E6EA] bg-white p-5 sm:p-8 space-y-6"
        >
          <div className="text-xs text-[#5A5D66] flex flex-wrap gap-x-2">
            <span className="font-semibold text-emerald-700">
              {lang === 'ur' ? 'تصدیق شدہ اکاؤنٹ' : 'Verified driver'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{driverProfile.displayName}</span>
            <span aria-hidden="true">·</span>
            <span>
              {driverProfile.vehicleColor} {driverProfile.vehicleModel}
            </span>
          </div>

          <AreaPicker
            label={lang === 'ur' ? 'روانگی' : 'From'}
            placeholder={lang === 'ur' ? 'کہاں سے روانہ ہوں گے؟' : 'Starting area or landmark...'}
            areas={areas}
            value={origin}
            lang={lang}
            error={errors.origin}
            notifiedAreaIds={notifiedAreaIds}
            onChange={setOrigin}
            onNotifyMe={onNotifyMe}
          />

          <AreaPicker
            label={lang === 'ur' ? 'منزل' : 'To'}
            placeholder={lang === 'ur' ? 'منزل کیا ہے؟' : 'Destination area or landmark...'}
            areas={areas}
            value={destination}
            lang={lang}
            error={errors.destination}
            notifiedAreaIds={notifiedAreaIds}
            onChange={setDestination}
            onNotifyMe={onNotifyMe}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#0B0B0C]">
                {lang === 'ur' ? 'تاریخ' : 'Departure date'}
              </label>
              <input
                type="date"
                min={getTodayDateInput()}
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#0B0B0C]">
                {lang === 'ur' ? 'وقت' : 'Departure time'}
              </label>
              <input
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
              />
              {errors.departureTime && (
                <p className="text-xs text-[#C81E1E]">{errors.departureTime}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#0B0B0C]">
                {lang === 'ur' ? 'خالی سیٹیں (1 تا 4)' : 'Free seats (1–4)'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setTotalSeats(num)}
                    className={`min-h-[46px] rounded-xl border text-sm font-bold tabular-nums transition-colors ${
                      totalSeats === num
                        ? 'bg-[#0B0B0C] border-[#0B0B0C] text-white'
                        : 'bg-white border-[#E4E6EA] text-[#0B0B0C] hover:border-[#0B0B0C]'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              {errors.seats && <p className="text-xs text-[#C81E1E]">{errors.seats}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#0B0B0C]">
              {lang === 'ur' ? 'اضافی معلومات (اختیاری)' : 'Trip notes (optional)'}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                lang === 'ur'
                  ? 'مثلاً روانگی کا مقام یا سامان کی جگہ...'
                  : 'Meeting point or luggage guidance (no money amounts)...'
              }
              className="w-full p-3.5 rounded-xl border border-[#E4E6EA] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[50px] rounded-xl bg-barq-gradient text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? t.common.loading : t.nav.offerSeats}
          </button>
        </form>
      )}
    </div>
  );
}
