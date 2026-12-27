import { useEffect, useMemo, useState } from 'react';
import { Bell, Check, MapPin, Search, X } from 'lucide-react';
import type { AreaRecord } from '../data/areasData';
import { searchAreas } from '../data/areasData';
import type { Language, SelectedLocation } from '../types';
import { getTranslations } from '../lib/i18n';
import { LeafletPinMap } from './LeafletPinMap';

interface Props {
  label: string;
  placeholder: string;
  areas: AreaRecord[];
  value: SelectedLocation;
  lang: Language;
  error?: string;
  notifiedAreaIds: Set<string>;
  onChange: (next: SelectedLocation) => void;
  onNotifyMe: (area: AreaRecord) => void;
  allowPin?: boolean;
}

export function AreaPicker({
  label,
  placeholder,
  areas,
  value,
  lang,
  error,
  notifiedAreaIds,
  onChange,
  onNotifyMe,
  allowPin = true,
}: Props) {
  const t = getTranslations(lang);
  const [open, setOpen] = useState(false);
  const [queryText, setQueryText] = useState(value.label);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    setQueryText(value.label);
  }, [value.label]);

  const matches = useMemo(() => {
    return searchAreas(areas, queryText).slice(0, 12);
  }, [areas, queryText]);

  const selectedArea = useMemo(
    () => (value.areaId ? areas.find((a) => a.id === value.areaId) : undefined),
    [areas, value.areaId]
  );

  const handleSelectArea = (area: AreaRecord) => {
    setQueryText(area.name);
    setOpen(false);
    onChange({
      ...value,
      label: area.name,
      areaId: area.id,
    });
  };

  const handleManualInput = (text: string) => {
    setQueryText(text);
    setOpen(true);
    onChange({
      ...value,
      label: text,
      areaId: '',
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-semibold text-[#0B0B0C]">{label}</label>
        {allowPin && (
          <button
            type="button"
            onClick={() => setShowMap((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A5D66] hover:text-[#E81D00] transition-colors whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            {showMap
              ? lang === 'ur'
                ? 'نقشہ بند کریں'
                : 'Hide map pin'
              : lang === 'ur'
                ? 'نقشے پر پن لگائیں'
                : 'Drop map pin'}
          </button>
        )}
      </div>

      <div className="relative">
        <Search
          className={`w-4 h-4 text-[#5A5D66] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
            lang === 'ur' ? 'right-3.5' : 'left-3.5'
          }`}
          aria-hidden="true"
        />
        <input
          type="text"
          value={queryText}
          onFocus={() => setOpen(true)}
          onChange={(e) => handleManualInput(e.target.value)}
          placeholder={placeholder}
          className={`w-full min-h-[46px] rounded-xl border bg-white text-sm text-[#0B0B0C] placeholder:text-[#8A8F99] transition-colors barq-ring-focus ${
            lang === 'ur' ? 'pr-10 pl-9' : 'pl-10 pr-9'
          } ${error ? 'border-[#C81E1E]' : 'border-[#E4E6EA] focus:border-[#0B0B0C]'}`}
        />
        {queryText && (
          <button
            type="button"
            aria-label={t.common.clear}
            onClick={() => {
              setQueryText('');
              onChange({ label: '', areaId: '', landmark: value.landmark, lat: 0, lng: 0 });
              setOpen(true);
            }}
            className={`absolute top-1/2 -translate-y-1/2 p-1 text-[#5A5D66] hover:text-[#0B0B0C] ${
              lang === 'ur' ? 'left-2.5' : 'right-2.5'
            }`}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        {open && (
          <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-[#E4E6EA] bg-white shadow-lg max-h-72 overflow-y-auto">
            <div className="flex items-center justify-between px-3 py-2 border-b border-[#E4E6EA] text-xs text-[#5A5D66]">
              <span>
                {lang === 'ur'
                  ? 'ضلع مانسہرہ کی فہرست (ہجے کے متبادل شامل)'
                  : 'District Mansehra areas (includes spelling aliases)'}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-semibold text-[#0B0B0C]"
              >
                {t.nav.close}
              </button>
            </div>
            {matches.length === 0 ? (
              <div className="p-4 text-sm text-[#5A5D66]">
                {lang === 'ur'
                  ? 'یہ نام فہرست میں نہیں ملا۔ آپ اسے بطور نشانی لکھ سکتے ہیں یا نقشے پر پن لگا سکتے ہیں۔'
                  : 'Not found in the area list. You can keep typing a landmark or drop a map pin.'}
              </div>
            ) : (
              <ul>
                {matches.map((area) => {
                  const isAvailable = area.availability === 'available';
                  const isNotified = notifiedAreaIds.has(area.id);
                  return (
                    <li
                      key={area.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 border-b border-[#F1F2F4] last:border-b-0 hover:bg-[#F5F6F7] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectArea(area)}
                        className="flex-1 text-start min-w-0"
                      >
                        <div className="text-sm font-semibold text-[#0B0B0C] truncate">
                          {area.name}
                        </div>
                        <div className="text-xs text-[#5A5D66] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>{area.tehsil}</span>
                          {area.alternateTehsils.length > 0 && (
                            <>
                              <span aria-hidden="true">/</span>
                              <span>{area.alternateTehsils.join(', ')}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className={isAvailable ? 'text-emerald-700 font-medium' : ''}>
                            {isAvailable ? t.areaStatus.available : t.areaStatus.comingSoon}
                          </span>
                          {area.aliases.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">
                                {lang === 'ur' ? 'متبادل:' : 'aka'} {area.aliases.join(', ')}
                              </span>
                            </>
                          )}
                        </div>
                      </button>

                      {!isAvailable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNotifyMe(area);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap transition-colors ${
                            isNotified
                              ? 'bg-[#F5F6F7] text-[#0B0B0C]'
                              : 'border border-[#E4E6EA] text-[#0B0B0C] hover:border-[#FF5500] hover:text-[#E81D00]'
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
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {selectedArea && selectedArea.availability === 'coming_soon' && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A5D66]">
          <span>
            {selectedArea.name} · {t.areaStatus.comingSoon} ·{' '}
            {selectedArea.tehsilStatus === 'unverified'
              ? t.areaStatus.unverified
              : t.areaStatus.verified}
          </span>
          <button
            type="button"
            onClick={() => onNotifyMe(selectedArea)}
            className="font-semibold text-[#E81D00] hover:underline whitespace-nowrap"
          >
            {notifiedAreaIds.has(selectedArea.id) ? t.areaStatus.notified : t.areaStatus.notifyMe}
          </button>
        </div>
      )}

      <div>
        <input
          type="text"
          value={value.landmark}
          onChange={(e) => onChange({ ...value, landmark: e.target.value })}
          placeholder={
            lang === 'ur'
              ? 'قریبی نشانی لکھیں (مثلاً مسجد، اسکول، چوک — اختیاری)'
              : 'Nearby landmark (e.g., mosque, school, chowk — works offline)'
          }
          className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#E4E6EA] bg-[#F9FAFB] text-sm text-[#0B0B0C] placeholder:text-[#8A8F99] focus:bg-white focus:border-[#0B0B0C] barq-ring-focus"
        />
      </div>

      {showMap && (
        <div className="p-3 rounded-xl border border-[#E4E6EA] bg-[#F9FAFB]">
          <LeafletPinMap
            lat={value.lat}
            lng={value.lng}
            lang={lang}
            onChange={({ lat, lng }) =>
              onChange({
                ...value,
                lat,
                lng,
                label:
                  value.label ||
                  (lang === 'ur'
                    ? `پن مقام (${lat.toFixed(4)}, ${lng.toFixed(4)})`
                    : `Pinned spot (${lat.toFixed(4)}, ${lng.toFixed(4)})`),
              })
            }
          />
        </div>
      )}

      {error && <p className="text-xs font-medium text-[#C81E1E]">{error}</p>}
    </div>
  );
}
