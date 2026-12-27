import { CheckCircle2, Clock3, CircleCheckBig, XCircle } from 'lucide-react';
import type { BookingStatus, Language } from '../types';
import { getTranslations } from '../lib/i18n';

export function StatusText({
  status,
  lang,
  size = 'sm',
}: {
  status: BookingStatus;
  lang: Language;
  size?: 'xs' | 'sm';
}) {
  const t = getTranslations(lang);
  const label = t.status[status];
  const textSize = size === 'xs' ? 'text-xs' : 'text-sm';

  if (status === 'Accepted') {
    return (
      <span className={`inline-flex items-center gap-1.5 font-semibold text-emerald-700 whitespace-nowrap ${textSize}`}>
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className={`inline-flex items-center gap-1.5 font-semibold text-[#0B0B0C] whitespace-nowrap ${textSize}`}>
        <CircleCheckBig className="w-4 h-4 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (status === 'Cancelled') {
    return (
      <span className={`inline-flex items-center gap-1.5 font-semibold text-[#C81E1E] whitespace-nowrap ${textSize}`}>
        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold text-[#B45309] whitespace-nowrap ${textSize}`}>
      <Clock3 className="w-4 h-4 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}
