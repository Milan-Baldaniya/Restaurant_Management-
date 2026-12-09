'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntTextField } from '@/design-system/ent';
import { useLocale, type MessageKey } from '@/i18n';
import { PlateImage } from '@/components/guest/v2/PlateImage';
import { browse } from '@/lib/food-library/available';
import type { FoodLibraryGroup } from '@/lib/food-library/catalog';
import { libraryAppPath } from '@/lib/food-library/library-image';
import { CatalogDialog } from './CatalogDialog';
import { px44 } from './catalog-utils';

const GROUP_NAME: Record<FoodLibraryGroup, MessageKey> = {
  gujarati: 'adminLibrary.group.gujarati',
  'north-veg': 'adminLibrary.group.northVeg',
  'non-veg': 'adminLibrary.group.nonVeg',
  'breads-rice': 'adminLibrary.group.breadsRice',
  thali: 'adminLibrary.group.thali',
  'south-indian': 'adminLibrary.group.southIndian',
  street: 'adminLibrary.group.street',
  'chinese-soups': 'adminLibrary.group.chineseSoups',
  'fast-food': 'adminLibrary.group.fastFood',
  beverages: 'adminLibrary.group.beverages',
  desserts: 'adminLibrary.group.desserts',
};

/**
 * Every ready-made picture that exists, by group, with a search (a dish name in English, Hindi or Gujarati, or a spelling variant). Only pictures that are really
 * there are drawn (`keys` is what the manifest lists), so there is never a gap; a group with none is not drawn, and when nothing is drawn a sentence says why (no
 * pictures at all, or none for this search). Choosing a picture hands its key back at once, and the caller closes the dialog. It opens on top of the dish form, which
 * stays mounted underneath, so nothing typed there is lost.
 */
export function FoodLibraryDialog({ keys, currentKey, onPick, onClose }: { keys: ReadonlySet<string>; currentKey: string | null; onPick: (key: string) => void; onClose: () => void }) {
  const { t, locale, number } = useLocale();
  const [query, setQuery] = React.useState('');
  const groups = React.useMemo(() => browse(keys, query), [keys, query]);
  const total = groups.reduce((sum, group) => sum + group.entries.length, 0);

  return (
    <CatalogDialog
      open
      wide
      title={t('adminLibrary.dialog.title')}
      onClose={onClose}
      data-testid="library-dialog"
      actions={
        <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="library-close">
          {t('adminLibrary.dialog.close')}
        </EntButton>
      }
    >
      <div className="flex flex-col gap-4 pt-2 text-on-surface">
        <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="library-dialog-note">
          <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
          <span>{t('adminLibrary.note')}</span>
        </p>
        <EntTextField
          id="library-search"
          name="library-search"
          type="search"
          label={t('adminLibrary.dialog.search')}
          supportingText={t('adminLibrary.dialog.searchHint')}
          value={query}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
          slotProps={{ htmlInput: { autoComplete: 'off', spellCheck: false } }}
        />
        <p className="m-0 text-m3-body-medium text-on-surface-variant" aria-live="polite" data-testid="library-count">
          {total === 1 ? t('adminLibrary.dialog.countOne') : t('adminLibrary.dialog.count', { count: number(total) })}
        </p>

        {groups.length === 0 ? (
          <p className="m-0 text-m3-body-large" data-testid="library-empty">
            {query.trim() && keys.size > 0 ? t('adminLibrary.dialog.emptyNoMatch', { query: query.trim() }) : t('adminLibrary.dialog.emptyNone')}
          </p>
        ) : (
          groups.map(({ group, entries }) => (
            <section key={group} aria-labelledby={`library-group-title-${group}`} className="flex flex-col gap-3" data-testid={`library-group-${group}`}>
              <h3 id={`library-group-title-${group}`} className="m-0 text-m3-title-medium">
                {t(GROUP_NAME[group])}
              </h3>
              <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 m3-medium:grid-cols-3 m3-expanded:grid-cols-4">
                {entries.map((entry) => {
                  const chosen = entry.key === currentKey;
                  return (
                    <li key={entry.key} className="flex">
                      <button
                        type="button"
                        onClick={() => onPick(entry.key)}
                        aria-pressed={chosen}
                        data-testid={`library-pick-${entry.key}`}
                        className={`md-state-layer flex w-full cursor-pointer flex-col items-center gap-2 rounded-m3-lg border p-3 text-center focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary ${
                          chosen ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline-variant bg-surface-container-low text-on-surface'
                        }`}
                      >
                        <span className="block w-full">
                          <PlateImage src={libraryAppPath(entry.key)} icon="restaurant" sizes="(min-width: 840px) 200px, 160px" />
                        </span>
                        <span className="min-w-0 break-words text-m3-label-large">{entry.name[locale]}</span>
                        {chosen ? (
                          <span className="flex items-center gap-1 text-m3-label-medium" aria-hidden="true">
                            <EntIcon name="check" size={18} />
                            {t('adminLibrary.dialog.chosen')}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </CatalogDialog>
  );
}
