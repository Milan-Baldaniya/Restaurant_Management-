/* library/src/containment/m3-list-item-density-4.js — ENUMERATED, COMPLETE (E · #223).

   Density −4, frame **51964:68562** ("List item/List Item: -4 Density (baseline)"). 197 symbols.

   THIS RANGE HAS NO UPPER FRAME, so it could not be bounded the way 0 and −2 were. Three routes were tried
   and two rejected — the reasoning is #253 / #254 / #255:
     · a guessed id cut-off (…68858) — a partial read presented as a bound  ✗
     · the frame's 83 children — a SPECIMEN SHEET, five leading types, not the membership  ✗
     · every `Condition*` SYMBOL above 68562, with the building blocks excluded BY NAME  ✓

   The set was read in two bands and merged: 68563…68989 (41) and 69002…70935 (156). `.Building Blocks/
   image-Thumbnail` (70966) and `video-Thumbnail` (70968) are excluded BY NAME — they are page-level blocks
   belonging to no density, and an id cut-off below them would have been another guess. No `Condition*`
   symbol exists above 71000, which is what closes the range from above.

   THE LADDER IS VALIDATED, NOT DERIVED (#255): all 83 children of frame 68562 measure 40 / 56 / 72 by
   condition with no exceptions — −8 per rung from −2's 48/64/80 and −16 from density 0's 56/72/88.

   Per leading: none 35 · icon 35 · radio 14 · checkbox 14 · switch 14 · monogram 30 · image 20 · video 35
   Per condition: 1-line 21 · 2-line 52 · 3-line+ 124

   Row shape matches densities 0 and −2:
     [node, condition, leading, trailing, overline, supportingText]                                        */

export const LIST_ITEM_DENSITY_MINUS_4 = [
  /* Leading=none — 35 */
  ['68642', '2', 'none', 'radio', true, false],
  ['68622', '2', 'none', 'switch', true, false],
  ['68868', '2', 'none', 'icon', true, false],
  ['68664', '2', 'none', 'checkbox', true, false],
  ['68604', '2', 'none', 'none', true, false],
  ['68836', '3+', 'none', 'radio', true, true],
  ['68792', '3+', 'none', 'switch', true, true],
  ['68910', '3+', 'none', 'icon', true, true],
  ['68748', '3+', 'none', 'checkbox', true, true],
  ['68706', '3+', 'none', 'none', true, true],
  ['68814', '3+', 'none', 'radio', true, false],
  ['68770', '3+', 'none', 'switch', true, false],
  ['68888', '3+', 'none', 'icon', true, false],
  ['68726', '3+', 'none', 'checkbox', true, false],
  ['68686', '3+', 'none', 'none', true, false],
  ['68825', '3+', 'none', 'radio', false, false],
  ['68781', '3+', 'none', 'switch', false, false],
  ['68899', '3+', 'none', 'icon', false, false],
  ['68737', '3+', 'none', 'checkbox', false, false],
  ['68696', '3+', 'none', 'none', false, false],
  ['68582', '1', 'none', 'radio', false, false],
  ['68572', '1', 'none', 'switch', false, false],
  ['68858', '1', 'none', 'icon', false, false],
  ['68593', '1', 'none', 'checkbox', false, false],
  ['68563', '1', 'none', 'none', false, false],
  ['68653', '2', 'none', 'radio', false, true],
  ['68632', '2', 'none', 'switch', false, true],
  ['68878', '2', 'none', 'icon', false, true],
  ['68675', '2', 'none', 'checkbox', false, true],
  ['68613', '2', 'none', 'none', false, true],
  ['68847', '3+', 'none', 'radio', false, true],
  ['68803', '3+', 'none', 'switch', false, true],
  ['68921', '3+', 'none', 'icon', false, true],
  ['68759', '3+', 'none', 'checkbox', false, true],
  ['68716', '3+', 'none', 'none', false, true],
  /* Leading=icon — 35 */
  ['69372', '2', 'icon', 'radio', true, false],
  ['69346', '2', 'icon', 'switch', true, false],
  ['70883', '2', 'icon', 'icon', true, false],
  ['69320', '2', 'icon', 'checkbox', true, false],
  ['69087', '2', 'icon', 'none', true, false],
  ['69934', '3+', 'icon', 'radio', true, true],
  ['69882', '3+', 'icon', 'switch', true, true],
  ['70896', '3+', 'icon', 'icon', true, true],
  ['69830', '3+', 'icon', 'checkbox', true, true],
  ['69550', '3+', 'icon', 'none', true, true],
  ['69947', '3+', 'icon', 'radio', true, false],
  ['69895', '3+', 'icon', 'switch', true, false],
  ['70909', '3+', 'icon', 'icon', true, false],
  ['69843', '3+', 'icon', 'checkbox', true, false],
  ['69561', '3+', 'icon', 'none', true, false],
  ['69960', '3+', 'icon', 'radio', false, false],
  ['69908', '3+', 'icon', 'switch', false, false],
  ['70922', '3+', 'icon', 'icon', false, false],
  ['69856', '3+', 'icon', 'checkbox', false, false],
  ['69572', '3+', 'icon', 'none', false, false],
  ['69002', '1', 'icon', 'radio', false, false],
  ['70857', '1', 'icon', 'icon', false, false],
  ['69359', '2', 'icon', 'radio', false, true],
  ['69333', '2', 'icon', 'switch', false, true],
  ['70870', '2', 'icon', 'icon', false, true],
  ['69307', '2', 'icon', 'checkbox', false, true],
  ['69076', '2', 'icon', 'none', false, true],
  ['69973', '3+', 'icon', 'radio', false, true],
  ['69921', '3+', 'icon', 'switch', false, true],
  ['70935', '3+', 'icon', 'icon', false, true],
  ['69869', '3+', 'icon', 'checkbox', false, true],
  ['69583', '3+', 'icon', 'none', false, true],
  ['68989', '1', 'icon', 'switch', false, false],
  ['68976', '1', 'icon', 'checkbox', false, false],
  ['68932', '1', 'icon', 'none', false, false],
  /* Leading=radio — 14 */
  ['69229', '2', 'radio', 'icon', true, false],
  ['69120', '2', 'radio', 'none', true, false],
  ['70103', '3+', 'radio', 'icon', true, true],
  ['69649', '3+', 'radio', 'none', true, true],
  ['70116', '3+', 'radio', 'icon', true, false],
  ['69660', '3+', 'radio', 'none', true, false],
  ['70129', '3+', 'radio', 'icon', false, false],
  ['69671', '3+', 'radio', 'none', false, false],
  ['69028', '1', 'radio', 'icon', false, false],
  ['69242', '2', 'radio', 'icon', false, true],
  ['69131', '2', 'radio', 'none', false, true],
  ['70090', '3+', 'radio', 'icon', false, true],
  ['69638', '3+', 'radio', 'none', false, true],
  ['68954', '1', 'radio', 'none', false, false],
  /* Leading=checkbox — 14 */
  ['69216', '2', 'checkbox', 'icon', true, false],
  ['69109', '2', 'checkbox', 'none', true, false],
  ['70038', '3+', 'checkbox', 'icon', true, true],
  ['69594', '3+', 'checkbox', 'none', true, true],
  ['70064', '3+', 'checkbox', 'icon', true, false],
  ['69616', '3+', 'checkbox', 'none', true, false],
  ['70077', '3+', 'checkbox', 'icon', false, false],
  ['69627', '3+', 'checkbox', 'none', false, false],
  ['69015', '1', 'checkbox', 'icon', false, false],
  ['69203', '2', 'checkbox', 'icon', false, true],
  ['69098', '2', 'checkbox', 'none', false, true],
  ['70051', '3+', 'checkbox', 'icon', false, true],
  ['69605', '3+', 'checkbox', 'none', false, true],
  ['68943', '1', 'checkbox', 'none', false, false],
  /* Leading=switch — 14 */
  ['69255', '2', 'switch', 'icon', true, false],
  ['69142', '2', 'switch', 'none', true, false],
  ['70155', '3+', 'switch', 'icon', true, true],
  ['69693', '3+', 'switch', 'none', true, true],
  ['70168', '3+', 'switch', 'icon', true, false],
  ['69704', '3+', 'switch', 'none', true, false],
  ['70181', '3+', 'switch', 'icon', false, false],
  ['69715', '3+', 'switch', 'none', false, false],
  ['69041', '1', 'switch', 'icon', false, false],
  ['69268', '2', 'switch', 'icon', false, true],
  ['69153', '2', 'switch', 'none', false, true],
  ['70142', '3+', 'switch', 'icon', false, true],
  ['69682', '3+', 'switch', 'none', false, true],
  ['68965', '1', 'switch', 'none', false, false],
  /* Leading=monogram — 30 */
  ['70259', '2', 'monogram', 'radio', true, false],
  ['70233', '2', 'monogram', 'switch', true, false],
  ['70207', '2', 'monogram', 'icon', true, false],
  ['69294', '2', 'monogram', 'checkbox', true, false],
  ['69065', '2', 'monogram', 'none', true, false],
  ['70376', '3+', 'monogram', 'radio', true, true],
  ['70324', '3+', 'monogram', 'switch', true, true],
  ['70272', '3+', 'monogram', 'icon', true, true],
  ['69778', '3+', 'monogram', 'checkbox', true, true],
  ['69506', '3+', 'monogram', 'none', true, true],
  ['70402', '3+', 'monogram', 'radio', true, false],
  ['70350', '3+', 'monogram', 'switch', true, false],
  ['70298', '3+', 'monogram', 'icon', true, false],
  ['69804', '3+', 'monogram', 'checkbox', true, false],
  ['69528', '3+', 'monogram', 'none', true, false],
  ['70415', '3+', 'monogram', 'radio', false, false],
  ['70363', '3+', 'monogram', 'switch', false, false],
  ['70311', '3+', 'monogram', 'icon', false, false],
  ['69817', '3+', 'monogram', 'checkbox', false, false],
  ['69539', '3+', 'monogram', 'none', false, false],
  ['70246', '2', 'monogram', 'radio', false, true],
  ['70220', '2', 'monogram', 'switch', false, true],
  ['70194', '2', 'monogram', 'icon', false, true],
  ['69281', '2', 'monogram', 'checkbox', false, true],
  ['69054', '2', 'monogram', 'none', false, true],
  ['70389', '3+', 'monogram', 'radio', false, true],
  ['70337', '3+', 'monogram', 'switch', false, true],
  ['70285', '3+', 'monogram', 'icon', false, true],
  ['69791', '3+', 'monogram', 'checkbox', false, true],
  ['69517', '3+', 'monogram', 'none', false, true],
  /* Leading=image — 20 */
  ['70532', '3+', 'image', 'radio', true, true],
  ['70428', '3+', 'image', 'icon', true, true],
  ['69726', '3+', 'image', 'checkbox', true, true],
  ['69462', '3+', 'image', 'none', true, true],
  ['70480', '3+', 'image', 'switch', true, true],
  ['70558', '3+', 'image', 'radio', true, false],
  ['70506', '3+', 'image', 'switch', true, false],
  ['70454', '3+', 'image', 'icon', true, false],
  ['69752', '3+', 'image', 'checkbox', true, false],
  ['69484', '3+', 'image', 'none', true, false],
  ['70584', '3+', 'image', 'radio', false, false],
  ['70519', '3+', 'image', 'switch', false, false],
  ['70467', '3+', 'image', 'icon', false, false],
  ['69765', '3+', 'image', 'checkbox', false, false],
  ['69495', '3+', 'image', 'none', false, false],
  ['70545', '3+', 'image', 'radio', false, true],
  ['70493', '3+', 'image', 'switch', false, true],
  ['70441', '3+', 'image', 'icon', false, true],
  ['69739', '3+', 'image', 'checkbox', false, true],
  ['69473', '3+', 'image', 'none', false, true],
  /* Leading=video — 35 */
  ['70610', '2', 'video', 'radio', true, false],
  ['70597', '2', 'video', 'switch', true, false],
  ['70571', '2', 'video', 'icon', true, false],
  ['69164', '2', 'video', 'checkbox', true, false],
  ['69385', '2', 'video', 'none', true, false],
  ['70818', '3+', 'video', 'radio', true, true],
  ['70714', '3+', 'video', 'icon', true, true],
  ['69999', '3+', 'video', 'checkbox', true, true],
  ['69429', '3+', 'video', 'none', true, true],
  ['70766', '3+', 'video', 'switch', true, true],
  ['70844', '3+', 'video', 'radio', true, false],
  ['70792', '3+', 'video', 'switch', true, false],
  ['70740', '3+', 'video', 'icon', true, false],
  ['70025', '3+', 'video', 'checkbox', true, false],
  ['69451', '3+', 'video', 'none', true, false],
  ['70831', '3+', 'video', 'radio', false, false],
  ['70779', '3+', 'video', 'switch', false, false],
  ['70727', '3+', 'video', 'icon', false, false],
  ['70012', '3+', 'video', 'checkbox', false, false],
  ['69440', '3+', 'video', 'none', false, false],
  ['70688', '1', 'video', 'radio', false, false],
  ['70662', '1', 'video', 'switch', false, false],
  ['70636', '1', 'video', 'icon', false, false],
  ['69190', '1', 'video', 'checkbox', false, false],
  ['69407', '1', 'video', 'none', false, false],
  ['70675', '2', 'video', 'radio', false, true],
  ['70649', '2', 'video', 'switch', false, true],
  ['70623', '2', 'video', 'icon', false, true],
  ['69177', '2', 'video', 'checkbox', false, true],
  ['69396', '2', 'video', 'none', false, true],
  ['70805', '3+', 'video', 'radio', false, true],
  ['70753', '3+', 'video', 'switch', false, true],
  ['70701', '3+', 'video', 'icon', false, true],
  ['69986', '3+', 'video', 'checkbox', false, true],
  ['69418', '3+', 'video', 'none', false, true],
];

/** The building blocks excluded by NAME rather than by an id cut-off (#254). */
export const D4_EXCLUDED_BY_NAME = [
  { node: '70966', name: '.Building Blocks/image-Thumbnail' },
  { node: '70968', name: '.Building Blocks/video-Thumbnail' }
];

export function verifyDensityMinus4(rows) {
  const list = rows || LIST_ITEM_DENSITY_MINUS_4;
  const ids = new Set(list.map((r) => r[0]));
  const excluded = new Set(D4_EXCLUDED_BY_NAME.map((e) => e.node));
  const shaped = list.every((r) => r.length === 6);
  /* Above the −4 frame, and below the point where Condition* symbols stop. No building block leaked in. */
  const inRange = list.every((r) => Number(r[0]) > 68562 && Number(r[0]) < 71000 && !excluded.has(r[0]));
  return {
    count: list.length,
    total: list.length,
    uniqueNodes: ids.size,
    unique: ids.size === list.length,
    shaped: shaped,
    inRange: inRange,
    seedSaid: null,
    ok: ids.size === list.length && shaped && inRange
  };
}

export default LIST_ITEM_DENSITY_MINUS_4;
