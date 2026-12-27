import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Bike, CarFront, CheckCircle2 } from 'lucide-react';
import type { AreaRecord } from '../data/areasData';
import type { Language, PageId, SelectedLocation, VehicleType } from '../types';
import { getTranslations } from '../lib/i18n';
import { AreaPicker } from '../components/AreaPicker';
import { createRideRequest } from '../lib/dbService';
import { formatReadableError } from '../lib/firebase';
import {
  getDefaultTimeInput,
  getTodayDateInput,
  isDateTimeInPast,
  isValidPakMobile,
  normalizePakMobile,
} from '../lib/validation';

interface Props {
  lang: Language;
  user: User | null;
  areas: AreaRecord[];
  notifiedAreaIds: Set<string>;
  prefill?: { pickup?: string; dropoff?: string } | null;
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

export function RequestRidePage({
  lang,
  user,
  areas,
  notifiedAreaIds,
  prefill,
  onNotifyMe,
  onSignIn,
  onNavigate,
  onToast,
}: Props) {
  const t = getTranslations(lang);
  const [pickup, setPickup] = useState<SelectedLocation>({
    ...EMPTY_LOC,
    label: prefill?.pickup || '',
  });
  const [dropoff, setDropoff] = useState<SelectedLocation>({
    ...EMPTY_LOC,
    label: prefill?.dropoff || '',
  });
  const [vehicleType, setVehicleType] = useState<VehicleType>('car');
  const [rideDate, setRideDate] = useState(getTodayDateInput());
  const [rideTime, setRideTime] = useState(getDefaultTimeInput(30));
  const [name, setName] = useState(user?.displayName || '');
  const [mobile, setMobile] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !name) {
      setName(user.displayName);
    }
  }, [user, name]);

  useEffect(() => {
    if (prefill?.pickup) {
      setPickup((prev) => ({ ...prev, label: prefill.pickup || '' }));
    }
    if (prefill?.dropoff) {
      setDropoff((prev) => ({ ...prev, label: prefill.dropoff || '' }));
    }
  }, [prefill]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }

    const nextErr: Record<string, string> = {};
    if (pickup.label.trim().length < 2 && pickup.landmark.trim().length < 2) {
      nextErr.pickup =
        lang === 'ur' ? 'پک اپ علاقہ، نشانی یا پن درج کریں۔' : 'Enter a pickup area, landmark, or map pin.';
    }
    if (dropoff.label.trim().length < 2 && dropoff.landmark.trim().length < 2) {
      nextErr.dropoff =
        lang === 'ur' ? 'ڈراپ آف علاقہ، نشانی یا پن درج کریں۔' : 'Enter a drop-off area, landmark, or map pin.';
    }
    const effectivePickup = pickup.label.trim() || pickup.landmark.trim();
    const effectiveDropoff = dropoff.label.trim() || dropoff.landmark.trim();
    if (
      effectivePickup &&
      effectiveDropoff &&
      effectivePickup.toLowerCase() === effectiveDropoff.toLowerCase() &&
      pickup.landmark.trim().toLowerCase() === dropoff.landmark.trim().toLowerCase()
    ) {
      nextErr.dropoff =
        lang === 'ur' ? 'پک اپ اور ڈراپ آف مختلف ہونے چاہئیں۔' : 'Drop-off must be different from pickup.';
    }
    if (!rideDate) {
      nextErr.rideDate = lang === 'ur' ? 'تاریخ منتخب کریں۔' : 'Select a date.';
    }
    if (!rideTime) {
      nextErr.rideTime = lang === 'ur' ? 'وقت منتخب کریں۔' : 'Select a time.';
    }
    if (rideDate && rideTime && isDateTimeInPast(rideDate, rideTime)) {
      nextErr.rideTime =
        lang === 'ur' ? 'گزشتہ وقت منتخب نہ کریں۔' : 'Choose a current or upcoming date and time.';
    }
    if (name.trim().length < 2) {
      nextErr.name = lang === 'ur' ? 'اپنا نام درج کریں۔' : 'Enter your name.';
    }
    if (!isValidPakMobile(mobile)) {
      nextErr.mobile =
        lang === 'ur' ? 'درست موبائل نمبر درج کریں (03XX-XXXXXXX)۔' : 'Enter a valid Pakistani mobile number (03XX-XXXXXXX).';
    }

    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSubmitting(true);
    try {
      const id = await createRideRequest({
        riderUid: user.uid,
        riderName: name.trim(),
        riderMobile: normalizePakMobile(mobile),
        pickup: { ...pickup, label: effectivePickup },
        dropoff: { ...dropoff, label: effectiveDropoff },
        vehicleType,
        rideDate,
        rideTime,
      });
      setCreatedId(id);
      onToast(
        lang === 'ur'
          ? 'آپ کی رائیڈ کی درخواست محفوظ ہو گئی۔'
          : 'Ride request submitted with Pending status.'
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
          {lang === 'ur' ? 'رائیڈ کی درخواست جمع ہو گئی' : 'Ride request submitted'}
        </h1>
        <p className="text-sm text-[#5A5D66] leading-relaxed">
          {lang === 'ur'
            ? 'آپ کی درخواست کا اسٹیٹس زیرِ التواء ہے۔ تصدیق شدہ ڈرائیور اسے قبول کر سکتا ہے۔'
            : 'Your booking status is Pending. A verified BARQ driver can now accept your request. Your mobile number stays private until a driver is assigned.'}
        </p>
        <p className="text-xs font-semibold text-[#5A5D66] tabular-nums">Ref: {createdId}</p>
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
              setPickup(EMPTY_LOC);
              setDropoff(EMPTY_LOC);
            }}
            className="px-6 py-3 rounded-xl border border-[#E4E6EA] text-sm font-semibold text-[#0B0B0C]"
          >
            {lang === 'ur' ? 'ایک اور رائیڈ بک کریں' : 'Request another ride'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#E81D00]">{t.label}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0B0C]">
          {t.nav.requestRide}
        </h1>
        <p className="text-sm sm:text-base text-[#5A5D66]">
          {lang === 'ur'
            ? 'مانسہرہ شہر اور سٹی 1 تا 4 میں دستیاب۔ دوسرے علاقے جلد آ رہا ہے کے ساتھ درج ہیں۔'
            : 'Currently available in Mansehra City and City 1 to 4. Use the area search, drop an OpenStreetMap pin, or type a landmark.'}
        </p>
      </div>

      {!user && (
        <div className="rounded-xl bg-[#F5F6F7] border border-[#E4E6EA] p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#141518]">{t.common.signInRequired}</p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2 rounded-xl bg-[#0B0B0C] text-white text-xs font-semibold whitespace-nowrap"
          >
            {t.nav.signIn}
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E4E6EA] bg-white p-5 sm:p-8 space-y-6"
      >
        <AreaPicker
          label={lang === 'ur' ? 'پک اپ' : 'Pickup'}
          placeholder={lang === 'ur' ? 'مانسہرہ کا علاقہ تلاش کریں...' : 'Search pickup area (e.g., Lari Adda, City 2)...'}
          areas={areas}
          value={pickup}
          lang={lang}
          error={errors.pickup}
          notifiedAreaIds={notifiedAreaIds}
          onChange={setPickup}
          onNotifyMe={onNotifyMe}
        />

        <AreaPicker
          label={lang === 'ur' ? 'ڈراپ آف' : 'Drop-off'}
          placeholder={lang === 'ur' ? 'منزل کا علاقہ تلاش کریں...' : 'Search drop-off area (e.g., Township, Ghazikot)...'}
          areas={areas}
          value={dropoff}
          lang={lang}
          error={errors.dropoff}
          notifiedAreaIds={notifiedAreaIds}
          onChange={setDropoff}
          onNotifyMe={onNotifyMe}
        />

        {/* Vehicle Type */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-[#0B0B0C]">
            {lang === 'ur' ? 'گاڑی منتخب کریں' : 'Vehicle type'}
          </label>
          <div className="grid grid-cols-2 gap-3">
            {([
              { id: 'car' as VehicleType, label: t.common.car, Icon: CarFront },
              { id: 'bike' as VehicleType, label: t.common.bike, Icon: Bike },
            ]).map(({ id, label, Icon }) => {
              const active = vehicleType === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVehicleType(id)}
                  className={`min-h-[52px] rounded-xl border px-4 flex items-center justify-center gap-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'border-[#0B0B0C] bg-[#0B0B0C] text-white'
                      : 'border-[#E4E6EA] bg-white text-[#141518] hover:border-[#0B0B0C]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#0B0B0C]">
              {lang === 'ur' ? 'تاریخ' : 'Date'}
            </label>
            <input
              type="date"
              min={getTodayDateInput()}
              value={rideDate}
              onChange={(e) => setRideDate(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
            />
            {errors.rideDate && <p className="text-xs text-[#C81E1E]">{errors.rideDate}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#0B0B0C]">
              {lang === 'ur' ? 'وقت' : 'Time'}
            </label>
            <input
              type="time"
              value={rideTime}
              onChange={(e) => setRideTime(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
            />
            {errors.rideTime && <p className="text-xs text-[#C81E1E]">{errors.rideTime}</p>}
          </div>
        </div>

        {/* Rider Contact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#0B0B0C]">
              {lang === 'ur' ? 'آپ کا نام' : 'Full name'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm"
            />
            {errors.name && <p className="text-xs text-[#C81E1E]">{errors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#0B0B0C]">
              {lang === 'ur' ? 'موبائل نمبر' : 'Mobile number'}
            </label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="03XX-XXXXXXX"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
            />
            {errors.mobile && <p className="text-xs text-[#C81E1E]">{errors.mobile}</p>}
          </div>
        </div>

        <p className="text-xs text-[#5A5D66]">
          {lang === 'ur'
            ? 'آپ کا موبائل نمبر صرف اس تصدیق شدہ ڈرائیور کو نظر آئے گا جو آپ کی رائیڈ قبول کرے گا۔'
            : 'Your mobile number is stored privately and only shared with the verified driver who accepts your ride or an admin.'}
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[50px] rounded-xl bg-barq-gradient text-white text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60"
        >
          {submitting
            ? t.common.loading
            : user
              ? t.nav.requestRide
              : t.nav.signIn}
        </button>
      </form>
    </div>
  );
}
