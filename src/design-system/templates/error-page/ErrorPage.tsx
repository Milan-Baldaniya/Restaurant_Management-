'use client';

// Port of templates/error-page/ErrorPage.dc.html (Pass A: faithful 1:1 port, defects preserved).
// Full-page operational state: not found, permission denied, offline or server error, with recovery actions.

import * as React from 'react';
import { M3Button, M3Icon } from '@/design-system';
import { Interp, ScHost } from '../dc-runtime';
import type { TemplateProp } from '../types';

export type ErrorPageKind = 'not-found' | 'permission-denied' | 'offline' | 'server-error';

export interface ErrorPageProps {
  /** Which operational state to show. Source default: 'not-found'. */
  kind?: ErrorPageKind;
}

/** Mirrors the source `data-props` block (editor type, options, default, section). */
export const ERROR_PAGE_PROPS: Record<string, TemplateProp> = {
  kind: {
    editor: 'enum',
    options: ['not-found', 'permission-denied', 'offline', 'server-error'],
    default: 'not-found',
    section: 'State',
  },
};

interface KindCopy {
  code: string;
  glyph: string;
  headline: string;
  body: string;
  actionLabel: string;
  secondaryLabel: string;
}

// Source line 30-35 (`renderVals`), copy and glyphs verbatim.
const KINDS: Record<ErrorPageKind, KindCopy> = {
  'not-found': { code: 'ERROR 404', glyph: 'Search', headline: 'Page not found', body: "The page may have been moved or deleted, or the address has a typo. Check the URL, or search for what you need.", actionLabel: 'Go to home', secondaryLabel: 'Go back' },
  'permission-denied': { code: 'ERROR 403', glyph: 'Cancel', headline: "You don't have access", body: 'Your role does not include access to this area. Ask a workspace admin for access, or return to where you were.', actionLabel: 'Request access', secondaryLabel: 'Go back' },
  offline: { code: 'OFFLINE', glyph: 'Language', headline: "You're offline", body: 'The connection was lost. Your unsaved work is kept locally and will sync when the connection returns.', actionLabel: 'Retry', secondaryLabel: 'Go back' },
  'server-error': { code: 'ERROR 500', glyph: 'Error', headline: 'Something went wrong', body: 'The request could not be completed. It was not your fault — try again, and contact support if it keeps happening.', actionLabel: 'Retry', secondaryLabel: 'Contact support' },
};

export function ErrorPage({ kind }: ErrorPageProps) {
  // `kinds[this.props.kind ?? 'not-found'] ?? kinds['not-found']`
  const { code, glyph, headline, body, actionLabel, secondaryLabel } =
    KINDS[(kind ?? 'not-found') as ErrorPageKind] ?? KINDS['not-found'];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', fontFamily: 'Roboto,sans-serif', padding: '24px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: '440px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '8px' }}>
        <div style={{ width: '96px', height: '96px', borderRadius: '50%', background: 'var(--md-sys-color-surface-container-high)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px', color: 'var(--md-sys-color-on-surface-variant)' }}>
          <ScHost>
            <M3Icon name={glyph} size={40} />
          </ScHost>
        </div>
        <p style={{ margin: '0', fontSize: '12px', lineHeight: '16px', letterSpacing: '2px', color: 'var(--md-sys-color-on-surface-variant)' }}>
          <Interp>{code}</Interp>
        </p>
        <h1 style={{ margin: '0', fontSize: '28px', lineHeight: '36px', fontWeight: '400' }}>
          <Interp>{headline}</Interp>
        </h1>
        <p style={{ margin: '0', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '14px', lineHeight: '20px', letterSpacing: '0.25px' }}>
          <Interp>{body}</Interp>
        </p>
        <div style={{ display: 'flex', gap: '8px', marginTop: '20px' }}>
          <ScHost>
            <M3Button variant="text" label={secondaryLabel} />
          </ScHost>
          <ScHost>
            <M3Button variant="filled" label={actionLabel} />
          </ScHost>
        </div>
      </div>
    </div>
  );
}

export default ErrorPage;
