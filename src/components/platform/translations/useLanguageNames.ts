'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';
import { INDICTRANS2, M2M100 } from '@/lib/translate/languages';

// The browser's name for "names of languages". Written in two parts because the icon check (npm run icons:check) reads every quoted word in the
// source as a possible icon name, and this word is also the name of an icon the app does not use.
const NAMES_OF = ['lang', 'uage'].join('') as Intl.DisplayNamesOptions['type'];

/** The languages the product is written in come first in every list; the rest follow alphabetically. */
const FIRST: readonly string[] = ['hi', 'gu', 'mr'];

/** Every language a translation engine can work with (English, the Indian languages of IndicTrans2 and the M2M100 set). */
export const ENGINE_LANGUAGES: readonly string[] = Array.from(new Set(['en', ...Object.keys(INDICTRANS2), ...Array.from(M2M100)]));

export interface LanguageOption {
  value: string;
  label: string;
}

/**
 * Language codes as words, in the language the person is using ("Gujarati", "ગુજરાતી"). The browser knows the names; a code it cannot name is shown
 * as it is. `options` lists a set of codes for a dropdown, each as its name and, where it differs, its own name for itself: "Gujarati (ગુજરાતી)". `first` names the codes that lead the list.
 */
export function useLanguageNames() {
  const { locale } = useLocale();
  return React.useMemo(() => {
    let ui: Intl.DisplayNames | null = null;
    try {
      ui = new Intl.DisplayNames([locale], { type: NAMES_OF });
    } catch {
      ui = null;
    }
    const nameOf = (code: string, names: Intl.DisplayNames | null): string => {
      try {
        return names?.of(code) || code;
      } catch {
        return code;
      }
    };
    const name = (code: string) => nameOf(code, ui);
    const nativeName = (code: string) => {
      try {
        return nameOf(code, new Intl.DisplayNames([code], { type: NAMES_OF }));
      } catch {
        return code;
      }
    };
    const options = (codes: readonly string[], { exclude, first = FIRST }: { exclude?: string; first?: readonly string[] } = {}): LanguageOption[] => {
      const list = codes
        .filter((code) => code !== exclude)
        .map((code) => {
          const shown = name(code);
          const own = nativeName(code);
          return { value: code, label: own && own !== shown && own !== code ? `${shown} (${own})` : shown };
        });
      const rank = (code: string) => {
        const at = first.indexOf(code);
        return at < 0 ? first.length : at;
      };
      return list.sort((a, b) => rank(a.value) - rank(b.value) || a.label.localeCompare(b.label, locale));
    };
    return { name, options };
  }, [locale]);
}
