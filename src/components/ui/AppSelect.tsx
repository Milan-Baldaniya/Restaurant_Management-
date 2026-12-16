'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { EntIcon } from '@/design-system/ent';
import { M3ThemeContext } from '@/design-system/src/foundations/useM3Theme';
import { effectsTransition } from '@/design-system/src/foundations/m3-motion';
import { useLocale } from '@/i18n';

export interface AppSelectOption {
  value: string;
  label: string;
  /** A second line under the label, for when the choice needs explaining. */
  description?: string;
  /** A Material Symbols name drawn before the label, in the menu and in the field. */
  icon?: string;
  disabled?: boolean;
}

export interface AppSelectFooterAction {
  label: string;
  /** Defaults to "add". */
  icon?: string;
  onSelect: () => void;
}

export interface AppSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: AppSelectOption[];
  /** Goes on the field (the combobox), so a label, a test or a focus call can reach it. */
  id?: string;
  /** When given, the value also travels in a hidden input, so the control works inside a plain form. */
  name?: string;
  helperText?: string;
  /** Paints the field as invalid. `errorText` (or else `helperText`) is shown under it with an error mark. */
  error?: boolean;
  errorText?: string;
  required?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  /** Shown inside the open or focused field while nothing is chosen. */
  placeholder?: string;
  /** For a table cell, where the column header names the field: the label is still read aloud but not drawn, and the field is 48px. */
  hideLabel?: boolean;
  /** Adds a filter box at the top of the menu. On by default when there are more than 12 options. */
  searchable?: boolean;
  searchLabel?: string;
  noMatchesLabel?: string;
  /** A last row, pinned under the options ("Add new category"). Choosing it closes the menu and calls `onSelect`. */
  footerAction?: AppSelectFooterAction;
  className?: string;
  'aria-describedby'?: string;
  'data-testid'?: string;
}

/** More options than this and the menu gets a filter box without being asked. */
export const SEARCH_THRESHOLD = 12;
/** The tallest the menu grows, in px: seven rows. Longer lists scroll inside it. */
const MAX_MENU_HEIGHT = 336;
/** The least room worth opening into; with less than this on both sides the larger side is used anyway. */
const MIN_MENU_HEIGHT = 112;
/** M3's narrowest menu; a narrow field (a table cell) still opens into something readable. */
const MIN_MENU_WIDTH = 112;
const EDGE = 8;
const GAP = 4;
const TYPEAHEAD_MS = 700;

type Row = { kind: 'option'; option: AppSelectOption } | { kind: 'footer'; action: AppSelectFooterAction };

// A layout effect measures before the browser paints; on the server there is nothing to measure.
const useLayoutEffectOnClient = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

/** The nearest modal (a dialog or a sheet) holds the menu, so its focus trap sees the menu as part of itself. Otherwise the page. */
const portalHost = (from: HTMLElement): HTMLElement => (from.closest('.MuiModal-root') as HTMLElement | null) ?? document.body;

const ROW =
  'md-state-layer relative mx-1 flex min-h-12 cursor-pointer items-center gap-3 rounded-m3-xs px-3 text-m3-body-large data-[active=true]:after:opacity-[var(--md-sys-state-focus-state-layer-opacity)] aria-disabled:cursor-not-allowed aria-disabled:opacity-[var(--md-sys-state-disabled-content-opacity)]';
const FOOTER =
  'sticky bottom-0 z-[1] flex min-h-12 cursor-pointer items-center gap-3 border-t border-outline-variant bg-surface-container px-4 text-m3-label-large text-primary after:pointer-events-none after:absolute after:inset-0 after:bg-current after:opacity-0 hover:after:opacity-[var(--md-sys-state-hover-state-layer-opacity)] active:after:opacity-[var(--md-sys-state-pressed-state-layer-opacity)] data-[active=true]:after:opacity-[var(--md-sys-state-focus-state-layer-opacity)]';

/**
 * The Material 3 exposed dropdown menu: an outlined field with a floating label, the chosen value and an arrow that turns when
 * open, and a menu surface that opens under it. It stands in for the browser's own select everywhere in the admin.
 *
 * Drawn after the design system's menu (`EntMenu`: surface-container paper, 4px corners, level-2 shadow, 48px rows, the chosen row
 * in secondary-container). EntMenu itself is not used because it can only draw `menuitem` rows, and a choice list needs the combobox
 * pattern (`listbox` and `option` rows, the field keeping focus), a filter box above the rows and an action pinned under them.
 *
 * Keyboard (the field keeps focus; the filter box takes it when there is one): Arrow Down, Arrow Up, Enter or Space open it, the
 * arrows, Home, End and Page Up/Down move, typing jumps to a row, Enter or Space chooses, Escape closes and stays on the field,
 * Tab closes and moves on. The menu is drawn into the nearest dialog (or the page), above it, so it works inside both.
 */
export function AppSelect({
  label,
  value,
  onChange,
  options,
  id,
  name,
  helperText,
  error = false,
  errorText,
  required = false,
  disabled = false,
  fullWidth = true,
  placeholder,
  hideLabel = false,
  searchable,
  searchLabel,
  noMatchesLabel,
  footerAction,
  className,
  'aria-describedby': describedBy,
  'data-testid': testId,
}: AppSelectProps) {
  const { t } = useLocale();
  const uid = React.useId();
  const fieldId = id ?? `select-${uid}`;
  const labelId = `${fieldId}-label`;
  const valueId = `${fieldId}-value`;
  const helperId = `${fieldId}-help`;
  const listId = `${fieldId}-list`;
  const optionId = (index: number) => `${listId}-o${index}`;

  const isSearchable = searchable ?? options.length > SEARCH_THRESHOLD;
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const typeahead = React.useRef({ text: '', at: 0 });
  const justOpened = React.useRef(false);

  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const [query, setQuery] = React.useState('');
  const [active, setActive] = React.useState(-1);
  const [entered, setEntered] = React.useState(false);

  // The theme's own motion springs, set after mount so server and client markup match (they read the reduced-motion setting).
  const theme = React.useContext(M3ThemeContext) as any;
  const [motion, setMotion] = React.useState<{ field: string; notch: string; turn: string; menu: string } | null>(null);
  React.useEffect(() => {
    if (!theme?.m3?.spring) return;
    setMotion({
      field: effectsTransition(theme, 'color', 'top', 'font-size'),
      notch: effectsTransition(theme, 'max-width'),
      turn: effectsTransition(theme, 'transform'),
      menu: effectsTransition(theme, 'opacity', 'transform'),
    });
  }, [theme]);

  const selected = options.find((o) => o.value === value) ?? null;

  const rows = React.useMemo<Row[]>(() => {
    const needle = open ? query.trim().toLocaleLowerCase() : '';
    const shown = needle ? options.filter((o) => `${o.label} ${o.description ?? ''}`.toLocaleLowerCase().includes(needle)) : options;
    const list: Row[] = shown.map((option) => ({ kind: 'option', option }));
    if (footerAction) list.push({ kind: 'footer', action: footerAction });
    return list;
  }, [options, query, footerAction, open]);
  const optionCount = rows.filter((r) => r.kind === 'option').length;

  const enabled = (index: number) => {
    const row = rows[index];
    return !!row && !(row.kind === 'option' && row.option.disabled);
  };
  /** The nearest enabled row from `from` going in the given direction, or -1 (no wrapping: the ends are the ends). */
  const step = (from: number, dir: 1 | -1) => {
    for (let i = from; i >= 0 && i < rows.length; i += dir) if (enabled(i)) return i;
    return -1;
  };
  const move = (from: number, dir: 1 | -1) => {
    const next = step(from, dir);
    if (next >= 0) setActive(next);
  };

  // ── Opening and closing ────────────────────────────────────────────────────────────────────────────────────────────
  const openMenu = (at: 'selected' | 'first' | 'last' = 'selected') => {
    const trigger = triggerRef.current;
    if (!trigger || disabled) return;
    const first = options.findIndex((o) => !o.disabled);
    let last = -1;
    options.forEach((o, i) => {
      if (!o.disabled) last = i;
    });
    const chosen = options.findIndex((o) => o.value === value && !o.disabled);
    setHost(portalHost(trigger));
    setQuery('');
    setEntered(false);
    setActive(at === 'first' ? first : at === 'last' ? last : chosen >= 0 ? chosen : first);
    justOpened.current = true;
    setOpen(true);
  };

  const close = (returnFocus: boolean) => {
    setOpen(false);
    typeahead.current = { text: '', at: 0 };
    if (returnFocus) triggerRef.current?.focus({ preventScroll: true });
  };

  const choose = (index: number) => {
    const row = rows[index];
    if (!row || !enabled(index)) return;
    close(true);
    if (row.kind === 'footer') row.action.onSelect();
    else if (row.option.value !== value) onChange(row.option.value);
  };

  // A field that becomes disabled cannot stay open.
  React.useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  // The filter box takes the keyboard when there is one; otherwise the field keeps it.
  React.useEffect(() => {
    if (open && isSearchable) inputRef.current?.focus();
  }, [open, isSearchable, host]);

  // The menu fades and settles in once it has a place to be.
  React.useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // Where the menu goes: under the field (above it when there is more room there), at least as wide as the field, inside the screen.
  useLayoutEffectOnClient(() => {
    if (!open || !host) return;
    const place = () => {
      const trigger = triggerRef.current;
      const popup = popupRef.current;
      if (!trigger || !popup) return;
      const box = trigger.getBoundingClientRect();
      const view = window.visualViewport;
      const viewLeft = view?.offsetLeft ?? 0;
      const viewTop = view?.offsetTop ?? 0;
      const viewWidth = view?.width ?? window.innerWidth;
      const viewHeight = view?.height ?? window.innerHeight;

      popup.style.minWidth = `${Math.max(box.width, MIN_MENU_WIDTH)}px`;
      popup.style.maxWidth = `${Math.max(box.width, MIN_MENU_WIDTH, Math.min(viewWidth - EDGE * 2, 448))}px`;
      popup.style.maxHeight = 'none';
      const natural = popup.offsetHeight;
      const below = viewTop + viewHeight - box.bottom - GAP - EDGE;
      const above = box.top - viewTop - GAP - EDGE;
      const placeBelow = below >= Math.min(natural, MIN_MENU_HEIGHT * 2) || below >= above;
      const room = Math.max(placeBelow ? below : above, MIN_MENU_HEIGHT);
      popup.style.maxHeight = `${Math.min(room, MAX_MENU_HEIGHT)}px`;

      const width = popup.offsetWidth;
      const left = Math.min(Math.max(box.left, viewLeft + EDGE), Math.max(viewLeft + viewWidth - EDGE - width, viewLeft + EDGE));
      popup.style.left = `${left}px`;
      if (placeBelow) {
        popup.style.top = `${box.bottom + GAP}px`;
        popup.style.bottom = 'auto';
        popup.style.transformOrigin = 'top';
      } else {
        popup.style.top = 'auto';
        popup.style.bottom = `${window.innerHeight - box.top + GAP}px`;
        popup.style.transformOrigin = 'bottom';
      }
    };
    place();
    const onScroll = (e: Event) => {
      if (!popupRef.current?.contains(e.target as Node)) place();
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onScroll, true);
    window.visualViewport?.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onScroll, true);
      window.visualViewport?.removeEventListener('resize', place);
    };
  }, [open, host]);

  // A press anywhere else closes the menu (and leaves the keyboard where the person put it).
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popupRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [open]);

  // Keep the active row in view; on opening, bring the chosen row to the middle.
  useLayoutEffectOnClient(() => {
    const list = listRef.current;
    if (!open || !list || active < 0) return;
    const row = document.getElementById(optionId(active));
    if (!row) return;
    if (justOpened.current) {
      justOpened.current = false;
      list.scrollTop = Math.max(0, row.offsetTop - (list.clientHeight - row.offsetHeight) / 2);
      return;
    }
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active, host]);

  // Filtering or new options can leave the active row out of range.
  React.useEffect(() => {
    if (!open) return;
    if (active >= rows.length || !enabled(active)) setActive(step(0, 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, open]);

  // ── Keyboard ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const jumpTo = (text: string, from: number) => {
    const needle = text.toLocaleLowerCase();
    for (let n = 0; n < rows.length; n += 1) {
      const i = (from + n) % rows.length;
      const row = rows[i];
      if (row.kind === 'option' && !row.option.disabled && row.option.label.toLocaleLowerCase().startsWith(needle)) return i;
    }
    return -1;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled || e.nativeEvent.isComposing) return;
    const key = e.key;
    const typing = key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        e.preventDefault();
        openMenu();
      } else if (key === 'Home' || key === 'End') {
        e.preventDefault();
        openMenu(key === 'Home' ? 'first' : 'last');
      } else if (typing && isSearchable) {
        // The first letter typed on the closed field starts the filter.
        e.preventDefault();
        openMenu();
        setQuery(key);
        setActive(-1);
      } else if (typing) {
        e.preventDefault();
        openMenu();
        typeahead.current = { text: key, at: Date.now() };
        const hit = jumpTo(key, 0);
        if (hit >= 0) setActive(hit);
      }
      return;
    }

    switch (key) {
      case 'ArrowDown':
        e.preventDefault();
        move(active + 1, 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        move(active - 1, -1);
        break;
      case 'PageDown':
        e.preventDefault();
        move(Math.min(active + 8, rows.length - 1), -1);
        break;
      case 'PageUp':
        e.preventDefault();
        move(Math.max(active - 8, 0), 1);
        break;
      case 'Home':
        if (isSearchable) break;
        e.preventDefault();
        move(0, 1);
        break;
      case 'End':
        if (isSearchable) break;
        e.preventDefault();
        move(rows.length - 1, -1);
        break;
      case 'Enter':
        e.preventDefault();
        choose(active);
        break;
      case ' ':
        if (isSearchable) break;
        e.preventDefault();
        choose(active);
        break;
      case 'Escape':
        // The dialog this sits in must not take the Escape that was meant for the menu.
        e.preventDefault();
        e.stopPropagation();
        close(true);
        break;
      case 'Tab':
        // With a filter box the keyboard goes back to the field first, so the Tab carries on from there.
        close(isSearchable);
        break;
      default:
        if (typing && !isSearchable) {
          e.preventDefault();
          const now = Date.now();
          const text = now - typeahead.current.at > TYPEAHEAD_MS ? key : typeahead.current.text + key;
          typeahead.current = { text, at: now };
          const hit = jumpTo(text, text.length === 1 ? active + 1 : Math.max(active, 0));
          if (hit >= 0) setActive(hit);
        }
    }
  };

  // ── Drawing ────────────────────────────────────────────────────────────────────────────────────────────────────────
  const lit = open || focused;
  const floated = lit || !!selected;
  const invalid = error || !!errorText;
  const message = invalid ? (errorText ?? helperText) : helperText;

  const frame = disabled
    ? 'border-on-surface/[0.12]'
    : invalid
      ? lit
        ? 'border-error'
        : 'border-error group-hover:border-on-error-container'
      : lit
        ? 'border-primary'
        : 'border-outline group-hover:border-on-surface';
  const labelColour = disabled ? 'text-on-surface/[0.38]' : invalid ? 'text-error' : lit ? 'text-primary' : 'text-on-surface-variant';

  const describedByIds = [message ? helperId : null, describedBy].filter(Boolean).join(' ') || undefined;
  const activeId = open && active >= 0 && rows[active] ? optionId(active) : undefined;

  return (
    <div className={`flex min-w-0 flex-col ${fullWidth ? 'w-full' : 'w-auto'} ${className ?? ''}`.trim()}>
      <div className="group relative">
        {/* The outline is a fieldset so its legend can cut a gap in the border for the floated label, whatever is behind the field. */}
        <fieldset
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 -top-[5px] m-0 min-w-0 overflow-hidden rounded-m3-xs px-3 ${lit && !disabled ? 'border-2' : 'border'} ${frame}`}
        >
          <legend
            className="invisible float-none block h-[11px] w-auto overflow-hidden whitespace-nowrap p-0 text-m3-body-small"
            style={{ maxWidth: floated && !hideLabel ? '100%' : '0.01px', transition: motion?.notch }}
          >
            {hideLabel ? null : (
              <span className="visible inline-block px-1 opacity-0">
                {label}
                {required ? ' *' : ''}
              </span>
            )}
          </legend>
        </fieldset>

        <button
          ref={triggerRef}
          type="button"
          id={fieldId}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={!isSearchable ? activeId : undefined}
          aria-labelledby={`${labelId} ${valueId}`}
          aria-required={required || undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedByIds}
          disabled={disabled}
          data-testid={testId}
          data-value={value}
          data-open={open}
          onClick={() => {
            // Safari does not focus a button that is clicked, and the keys below need the focus.
            triggerRef.current?.focus({ preventScroll: true });
            if (open) close(false);
            else openMenu();
          }}
          onKeyDown={onKeyDown}
          onKeyUp={(e) => {
            // A button turns Space into a click when the key is released; the keydown already did the work.
            if (e.key === ' ') e.preventDefault();
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`relative flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent py-2 ps-4 pe-2 text-start text-m3-body-large text-on-surface outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:text-on-surface/[0.38] ${
            hideLabel ? 'min-h-12' : 'min-h-14'
          }`}
        >
          <span
            id={labelId}
            className={`pointer-events-none absolute start-3 px-1 ${hideLabel ? 'sr-only' : `-translate-y-1/2 ${floated ? 'top-0 text-m3-body-small' : 'top-1/2 text-m3-body-large'} ${labelColour}`}`}
            style={hideLabel ? undefined : { transition: motion?.field }}
          >
            {label}
            {required ? <span aria-hidden="true"> *</span> : null}
          </span>
          {selected?.icon ? <EntIcon name={selected.icon} size={24} className="text-on-surface-variant" /> : null}
          <span id={valueId} className={`min-h-6 min-w-0 flex-1 break-words ${selected ? '' : 'text-on-surface-variant'}`}>
            {selected ? selected.label : floated || hideLabel ? (placeholder ?? '') : ''}
          </span>
          <EntIcon
            name="arrow_drop_down"
            size={24}
            className={disabled ? 'text-on-surface/[0.38]' : 'text-on-surface-variant'}
            style={{ transform: open ? 'rotate(180deg)' : 'none', transition: motion?.turn }}
          />
        </button>
      </div>

      {message ? (
        <p id={helperId} className={`m-0 mx-4 mt-1 flex items-start gap-1 text-m3-body-small ${invalid ? 'text-error' : 'text-on-surface-variant'}`}>
          {invalid ? <EntIcon name="error" size={16} className="mt-0.5" /> : null}
          <span>{message}</span>
        </p>
      ) : null}

      {name ? <input type="hidden" name={name} value={value} /> : null}

      {open && host
        ? createPortal(
            <div
              ref={popupRef}
              data-app-select-menu=""
              // A press inside the menu must not pull the keyboard off the field (or the filter box); the filter box itself may take it.
              onMouseDown={(e) => {
                if (e.target !== inputRef.current) e.preventDefault();
              }}
              className="fixed z-menu flex flex-col overflow-hidden rounded-m3-xs bg-surface-container text-on-surface shadow-m3-2"
              style={{ opacity: entered ? 1 : 0, transform: entered ? 'none' : 'scaleY(0.92)', transition: motion?.menu }}
            >
              {isSearchable ? (
                <div className="shrink-0 px-3 pb-1 pt-3">
                  <div className="flex h-12 items-center gap-2 rounded-m3-full bg-surface-container-highest px-4 focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary">
                    <EntIcon name="search" size={20} className="text-on-surface-variant" />
                    <input
                      ref={inputRef}
                      type="search"
                      value={query}
                      placeholder={searchLabel ?? t('adminCatalog.select.search')}
                      aria-label={searchLabel ?? t('adminCatalog.select.search')}
                      aria-controls={listId}
                      aria-activedescendant={activeId}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      enterKeyHint="done"
                      autoFocus
                      size={1}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActive(-1);
                      }}
                      onKeyDown={onKeyDown}
                      className="min-w-0 flex-1 touch-manipulation select-text appearance-none border-0 bg-transparent p-0 text-m3-body-large text-on-surface outline-none focus-visible:outline-none placeholder:text-on-surface-variant [&::-webkit-search-cancel-button]:hidden"
                    />
                  </div>
                </div>
              ) : null}

              {optionCount === 0 && query.trim() ? (
                <p role="status" className="m-0 shrink-0 px-4 py-3 text-m3-body-medium text-on-surface-variant" data-testid="select-no-matches">
                  {noMatchesLabel ?? t('adminCatalog.select.noMatches')}
                </p>
              ) : null}

              <ul
                ref={listRef}
                id={listId}
                role="listbox"
                aria-labelledby={labelId}
                hidden={rows.length === 0}
                className={`relative m-0 min-h-0 flex-1 list-none overflow-y-auto overscroll-contain p-0 ${footerAction ? 'pt-2' : 'py-2'}`}
              >
                {rows.map((row, index) => {
                  const isActive = index === active;
                  if (row.kind === 'footer') {
                    return (
                      <li
                        key="footer"
                        id={optionId(index)}
                        role="option"
                        aria-selected={false}
                        data-active={isActive || undefined}
                        data-footer=""
                        onClick={() => choose(index)}
                        onPointerMove={() => !isActive && setActive(index)}
                        className={FOOTER}
                      >
                        <EntIcon name={row.action.icon ?? 'add'} size={24} />
                        <span className="min-w-0 flex-1 break-words">{row.action.label}</span>
                      </li>
                    );
                  }
                  const o = row.option;
                  const chosen = o.value === value;
                  return (
                    <li
                      key={o.value}
                      id={optionId(index)}
                      role="option"
                      aria-selected={chosen}
                      aria-disabled={o.disabled || undefined}
                      data-value={o.value}
                      data-active={isActive || undefined}
                      onClick={() => choose(index)}
                      onPointerMove={() => !isActive && !o.disabled && setActive(index)}
                      className={`${ROW} ${chosen ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface'}`}
                    >
                      {o.icon ? <EntIcon name={o.icon} size={24} className={chosen ? '' : 'text-on-surface-variant'} /> : null}
                      <span className="flex min-w-0 flex-1 flex-col py-2">
                        <span className="break-words">{o.label}</span>
                        {o.description ? <span className={`break-words text-m3-body-small ${chosen ? '' : 'text-on-surface-variant'}`}>{o.description}</span> : null}
                      </span>
                      {chosen ? <EntIcon name="check" size={24} /> : null}
                    </li>
                  );
                })}
              </ul>
            </div>,
            host,
          )
        : null}
    </div>
  );
}
