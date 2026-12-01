/* library/src/containment/m3-list-item-density-0.js — THE COMPLETE DENSITY-0 ENUMERATION.
   238 symbols, node ids 51964:63038…65923, read out of the .fig. Never computed (#223).

   ── THE SEED WAS RIGHT AND I WAS WRONG (#233) ────────────────────────────────────────────────────
   The seed said density 0 held **238**. I enumerated 85, concluded "the seed is wrong by roughly 3×",
   and recorded that in #221. The 85 were every symbol whose id began "63" — an incomplete slice of a
   range that actually runs to 65923. Completing it gives 85 + 153 = **238, exactly the seed's figure.**

   That is worth stating plainly rather than quietly fixing: the sparsity rule (#223) exists because a
   computed cross-product invents variants, and it still does. But #221 used the same reasoning to
   dismiss a source that was accurate, on the strength of an enumeration that was itself partial. A
   partial enumeration is not more trustworthy than a stated count merely because it was measured — it
   is only trustworthy once its BOUNDARIES are established, which is what #231's frame reading finally
   did. The lesson is not "trust the seed"; it is that disagreeing with a source requires the same
   standard of completeness one demands of the source.

   ── PROVENANCE, TWO INDEPENDENT WAYS (#231) ──────────────────────────────────────────────────────
   FILE-AUTHORITATIVE: frame 51964:63037 is named "List item/List Item: 0 Density (baseline)" and
   contains every symbol below.
   DERIVED CROSS-CHECK: the L height ladder (_classification-checks.js) — base 16 dp per visible text
   line (1-line 56 · 2-line 72 · 3-line 88 at density 0), less 8 dp per density step. Every sampled row
   sits on the density-0 rung. The two agree, which is what makes the label proven rather than asserted.

   Columns: [node, condition, leading, trailing, overline, supportingText]
   ────────────────────────────────────────────────────────────────────────────────────────────────── */

import { LIST_ITEM_DENSITY_0_SUBSET } from './m3-list-item-variants.js';

/* The 153 symbols in 64xxx–65923 — the part the original 85 missed. */
export const DENSITY_0_REMAINDER = [
  /* Leading=Switch — 9 */
  ['64923', '3+', 'switch', 'icon', true, true], ['64461', '3+', 'switch', 'none', true, true],
  ['64936', '3+', 'switch', 'icon', true, false], ['64472', '3+', 'switch', 'none', true, false],
  ['64949', '3+', 'switch', 'icon', false, false], ['64483', '3+', 'switch', 'none', false, false],
  ['64003', '2', 'switch', 'icon', false, true], ['64910', '3+', 'switch', 'icon', false, true],
  ['64450', '3+', 'switch', 'none', false, true],
  /* Leading=Radio Button — 8 */
  ['64871', '3+', 'radio', 'icon', true, true], ['64417', '3+', 'radio', 'none', true, true],
  ['64884', '3+', 'radio', 'icon', true, false], ['64428', '3+', 'radio', 'none', true, false],
  ['64897', '3+', 'radio', 'icon', false, false], ['64439', '3+', 'radio', 'none', false, false],
  ['64858', '3+', 'radio', 'icon', false, true], ['64406', '3+', 'radio', 'none', false, true],
  /* Leading=Check Box — 8 */
  ['64806', '3+', 'checkbox', 'icon', true, true], ['64362', '3+', 'checkbox', 'none', true, true],
  ['64832', '3+', 'checkbox', 'icon', true, false], ['64384', '3+', 'checkbox', 'none', true, false],
  ['64845', '3+', 'checkbox', 'icon', false, false], ['64395', '3+', 'checkbox', 'none', false, false],
  ['64819', '3+', 'checkbox', 'icon', false, true], ['64373', '3+', 'checkbox', 'none', false, true],
  /* Leading=Video — 32 */
  ['65573', '2', 'video', 'radio', true, false], ['65560', '2', 'video', 'switch', true, false],
  ['65534', '2', 'video', 'icon', true, false], ['64120', '2', 'video', 'none', true, false],
  ['65781', '3+', 'video', 'radio', true, true], ['65677', '3+', 'video', 'icon', true, true],
  ['64767', '3+', 'video', 'checkbox', true, true], ['64197', '3+', 'video', 'none', true, true],
  ['65729', '3+', 'video', 'switch', true, true], ['65807', '3+', 'video', 'radio', true, false],
  ['65755', '3+', 'video', 'switch', true, false], ['65703', '3+', 'video', 'icon', true, false],
  ['64793', '3+', 'video', 'checkbox', true, false], ['64219', '3+', 'video', 'none', true, false],
  ['65794', '3+', 'video', 'radio', false, false], ['65742', '3+', 'video', 'switch', false, false],
  ['65690', '3+', 'video', 'icon', false, false], ['64780', '3+', 'video', 'checkbox', false, false],
  ['64208', '3+', 'video', 'none', false, false], ['65651', '1', 'video', 'radio', false, false],
  ['65625', '1', 'video', 'switch', false, false], ['65599', '1', 'video', 'icon', false, false],
  ['64175', '1', 'video', 'none', false, false], ['65638', '2', 'video', 'radio', false, true],
  ['65612', '2', 'video', 'switch', false, true], ['65586', '2', 'video', 'icon', false, true],
  ['64164', '2', 'video', 'none', false, true], ['65768', '3+', 'video', 'radio', false, true],
  ['65716', '3+', 'video', 'switch', false, true], ['65664', '3+', 'video', 'icon', false, true],
  ['64754', '3+', 'video', 'checkbox', false, true], ['64186', '3+', 'video', 'none', false, true],
  /* Leading=Image — 32 */
  ['65365', '2', 'image', 'radio', true, false], ['65326', '2', 'image', 'switch', true, false],
  ['65287', '2', 'image', 'icon', true, false], ['64142', '2', 'image', 'none', true, false],
  ['65495', '3+', 'image', 'radio', true, true], ['65391', '3+', 'image', 'icon', true, true],
  ['64494', '3+', 'image', 'checkbox', true, true], ['64230', '3+', 'image', 'none', true, true],
  ['65443', '3+', 'image', 'switch', true, true], ['65521', '3+', 'image', 'radio', true, false],
  ['65469', '3+', 'image', 'switch', true, false], ['65417', '3+', 'image', 'icon', true, false],
  ['64520', '3+', 'image', 'checkbox', true, false], ['64252', '3+', 'image', 'none', true, false],
  ['65547', '3+', 'image', 'radio', false, false], ['65482', '3+', 'image', 'switch', false, false],
  ['65430', '3+', 'image', 'icon', false, false], ['64533', '3+', 'image', 'checkbox', false, false],
  ['64263', '3+', 'image', 'none', false, false], ['65352', '1', 'image', 'radio', false, false],
  ['65313', '1', 'image', 'switch', false, false], ['65274', '1', 'image', 'icon', false, false],
  ['64131', '1', 'image', 'none', false, false], ['65378', '2', 'image', 'radio', false, true],
  ['65339', '2', 'image', 'switch', false, true], ['65300', '2', 'image', 'icon', false, true],
  ['64153', '2', 'image', 'none', false, true], ['65508', '3+', 'image', 'radio', false, true],
  ['65456', '3+', 'image', 'switch', false, true], ['65404', '3+', 'image', 'icon', false, true],
  ['64507', '3+', 'image', 'checkbox', false, true], ['64241', '3+', 'image', 'none', false, true],
  /* Leading=Icon — 30 */
  ['65833', '1', 'icon', 'icon', true, false], ['64107', '2', 'icon', 'radio', true, false],
  ['64081', '2', 'icon', 'switch', true, false], ['65859', '2', 'icon', 'icon', true, false],
  ['64055', '2', 'icon', 'checkbox', true, false], ['64702', '3+', 'icon', 'radio', true, true],
  ['64650', '3+', 'icon', 'switch', true, true], ['65872', '3+', 'icon', 'icon', true, true],
  ['64598', '3+', 'icon', 'checkbox', true, true], ['64318', '3+', 'icon', 'none', true, true],
  ['64715', '3+', 'icon', 'radio', true, false], ['64663', '3+', 'icon', 'switch', true, false],
  ['65885', '3+', 'icon', 'icon', true, false], ['64611', '3+', 'icon', 'checkbox', true, false],
  ['64329', '3+', 'icon', 'none', true, false], ['64728', '3+', 'icon', 'radio', false, false],
  ['64676', '3+', 'icon', 'switch', false, false], ['65898', '3+', 'icon', 'icon', false, false],
  ['64624', '3+', 'icon', 'checkbox', false, false], ['64340', '3+', 'icon', 'none', false, false],
  ['65820', '1', 'icon', 'icon', false, false], ['64094', '2', 'icon', 'radio', false, true],
  ['64068', '2', 'icon', 'switch', false, true], ['65846', '2', 'icon', 'icon', false, true],
  ['64042', '2', 'icon', 'checkbox', false, true], ['64741', '3+', 'icon', 'radio', false, true],
  ['64689', '3+', 'icon', 'switch', false, true], ['65911', '3+', 'icon', 'icon', false, true],
  ['64637', '3+', 'icon', 'checkbox', false, true], ['64351', '3+', 'icon', 'none', false, true],
  /* Leading=Monogram — 34 */
  ['65027', '1', 'monogram', 'radio', true, false], ['65001', '1', 'monogram', 'switch', true, false],
  ['64975', '1', 'monogram', 'icon', true, false], ['65105', '2', 'monogram', 'radio', true, false],
  ['65079', '2', 'monogram', 'switch', true, false], ['65053', '2', 'monogram', 'icon', true, false],
  ['64029', '2', 'monogram', 'checkbox', true, false], ['65222', '3+', 'monogram', 'radio', true, true],
  ['65170', '3+', 'monogram', 'switch', true, true], ['65118', '3+', 'monogram', 'icon', true, true],
  ['64546', '3+', 'monogram', 'checkbox', true, true], ['64274', '3+', 'monogram', 'none', true, true],
  ['65248', '3+', 'monogram', 'radio', true, false], ['65196', '3+', 'monogram', 'switch', true, false],
  ['65144', '3+', 'monogram', 'icon', true, false], ['64572', '3+', 'monogram', 'checkbox', true, false],
  ['64296', '3+', 'monogram', 'none', true, false], ['65261', '3+', 'monogram', 'radio', false, false],
  ['65209', '3+', 'monogram', 'switch', false, false], ['65157', '3+', 'monogram', 'icon', false, false],
  ['64585', '3+', 'monogram', 'checkbox', false, false], ['64307', '3+', 'monogram', 'none', false, false],
  ['65014', '1', 'monogram', 'radio', false, false], ['64988', '1', 'monogram', 'switch', false, false],
  ['64962', '1', 'monogram', 'icon', false, false], ['65092', '2', 'monogram', 'radio', false, true],
  ['65066', '2', 'monogram', 'switch', false, true], ['65040', '2', 'monogram', 'icon', false, true],
  ['64016', '2', 'monogram', 'checkbox', false, true], ['65235', '3+', 'monogram', 'radio', false, true],
  ['65183', '3+', 'monogram', 'switch', false, true], ['65131', '3+', 'monogram', 'icon', false, true],
  ['64559', '3+', 'monogram', 'checkbox', false, true], ['64285', '3+', 'monogram', 'none', false, true]
];

/** The complete density-0 set: the original 85 plus the 153 that completes it. */
export const LIST_ITEM_DENSITY_0_FULL = LIST_ITEM_DENSITY_0_SUBSET.concat(DENSITY_0_REMAINDER);

/** Structural guard: 238 rows, all unique, all inside the frame's range, all well-formed. */
export function verifyDensity0() {
  const list = LIST_ITEM_DENSITY_0_FULL;
  const ids = new Set(list.map((r) => r[0]));
  const inRange = list.every((r) => { const n = Number(r[0]); return n >= 63038 && n <= 65923; });
  return {
    count: list.length,
    subset: LIST_ITEM_DENSITY_0_SUBSET.length,
    remainder: DENSITY_0_REMAINDER.length,
    uniqueNodes: ids.size,
    inRange: inRange,
    wellFormed: list.every((r) => r.length === 6),
    seedSaid: 238,
    matchesSeed: list.length === 238,
    ok: list.length === 238 && ids.size === 238 && inRange && list.every((r) => r.length === 6)
  };
}

/** Per-leading counts across the complete set — the sparsity, now measured on the whole range. */
export function countByLeading() {
  const out = {};
  LIST_ITEM_DENSITY_0_FULL.forEach((r) => { out[r[2]] = (out[r[2]] || 0) + 1; });
  return out;
}

export default LIST_ITEM_DENSITY_0_FULL;
