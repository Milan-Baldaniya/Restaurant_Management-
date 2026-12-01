'use client';

// Overlay-style composed equivalents: EntDialog and EntSplitButton (menu behaviour).
// See PORT-NOTES.md §1.

import * as React from 'react';
import { createPortal } from 'react-dom';
import { M3Menu, M3SplitButton } from '@/design-system';
import { typeScale } from './composed';

// ---------------------------------------------------------------------------------------------
// EntDialog — composed. M3Dialog takes only headline / supportingText strings and a fixed
// Cancel/OK pair, so it cannot host the Create-invoice form or its two text buttons. This is the
// MUI Dialog's contract rebuilt from tokens: portal, scrim, Escape / scrim-click dismissal, focus
// moved in and restored, Tab trapped, body scroll locked, dialog semantics on the paper
// (aria-labelledby the title, aria-describedby the body — the body is a <div>, so any content is
// valid DOM).
// Geometry from the M3 MUI theme: paper surface-container-high, radius extra-large, elevation 3,
// max-width 560, title 24/24/16/24 (headline-small), content 0/24, actions 24 with gap 8.
// ---------------------------------------------------------------------------------------------
export interface KitDialogProps {
  open?: boolean;
  title: string;
  onClose?: () => void;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

const FOCUSABLE =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function KitDialog({ open = true, title, onClose, actions, children }: KitDialogProps) {
  const uid = React.useId();
  const titleId = 'kit-dialog-title-' + uid;
  const bodyId = 'kit-dialog-body-' + uid;
  const paperRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef(onClose);
  closeRef.current = onClose;
  // Portal target exists only on the client; render nothing until mounted (keeps SSR/hydration clean).
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const live = mounted && open;

  React.useEffect(() => {
    if (!live) return undefined;
    const previous = document.activeElement as HTMLElement | null;
    const paper = paperRef.current;
    if (paper) paper.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (closeRef.current) closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !paper) return;
      const stops = Array.from(paper.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
      );
      if (!stops.length) {
        e.preventDefault();
        return;
      }
      const first = stops[0];
      const last = stops[stops.length - 1];
      const current = document.activeElement;
      if (e.shiftKey && (current === first || current === paper)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);

    const body = document.body;
    const overflow = body.style.overflow;
    body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey, true);
      body.style.overflow = overflow;
      if (previous && previous.focus) previous.focus({ preventScroll: true });
    };
  }, [live]);

  if (!live) return null;

  return createPortal(
    <div
      // The portal lives outside EnterpriseConsole's root, so it carries the root class that scopes kit-overrides.
      className="kit-ec"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--md-sys-z-dialog)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <span
        aria-hidden="true"
        onClick={() => (onClose ? onClose() : undefined)}
        style={{
          position: 'absolute',
          inset: 0,
          // MUI's default Backdrop is the scrim colour at 50 %; the scrim role is that colour, so 50 % of the token reproduces it.
          background: 'color-mix(in srgb, var(--md-sys-color-scrim) 50%, transparent)',
        }}
      />
      <div
        ref={paperRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        style={{
          position: 'relative',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          width: 'calc(100% - 64px)',
          maxWidth: 560,
          maxHeight: 'calc(100% - 64px)',
          margin: 32,
          overflowY: 'auto',
          outline: 'none',
          textAlign: 'start',
          background: 'var(--md-sys-color-surface-container-high)',
          color: 'var(--md-sys-color-on-surface)',
          borderRadius: 'var(--md-sys-shape-corner-extra-large)',
          boxShadow: 'var(--md-sys-elevation-level3)',
        }}
      >
        <h2 id={titleId} style={{ margin: 0, padding: '24px 24px 16px', ...typeScale('headline-small') }}>
          {title}
        </h2>
        <div style={{ flex: '1 1 auto', overflowY: 'auto', padding: '0 24px' }}>
          <div
            id={bodyId}
            style={{ ...typeScale('body-medium'), color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            {children}
          </div>
        </div>
        {actions ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              flex: '0 0 auto',
              padding: 24,
              gap: 16, // DialogActions gap 8 + MUI's `> :not(:first-of-type)` margin-left 8
            }}
          >
            {actions}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

// ---------------------------------------------------------------------------------------------
// EntSplitButton — M3SplitButton for the two halves; the menu is composed (M3SplitButton ships no
// menu, no open state of its own). MUI's Menu anchored bottom/right of the trailing half: reproduced
// with an absolutely positioned M3Menu right-aligned under the control, closed on click-away,
// Escape or selection, focus moved to the first item on open and back to the trigger on close.
// `trailingState="selected"` is the library's own "menu open" state (chevron flips up).
// ---------------------------------------------------------------------------------------------
export interface KitSplitAction {
  value: string;
  label: string;
  icon?: string;
}

export interface KitSplitButtonProps {
  menuLabel?: string;
  actions?: KitSplitAction[];
  onAction?: (value: string) => void;
  children?: React.ReactNode;
}

export function KitSplitButton({ menuLabel = 'More options', actions = [], onAction, children }: KitSplitButtonProps) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  const close = React.useCallback((restore: boolean) => {
    setOpen(false);
    if (restore && rootRef.current) {
      const trigger = rootRef.current.querySelector<HTMLElement>('[aria-haspopup="menu"]');
      if (trigger) trigger.focus();
    }
  }, []);

  React.useEffect(() => {
    if (!open) return undefined;
    const root = rootRef.current;
    if (root) {
      const first = root.querySelector<HTMLElement>('[role^="menuitem"]');
      if (first) first.focus();
    }
    const onDown = (e: MouseEvent) => {
      if (root && !root.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  return (
    <div ref={rootRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <M3SplitButton
        size="sm"
        color="filled"
        showLeadingIcon={false}
        menuLabel={menuLabel}
        groupLabel={menuLabel}
        trailingState={open ? 'selected' : 'enabled'}
        onTrailingClick={() => setOpen((o) => !o)}
      >
        {children}
      </M3SplitButton>
      {open ? (
        <div
          style={{
            position: 'absolute',
            zIndex: 'var(--md-sys-z-menu)',
            insetInlineEnd: 0,
            insetBlockStart: '100%',
          }}
        >
          <M3Menu
            items={actions.map((a) => ({
              labelText: a.label,
              leadingIcon: a.icon,
              showLeadingIcon: !!a.icon,
              onSelect: () => {
                close(true);
                if (onAction) onAction(a.value);
              },
            }))}
          />
        </div>
      ) : null}
    </div>
  );
}
