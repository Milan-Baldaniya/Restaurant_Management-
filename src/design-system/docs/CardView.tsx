'use client';

// One source "card" in the canvas. Static cards render their extracted markup; live cards render the ported component from
// src/design-system/cards/ (lazy-loaded); a live card that has not been ported yet falls back to the legacy specimens.
// `bare` is the chrome-less mode used by the visual-regression harness: just the card body, as the source page renders it.
import * as React from 'react';
import { CARD_COMPONENTS } from './cards.generated';
import { StaticCard } from './StaticCard';
import { SpecimenView } from './specimens';
import type { DsCard } from './ds-inventory.generated';

export function CardView({ card, bare = false }: { card: DsCard; bare?: boolean }) {
  if (card.kind === 'static') return <StaticCard card={card} bare={bare} />;
  const Live = CARD_COMPONENTS[card.id];
  if (!Live) return <SpecimenView card={card} />;

  const body = (
    <div className="ds-card" data-card={card.id}>
      <React.Suspense fallback={<p role="status" className="p-6">Loading {card.name}…</p>}>
        <Live />
        {/* Mounted only once the lazy card has resolved; the capture harness waits for it. */}
        <i data-card-ready="" hidden />
      </React.Suspense>
    </div>
  );
  if (bare) return body;
  return (
    <section aria-label={card.name} className="mx-auto w-full px-4 py-8">
      <h2 className="text-[length:var(--md-sys-typescale-headline-small-size)] font-normal text-[color:var(--md-sys-color-on-surface)]">{card.name}</h2>
      {card.subtitle ? <p className="mb-4 mt-1 text-[length:var(--md-sys-typescale-body-medium-size)] text-[color:var(--md-sys-color-on-surface-variant)]">{card.subtitle}</p> : null}
      <div className="overflow-auto rounded-[var(--md-sys-shape-corner-medium)] border border-[color:var(--md-sys-color-outline-variant)]">{body}</div>
    </section>
  );
}
