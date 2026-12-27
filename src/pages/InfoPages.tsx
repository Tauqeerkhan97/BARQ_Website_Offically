import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Lock, MapPin, Radar, ShieldCheck, UserCheck } from 'lucide-react';
import type { ComplaintCategory, ComplaintRecord, Language } from '../types';
import { getTranslations, TEAM_MEMBERS } from '../lib/i18n';
import { fetchMyComplaints, submitComplaint } from '../lib/dbService';
import { formatReadableError } from '../lib/firebase';
import { isValidPakMobile } from '../lib/validation';

// -----------------------------------------------------------------------------
// Safety Page
// -----------------------------------------------------------------------------
export function SafetyPage({ lang }: { lang: Language }) {
  const t = getTranslations(lang);
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-semibold text-[#E81D00]">{t.nav.safety}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0B0C]">
          {t.safetySection.heading}
        </h1>
        <p className="text-base text-[#5A5D66] leading-relaxed">{t.safetySection.sub}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { Icon: UserCheck, title: t.safetySection.p1Title, desc: t.safetySection.p1Desc },
          { Icon: Lock, title: t.safetySection.p2Title, desc: t.safetySection.p2Desc },
          { Icon: MapPin, title: t.safetySection.p3Title, desc: t.safetySection.p3Desc },
          { Icon: Radar, title: t.safetySection.p4Title, desc: t.safetySection.p4Desc },
        ].map(({ Icon, title, desc }) => (
          <div key={title} className="rounded-3xl p-7 space-y-2.5 bg-[#F4F5F7]">
            <Icon className="w-5 h-5 text-[#FF6A00]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">{title}</h2>
            <p className="text-sm text-[#5A5D66] leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-[#0B0B0C] text-white p-7 sm:p-9 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#FF6A00]">
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          {lang === 'ur' ? 'سفر کے دوران احتیاطی تدابیر' : 'Practical rider & driver guidelines'}
        </div>
        <ul className="list-disc ps-5 space-y-2 text-sm text-white/80 leading-relaxed">
          <li>
            {lang === 'ur'
              ? 'گاڑی میں بیٹھنے سے پہلے ڈرائیور کا نام اور گاڑی کی تفصیلات اپنی بکنگ سے ملائیں۔'
              : 'Match the driver name and vehicle details shown in your booking before getting in.'}
          </li>
          <li>
            {lang === 'ur'
              ? 'لائیو ٹریکنگ ابھی دستیاب نہیں، اس لیے روانگی سے پہلے اپنے سفر کی تفصیل کسی قریبی رشتہ دار کو بھیجیں۔'
              : 'Because live tracking is Coming soon, share your route and departure time with family before traveling.'}
          </li>
          <li>
            {lang === 'ur'
              ? 'کسی بھی شکایت یا حفاظتی مسئلے کی صورت میں فوراً رابطہ صفحہ سے رپورٹ جمع کرائیں۔'
              : 'Use the Contact page to report any safety issue or booking complaint for admin review.'}
          </li>
        </ul>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// About Page
// -----------------------------------------------------------------------------
export function AboutPage({ lang }: { lang: Language }) {
  const t = getTranslations(lang);
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-14">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-7 space-y-4">
          <p className="text-xs font-semibold text-[#E81D00]">{t.label}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0B0C]">
            {t.tagline}
          </h1>
          <p className="text-base text-[#5A5D66] leading-relaxed">
            {lang === 'ur'
              ? 'برق کا آغاز مانسہرہ شہر سے ہو رہا ہے تاکہ روزمرہ کے مسافروں، طلباء اور گاڑی مالکان کو سادہ، قابلِ اعتماد لوکل رائیڈ اور سیٹ شیئرنگ کا پلیٹ فارم مل سکے۔ ہمارا مقصد مرحلہ وار پورے پاکستان میں پھیلنا ہے۔'
              : 'BARQ starts in Mansehra city to give daily commuters, students, and car owners a straightforward local ride-booking and seat-sharing platform. Our goal is to expand across Pakistan step by step based on real community demand.'}
          </p>
        </div>
        <div className="md:col-span-5 flex justify-center md:justify-end">
          <div className="rounded-3xl p-8 bg-[#F4F5F7]">
            <img
              src="/assets/aistudio/logo_67c83454.jfif"
              alt="BARQ official logo"
              referrerPolicy="no-referrer"
              className="w-48 h-48 object-contain mix-blend-multiply"
            />
          </div>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B0B0C]">
          {lang === 'ur' ? 'ہماری ٹیم' : 'Leadership team'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.name}
              className="rounded-3xl p-7 space-y-3 bg-[#F4F5F7]"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#0B0B0C] text-white font-display font-bold text-lg flex items-center justify-center">
                {member.initials}
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B0B0C]">{member.name}</h3>
                <p className="text-sm text-[#5A5D66] mt-0.5">
                  {lang === 'ur' ? member.roleUr : member.roleEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Contact & Complaints Page
// -----------------------------------------------------------------------------
interface ContactPageProps {
  lang: Language;
  user: User | null;
  onSignIn: () => void;
  onToast: (msg: string, tone?: 'ok' | 'err') => void;
}

export function ContactPage({ lang, user, onSignIn, onToast }: ContactPageProps) {
  const t = getTranslations(lang);
  const [name, setName] = useState(user?.displayName || '');
  const [mobile, setMobile] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('complaint');
  const [subject, setSubject] = useState('');
  const [bookingRef, setBookingRef] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [myItems, setMyItems] = useState<ComplaintRecord[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);

  useEffect(() => {
    if (user?.displayName && !name) {
      setName(user.displayName);
    }
    if (!user) {
      setMyItems([]);
      return;
    }
    let mounted = true;
    setLoadingMine(true);
    fetchMyComplaints(user.uid)
      .then((rows) => {
        if (mounted) setMyItems(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingMine(false);
      });
    return () => {
      mounted = false;
    };
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) {
      onSignIn();
      return;
    }
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) {
      nextErrors.name = lang === 'ur' ? 'مکمل نام درج کریں۔' : 'Please enter your name.';
    }
    if (mobile.trim() && !isValidPakMobile(mobile)) {
      nextErrors.mobile =
        lang === 'ur' ? 'درست پاکستانی موبائل نمبر درج کریں۔' : 'Enter a valid Pakistani mobile number.';
    }
    if (subject.trim().length < 3) {
      nextErrors.subject = lang === 'ur' ? 'موضوع درج کریں۔' : 'Please enter a short subject.';
    }
    if (message.trim().length < 5) {
      nextErrors.message =
        lang === 'ur' ? 'کم از کم 5 حروف کا پیغام لکھیں۔' : 'Please describe your issue or message.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submitComplaint({
        submitterUid: user.uid,
        submitterName: name,
        submitterEmail: user.email,
        submitterMobile: mobile,
        category,
        subject,
        bookingRef,
        message,
      });
      setSubject('');
      setBookingRef('');
      setMessage('');
      onToast(
        lang === 'ur'
          ? 'آپ کی شکایت/پیغام جمع ہو گیا ہے۔'
          : 'Your message has been submitted for admin review.'
      );
      const rows = await fetchMyComplaints(user.uid);
      setMyItems(rows);
    } catch (err) {
      onToast(formatReadableError(err), 'err');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-7 space-y-6">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0B0C]">
            {t.nav.contact}
          </h1>
          <p className="text-sm sm:text-base text-[#5A5D66] leading-relaxed">
            {lang === 'ur'
              ? 'شکایت، حفاظتی اطلاع، یا نئے علاقے کی درخواست جمع کروائیں۔'
              : 'Submit a booking complaint, safety report, area request, or general question for the BARQ admin team.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl p-6 sm:p-8 space-y-5 bg-[#F4F5F7]"
        >
          {!user && (
            <div className="p-4 rounded-2xl bg-white flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#141518]">{t.common.signInRequired}</p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 rounded-full bg-[#0B0B0C] text-white text-xs font-semibold"
              >
                {t.nav.signIn}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#0B0B0C]">
                {lang === 'ur' ? 'نام' : 'Your name'}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-white text-sm barq-ring-focus"
              />
              {errors.name && <p className="text-xs text-[#C81E1E]">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#0B0B0C]">
                {lang === 'ur' ? 'موبائل (اختیاری)' : 'Mobile (optional)'}
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="w-full min-h-[46px] px-4 rounded-2xl bg-white text-sm tabular-nums barq-ring-focus"
              />
              {errors.mobile && <p className="text-xs text-[#C81E1E]">{errors.mobile}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#0B0B0C]">
                {lang === 'ur' ? 'قسم' : 'Category'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-white text-sm barq-ring-focus"
              >
                <option value="complaint">{lang === 'ur' ? 'شکایت' : 'Complaint'}</option>
                <option value="safety">{lang === 'ur' ? 'حفاظتی اطلاع' : 'Safety report'}</option>
                <option value="area_request">{lang === 'ur' ? 'علاقے کی درخواست' : 'Area request'}</option>
                <option value="general">{lang === 'ur' ? 'عمومی سوال' : 'General inquiry'}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#0B0B0C]">
                {lang === 'ur' ? 'بکنگ ریفرنس (اختیاری)' : 'Booking ID (optional)'}
              </label>
              <input
                type="text"
                value={bookingRef}
                onChange={(e) => setBookingRef(e.target.value)}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-white text-sm tabular-nums barq-ring-focus"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#0B0B0C]">
              {lang === 'ur' ? 'موضوع' : 'Subject'}
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-white text-sm barq-ring-focus"
            />
            {errors.subject && <p className="text-xs text-[#C81E1E]">{errors.subject}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#0B0B0C]">
              {lang === 'ur' ? 'تفصیل' : 'Message'}
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-4 rounded-2xl bg-white text-sm barq-ring-focus"
            />
            {errors.message && <p className="text-xs text-[#C81E1E]">{errors.message}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#FF6A00] text-[#0B0B0C] text-sm font-bold hover:bg-[#FF7D1F] disabled:opacity-60 transition-colors"
          >
            {submitting ? t.common.loading : t.common.submit}
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
          {lang === 'ur' ? 'میری جمع شدہ شکایات' : 'Your submitted reports'}
        </h2>
        {!user ? (
          <p className="text-sm text-[#5A5D66]">{t.common.signInRequired}</p>
        ) : loadingMine ? (
          <p className="text-sm text-[#5A5D66]">{t.common.loading}</p>
        ) : myItems.length === 0 ? (
          <div className="rounded-2xl bg-[#F4F5F7] p-6 text-sm text-[#5A5D66]">
            {lang === 'ur' ? 'ابھی کوئی شکایت یا پیغام موجود نہیں۔' : 'You have not submitted any inquiries yet.'}
          </div>
        ) : (
          <div className="space-y-3">
            {myItems.map((item) => (
              <div key={item.id} className="rounded-2xl p-5 space-y-2 bg-[#F4F5F7]">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0B0B0C]">{item.subject}</span>
                  <span className="text-xs font-semibold text-[#5A5D66] shrink-0">{item.status}</span>
                </div>
                <p className="text-xs text-[#5A5D66]">{item.message}</p>
                {item.adminNote && (
                  <p className="text-xs text-[#0B0B0C] bg-white p-3 rounded-xl">
                    Admin: {item.adminNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
