'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { PlateImage } from '@/components/guest/v2/PlateImage';
import { availableKeys, entryOf, loadAvailableKeys, suggestAny } from '@/lib/food-library/available';
import { isLibraryImage, keyOfHostedLibraryUrl, keyOfLibraryPath, libraryAppPath } from '@/lib/food-library/library-image';
import { FoodLibraryDialog } from './FoodLibraryDialog';
import { WRAP_BUTTON } from './catalog-utils';

const FOCUS_RING = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary';

/**
 * The ready-made pictures in the dish form's photo section (docs/12-food-image-library.md): as the owner types the dish's name (in any language), the library
 * pictures that match AND exist are offered in one tap ("Use the Masala dosa picture?", the picture shown in a plate); "Browse pictures" opens every picture that
 * exists by group; and a chosen picture is shown as a plate with a way to take it away. Choosing sets the dish's image to the picture's in-app path (the demo keeps
 * it, the live service turns it into the restaurant's own copy when the dish is saved: see `hostImage`). A dish that already has a photo of its own is not nagged
 * with suggestions: its own photo is better, and "Browse pictures" is still there. The caller shows the own-photo upload next to this, and an upload replaces a
 * library choice (the caller hides the library choice from the upload box and the upload overwrites `imageUrl`).
 *
 * `names` are the dish's names as typed so far, one per language; `imageUrl` is the dish's current picture (an in-app path or a stored copy means a library picture).
 */
export function FoodLibraryPicker({ names, imageUrl, onChange }: { names: readonly string[]; imageUrl: string | null; onChange: (url: string | null) => void }) {
  const { t, locale } = useLocale();
  const [keys, setKeys] = React.useState<ReadonlySet<string>>(() => availableKeys());
  const [browsing, setBrowsing] = React.useState(false);
  const [focusChosen, setFocusChosen] = React.useState(false);
  const chosenBox = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let current = true;
    void loadAvailableKeys().then((loaded) => {
      if (current) setKeys(loaded);
    });
    return () => {
      current = false;
    };
  }, []);

  const hasOwnPhoto = Boolean(imageUrl) && !isLibraryImage(imageUrl);
  const chosenKey = keyOfLibraryPath(imageUrl) ?? keyOfHostedLibraryUrl(imageUrl);
  const chosenEntry = entryOf(chosenKey);
  const chosenName = chosenEntry ? chosenEntry.name[locale] : t('adminLibrary.chosen.kind');

  // Typing is never held up by the matching: the suggestions follow the names a moment later.
  const typed = React.useDeferredValue(names.map((name) => name.trim()).join('\n'));
  const suggestions = React.useMemo(
    () => (hasOwnPhoto ? [] : suggestAny(typed.split('\n').filter(Boolean), keys, 3).filter((match) => match.entry.key !== chosenKey)),
    [typed, keys, hasOwnPhoto, chosenKey],
  );

  // A tapped suggestion turns into the chosen plate: focus follows it, so a keyboard or screen reader user is not left on a button that is gone.
  React.useEffect(() => {
    if (focusChosen && chosenBox.current) {
      chosenBox.current.focus();
      setFocusChosen(false);
    }
  }, [focusChosen, chosenKey]);

  return (
    <div className="flex flex-col gap-3" data-testid="library-picker">
      {chosenKey ? (
        <div
          ref={chosenBox}
          tabIndex={-1}
          role="group"
          aria-label={t('adminLibrary.chosen.label', { name: chosenName })}
          className={`flex flex-wrap items-center gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-3 outline-none ${FOCUS_RING}`}
          data-testid="library-chosen"
          data-key={chosenKey}
        >
          <span className="block h-16 w-16 shrink-0">
            <PlateImage key={imageUrl ?? ''} src={imageUrl} icon="restaurant" sizes="64px" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="break-words text-m3-title-medium">{chosenName}</span>
            <span className="text-m3-body-small text-on-surface-variant">{t('adminLibrary.chosen.kind')}</span>
          </span>
          <EntButton variant="text" icon="delete" onClick={() => onChange(null)} sx={WRAP_BUTTON} data-testid="library-remove">
            {t('adminLibrary.chosen.remove')}
          </EntButton>
        </div>
      ) : null}

      {suggestions.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="library-suggestions">
          {suggestions.map(({ entry }) => (
            <li key={entry.key}>
              <button
                type="button"
                onClick={() => {
                  onChange(libraryAppPath(entry.key));
                  setFocusChosen(true);
                }}
                data-testid={`library-suggestion-${entry.key}`}
                className={`md-state-layer flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-2 pe-4 text-start text-on-surface ${FOCUS_RING}`}
              >
                <span className="block h-14 w-14 shrink-0">
                  <PlateImage src={libraryAppPath(entry.key)} icon="restaurant" sizes="56px" />
                </span>
                <span className="min-w-0 flex-1 break-words text-m3-body-large">{t('adminLibrary.suggest.use', { name: entry.name[locale] })}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <EntButton variant="tonal" icon="image" onClick={() => setBrowsing(true)} sx={WRAP_BUTTON} data-testid="library-browse">
          {t('adminLibrary.browse')}
        </EntButton>
      </div>
      <p className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant" data-testid="library-editor-note">
        <EntIcon name="info" size={20} className="mt-0.5 shrink-0" />
        <span>{t('adminLibrary.note')}</span>
      </p>

      {/* On top of the dish form, which stays mounted underneath. */}
      {browsing ? (
        <FoodLibraryDialog
          keys={keys}
          currentKey={chosenKey}
          onClose={() => setBrowsing(false)}
          onPick={(key) => {
            onChange(libraryAppPath(key));
            setBrowsing(false);
          }}
        />
      ) : null}
    </div>
  );
}
