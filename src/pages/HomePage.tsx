import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import type { AreaRecord } from '../data/areasData';
import { AREA_COUNTS, TEHSIL_LIST } from '../data/areasData';
import {
  EXPLORE_MANSEHRA_LIST,
  MANSEHRA_PHOTOS,
  type MansehraPhoto,
} from '../data/mansehraPhotos';
import type { Language, PageId } from '../types';
import { getTranslations } from '../lib/i18n';

interface HomePageProps {
  lang: Language;
  areas: AreaRecord[];
  onNavigate: (page: PageId, prefill?: { pickup?: string; dropoff?: string }) => void;
}

interface HeroSlide {
  id: 'ride' | 'share' | 'drive' | 'areas';
  tabEn: string;
  tabUr: string;
  highlightEn: string;
  highlightUr: string;
  line2En: string;
  line2Ur: string;
  ctaEn: string;
  ctaUr: string;
  target: PageId;
  photo: MansehraPhoto;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'ride',
    tabEn: 'Ride',
    tabUr: 'رائیڈ',
    highlightEn: 'Book your ride',
    highlightUr: 'اپنی رائیڈ بک کریں',
    line2En: 'Local cars & bikes in Mansehra',
    line2Ur: 'مانسہرہ میں کار اور بائیک سروس',
    ctaEn: 'Request a Ride',
    ctaUr: 'رائیڈ کی درخواست کریں',
    target: 'request-ride',
    photo: MANSEHRA_PHOTOS.bypass,
  },
  {
    id: 'share',
    tabEn: 'Share',
    tabUr: 'شیئر',
    highlightEn: 'Share a car,',
    highlightUr: 'گاڑی بانٹیں،',
    line2En: 'share the fare',
    line2Ur: 'کرایہ بانٹیں',
    ctaEn: 'Find a Shared Ride',
    ctaUr: 'مشترکہ سفر تلاش کریں',
    target: 'shared-rides',
    photo: MANSEHRA_PHOTOS.babusar,
  },
  {
    id: 'drive',
    tabEn: 'Drive',
    tabUr: 'ڈرائیو',
    highlightEn: 'Drive with BARQ',
    highlightUr: 'برق کے ساتھ چلائیں',
    line2En: 'Verified local drivers & owners',
    line2Ur: 'تصدیق شدہ مقامی ڈرائیورز',
    ctaEn: 'Register as Driver',
    ctaUr: 'بطور ڈرائیور رجسٹر کریں',
    target: 'drive-with-us',
    photo: MANSEHRA_PHOTOS.shinkiari,
  },
  {
    id: 'areas',
    tabEn: 'Areas',
    tabUr: 'علاقے',
    highlightEn: 'Across District',
    highlightUr: 'ضلع مانسہرہ',
    line2En: 'Mansehra',
    line2Ur: 'کے تمام علاقے',
    ctaEn: 'View Areas',
    ctaUr: 'علاقے دیکھیں',
    target: 'areas',
    photo: MANSEHRA_PHOTOS.hillTop,
  },
];

const SLIDE_DURATION_MS = 6000;

export function HomePage({ lang, areas, onNavigate }: HomePageProps) {
  const t = getTranslations(lang);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [quickPickup, setQuickPickup] = useState('');
  const [quickDropoff, setQuickDropoff] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeSlide = HERO_SLIDES[activeSlideIdx];
  const availableAreas = areas.filter((a) => a.availability === 'available');

  useEffect(() => {
    if (paused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setTimeout(() => {
      setActiveSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [activeSlideIdx, paused]);

  const handleQuickStart = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('request-ride', {
      pickup: quickPickup.trim(),
      dropoff: quickDropoff.trim(),
    });
  };

  return (
    <div className="bg-white">
      {/* 1. FULL-WIDTH PHOTO HERO SLIDER */}
      <section
        className="relative min-h-[82svh] sm:min-h-[88svh] lg:min-h-[92svh] bg-[#0B0B0C] text-white overflow-hidden flex flex-col justify-between"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        aria-label={lang === 'ur' ? 'نمایاں خدمات' : 'Featured services'}
      >
        {/* Crossfading background photos */}
        {HERO_SLIDES.map((slide, idx) => {
          const active = idx === activeSlideIdx;
          return (
            <img
              key={slide.id}
              src={slide.photo.src}
              alt={lang === 'ur' ? slide.photo.altUr : slide.photo.altEn}
              referrerPolicy="no-referrer"
              style={{ objectPosition: slide.photo.objectPosition }}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                active ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
          );
        })}

        {/* Soft dark scrim so white headline, orange highlight, logo, and tabs stay readable */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/45"
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            lang === 'ur'
              ? 'bg-gradient-to-l from-black/75 via-black/35 to-transparent'
              : 'bg-gradient-to-r from-black/75 via-black/35 to-transparent'
          }`}
        />

        {/* Hero Headline & Primary Orange CTA (ample top clearance so text never covers logo/buttons) */}
        <div className="relative z-10 flex-1 flex items-center max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 pt-28 pb-12 sm:pt-36 sm:pb-16">
          <div className="max-w-2xl space-y-6 sm:space-y-8">
            <h1 className="font-display font-bold tracking-tight leading-[1.08] text-4xl sm:text-5xl lg:text-7xl text-white">
              <span
                className={`inline-block bg-[#FF6A00] text-[#0B0B0C] px-4 py-1.5 sm:px-5 sm:py-2 rounded-[6px] mb-2 sm:mb-3 ${
                  lang === 'ur' ? 'leading-[1.35]' : '-rotate-[0.8deg]'
                }`}
              >
                {lang === 'ur' ? activeSlide.highlightUr : activeSlide.highlightEn}
              </span>
              <span className="block">
                {lang === 'ur' ? activeSlide.line2Ur : activeSlide.line2En}
              </span>
            </h1>

            <div>
              <button
                type="button"
                onClick={() => onNavigate(activeSlide.target)}
                className="inline-flex items-center justify-center min-h-[54px] sm:min-h-[60px] px-6 sm:px-10 py-3.5 max-w-full rounded-2xl bg-[#FF6A00] text-[#0B0B0C] text-base sm:text-lg font-bold shadow-lg hover:bg-[#FF7D1F] transition-colors text-center barq-ring-focus"
              >
                {lang === 'ur' ? activeSlide.ctaUr : activeSlide.ctaEn}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Slider Tabs with Short Thin Progress Line */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 pb-8 sm:pb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div
              role="tablist"
              aria-label={lang === 'ur' ? 'سلائیڈز' : 'Hero slides'}
              className="flex items-end gap-5 sm:gap-8 overflow-x-auto no-scrollbar pb-1"
            >
              {HERO_SLIDES.map((slide, idx) => {
                const active = idx === activeSlideIdx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveSlideIdx(idx)}
                    className="group shrink-0 text-center min-w-[78px] sm:min-w-[108px] space-y-2.5 focus:outline-none barq-ring-focus rounded-md"
                  >
                    <span
                      className={`block text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                        active ? 'text-white' : 'text-white/65 group-hover:text-white/90'
                      }`}
                    >
                      {lang === 'ur' ? slide.tabUr : slide.tabEn}
                    </span>
                    <span className="block w-full h-[2px] bg-white/30 rounded-full overflow-hidden">
                      {active && (
                        <span
                          key={`${slide.id}-${activeSlideIdx}-${paused ? 'p' : 'r'}`}
                          className={`block h-full w-full bg-white ${
                            paused ? 'scale-x-100' : 'barq-progress-fill'
                          }`}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-white/80 font-medium whitespace-nowrap">
              {lang === 'ur' ? activeSlide.photo.labelUr : activeSlide.photo.labelEn}
            </p>
          </div>
        </div>
      </section>

      {/* 2. QUICK RIDE LAUNCHER (borderless tonal band) */}
      <section className="bg-[#F4F5F7] py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <form
            onSubmit={handleQuickStart}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4"
          >
            <div className="md:col-span-5">
              <label htmlFor="hero-pickup" className="sr-only">
                {t.hero.quickPickup}
              </label>
              <input
                id="hero-pickup"
                type="text"
                list="barq-quick-areas"
                value={quickPickup}
                onChange={(e) => setQuickPickup(e.target.value)}
                placeholder={t.hero.quickPickup}
                className="w-full min-h-[52px] px-5 rounded-2xl bg-white text-sm text-[#0B0B0C] placeholder:text-[#7A7F89] barq-ring-focus"
              />
            </div>
            <div className="md:col-span-4">
              <label htmlFor="hero-dropoff" className="sr-only">
                {t.hero.quickDropoff}
              </label>
              <input
                id="hero-dropoff"
                type="text"
                list="barq-quick-areas"
                value={quickDropoff}
                onChange={(e) => setQuickDropoff(e.target.value)}
                placeholder={t.hero.quickDropoff}
                className="w-full min-h-[52px] px-5 rounded-2xl bg-white text-sm text-[#0B0B0C] placeholder:text-[#7A7F89] barq-ring-focus"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                className="w-full min-h-[52px] px-6 rounded-2xl bg-[#0B0B0C] text-white text-sm font-semibold hover:bg-[#1F2127] transition-colors whitespace-nowrap barq-ring-focus"
              >
                {t.hero.quickButton}
              </button>
            </div>
            <datalist id="barq-quick-areas">
              {areas.map((a) => (
                <option key={a.id} value={a.name} />
              ))}
            </datalist>
          </form>
        </div>
      </section>

      {/* 3. EXPLORE MANSEHRA (All 7 attached real photos) */}
      <section className="bg-white py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B0B0C]">
              {t.exploreSection.heading}
            </h2>
            <p className="text-base sm:text-lg text-[#5A5D66] leading-relaxed">
              {t.exploreSection.sub}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
            {EXPLORE_MANSEHRA_LIST.map((photo) => {
              const isWideLandscape = photo.id === 'shinkiari';
              return (
                <figure
                  key={photo.id}
                  className={`flex flex-col gap-3 ${isWideLandscape ? 'sm:col-span-2 lg:col-span-2' : ''}`}
                >
                  <div
                    className={`w-full overflow-hidden rounded-2xl bg-[#F4F5F7] ${
                      isWideLandscape
                        ? 'aspect-[16/9] lg:aspect-auto lg:h-[340px]'
                        : 'aspect-[4/5] lg:aspect-auto lg:h-[340px]'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={lang === 'ur' ? photo.altUr : photo.altEn}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      style={{ objectPosition: photo.objectPosition }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="text-sm font-semibold text-[#0B0B0C]">
                    {lang === 'ur' ? photo.labelUr : photo.labelEn}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. SERVICES (borderless surface cards) */}
      <section className="bg-[#F4F5F7] py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B0B0C]">
              {t.services.heading}
            </h2>
            <p className="text-base sm:text-lg text-[#5A5D66] leading-relaxed">{t.services.sub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-3xl bg-white p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="font-display text-2xl font-bold text-[#FF6A00] tabular-nums">01</span>
                <h3 className="font-display text-xl font-bold text-[#0B0B0C]">
                  {t.services.shareTitle}
                </h3>
                <p className="text-sm text-[#5A5D66] leading-relaxed">{t.services.shareDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('shared-rides')}
                className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B0B0C] hover:text-[#E81D00] transition-colors"
              >
                {t.nav.sharedRides}
                <ArrowRight className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-3xl bg-white p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="font-display text-2xl font-bold text-[#FF6A00] tabular-nums">02</span>
                <h3 className="font-display text-xl font-bold text-[#0B0B0C]">
                  {t.services.carTitle}
                </h3>
                <p className="text-sm text-[#5A5D66] leading-relaxed">{t.services.carDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('request-ride')}
                className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B0B0C] hover:text-[#E81D00] transition-colors"
              >
                {t.nav.requestRide}
                <ArrowRight className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-3xl bg-white p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="font-display text-2xl font-bold text-[#FF6A00] tabular-nums">03</span>
                <h3 className="font-display text-xl font-bold text-[#0B0B0C]">
                  {t.services.bikeTitle}
                </h3>
                <p className="text-sm text-[#5A5D66] leading-relaxed">{t.services.bikeDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('request-ride')}
                className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B0B0C] hover:text-[#E81D00] transition-colors"
              >
                {t.hero.ctaPrimary}
                <ArrowRight className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-3xl bg-white p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="font-display text-2xl font-bold text-[#5A5D66] tabular-nums">04</span>
                <h3 className="font-display text-xl font-bold text-[#0B0B0C]">
                  {t.services.trackTitle}
                </h3>
                <p className="text-sm text-[#5A5D66] leading-relaxed">{t.services.trackDesc}</p>
              </div>
              <span className="text-xs font-semibold text-[#E81D00]">{t.services.trackBadge}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW SHARED RIDES WORK (white band, soft tonal blocks) */}
      <section className="bg-white py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B0B0C]">
              {t.howItWorks.heading}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { num: '01', title: t.howItWorks.step1Title, desc: t.howItWorks.step1Desc },
              { num: '02', title: t.howItWorks.step2Title, desc: t.howItWorks.step2Desc },
              { num: '03', title: t.howItWorks.step3Title, desc: t.howItWorks.step3Desc },
            ].map((step) => (
              <div key={step.num} className="bg-[#F4F5F7] rounded-3xl p-8 space-y-3">
                <div className="font-display text-4xl font-bold text-[#FF6A00] tabular-nums">
                  {step.num}
                </div>
                <h3 className="font-display text-xl font-bold text-[#0B0B0C]">{step.title}</h3>
                <p className="text-sm text-[#5A5D66] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. WHY BARQ (open typographic layout, zero divider lines) */}
      <section className="bg-[#F4F5F7] py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B0B0C]">
            {t.whyBarq.heading}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            {[
              { num: '01', title: t.whyBarq.item1Title, desc: t.whyBarq.item1Desc },
              { num: '02', title: t.whyBarq.item2Title, desc: t.whyBarq.item2Desc },
              { num: '03', title: t.whyBarq.item3Title, desc: t.whyBarq.item3Desc },
              { num: '04', title: t.whyBarq.item4Title, desc: t.whyBarq.item4Desc },
            ].map((item) => (
              <div key={item.num} className="space-y-2.5">
                <div className="text-xs font-semibold text-[#FF6A00] tabular-nums">{item.num}</div>
                <h3 className="font-display text-xl font-bold text-[#0B0B0C]">{item.title}</h3>
                <p className="text-sm text-[#5A5D66] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. SAFETY (solid black surface, zero borders) */}
      <section className="bg-[#0B0B0C] text-white py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF6A00]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.safety}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
              {t.safetySection.heading}
            </h2>
            <p className="text-base sm:text-lg text-white/75 leading-relaxed">
              {t.safetySection.sub}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: t.safetySection.p1Title, desc: t.safetySection.p1Desc },
              { title: t.safetySection.p2Title, desc: t.safetySection.p2Desc },
              { title: t.safetySection.p3Title, desc: t.safetySection.p3Desc },
              { title: t.safetySection.p4Title, desc: t.safetySection.p4Desc },
            ].map((p) => (
              <div key={p.title} className="rounded-3xl bg-white/8 p-7 space-y-2.5">
                <h3 className="text-base font-semibold text-white">{p.title}</h3>
                <p className="text-sm text-white/70 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>

          <div>
            <button
              type="button"
              onClick={() => onNavigate('safety')}
              className="inline-flex items-center gap-2 min-h-[50px] px-7 py-3 rounded-2xl bg-white text-[#0B0B0C] text-sm font-bold hover:bg-[#F4F5F7] transition-colors"
            >
              {t.safetySection.cta}
              <ArrowRight className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 8. AREAS PREVIEW (white band, borderless soft cards) */}
      <section className="bg-white py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B0B0C]">
              {t.areasSection.heading}
            </h2>
            <p className="text-base text-[#5A5D66] leading-relaxed">{t.areasSection.sub}</p>
            <p className="text-xs text-[#5A5D66]">{t.areasSection.comingSoonNote}</p>
            <p className="text-sm font-semibold text-[#0B0B0C] tabular-nums">
              {AREA_COUNTS.canonicalTotal} {lang === 'ur' ? 'مقامات' : 'unique places'}
              <span className="mx-2 text-[#B8BCC6]" aria-hidden="true">·</span>
              {TEHSIL_LIST.length} {lang === 'ur' ? 'تحصیلیں' : 'tehsils'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('areas')}
              className="inline-flex items-center gap-2 min-h-[50px] px-7 py-3 rounded-2xl bg-[#FF6A00] text-[#0B0B0C] text-sm font-bold hover:bg-[#FF7D1F] transition-colors"
            >
              {t.areasSection.cta}
              <ArrowRight className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl p-7 bg-[#F4F5F7]">
              <div className="text-xs font-semibold text-emerald-700 mb-3 flex items-center gap-1.5">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                {t.areasSection.availableTitle}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-base font-semibold text-[#0B0B0C]">
                {availableAreas.map((area) => (
                  <span key={area.id}>{area.name}</span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TEHSIL_LIST.map((tehsil) => {
                const count = areas.filter((a) => a.tehsil === tehsil).length;
                return (
                  <button
                    key={tehsil}
                    type="button"
                    onClick={() => onNavigate('areas')}
                    className="flex items-center justify-between px-6 py-5 rounded-2xl bg-[#F4F5F7] hover:bg-[#EAECEF] transition-colors text-start"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#0B0B0C]">{tehsil}</div>
                      <div className="text-xs text-[#5A5D66]">{t.areaStatus.unverified}</div>
                    </div>
                    <span className="text-sm font-bold text-[#0B0B0C] tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. DRIVE WITH US */}
      <section className="bg-white pb-20 lg:pb-24 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl mx-auto rounded-3xl bg-[#0B0B0C] text-white p-9 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {t.driveSection.heading}
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed">
              {t.driveSection.sub}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('drive-with-us')}
            className="inline-flex items-center justify-center min-h-[52px] px-8 py-3 rounded-2xl bg-[#FF6A00] text-[#0B0B0C] text-sm font-bold whitespace-nowrap hover:bg-[#FF7D1F] transition-colors shrink-0"
          >
            {t.driveSection.cta}
          </button>
        </div>
      </section>

      {/* 10. FAQ (borderless accordion cards on soft surface) */}
      <section className="bg-[#F4F5F7] py-20 lg:py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B0B0C]">
            {t.faq.heading}
          </h2>
          <div className="space-y-3">
            {t.faq.items.map((item, idx) => {
              const expanded = openFaq === idx;
              return (
                <div key={item.q} className="rounded-2xl bg-white px-6 py-2">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(expanded ? null : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-start barq-ring-focus rounded-lg"
                  >
                    <span className="text-base font-semibold text-[#0B0B0C]">{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#5A5D66] shrink-0 transition-transform ${
                        expanded ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {expanded && (
                    <p className="pb-4 text-sm text-[#5A5D66] leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
