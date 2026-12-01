// The /design-system sidebar, organized into the canonical 8-tier Enterprise M3 hierarchy:
//   1. Foundations (Theme, Tokens, Colors, Elevation, Spacing, Typography, Motion, Shape, State Layers)
//   2. Actions (Buttons, Icon Buttons, Extended FAB, Segmented Buttons, Split Buttons, Toggle Buttons)
//   3. Inputs & Forms (Text Fields, Selects, Checkboxes, Radio, Switches, Sliders, Date/Time Pickers, Chips)
//   4. Navigation (App Bars, Navigation Drawer, Navigation Rail, Tabs, Steppers)
//   5. Containment & Surfaces (Cards, Dialogs, Bottom Sheets, Side Sheets, Carousel, Dividers)
//   6. Feedback & Status (Badges, Progress Indicators, Snackbars, Skeletons, Tooltips)
//   7. Data Display (Data Tables, Lists, Avatars, Charts)
//   8. Templates (Enterprise Console, Dashboard, Wizard, Settings, Form/List Pages)
// Plus Readme at root. Every card in the manifest (79 cards) and all templates (8) appear exactly once.
import { DS_CARDS, DS_TEMPLATES, type DsCard } from './ds-inventory.generated';
import type { KitPage } from '../ui_kits/enterprise-console/data';

export type NavKind = 'readme' | 'template' | 'kit' | 'card' | 'specimens';

export interface NavItem {
  /** Stable id used in the URL (?item=...). */
  id: string;
  label: string;
  kind: NavKind;
  /** Subgroup heading inside a section. */
  group?: string;
  slug?: string;
  kitPage?: KitPage | 'app';
  card?: DsCard;
  /** Additions outside the source manifest (console sub-screens, project specimens). */
  extra?: boolean;
}

export interface NavSection {
  id: string;
  label: string;
  /** A single-link section rendered as a plain link instead of a collapsible group. */
  flat?: boolean;
  items: NavItem[];
}

const CARDS_BY_ID = new Map<string, DsCard>(DS_CARDS.map((c) => [c.id, c]));

const cardItem = (id: string, group?: string): NavItem => {
  const card = CARDS_BY_ID.get(id);
  if (!card) throw new Error(`Missing card in inventory: ${id}`);
  return { id: `card/${card.id}`, label: card.name, kind: 'card', card, group };
};

const KIT_SCREENS: { page: KitPage; label: string }[] = [
  { page: 'invoices', label: 'Invoices — data table workspace' },
  { page: 'records', label: 'Records — list-detail' },
  { page: 'dashboard', label: 'Dashboard' },
  { page: 'settings', label: 'Settings' },
];

const entCard = CARDS_BY_ID.get('ui_kits/enterprise-console/index');

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'readme',
    label: 'Readme',
    flat: true,
    items: [{ id: 'readme', label: 'Readme', kind: 'readme' }],
  },
  {
    id: 'foundations',
    label: '1. Foundations',
    items: [
      // Theme & Tokens
      cardItem('components/theme/theme', 'Theme & Tokens'),
      cardItem('library/src/foundations/foundations', 'Theme & Tokens'),
      cardItem('guidelines/breakpoints', 'Theme & Tokens'),
      // Colors
      cardItem('guidelines/colors-primary', 'Colors'),
      cardItem('guidelines/colors-secondary', 'Colors'),
      cardItem('guidelines/colors-tertiary', 'Colors'),
      cardItem('guidelines/colors-error', 'Colors'),
      cardItem('guidelines/colors-surfaces', 'Colors'),
      cardItem('guidelines/colors-surface-text', 'Colors'),
      cardItem('guidelines/colors-outline', 'Colors'),
      cardItem('guidelines/colors-fixed', 'Colors'),
      cardItem('guidelines/colors-dark', 'Colors'),
      cardItem('guidelines/colors-extended', 'Colors'),
      // Elevation
      cardItem('guidelines/elevation-levels', 'Elevation'),
      // Spacing & Shape
      cardItem('guidelines/spacing-scale', 'Spacing & Shape'),
      cardItem('guidelines/spacing-in-use', 'Spacing & Shape'),
      cardItem('guidelines/shape-scale', 'Spacing & Shape'),
      cardItem('components/m3-shapes/m3-kit-shapes', 'Spacing & Shape'),
      cardItem('components/m3-blocks/m3-kit-blocks', 'Spacing & Shape'),
      // Typography
      cardItem('guidelines/type-display', 'Typography'),
      cardItem('guidelines/type-headline', 'Typography'),
      cardItem('guidelines/type-title', 'Typography'),
      cardItem('guidelines/type-body', 'Typography'),
      cardItem('guidelines/type-label', 'Typography'),
      cardItem('guidelines/type-emphasized', 'Typography'),
      // Motion & State Layers
      cardItem('guidelines/motion-easing', 'Motion & State Layers'),
      cardItem('guidelines/state-layers', 'Motion & State Layers'),
      // Iconography
      cardItem('guidelines/iconography', 'Iconography'),
      cardItem('components/icon/icon', 'Iconography'),
      cardItem('components/m3-icons/m3-icons', 'Iconography'),
    ],
  },
  {
    id: 'actions',
    label: '2. Actions',
    items: [
      cardItem('library/proof/allbuttons/all-buttons', 'Buttons'),
      cardItem('library/src/actions/button', 'Buttons'),
      cardItem('components/actions/buttons', 'Buttons'),
      cardItem('components/m3/m3-kit', 'Buttons'),
      cardItem('library/src/actions/iconbutton', 'Icon Buttons'),
      cardItem('library/src/actions/icontoggle', 'Icon Buttons'),
      cardItem('library/src/actions/fab', 'FAB & Extended FAB'),
      cardItem('library/src/actions/segmented', 'Segmented & Split Buttons'),
      cardItem('library/src/actions/split', 'Segmented & Split Buttons'),
      cardItem('library/src/actions/toggle', 'Toggle Buttons'),
      cardItem('library/src/actions/group', 'Toggle Buttons'),
    ],
  },
  {
    id: 'inputs-forms',
    label: '3. Inputs & Forms',
    items: [
      cardItem('library/src/text-inputs/textfield', 'Text Fields'),
      cardItem('components/inputs/inputs', 'Text Fields'),
      cardItem('components/selection/selection', 'Selection Controls'),
      cardItem('library/src/selection/checkbox', 'Selection Controls'),
      cardItem('library/src/selection/radio', 'Selection Controls'),
      cardItem('library/src/selection/calendarcell', 'Date & Time Pickers'),
      cardItem('library/src/selection/hourcell', 'Date & Time Pickers'),
      cardItem('library/src/selection/hourline', 'Date & Time Pickers'),
      cardItem('library/src/selection/timefield', 'Date & Time Pickers'),
      cardItem('library/src/selection/yearcell', 'Date & Time Pickers'),
      cardItem('library/src/selection/assistive', 'Chips'),
      cardItem('library/src/selection/chip', 'Chips'),
      cardItem('library/src/selection/chipgroup', 'Chips'),
      cardItem('library/src/selection/inputchip', 'Chips'),
      cardItem('library/src/selection/menubutton', 'Chips'),
    ],
  },
  {
    id: 'navigation',
    label: '4. Navigation',
    items: [
      cardItem('library/src/navigation/AppBar/appbar', 'App Bars'),
      cardItem('library/src/navigation/navdrawer', 'Drawers & Rails'),
      cardItem('components/navigation/navigation', 'Drawers & Rails'),
      cardItem('library/src/navigation/railitem', 'Drawers & Rails'),
      cardItem('components/m3/m3-kit-navigation', 'Navigation Utilities'),
    ],
  },
  {
    id: 'containment-surfaces',
    label: '5. Containment & Surfaces',
    items: [
      cardItem('library/src/containment/card', 'Cards & Surfaces'),
      cardItem('components/containment/containment', 'Cards & Surfaces'),
      cardItem('components/m3/m3-kit-containment', 'Cards & Surfaces'),
      cardItem('components/layouts/layouts', 'Cards & Surfaces'),
      cardItem('library/src/containment/drawer', 'Dialogs & Sheets'),
      cardItem('library/src/containment/menuitem', 'Dialogs & Sheets'),
      cardItem('library/src/containment/carousel', 'Carousel'),
    ],
  },
  {
    id: 'feedback-status',
    label: '6. Feedback & Status',
    items: [
      cardItem('library/src/communication/badge', 'Badges'),
      cardItem('library/src/communication/loading', 'Progress Indicators'),
      cardItem('library/src/communication/skeleton', 'Skeletons & Snackbars'),
      cardItem('components/communication/communication', 'Skeletons & Snackbars'),
    ],
  },
  {
    id: 'data-display',
    label: '7. Data Display',
    items: [
      cardItem('library/src/containment/datatable', 'Data Tables'),
      cardItem('components/lists/lists', 'Lists'),
      cardItem('components/m3-avatars/m3-kit-avatars', 'Avatars'),
      cardItem('library/src/communication/charts', 'Charts'),
      cardItem('guidelines/colors-chart', 'Charts'),
      cardItem('showcase/index', 'Showcase'),
      {
        id: 'specimens/all',
        label: 'Project specimens',
        kind: 'specimens' as const,
        group: 'Showcase',
        extra: true,
      },
    ],
  },
  {
    id: 'templates',
    label: '8. Templates',
    items: [
      {
        id: 'kit/app',
        label: entCard?.name ?? 'Enterprise console',
        kind: 'kit',
        kitPage: 'app',
        card: entCard,
        group: 'Enterprise Console',
      },
      ...KIT_SCREENS.map(
        (s): NavItem => ({
          id: `kit/${s.page}`,
          label: s.label,
          kind: 'kit',
          kitPage: s.page,
          group: 'Enterprise Console',
          extra: true,
        })
      ),
      ...DS_TEMPLATES.map((t) => ({
        id: `template/${t.slug}`,
        label: t.name,
        kind: 'template' as const,
        slug: t.slug,
        group: 'Application Templates',
      })),
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);
export const DEFAULT_ITEM = 'readme';

export function findNavItem(id: string | null | undefined): NavItem {
  return NAV_ITEMS.find((i) => i.id === id) ?? NAV_ITEMS[0];
}

export function sectionOf(item: NavItem): NavSection {
  return NAV_SECTIONS.find((s) => s.items.includes(item)) ?? NAV_SECTIONS[0];
}

/** Items matching a free-text query against label, subtitle, group and section. */
export function filterNav(query: string): NavSection[] {
  const q = query.trim().toLowerCase();
  if (!q) return NAV_SECTIONS;
  return NAV_SECTIONS
    .map((s) => ({
      ...s,
      items: s.items.filter((i) =>
        [i.label, i.group, s.label, i.card?.subtitle].filter(Boolean).join(' ').toLowerCase().includes(q)
      ),
    }))
    .filter((s) => s.items.length > 0);
}
