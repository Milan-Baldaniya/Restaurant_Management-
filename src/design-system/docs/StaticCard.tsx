'use client';

// Renders one of the 25 static source "guideline" cards (tokens: brand, colour, spacing, type).
// Their body markup and <style> were extracted at build time by scripts/gen-ds-nav.mjs from the source's
// guidelines/*.card.html — static, script-free, inline-styled over --md-* tokens, with the CSS scoped
// under .ds-card. The content is trusted build output, never user input.
import * as React from 'react';
import { DS_STATIC_CARDS } from './ds-static-cards.generated';
import type { DsCard } from './ds-inventory.generated';

export function StaticCard({ card, bare = false }: { card: DsCard; bare?: boolean }) {
  const data = DS_STATIC_CARDS[card.id];
  const width = Number(card.viewport.split('x')[0]) || 700;
  if (!data) return <p role="alert">No static content for {card.id}</p>;
  if (bare) {
    // Chrome-less: exactly what the source page renders (its <body> rules are scoped onto .ds-card).
    return (
      <div className="ds-card" data-card={card.id} data-card-ready="">
        <style dangerouslySetInnerHTML={{ __html: data.css }} />
        <div dangerouslySetInnerHTML={{ __html: data.html }} />
      </div>
    );
  }
  return (
    <section aria-label={card.name} className="mx-auto w-full px-4 py-8" style={{ maxWidth: width }}>
      <h2 className="text-[length:var(--md-sys-typescale-headline-small-size)] font-normal text-[color:var(--md-sys-color-on-surface)]">{card.name}</h2>
      {card.subtitle ? <p className="mb-4 mt-1 text-[length:var(--md-sys-typescale-body-medium-size)] text-[color:var(--md-sys-color-on-surface-variant)]">{card.subtitle}</p> : null}
      <div className="ds-card overflow-hidden rounded-[var(--md-sys-shape-corner-medium)] border border-[color:var(--md-sys-color-outline-variant)]" data-card={card.id}>
        <style dangerouslySetInnerHTML={{ __html: data.css }} />
        <div dangerouslySetInnerHTML={{ __html: data.html }} />
      </div>
    </section>
  );
}
