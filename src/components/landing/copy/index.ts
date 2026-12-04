'use client';

import { useLocale } from '@/i18n';
import en from './en';
import gu from './gu';
import hi from './hi';
import type { LandingCopy } from './types';

export type { LandingCopy, PlanCopy } from './types';

const COPY: Record<string, LandingCopy> = { en, hi, gu };

/** The home page's words in the visitor's language (English where a language has none). */
export function useLandingCopy(): LandingCopy {
  const { locale } = useLocale();
  return COPY[locale] ?? en;
}
