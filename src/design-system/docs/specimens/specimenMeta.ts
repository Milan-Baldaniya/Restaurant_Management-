// PURE DATA + pure functions. No React/JSX/imports on purpose, so plain Node can load this file:
//   node --experimental-strip-types -e "import('./specimenMeta.ts').then(m => console.log(m.SPECIMEN_META.length))"
//
// One entry per specimen block of the legacy /design-system page (24 blocks, tiers 1-7), and the rule that maps a
// design-system inventory card (DS_CARDS, kind 'live') onto the specimens that demonstrate it.

export interface SpecimenMeta {
  /** '2.1' - the block number from the legacy page heading. */
  id: string;
  tier: 'foundations' | 'actions' | 'inputs' | 'navigation' | 'containment' | 'feedback' | 'data-display';
  /** Legacy heading text without the leading block number. */
  title: string;
  /** Every <M3Xxx> the block renders (scanned from its JSX, in JSX order). */
  components: string[];
}

export const SPECIMEN_META: SpecimenMeta[] = [
  // Tier 1 - Foundations (raw token markup, no library components)
  { id: '1.1', tier: 'foundations', title: 'M3 Semantic Color Palette', components: [] },
  { id: '1.2', tier: 'foundations', title: 'Elevation Levels (0–5)', components: [] },
  { id: '1.3', tier: 'foundations', title: 'Shape & Corner Radii', components: [] },
  { id: '1.4', tier: 'foundations', title: 'Multi-Script Typography (Latin, Devanagari, Gujarati)', components: [] },
  // Tier 2 - Actions
  { id: '2.1', tier: 'actions', title: 'Buttons (Five Emphases)', components: ['M3Button'] },
  { id: '2.2', tier: 'actions', title: 'Icon Buttons & Toggles', components: ['M3IconButton', 'M3IconButtonToggle'] },
  { id: '2.3', tier: 'actions', title: 'Floating Action Buttons (FAB)', components: ['M3Fab', 'M3ExtendedFab'] },
  // 2.4's "segmented" control is hand-rolled <button>s in the legacy page; only M3SplitButton is a library component.
  { id: '2.4', tier: 'actions', title: 'Segmented & Split Buttons', components: ['M3SplitButton'] },
  // Tier 3 - Inputs & Forms (3.2 / 3.3 are native checkbox, radio, switch and range inputs)
  { id: '3.1', tier: 'inputs', title: 'Text Fields', components: ['M3TextField'] },
  { id: '3.2', tier: 'inputs', title: 'Selection Controls', components: [] },
  { id: '3.3', tier: 'inputs', title: 'Continuous Sliders', components: [] },
  { id: '3.4', tier: 'inputs', title: 'M3 Filter & Assist Chips', components: ['M3AssistiveChip'] },
  // Tier 4 - Navigation
  { id: '4.1', tier: 'navigation', title: 'App Bars & Tabs', components: ['M3AppBar', 'M3Tabs'] },
  { id: '4.2', tier: 'navigation', title: 'Navigation Rail (80dp)', components: ['M3Fab', 'M3RailItem'] },
  { id: '4.3', tier: 'navigation', title: 'Navigation Drawer Items', components: ['M3DrawerItem'] },
  // Tier 5 - Containment & Surfaces
  { id: '5.1', tier: 'containment', title: 'Cards (Elevated, Filled, Outlined)', components: ['M3Card', 'M3Button'] },
  { id: '5.2', tier: 'containment', title: 'Modals & Sheets', components: ['M3Button', 'M3Dialog', 'M3BottomSheet'] },
  { id: '5.3', tier: 'containment', title: 'Dividers & Surfaces', components: ['M3Divider'] },
  // Tier 6 - Feedback & Status
  { id: '6.1', tier: 'feedback', title: 'Badges & Tooltips', components: ['M3IconButton', 'M3Badge', 'M3Tooltip', 'M3Button'] },
  { id: '6.2', tier: 'feedback', title: 'Progress & Loading Indicators', components: ['M3CircularProgress', 'M3LoadingIndicator', 'M3LinearProgress'] },
  // 6.3 shows the snackbar: its trigger button is in the block, the toast itself is mounted by SnackbarProvider (shared.tsx).
  { id: '6.3', tier: 'feedback', title: 'Skeletons & Snackbar Toast', components: ['M3Skeleton', 'M3Button', 'M3Snackbar'] },
  // Tier 7 - Data Display (7.1 is a native <table>; 7.3 is hand-drawn bars)
  { id: '7.1', tier: 'data-display', title: 'Enterprise Data Table', components: ['M3IconButton'] },
  { id: '7.2', tier: 'data-display', title: 'Lists & Avatars', components: ['M3ListItem', 'M3Divider'] },
  { id: '7.3', tier: 'data-display', title: 'Data Analytics Visualization', components: [] },
];

// ---------------------------------------------------------------------------------------------------------------------
// Card -> specimen mapping
// ---------------------------------------------------------------------------------------------------------------------

/** Maximum specimens shown for one card. */
export const MAX_SPECIMENS_PER_CARD = 6;

/**
 * Components a block renders only as a helper control, not as its subject (e.g. the "Inspect Details" button inside the
 * 5.1 cards). Used to rank rule (a) matches: a subject match outranks an incidental one.
 */
const INCIDENTAL: Record<string, string[]> = {
  '4.2': ['M3Fab'],
  '5.1': ['M3Button'],
  '5.2': ['M3Button'],
  '6.1': ['M3IconButton', 'M3Button'],
  '6.3': ['M3Button'],
  '7.1': ['M3IconButton'],
  '7.2': ['M3Divider'],
};

/**
 * false (default): a specimen that matches a card ONLY through an incidental component is dropped when the card has at
 *   least one subject match, so "Common buttons" shows 2.1 Buttons and not every block that happens to contain a button.
 * true: strict rule (a) - every specimen whose components intersect card.m3 is a candidate (still ranked, still capped).
 */
const KEEP_INCIDENTAL_MATCHES_ALWAYS = false;

const SUBJECT_WEIGHT = 2;
const INCIDENTAL_WEIGHT = 1;
const HINT_WEIGHT = 3;

interface Rule {
  test: RegExp;
  ids: string[];
}

/**
 * Subject hints, tested against the card NAME only. They add specimens whose subject the card is named after but whose
 * component the inventory does not list (the legacy blocks never rendered <M3NavigationDrawer>, <M3SideSheet>, ...).
 */
const NAME_HINTS: Rule[] = [
  { test: /drawer/, ids: ['4.3'] },
  { test: /standard drawer|side ?sheet/, ids: ['5.2'] },
  { test: /avatar/, ids: ['7.2'] },
];

/**
 * Rule (b): used only when rule (a) and the hints produced nothing. First matching rule wins; `ids` are in priority
 * order (the list is cut to MAX_SPECIMENS_PER_CARD, then sorted by specimen id). Matched against the lower-cased card
 * name ('name'), or name + subtitle ('text').
 */
const FALLBACK_RULES: Array<Rule & { on: 'name' | 'text' }> = [
  // M3 Kit pages / showcase: "all tiers' first specimens" - six of the seven tiers; foundations (tokens) are not components.
  { on: 'name', test: /building blocks|kitchen sink/, ids: ['2.1', '3.1', '4.1', '5.1', '6.1', '7.1'] },
  { on: 'name', test: /shape/, ids: ['1.3'] },
  { on: 'name', test: /navigation, inputs/, ids: ['3.1', '3.4', '4.1', '4.2', '6.1', '6.3'] },
  { on: 'name', test: /containment, lists/, ids: ['5.1', '5.2', '5.3', '7.2'] },
  { on: 'name', test: /enterprise console/, ids: ['4.1', '4.2', '5.1', '7.1', '7.2', '7.3'] },
  // Components group + Phase B pages with no specimen component
  { on: 'name', test: /^containment$/, ids: ['5.1', '5.2', '5.3'] },
  { on: 'name', test: /^communication$/, ids: ['6.1', '6.2', '6.3'] },
  { on: 'name', test: /^buttons? & actions$|^actions$|all buttons/, ids: ['2.1', '2.2', '2.3', '2.4'] },
  { on: 'name', test: /button group/, ids: ['2.1', '2.4'] },
  { on: 'name', test: /segmented|split/, ids: ['2.4'] },
  { on: 'name', test: /toggle/, ids: ['2.2'] },
  // The legacy page has no icon specimen, so icon / theme / foundations pages fall back to the whole foundations tier.
  { on: 'name', test: /^icons?$|theme provider|foundations/, ids: ['1.1', '1.2', '1.3', '1.4'] },
  { on: 'name', test: /^layouts?$/, ids: ['4.1', '4.2', '4.3', '5.1', '5.2', '5.3'] },
  { on: 'name', test: /^lists?$/, ids: ['7.2', '5.3'] },
  { on: 'name', test: /^selection$/, ids: ['3.2', '3.3', '3.4'] },
  { on: 'name', test: /^inputs$/, ids: ['3.1', '3.2', '3.3', '3.4'] },
  { on: 'name', test: /^navigation$/, ids: ['4.1', '4.2', '4.3', '6.1'] },
  // Date & time picker building blocks: no picker specimen exists, so the inputs tier stands in.
  { on: 'text', test: /date & time|picker|calendar|hour|year cell|time field/, ids: ['3.1', '3.2', '3.3', '3.4'] },
  { on: 'name', test: /chart/, ids: ['7.3'] },
  { on: 'name', test: /data ?table/, ids: ['7.1'] },
  { on: 'name', test: /carousel/, ids: ['5.1'] },
  { on: 'name', test: /menu/, ids: ['4.3', '7.2'] },
  { on: 'name', test: /checkbox|radio|switch/, ids: ['3.2'] },
  { on: 'name', test: /slider/, ids: ['3.3'] },
  { on: 'name', test: /chip/, ids: ['3.4'] },
  { on: 'name', test: /text ?field/, ids: ['3.1'] },
  { on: 'name', test: /app ?bar/, ids: ['4.1'] },
  { on: 'name', test: /rail/, ids: ['4.2'] },
  { on: 'name', test: /dialog|sheet/, ids: ['5.2'] },
  { on: 'name', test: /card/, ids: ['5.1'] },
  { on: 'name', test: /divider/, ids: ['5.3'] },
  { on: 'name', test: /badge|tooltip/, ids: ['6.1'] },
  { on: 'name', test: /progress|loading/, ids: ['6.2'] },
  { on: 'name', test: /skeleton|snackbar/, ids: ['6.3'] },
  { on: 'name', test: /list|avatar/, ids: ['7.2'] },
];

/** Last resort before the universal default: the source path / group names a tier. Matched against `${path} ${group}`. */
const TIER_RULES: Rule[] = [
  { test: /\/actions\//, ids: ['2.1', '2.2', '2.3', '2.4'] },
  { test: /\/communication\//, ids: ['6.1', '6.2', '6.3'] },
  { test: /\/containment\//, ids: ['5.1', '5.2', '5.3'] },
  { test: /\/navigation\//, ids: ['4.1', '4.2', '4.3'] },
  { test: /\/selection\/|\/text-inputs\//, ids: ['3.1', '3.2', '3.3', '3.4'] },
  { test: /\/foundations\//, ids: ['1.1', '1.2', '1.3', '1.4'] },
];

/** Universal default so no card is ever empty: first specimen of each component tier. */
const DEFAULT_IDS = ['2.1', '3.1', '4.1', '5.1', '6.1', '7.1'];

const KNOWN_IDS = new Set(SPECIMEN_META.map((s) => s.id));

function compareIds(a: string, b: string): number {
  const [a1, a2] = a.split('.').map(Number);
  const [b1, b2] = b.split('.').map(Number);
  return a1 - b1 || a2 - b2;
}

/**
 * Specimen ids that demonstrate a live inventory card, ordered by specimen id, 1..MAX_SPECIMENS_PER_CARD entries.
 *  (a) specimens whose `components` intersect card.m3 (subject matches outrank incidental ones; see INCIDENTAL),
 *      plus the NAME_HINTS specimens;
 *  (b) if that is empty: first matching FALLBACK_RULES entry by card name/subtitle, then TIER_RULES by path/group;
 *  (c) if still empty: DEFAULT_IDS. The result is never empty.
 */
export function specimenIdsForCard(card: {
  id: string;
  group: string;
  name: string;
  m3: string[];
  path: string;
  subtitle?: string;
}): string[] {
  const m3 = new Set(card.m3 || []);
  const name = (card.name || '').toLowerCase();
  const text = `${name} ${card.subtitle || ''}`.toLowerCase();

  // (a) component intersection
  const subject: Record<string, number> = {};
  const incidental: Record<string, number> = {};
  SPECIMEN_META.forEach((s) => {
    const inc = INCIDENTAL[s.id] || [];
    s.components.forEach((c) => {
      if (!m3.has(c)) return;
      const bucket = inc.indexOf(c) >= 0 ? incidental : subject;
      bucket[s.id] = (bucket[s.id] || 0) + 1;
    });
  });
  const scored: Record<string, number> = {};
  const bump = (id: string, by: number) => {
    scored[id] = (scored[id] || 0) + by;
  };
  Object.keys(subject).forEach((id) => bump(id, subject[id] * SUBJECT_WEIGHT));
  if (KEEP_INCIDENTAL_MATCHES_ALWAYS || Object.keys(subject).length === 0) {
    Object.keys(incidental).forEach((id) => bump(id, incidental[id] * INCIDENTAL_WEIGHT));
  }
  NAME_HINTS.forEach((h) => {
    if (h.test.test(name)) h.ids.forEach((id) => bump(id, HINT_WEIGHT));
  });

  let picked: string[] = Object.keys(scored).sort((x, y) => scored[y] - scored[x] || compareIds(x, y));

  // (b) fallbacks, in priority order
  if (picked.length === 0) {
    const rule = FALLBACK_RULES.find((r) => r.test.test(r.on === 'name' ? name : text));
    if (rule) picked = rule.ids;
  }
  if (picked.length === 0) {
    const where = `${card.path || ''} ${card.group || ''}`.toLowerCase();
    const rule = TIER_RULES.find((r) => r.test.test(where));
    if (rule) picked = rule.ids;
  }
  // (c) never empty
  if (picked.length === 0) picked = DEFAULT_IDS;

  return picked.filter((id) => KNOWN_IDS.has(id)).slice(0, MAX_SPECIMENS_PER_CARD).sort(compareIds);
}
