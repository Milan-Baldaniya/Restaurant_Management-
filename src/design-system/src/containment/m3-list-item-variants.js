/* library/src/containment/m3-list-item-variants.js — ENUMERATED FROM THE .fig, NOT COMPUTED.

   ⚠ THE "DENSITY 0" LABEL ON THIS TABLE IS UNVERIFIED — SEE #228. These 85 rows are every `Condition=`
   symbol whose node id begins 51964:63, which was believed to be the density-0 range. It is not: the
   ids are not partitioned by density at all (51964:64029 and 51964:65105 are both 72 dp 2-line rows in
   two id ranges assigned to different densities, and neither appears below). The rows here are REAL —
   every one is a genuine .fig symbol and the built component renders them faithfully — but the set is
   an id-range slice, not a density, and it is not complete for any density.

   Re-enumeration must classify by the measured (condition, height) pair, which is what actually encodes
   density: 1-line 56 / 2-line 72 / 3-line 88 at density 0, stepping down 8 dp per density step.

   The 85 list-item symbols with node ids in 51964:63038…63447, read directly out of the kit.
   Every entry carries its own node id, so every built variant maps to a real .fig node and the Phase C
   EXISTENCE pass can verify that mapping mechanically.

   WHY THIS FILE EXISTS. The seed said density 0 held 238 variants. The file holds 85. The difference
   is not rounding — a cross-product of the visible axes (3 conditions × 8 leadings × 5 trailings × 2
   overline × 2 supporting = 480, or the seed's 238 by some partial expansion) would have produced
   ~150 variants THE KIT DOES NOT CONTAIN, and every one of them would have passed geometry, semantics,
   focus and canary checks — because those verify what is rendered, never whether it should exist.

   THE MATRIX IS SPARSE, AND THE SPARSITY IS THE DESIGN:
     Leading=None      40 bodies — the only leading that carries every combination
     Leading=Icon      10
     Leading=Radio      8      Leading=Check Box  8      Leading=Switch  7
     Leading=Monogram   6
     Leading=Image      3      Leading=Video      3   — three bodies each, Trailing=Check Box only
   A selection control on the LEFT is never paired with an arbitrary trailing control; Image and Video
   leadings exist almost exclusively in the checkbox-selection pattern. Filling those gaps in would not
   be completeness, it would be invention.

   Columns: [node, condition, leading, trailing, overline, supportingText]
     condition  '1' | '2' | '3+'
     leading    'none' | 'monogram' | 'icon' | 'image' | 'video' | 'checkbox' | 'radio' | 'switch'
     trailing   'none' | 'checkbox' | 'icon' | 'radio' | 'switch'                                    */

export const LIST_ITEM_DENSITY_0_SUBSET = [
  /* Leading=None — 1 line, overline true then false (10) */
  ['63087', '1', 'none', 'radio', true, false],
  ['63066', '1', 'none', 'switch', true, false],
  ['63384', '1', 'none', 'icon', true, false],
  ['63109', '1', 'none', 'checkbox', true, false],
  ['63047', '1', 'none', 'none', true, false],
  ['63076', '1', 'none', 'radio', false, false],
  ['63056', '1', 'none', 'switch', false, false],
  ['63374', '1', 'none', 'icon', false, false],
  ['63098', '1', 'none', 'checkbox', false, false],
  ['63038', '1', 'none', 'none', false, false],
  /* Leading=None — 2 line (10) */
  ['63158', '2', 'none', 'radio', true, false],
  ['63138', '2', 'none', 'switch', true, false],
  ['63394', '2', 'none', 'icon', true, false],
  ['63180', '2', 'none', 'checkbox', true, false],
  ['63120', '2', 'none', 'none', true, false],
  ['63169', '2', 'none', 'radio', false, true],
  ['63148', '2', 'none', 'switch', false, true],
  ['63404', '2', 'none', 'icon', false, true],
  ['63191', '2', 'none', 'checkbox', false, true],
  ['63129', '2', 'none', 'none', false, true],
  /* Leading=None — 3 line+, all four overline × supporting combinations (20) */
  ['63352', '3+', 'none', 'radio', true, true],
  ['63308', '3+', 'none', 'switch', true, true],
  ['63436', '3+', 'none', 'icon', true, true],
  ['63264', '3+', 'none', 'checkbox', true, true],
  ['63222', '3+', 'none', 'none', true, true],
  ['63330', '3+', 'none', 'radio', true, false],
  ['63286', '3+', 'none', 'switch', true, false],
  ['63414', '3+', 'none', 'icon', true, false],
  ['63242', '3+', 'none', 'checkbox', true, false],
  ['63202', '3+', 'none', 'none', true, false],
  ['63341', '3+', 'none', 'radio', false, false],
  ['63297', '3+', 'none', 'switch', false, false],
  ['63425', '3+', 'none', 'icon', false, false],
  ['63253', '3+', 'none', 'checkbox', false, false],
  ['63212', '3+', 'none', 'none', false, false],
  ['63363', '3+', 'none', 'radio', false, true],
  ['63319', '3+', 'none', 'switch', false, true],
  ['63447', '3+', 'none', 'icon', false, true],
  ['63275', '3+', 'none', 'checkbox', false, true],
  ['63232', '3+', 'none', 'none', false, true],
  /* Leading=Icon (10) */
  ['63659', '1', 'icon', 'radio', true, false],
  ['63633', '1', 'icon', 'switch', true, false],
  ['63607', '1', 'icon', 'checkbox', true, false],
  ['63491', '1', 'icon', 'none', true, false],
  ['63646', '1', 'icon', 'radio', false, false],
  ['63620', '1', 'icon', 'switch', false, false],
  ['63594', '1', 'icon', 'checkbox', false, false],
  ['63480', '1', 'icon', 'none', false, false],
  ['63783', '2', 'icon', 'none', true, false],
  ['63772', '2', 'icon', 'none', false, true],
  /* Leading=Radio Button (8) */
  ['63711', '1', 'radio', 'icon', true, false],
  ['63535', '1', 'radio', 'none', true, false],
  ['63698', '1', 'radio', 'icon', false, false],
  ['63524', '1', 'radio', 'none', false, false],
  ['63964', '2', 'radio', 'icon', true, false],
  ['63816', '2', 'radio', 'none', true, false],
  ['63977', '2', 'radio', 'icon', false, true],
  ['63827', '2', 'radio', 'none', false, true],
  /* Leading=Check Box (8) */
  ['63685', '1', 'checkbox', 'icon', true, false],
  ['63513', '1', 'checkbox', 'none', true, false],
  ['63672', '1', 'checkbox', 'icon', false, false],
  ['63502', '1', 'checkbox', 'none', false, false],
  ['63951', '2', 'checkbox', 'icon', true, false],
  ['63805', '2', 'checkbox', 'none', true, false],
  ['63938', '2', 'checkbox', 'icon', false, true],
  ['63794', '2', 'checkbox', 'none', false, true],
  /* Leading=Switch (7) — note: no 2-line overline=false/supporting=true with a trailing icon */
  ['63737', '1', 'switch', 'icon', true, false],
  ['63557', '1', 'switch', 'none', true, false],
  ['63724', '1', 'switch', 'icon', false, false],
  ['63546', '1', 'switch', 'none', false, false],
  ['63990', '2', 'switch', 'icon', true, false],
  ['63838', '2', 'switch', 'none', true, false],
  ['63849', '2', 'switch', 'none', false, true],
  /* Leading=Monogram (6) */
  ['63581', '1', 'monogram', 'checkbox', true, false],
  ['63469', '1', 'monogram', 'none', true, false],
  ['63568', '1', 'monogram', 'checkbox', false, false],
  ['63458', '1', 'monogram', 'none', false, false],
  ['63761', '2', 'monogram', 'none', true, false],
  ['63750', '2', 'monogram', 'none', false, true],
  /* Leading=Image (3) — checkbox trailing only */
  ['63873', '2', 'image', 'checkbox', true, false],
  ['63860', '1', 'image', 'checkbox', false, false],
  ['63886', '2', 'image', 'checkbox', false, true],
  /* Leading=Video (3) — checkbox trailing only */
  ['63899', '2', 'video', 'checkbox', true, false],
  ['63925', '1', 'video', 'checkbox', false, false],
  ['63912', '2', 'video', 'checkbox', false, true]
];

/** Row geometry per density, measured at 51964:63038 / 65925 / 68563. `minHeight`, never `height` (#87). */
export const LIST_DENSITY = {
  0: { minHeight: 56, padBlock: 8, range: '51964:63038…63447' },
  '-2': { minHeight: 48, padBlock: 4, range: '51964:65925…66220' },
  /* #253 — the −4 upper bound is NOT 68858. That was a partial read: list-item symbols continue past it
     (69109, 69216, 70038, 70610, 70818 were all read as condition symbols while measuring #251), and the
     file declares NO frame after 68562, so nothing bounds the range from above except the building blocks
     at 70966/70968. Recorded as unknown rather than guessed — the enumeration must establish it. */
  /* #255 — the −4 ladder is now VALIDATED, not derived. Frame 51964:68562 ("List Item: -4 Density
     (baseline)") names 83 children as −4 authoritatively, and every one of them measures a −4 floor:
     40 at 1-line (6 rows), 56 at 2-line, 72 at 3-line — no exceptions across Icon / Switch / Video /
     Monogram / Image. Exactly −8 per rung from −2's 48/64/80 and −16 from density 0's 56/72/88.
     The 83 are a specimen selection, not the membership (#254), but they are the ground truth the ladder
     is checked against — which is what makes the ladder usable to classify the rest. */
  '-4': { minHeight: 40, padBlock: 0, range: '51964:68563…70935 — 197 symbols, enumerated (#256)' }
};

export const LIST_ITEM_MEASURED = { width: 360, padInline: 16, gap: 16 };

/** Every node id is unique and every row is 6 columns — cheap structural guard against a typo'd table. */
export function verifyEnumeration(rows) {
  const list = rows || LIST_ITEM_DENSITY_0_SUBSET;
  const ids = new Set(list.map((r) => r[0]));
  return {
    count: list.length,
    uniqueNodes: ids.size,
    wellFormed: list.every((r) => r.length === 6),
    ok: list.length === 85 && ids.size === 85 && list.every((r) => r.length === 6)
  };
}

/* The alias the proof board and component already import. Kept so nothing breaks, but the SUBSET name
   is the honest one and is what new code should use. */
export const LIST_ITEM_DENSITY_0 = LIST_ITEM_DENSITY_0_SUBSET;

/** The file's own density labels, read from the container frames — the authoritative source (#231). */
export const LIST_DENSITY_RANGES = {
  0: { frame: '63037', from: 63038, to: 65923 },
  '-2': { frame: '65924', from: 65925, to: 68561 },
  /* #256 — the bound is now established: every Condition* symbol above 68562, with the two building
     blocks excluded BY NAME. No Condition* symbol exists above 71000, which closes it from above. */
  '-4': { frame: '68562', from: 68563, to: 70999 }
};

export default LIST_ITEM_DENSITY_0_SUBSET;
