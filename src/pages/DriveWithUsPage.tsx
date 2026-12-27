import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, Clock3, FileImage, Lock, XCircle } from 'lucide-react';
import type {
  DriverDocType,
  DriverDocumentRecord,
  DriverPrivate,
  DriverProfile,
  Language,
  VehicleType,
} from '../types';
import { getTranslations } from '../lib/i18n';
import { fetchMyDriverData, submitDriverRegistration } from '../lib/dbService';
import { formatReadableError } from '../lib/firebase';
import {
  compressDocumentImage,
  formatFileSize,
  type CompressedDocImage,
} from '../lib/imageCompress';
import {
  formatCNICInput,
  isValidCNIC,
  isValidPakMobile,
  normalizePakMobile,
} from '../lib/validation';

interface Props {
  lang: Language;
  user: User | null;
  onSignIn: () => void;
  onDriverProfileUpdated: (profile: DriverProfile | null) => void;
  onToast: (msg: string, tone?: 'ok' | 'err') => void;
}

const DOC_SLOTS: { key: DriverDocType; en: string; ur: string; required: boolean }[] = [
  { key: 'cnic_front', en: 'CNIC Front', ur: 'شناختی کارڈ سامنے سے', required: true },
  { key: 'cnic_back', en: 'CNIC Back', ur: 'شناختی کارڈ پیچھے سے', required: true },
  { key: 'license_front', en: 'Driving License Front', ur: 'ڈرائیونگ لائسنس سامنے سے', required: true },
  { key: 'vehicle_reg', en: 'Vehicle Registration Book', ur: 'گاڑی کے کاغذات / رجسٹریشن', required: true },
  { key: 'license_back', en: 'Driving License Back (optional)', ur: 'لائسنس پیچھے سے (اختیاری)', required: false },
];

export function DriveWithUsPage({
  lang,
  user,
  onSignIn,
  onDriverProfileUpdated,
  onToast,
}: Props) {
  const t = getTranslations(lang);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<DriverPrivate | null>(null);
  const [savedDocs, setSavedDocs] = useState<DriverDocumentRecord[]>([]);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [cnic, setCnic] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('car');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [newDocs, setNewDocs] = useState<Partial<Record<DriverDocType, CompressedDocImage>>>({});
  const [compressing, setCompressing] = useState<DriverDocType | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadExisting = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchMyDriverData(user.uid);
      setProfile(data.profile);
      setPrivateInfo(data.privateInfo);
      setSavedDocs(data.documents);
      onDriverProfileUpdated(data.profile);

      if (data.privateInfo) {
        setFullName(data.privateInfo.fullName);
        setMobile(data.privateInfo.mobile);
        setCnic(data.privateInfo.cnic);
        setLicenseNumber(data.privateInfo.licenseNumber);
        setLicenseExpiry(data.privateInfo.licenseExpiry);
        setVehiclePlate(data.privateInfo.vehiclePlate);
      } else if (user.displayName) {
        setFullName(user.displayName);
      }
      if (data.profile) {
        setVehicleType(data.profile.vehicleType);
        setVehicleModel(data.profile.vehicleModel);
        setVehicleColor(data.profile.vehicleColor);
      }
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    } finally {
      setLoading(false);
    }
  }, [user, onDriverProfileUpdated, onToast]);

  useEffect(() => {
    loadExisting();
  }, [loadExisting]);

  const handleFileChange = async (docType: DriverDocType, file: File | null) => {
    if (!file) return;
    setCompressing(docType);
    setErrors((prev) => ({ ...prev, [docType]: '' }));
    try {
      const compressed = await compressDocumentImage(file);
      setNewDocs((prev) => ({ ...prev, [docType]: compressed }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [docType]: formatReadableError(err, 'Could not process image.'),
      }));
    } finally {
      setCompressing(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }

    const nextErr: Record<string, string> = {};
    if (fullName.trim().length < 2) nextErr.fullName = lang === 'ur' ? 'مکمل نام درج کریں۔' : 'Enter your full name.';
    if (!isValidPakMobile(mobile)) nextErr.mobile = lang === 'ur' ? 'درست پاکستانی موبائل نمبر درج کریں۔' : 'Enter a valid Pakistani mobile number.';
    if (!isValidCNIC(cnic)) nextErr.cnic = lang === 'ur' ? 'فارمیٹ: XXXXX-XXXXXXX-X' : 'CNIC must match XXXXX-XXXXXXX-X.';
    if (licenseNumber.trim().length < 4) nextErr.licenseNumber = lang === 'ur' ? 'لائسنس نمبر درج کریں۔' : 'Enter your driving license number.';
    if (!licenseExpiry) nextErr.licenseExpiry = lang === 'ur' ? 'میعاد ختم ہونے کی تاریخ منتخب کریں۔' : 'Select license expiry date.';
    if (vehicleModel.trim().length < 2) nextErr.vehicleModel = lang === 'ur' ? 'گاڑی کا ماڈل درج کریں۔' : 'Enter vehicle make and model.';
    if (vehicleColor.trim().length < 2) nextErr.vehicleColor = lang === 'ur' ? 'گاڑی کا رنگ درج کریں۔' : 'Enter vehicle color.';
    if (vehiclePlate.trim().length < 3) nextErr.vehiclePlate = lang === 'ur' ? 'نمبر پلیٹ درج کریں۔' : 'Enter vehicle registration plate.';

    for (const slot of DOC_SLOTS) {
      if (!slot.required) continue;
      const alreadySaved = savedDocs.some((d) => d.docType === slot.key);
      if (!alreadySaved && !newDocs[slot.key]) {
        nextErr[slot.key] = lang === 'ur' ? 'یہ دستاویز لازمی ہے' : 'Required image';
      }
    }

    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSubmitting(true);
    try {
      await submitDriverRegistration({
        uid: user.uid,
        fullName,
        mobile: normalizePakMobile(mobile),
        cnic,
        licenseNumber,
        licenseExpiry,
        vehicleType,
        vehicleModel,
        vehicleColor,
        vehiclePlate,
        newDocs,
        existingDocCount: savedDocs.length,
      });
      setNewDocs({});
      onToast(
        lang === 'ur'
          ? 'آپ کی ڈرائیور درخواست ایڈمن تصدیق کے لیے جمع ہو گئی۔'
          : 'Registration submitted for admin verification.'
      );
      await loadExisting();
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0B0C]">
          {t.nav.driveWithUs}
        </h1>
        <p className="text-sm sm:text-base text-[#5A5D66] leading-relaxed">
          {t.driveSection.sub}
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
      ) : loading ? (
        <div className="py-12 text-center text-sm text-[#5A5D66]">{t.common.loading}</div>
      ) : (
        <>
          {profile && (
            <div className="rounded-2xl border border-[#E4E6EA] p-5 bg-[#F5F6F7] space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B0B0C]">
                {profile.status === 'verified' ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                    <span>{lang === 'ur' ? 'تصدیق شدہ ڈرائیور' : 'Verified driver'}</span>
                  </>
                ) : profile.status === 'rejected' ? (
                  <>
                    <XCircle className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
                    <span>{lang === 'ur' ? 'نظرثانی درکار ہے' : 'Rejected — please update and resubmit'}</span>
                  </>
                ) : (
                  <>
                    <Clock3 className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
                    <span>{lang === 'ur' ? 'ایڈمن کی تصدیق زیرِ التواء' : 'Pending admin verification'}</span>
                  </>
                )}
              </div>
              {privateInfo?.adminNote && (
                <p className="text-xs text-[#141518]">
                  {lang === 'ur' ? 'ایڈمن نوٹ:' : 'Admin note:'} {privateInfo.adminNote}
                </p>
              )}
              <p className="text-xs text-[#5A5D66]">
                {lang === 'ur'
                  ? 'اگر آپ نیچے معلومات اپ ڈیٹ کر کے دوبارہ جمع کراتے ہیں تو اسٹیٹس واپس زیرِ التواء ہو جائے گا۔'
                  : 'Updating and resubmitting resets your status to Pending until an admin reviews the changes.'}
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#E4E6EA] bg-white p-5 sm:p-8 space-y-6"
          >
            <div className="flex items-start gap-2.5 text-xs text-[#5A5D66] bg-[#F5F6F7] p-3.5 rounded-xl">
              <Lock className="w-4 h-4 shrink-0 text-[#0B0B0C] mt-0.5" aria-hidden="true" />
              <span>
                {lang === 'ur'
                  ? 'تمام دستاویزات کو پڑھنے کے قابل معیار میں کمپریس کر کے الگ نجی دستاویز کے طور پر محفوظ کیا جاتا ہے۔ صرف آپ اور مجاز ایڈمنز ہی انہیں دیکھ سکتے ہیں۔'
                  : 'Each document image is compressed to stay readable under 1 MB and saved as its own private record. Only you and authorized admins can view your CNIC, license, and vehicle papers.'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'پورا نام (شناختی کارڈ کے مطابق)' : 'Full name (as on CNIC)'}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm"
                />
                {errors.fullName && <p className="text-xs text-[#C81E1E]">{errors.fullName}</p>}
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
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
                />
                {errors.mobile && <p className="text-xs text-[#C81E1E]">{errors.mobile}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'شناختی کارڈ نمبر (CNIC)' : 'CNIC number'}
                </label>
                <input
                  type="text"
                  value={cnic}
                  onChange={(e) => setCnic(formatCNICInput(e.target.value))}
                  placeholder="13503-1234567-1"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
                />
                {errors.cnic && <p className="text-xs text-[#C81E1E]">{errors.cnic}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'ڈرائیونگ لائسنس نمبر' : 'Driving license number'}
                </label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
                />
                {errors.licenseNumber && (
                  <p className="text-xs text-[#C81E1E]">{errors.licenseNumber}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'لائسنس کی میعاد ختم ہونے کی تاریخ' : 'License expiry date'}
                </label>
                <input
                  type="date"
                  value={licenseExpiry}
                  onChange={(e) => setLicenseExpiry(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
                />
                {errors.licenseExpiry && (
                  <p className="text-xs text-[#C81E1E]">{errors.licenseExpiry}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'گاڑی کی قسم' : 'Vehicle type'}
                </label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm bg-white"
                >
                  <option value="car">{t.common.car}</option>
                  <option value="bike">{t.common.bike}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'گاڑی کا ماڈل' : 'Vehicle make & model'}
                </label>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="e.g., Suzuki Alto / Honda CD-70"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm"
                />
                {errors.vehicleModel && (
                  <p className="text-xs text-[#C81E1E]">{errors.vehicleModel}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'رنگ' : 'Color'}
                </label>
                <input
                  type="text"
                  value={vehicleColor}
                  onChange={(e) => setVehicleColor(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm"
                />
                {errors.vehicleColor && (
                  <p className="text-xs text-[#C81E1E]">{errors.vehicleColor}</p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-sm font-semibold text-[#0B0B0C]">
                  {lang === 'ur' ? 'رجسٹریشن نمبر پلیٹ' : 'Vehicle registration plate'}
                </label>
                <input
                  type="text"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                  placeholder="e.g., MNR-1234"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E4E6EA] text-sm tabular-nums"
                />
                {errors.vehiclePlate && (
                  <p className="text-xs text-[#C81E1E]">{errors.vehiclePlate}</p>
                )}
              </div>
            </div>

            {/* Private Document Uploads */}
            <div className="space-y-4 pt-2 border-t border-[#E4E6EA]">
              <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
                {lang === 'ur' ? 'دستاویزات اپ لوڈ کریں' : 'Verification documents'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {DOC_SLOTS.map((slot) => {
                  const staged = newDocs[slot.key];
                  const saved = savedDocs.find((d) => d.docType === slot.key);
                  const previewUrl = staged?.dataUrl || saved?.dataUrl;
                  return (
                    <div
                      key={slot.key}
                      className="rounded-xl border border-[#E4E6EA] p-4 space-y-2.5 bg-[#F9FAFB]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#0B0B0C]">
                          {lang === 'ur' ? slot.ur : slot.en}
                        </span>
                        <span className="text-xs text-[#5A5D66]">
                          {slot.required ? t.common.required : t.common.optional}
                        </span>
                      </div>

                      {previewUrl ? (
                        <div className="space-y-1.5">
                          <img
                            src={previewUrl}
                            alt={slot.en}
                            referrerPolicy="no-referrer"
                            className="w-full h-36 object-cover rounded-lg border border-[#E4E6EA] bg-white"
                          />
                          <p className="text-xs text-[#5A5D66] tabular-nums">
                            {staged
                              ? `Compressed · ${staged.width}×${staged.height} · ${formatFileSize(staged.sizeBytes)}`
                              : saved
                                ? `Saved · ${saved.width}×${saved.height} · ${formatFileSize(saved.sizeBytes)}`
                                : ''}
                          </p>
                        </div>
                      ) : (
                        <div className="h-24 rounded-lg border border-dashed border-[#C9CDD4] flex flex-col items-center justify-center text-xs text-[#5A5D66] gap-1 bg-white">
                          <FileImage className="w-5 h-5" aria-hidden="true" />
                          <span>
                            {compressing === slot.key
                              ? lang === 'ur'
                                ? 'تصویر کمپریس ہو رہی ہے...'
                                : 'Compressing for readability...'
                              : lang === 'ur'
                                ? 'صاف تصویر منتخب کریں'
                                : 'Upload clear photo'}
                          </span>
                        </div>
                      )}

                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileChange(slot.key, e.target.files?.[0] || null)}
                        className="block w-full text-xs text-[#5A5D66] file:me-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#E4E6EA] file:text-xs file:font-semibold file:bg-white file:text-[#0B0B0C] hover:file:bg-[#F5F6F7]"
                      />
                      {errors[slot.key] && (
                        <p className="text-xs text-[#C81E1E]">{errors[slot.key]}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || compressing !== null}
              className="w-full min-h-[50px] rounded-xl bg-barq-gradient text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
            >
              {submitting
                ? t.common.loading
                : lang === 'ur'
                  ? 'درخواست جمع کروائیں'
                  : 'Submit for verification'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
