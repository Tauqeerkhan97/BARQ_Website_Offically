import { useMemo, useState } from 'react';
import { Bell, Check, MapPin, Search } from 'lucide-react';
import type { AreaRecord, TehsilName } from '../data/areasData';
import { AREA_COUNTS, searchAreas, TEHSIL_LIST } from '../data/areasData';
import type { Language } from '../types';
import { getTranslations } from '../lib/i18n';

interface AreasPageProps {
  lang: Language;
  areas: AreaRecord[];
  loading: boolean;
  notifiedAreaIds: Set<string>;
  onNotifyMe: (area: AreaRecord) => void;
  onRequestFromArea: (areaName: string) => void;
}

export function AreasPage({
  lang,
  areas,
  loading,
  notifiedAreaIds,
  onNotifyMe,
  onRequestFromArea,
}: AreasPageProps) {
  const t = getTranslations(lang);
  const [queryText, setQueryText] = useState('');
  const [selectedTehsil, setSelectedTehsil] = useState<TehsilName | 'ALL'>('ALL');
  const [showOnlyAvailable, setShowOnlyAvailable] = useState(false);

  const filtered = useMemo(() => {
    const base = searchAreas(areas, queryText, selectedTehsil);
    return showOnlyAvailable ? base.filter((a) => a.availability === 'available') : base;
  }, [areas, queryText, selectedTehsil, showOnlyAvailable]);

  const grouped = useMemo(() => {
    const groups: Record<TehsilName, AreaRecord[]> = {
      Mansehra: [],
      'Baffa Pakhal': [],
      Balakot: [],
      Oghi: [],
      Darband: [],
    };
    for (const area of filtered) {
      groups[area.tehsil].push(area);
    }
    return groups;
  }, [filtered]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      <div className="max-w-3xl space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B0B0C]">
          {t.nav.areas}
        </h1>
        <p className="text-base text-[#5A5D66] leading-relaxed">
          {t.areasSection.sub}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A5D66] tabular-nums">
          <span>
            {areas.length} {lang === 'ur' ? 'کل منفرد مقامات' : 'unique searchable places'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {AREA_COUNTS.rawTotal} {lang === 'ur' ? 'اصل اندراجات' : 'raw entries imported'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {areas.filter((a) => a.availability === 'available').length}{' '}
            {t.areaStatus.available}
          </span>
          <span aria-hidden="true">·</span>
          <span>{t.areasSection.comingSoonNote}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between py-2">
        <div className="relative flex-1 max-w-md">
          <Search
            className={`w-4 h-4 text-[#5A5D66] absolute top-1/2 -translate-y-1/2 ${
              lang === 'ur' ? 'right-3.5' : 'left-3.5'
            }`}
            aria-hidden="true"
          />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={
              lang === 'ur'
                ? 'علاقہ یا ہجے کا متبادل تلاش کریں (مثلاً Batal یا Battal)'
                : 'Search place or spelling alias (e.g., Batal or Battal)'
            }
            className={`w-full min-h-[46px] rounded-2xl bg-[#F4F5F7] text-sm text-[#0B0B0C] placeholder:text-[#7A7F89] barq-ring-focus ${
              lang === 'ur' ? 'pr-10 pl-4' : 'pl-10 pr-4'
            }`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedTehsil('ALL')}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedTehsil === 'ALL'
                ? 'bg-[#0B0B0C] text-white'
                : 'bg-[#F5F6F7] text-[#5A5D66] hover:text-[#0B0B0C]'
            }`}
          >
            {lang === 'ur' ? 'سب تحصیلیں' : 'All tehsils'}
          </button>
          {TEHSIL_LIST.map((tehsil) => (
            <button
              key={tehsil}
              type="button"
              onClick={() => setSelectedTehsil(tehsil)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedTehsil === tehsil
                  ? 'bg-[#0B0B0C] text-white'
                  : 'bg-[#F5F6F7] text-[#5A5D66] hover:text-[#0B0B0C]'
              }`}
            >
              {tehsil}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowOnlyAvailable((v) => !v)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              showOnlyAvailable
                ? 'text-emerald-800 bg-emerald-100'
                : 'bg-[#F4F5F7] text-[#5A5D66] hover:text-[#0B0B0C]'
            }`}
          >
            {t.areaStatus.available}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#5A5D66]">{t.common.loading}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#F4F5F7] p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[#0B0B0C]">
            {lang === 'ur' ? 'کوئی علاقہ نہیں ملا' : 'No matching places found'}
          </p>
          <p className="text-sm text-[#5A5D66]">
            {lang === 'ur'
              ? 'رائیڈ فارم پر جا کر اپنا علاقہ ٹائپ یا نقشے پر پن کر سکتے ہیں۔'
              : 'Try another spelling, or head to Request Ride to drop a map pin or enter a landmark.'}
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {TEHSIL_LIST.filter((th) => grouped[th].length > 0).map((tehsil) => (
            <section key={tehsil} className="space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-[#0B0B0C]">
                  {tehsil} Tehsil
                </h2>
                <span className="text-xs text-[#5A5D66] tabular-nums">
                  {grouped[tehsil].length} {lang === 'ur' ? 'مقامات' : 'places'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {grouped[tehsil].map((area) => {
                  const isAvailable = area.availability === 'available';
                  const isNotified = notifiedAreaIds.has(area.id);
                  return (
                    <div
                      key={area.id}
                      className="rounded-2xl p-5 flex flex-col justify-between gap-3 bg-[#F4F5F7]"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#0B0B0C]">{area.name}</h3>
                          <span
                            className={`text-xs font-semibold whitespace-nowrap ${
                              isAvailable ? 'text-emerald-700' : 'text-[#5A5D66]'
                            }`}
                          >
                            {isAvailable ? t.areaStatus.available : t.areaStatus.comingSoon}
                          </span>
                        </div>
                        <div className="text-xs text-[#5A5D66] flex flex-wrap gap-x-1.5 gap-y-0.5">
                          <span>
                            {area.tehsilStatus === 'verified'
                              ? t.areaStatus.verified
                              : t.areaStatus.unverified}
                          </span>
                          {area.alternateTehsils.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {lang === 'ur' ? 'بھی درج:' : 'Also listed:'}{' '}
                                {area.alternateTehsils.join(', ')}
                              </span>
                            </>
                          )}
                        </div>
                        {area.aliases.length > 0 && (
                          <p className="text-xs text-[#5A5D66]">
                            {lang === 'ur' ? 'تلاش کے متبادل نام:' : 'Aliases:'}{' '}
                            {area.aliases.join(', ')}
                          </p>
                        )}
                      </div>

                      <div>
                        {isAvailable ? (
                          <button
                            type="button"
                            onClick={() => onRequestFromArea(area.name)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E81D00] hover:underline"
                          >
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            {t.nav.requestRide}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isNotified}
                            onClick={() => onNotifyMe(area)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                              isNotified
                                ? 'bg-white text-[#0B0B0C] cursor-default'
                                : 'bg-white text-[#0B0B0C] hover:bg-[#FF6A00]'
                            }`}
                          >
                            {isNotified ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                {t.areaStatus.notified}
                              </>
                            ) : (
                              <>
                                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                                {t.areaStatus.notifyMe}
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
