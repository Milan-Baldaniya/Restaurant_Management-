'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';

export interface SettingsTab<Id extends string = string> {
  id: Id;
  label: string;
  icon: string;
  /** A field in this section cannot be saved as it stands. */
  problem: boolean;
}

/** The id of the tab, shared with the panel it controls. */
export const settingsTabId = (id: string) => `settings-tab-${id}`;
export const SETTINGS_PANEL_ID = 'settings-panel';

/**
 * The settings sections as a filter-style panel: from 840px a vertical list down the left (an icon and a name, the current one in the
 * secondary container, sticky while the page scrolls); on a phone the same buttons become a row of chips that scrolls sideways and
 * stays at the top. One set of tabs, so there is one tab stop: the arrow keys move between them (and open each one), Home and End
 * jump to the first and last. A section with a field that cannot be saved is marked with an icon and a word for screen readers, so
 * the mark never rests on colour alone.
 */
export function SettingsNav<Id extends string>({ tabs, current, onSelect, label, problemText }: { tabs: SettingsTab<Id>[]; current: Id; onSelect: (id: Id) => void; label: string; problemText: string }) {
  const refs = React.useRef<Partial<Record<string, HTMLButtonElement | null>>>({});

  // On a phone the chosen chip may sit past the edge of the row (a deep link, or an arrow key): bring it into view without moving the page.
  React.useEffect(() => {
    refs.current[current]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [current]);

  const go = (index: number) => {
    const next = tabs[(index + tabs.length) % tabs.length];
    onSelect(next.id);
    refs.current[next.id]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        return go(index + 1);
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        return go(index - 1);
      case 'Home':
        event.preventDefault();
        return go(0);
      case 'End':
        event.preventDefault();
        return go(tabs.length - 1);
    }
  };

  return (
    <div className="sticky top-0 z-sticky -mx-4 bg-surface px-4 py-2 m3-medium:-mx-6 m3-medium:px-6 m3-expanded:top-6 m3-expanded:z-auto m3-expanded:mx-0 m3-expanded:rounded-m3-lg m3-expanded:border m3-expanded:border-outline-variant m3-expanded:bg-surface-container-low m3-expanded:p-2">
      <div role="tablist" aria-label={label} data-testid="settings-nav" className="no-scrollbar flex gap-2 overflow-x-auto m3-expanded:flex-col m3-expanded:gap-1 m3-expanded:overflow-visible">
        {tabs.map((tab, index) => {
          const selected = tab.id === current;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                refs.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              id={settingsTabId(tab.id)}
              aria-selected={selected}
              aria-controls={SETTINGS_PANEL_ID}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelect(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              data-testid={`settings-tab-${tab.id}`}
              className={`md-state-layer relative flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-m3-sm border px-3 text-start text-m3-label-large focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary m3-expanded:min-h-12 m3-expanded:w-full m3-expanded:gap-3 m3-expanded:rounded-m3-full m3-expanded:px-4 ${
                selected
                  ? 'border-transparent bg-secondary-container text-on-secondary-container'
                  : 'border-outline-variant text-on-surface-variant hover:text-on-surface m3-expanded:border-transparent'
              }`}
            >
              <EntIcon name={tab.icon} size={24} fill={selected ? 1 : 0} className="shrink-0" />
              <span className="min-w-0 break-words">{tab.label}</span>
              {tab.problem ? (
                <>
                  <EntIcon name="error" size={18} className="shrink-0 text-error m3-expanded:ms-auto" />
                  <span className="sr-only">{problemText}</span>
                </>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
