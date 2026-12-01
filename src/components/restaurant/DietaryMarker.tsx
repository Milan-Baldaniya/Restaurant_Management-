'use client';

import { useLocale } from '@/i18n';
import type { Dietary } from '@/lib/services/types';

// FSSAI-style marker: a square with a circle (vegetarian), triangle (non-vegetarian) or diamond (egg). The shape
// carries the meaning, so it still reads without colour; the colour roles are brand-independent (docs/01 §3.1.B).
const SHAPE: Record<Dietary, { tone: string; labelKey: 'dietary.veg' | 'dietary.nonVeg' | 'dietary.egg'; path: string }> = {
  veg: { tone: 'text-success', labelKey: 'dietary.veg', path: 'M12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z' },
  non_veg: { tone: 'text-diet-nonveg', labelKey: 'dietary.nonVeg', path: 'M12 6.5 17.5 16.5h-11Z' },
  egg: { tone: 'text-warning', labelKey: 'dietary.egg', path: 'M12 6.5 17 12l-5 5.5L7 12Z' },
};

export function DietaryMarker({ type, size = 20, className = '' }: { type: Dietary; size?: number; className?: string }) {
  const { t } = useLocale();
  const s = SHAPE[type];
  return (
    <svg
      role="img"
      aria-label={t(s.labelKey)}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`${s.tone} shrink-0 ${className}`}
      data-dietary={type}
    >
      <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="3" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d={s.path} fill="currentColor" />
    </svg>
  );
}
