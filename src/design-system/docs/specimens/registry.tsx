// Joins specimenMeta (pure data) with the specimen components, and renders them for a card or a whole tier.
// No hooks here, so this module works from both server and client components; the stateful parts live in the
// 'use client' tier modules and shared.tsx.
import type { ComponentType } from 'react';
import type { DsCard } from '../ds-inventory.generated';
import { SnackbarProvider } from './shared';
import { SPECIMEN_META, specimenIdsForCard } from './specimenMeta';
import type { SpecimenMeta } from './specimenMeta';
import { Spec_1_1_Colors, Spec_1_2_Elevation, Spec_1_3_Shape, Spec_1_4_MultiScript } from './tier1-foundations';
import { Spec_2_1_Buttons, Spec_2_2_IconButtons, Spec_2_3_Fabs, Spec_2_4_SegmentedSplit } from './tier2-actions';
import { Spec_3_1_TextFields, Spec_3_2_SelectionControls, Spec_3_3_Sliders, Spec_3_4_Chips } from './tier3-inputs';
import { Spec_4_1_AppBarsTabs, Spec_4_2_NavRail, Spec_4_3_NavDrawerItems } from './tier4-navigation';
import { Spec_5_1_Cards, Spec_5_2_ModalsSheets, Spec_5_3_Dividers } from './tier5-containment';
import { Spec_6_1_BadgesTooltips, Spec_6_2_Progress, Spec_6_3_SkeletonsSnackbar } from './tier6-feedback';
import { Spec_7_1_DataTable, Spec_7_2_ListsAvatars, Spec_7_3_Charts } from './tier7-data-display';

const COMPONENTS: Record<string, ComponentType> = {
  '1.1': Spec_1_1_Colors,
  '1.2': Spec_1_2_Elevation,
  '1.3': Spec_1_3_Shape,
  '1.4': Spec_1_4_MultiScript,
  '2.1': Spec_2_1_Buttons,
  '2.2': Spec_2_2_IconButtons,
  '2.3': Spec_2_3_Fabs,
  '2.4': Spec_2_4_SegmentedSplit,
  '3.1': Spec_3_1_TextFields,
  '3.2': Spec_3_2_SelectionControls,
  '3.3': Spec_3_3_Sliders,
  '3.4': Spec_3_4_Chips,
  '4.1': Spec_4_1_AppBarsTabs,
  '4.2': Spec_4_2_NavRail,
  '4.3': Spec_4_3_NavDrawerItems,
  '5.1': Spec_5_1_Cards,
  '5.2': Spec_5_2_ModalsSheets,
  '5.3': Spec_5_3_Dividers,
  '6.1': Spec_6_1_BadgesTooltips,
  '6.2': Spec_6_2_Progress,
  '6.3': Spec_6_3_SkeletonsSnackbar,
  '7.1': Spec_7_1_DataTable,
  '7.2': Spec_7_2_ListsAvatars,
  '7.3': Spec_7_3_Charts,
};

export const SPECIMENS: (SpecimenMeta & { Component: ComponentType })[] = SPECIMEN_META.map((meta) => {
  const Component = COMPONENTS[meta.id];
  if (!Component) throw new Error(`specimens/registry: no component registered for specimen ${meta.id}`);
  return { ...meta, Component };
});

/** The legacy tier body container (identical style on every tier of the legacy page). */
const TIER_GRID_STYLE = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
  gap: 24,
} as const;

/**
 * One grid of specimen blocks with one shared snackbar. Each block already carries its own legacy `<h3>` heading
 * ("2.1 Buttons (Five Emphases)") and card chrome, so nothing is wrapped around them.
 */
function SpecimenGrid({ specimens }: { specimens: (SpecimenMeta & { Component: ComponentType })[] }) {
  return (
    <SnackbarProvider>
      <div style={TIER_GRID_STYLE}>
        {specimens.map(({ id, Component }) => (
          <Component key={id} />
        ))}
      </div>
    </SnackbarProvider>
  );
}

/** Live specimens for one inventory card: a heading (name + subtitle) and then each mapped specimen block. */
export function SpecimenView({ card }: { card: DsCard }): JSX.Element {
  const ids = specimenIdsForCard(card);
  const specimens = SPECIMENS.filter((s) => ids.includes(s.id));

  return (
    <section style={{ marginBottom: 64, scrollMarginTop: 90 }} data-specimen-card={card.id}>
      {/* Heading: the legacy tier-section header (title + subtitle) */}
      <div
        style={{
          borderBottom: '2px solid var(--md-sys-color-primary)',
          paddingBottom: 12,
          marginBottom: 24,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 'var(--md-sys-typescale-headline-medium-size)',
            lineHeight: 'var(--md-sys-typescale-headline-medium-line-height)',
            fontWeight: 600,
            color: 'var(--md-sys-color-on-surface)',
          }}
        >
          {card.name}
        </h2>
        <p
          style={{
            margin: '4px 0 0',
            fontSize: 'var(--md-sys-typescale-body-medium-size)',
            color: 'var(--md-sys-color-on-surface-variant)',
          }}
        >
          {card.subtitle}
        </p>
      </div>
      <SpecimenGrid specimens={specimens} />
    </section>
  );
}

/** Every specimen of one tier, in legacy order. */
export function TierView({ tier }: { tier: SpecimenMeta['tier'] }): JSX.Element {
  return <SpecimenGrid specimens={SPECIMENS.filter((s) => s.tier === tier)} />;
}
