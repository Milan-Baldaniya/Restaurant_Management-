'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';
import { ICON_BUTTON, PAGE_X } from './layout';
import { ThinIcon } from './ThinIcon';

/**
 * The search bar, always shown right under the top bar (it replaced the top bar's search button, whose place the rate-us star took): one plain `<input type="search">` drawn from the menu's own
 * variables (a pill on the raised ground with a hairline and ink text; `EntSearch`'s colours are the standard M3 surfaces, which clash with the cream). It does not take
 * the focus by itself (that would raise the keyboard on every visit). A clear button empties it and keeps the focus in it; Escape empties it.
 * The name of the field is the words the old button had.
 */
export function SearchRow({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const { t } = useLocale();
  const inputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div id={id} role="search" data-testid="search-row" className={`${PAGE_X} pb-3 pt-2`}>
      <div className="relative">
        <ThinIcon name="search" size={24} color="var(--menu-ink-muted)" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2" />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            onChange('');
          }}
          aria-label={t('menu.searchLabel')}
          placeholder={t('menu.searchLabel')}
          autoComplete="off"
          enterKeyHint="search"
          data-testid="search-input"
          className="m-0 h-11 w-full rounded-full border border-solid border-[color:color-mix(in_srgb,var(--menu-ink)_30%,transparent)] bg-[var(--menu-ground-raised)] py-0 ps-11 pe-11 text-m3-body-large text-[color:var(--menu-ink)] placeholder:text-[color:var(--menu-ink-muted)] focus:outline focus:outline-2 focus:outline-offset-0 focus:outline-[color:var(--menu-accent)] [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value ? (
          <button
            type="button"
            data-testid="search-clear"
            aria-label={t('guestMenuV2.clearSearch')}
            title={t('guestMenuV2.clearSearch')}
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
            }}
            className={`${ICON_BUTTON} !absolute end-0 top-0`}
          >
            <ThinIcon name="close" size={24} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
