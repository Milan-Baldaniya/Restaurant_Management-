'use client';

import * as React from 'react';
import { EntButton, EntMenu, type EntMenuProps } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { MenuCategory } from '@/lib/services';
import { px44 } from './catalog-utils';

// EntMenu is a MUI Menu when it is given an anchor (focus handling, Escape, arrow keys), but its type lists only the unanchored form.
const AnchoredMenu = EntMenu as unknown as React.ComponentType<EntMenuProps & { anchorEl: HTMLElement | null; onClose: () => void }>;

export type BulkAction = { kind: 'available' | 'soldout' | 'popular' | 'unpopular' | 'delete' } | { kind: 'move'; categoryId: string };

const BUTTON = { minHeight: px44, flexShrink: 0 };

/**
 * What can be done to the selected dishes. It floats at the bottom of the scrolling area, so it is in reach however far down the
 * list the selection grew; on a phone the actions scroll sideways inside it rather than the page growing wider.
 */
export function BulkBar({ count, categories, busy, onAction, onClear }: { count: number; categories: MenuCategory[]; busy: boolean; onAction: (action: BulkAction) => void; onClear: () => void }) {
  const { t, locale, number } = useLocale();
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);

  return (
    <div
      role="region"
      aria-label={t('adminCatalog.bulk.bar')}
      className="sticky bottom-3 z-sticky flex flex-col gap-2 rounded-m3-lg border border-outline-variant bg-surface-container-high p-3 shadow-m3-3"
      data-testid="bulk-bar"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-m3-title-small" aria-live="polite" data-testid="bulk-count">
          {t('adminCatalog.bulk.selected', { count: number(count) })}
        </p>
        <EntButton variant="text" icon="close" onClick={onClear} sx={BUTTON} data-testid="bulk-clear">
          {t('adminCatalog.bulk.clear')}
        </EntButton>
      </div>
      <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 m3-medium:mx-0 m3-medium:flex-wrap m3-medium:overflow-visible m3-medium:px-0">
        <EntButton variant="tonal" icon="check_circle" disabled={busy} onClick={() => onAction({ kind: 'available' })} sx={BUTTON} data-testid="bulk-available">
          {t('adminCatalog.bulk.markAvailable')}
        </EntButton>
        <EntButton variant="tonal" icon="block" disabled={busy} onClick={() => onAction({ kind: 'soldout' })} sx={BUTTON} data-testid="bulk-soldout">
          {t('adminCatalog.bulk.markSoldOut')}
        </EntButton>
        <EntButton variant="tonal" icon="star" disabled={busy} onClick={() => onAction({ kind: 'popular' })} sx={BUTTON} data-testid="bulk-popular">
          {t('adminCatalog.bulk.markPopular')}
        </EntButton>
        <EntButton variant="tonal" icon="star_half" disabled={busy} onClick={() => onAction({ kind: 'unpopular' })} sx={BUTTON} data-testid="bulk-unpopular">
          {t('adminCatalog.bulk.unmarkPopular')}
        </EntButton>
        <EntButton variant="tonal" icon="drive_file_move" disabled={busy || categories.length === 0} onClick={(e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)} aria-haspopup="menu" sx={BUTTON} data-testid="bulk-move">
          {t('adminCatalog.bulk.moveTo')}
        </EntButton>
        <EntButton variant="text" icon="delete" disabled={busy} onClick={() => onAction({ kind: 'delete' })} sx={{ ...BUTTON, color: 'error.main' }} data-testid="bulk-delete">
          {t('adminCatalog.bulk.delete')}
        </EntButton>
      </div>
      {anchor ? (
        <AnchoredMenu
          open
          anchorEl={anchor}
          onClose={() => setAnchor(null)}
          items={categories.map((c) => ({ value: c.id, label: resolveLocalizedText(c.name, locale) }))}
          onSelect={(categoryId: string) => onAction({ kind: 'move', categoryId })}
        />
      ) : null}
    </div>
  );
}
