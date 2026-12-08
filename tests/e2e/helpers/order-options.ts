// Order lines that carry chosen options (sizes, extras), written the way a placed order stores them in the demo database
// (`OrderLine.options`, docs/menu/CONTRACT.md). The kitchen and back-office specs put these straight into the demo database, so they
// do not depend on the guest screens: one dish twice with different choices (two rows), a thali with a long list of choices (it must
// wrap, in every language), and a dish with no choices at all.
import type { Lang } from './app';

type Names = Record<Lang, string>;

const choice = (groupId: string, groupName: string, choiceId: string, choiceName: Names, delta: number) => ({ groupId, groupName: { en: groupName }, choiceId, choiceName, delta });

const FULL = choice('size0001', 'Size', 'full0001', { en: 'Full', hi: 'फुल', gu: 'ફુલ' }, 100);
const HALF = choice('size0001', 'Size', 'half0001', { en: 'Half', hi: 'हाफ', gu: 'હાફ' }, 0);
const BUTTER = choice('extras01', 'Extras', 'butter01', { en: 'Extra butter', hi: 'एक्स्ट्रा मक्खन', gu: 'એક્સ્ટ્રા માખણ' }, 20);
const THALI = [
  choice('sabzi001', 'Choose sabzi', 'paneer01', { en: 'Paneer butter masala', hi: 'पनीर बटर मसाला', gu: 'પનીર બટર મસાલા' }, 0),
  choice('dal00001', 'Choose dal', 'tadka001', { en: 'Dal tadka', hi: 'दाल तड़का', gu: 'દાળ તડકા' }, 0),
  choice('extras02', 'Extras', 'roti0001', { en: 'Extra roti', hi: 'एक्स्ट्रा रोटी', gu: 'એક્સ્ટ્રા રોટલી' }, 10),
  choice('extras02', 'Extras', 'papad001', { en: 'Extra papad', hi: 'एक्स्ट्रा पापड़', gu: 'એક્સ્ટ્રા પાપડ' }, 10),
  choice('extras02', 'Extras', 'chutney1', { en: 'Extra chutney', hi: 'एक्स्ट्रा चटनी', gu: 'એક્સ્ટ્રા ચટણી' }, 5),
  choice('extras02', 'Extras', 'nospicy1', { en: 'Less spicy', hi: 'कम मसालेदार', gu: 'ઓછું તીખું' }, 0),
];

/** A choice of an order line; a combo's part also carries the dish it stands for (`itemId`) and, above one, how many of it (`qty`). */
type Option = ReturnType<typeof choice> & { itemId?: string; qty?: number };

const line = (itemId: string, menuItemId: string, name: Names, price: number, quantity: number, options: Option[]) => ({ itemId, menuItemId, name, price, quantity, dietary: 'veg' as const, imageUrl: null, options });

const DAL: Names = { en: 'Dal makhani', hi: 'दाल मखनी', gu: 'દાળ મખની' };

/** Index 0 and 1 are the same dish with different choices, 2 has the long list, 3 has none. Prices are one unit, options included. */
export const OPTION_LINES = [
  line('dal-makhani:butter01.full0001', 'dal-makhani', DAL, 360, 2, [FULL, BUTTER]),
  line('dal-makhani:half0001', 'dal-makhani', DAL, 240, 1, [HALF]),
  line('veg-thali:chutney1.dal00001', 'veg-thali', { en: 'Veg thali', hi: 'वेज थाली', gu: 'વેજ થાળી' }, 325, 1, THALI),
  line('butter-naan', 'butter-naan', { en: 'Butter naan', hi: 'बटर नान', gu: 'બટર નાન' }, 60, 3, []),
];

/** What the options of line `index` read as in a language: "Full, Extra butter" (the same text `LineOptions` writes). Empty for a line without any. */
export const optionsOf = (index: number, lang: Lang = 'en') => OPTION_LINES[index].options.map((option) => option.choiceName[lang]).join(', ');

/**
 * A dish sold in two sizes: 30 Full (with extra butter) and 20 Half make 50 of one dish for the day's top list. The top list counts by the dish id,
 * and `corner-special` is not a demo dish, so its 50 are never mixed with a seeded dish of the same name or id.
 */
export const HISTORY_LINES = [
  { ...OPTION_LINES[0], itemId: 'row-full', menuItemId: 'corner-special', name: { en: 'Corner special', hi: 'कॉर्नर स्पेशल', gu: 'કોર્નર સ્પેશિયલ' }, quantity: 30 },
  { ...OPTION_LINES[1], itemId: 'row-half', menuItemId: 'corner-special', name: { en: 'Corner special', hi: 'कॉर्नर स्पेशल', gu: 'કોર્નર સ્પેશિયલ' }, quantity: 20 },
];

// ── Combos made of the menu's own dishes (docs/menu/combo-spec.md, section 4) ─────────────────────────────────────────
// A combo's parts are stored on the order line as options that name the dish they stand for (`itemId`) and how many (`qty`, above one only), with the
// dish's names as they were when the order was placed. The ids below are made up (`e2e-...`), so a count on the day's top list is never mixed with a
// seeded dish, and these lines do not depend on any combo being on the demo menu.

/** One part of a combo: the group it sits in, the dish (id and names at order time) and how many of it come in one combo. */
const part = (dishId: string, group: string, choiceName: Names, qty?: number): Option => ({
  ...choice(`grp-${dishId}`, group, `chc-${dishId}`, choiceName, 0),
  itemId: dishId,
  ...(qty && qty > 1 ? { qty } : {}),
});

export const CORNER_BURGER: Names = { en: 'Corner burger', hi: 'कॉर्नर बर्गर', gu: 'કોર્નર બર્ગર' };
const CHIPS = part('e2e-chips', 'Side', { en: 'Chips', hi: 'चिप्स', gu: 'ચિપ્સ' });
const BURGER_PART = part('e2e-burger', 'Burger', CORNER_BURGER);
const COKE = part('e2e-coke', 'Drink', { en: 'Coke', hi: 'कोक', gu: 'કોક' });
const THALI_PARTS = [
  part('e2e-roti', 'Bread', { en: 'Roti', hi: 'रोटी', gu: 'રોટલી' }, 2),
  part('e2e-paneer', 'Sabzi', { en: 'Paneer butter masala', hi: 'पनीर बटर मसाला', gu: 'પનીર બટર મસાલા' }),
  part('e2e-dal', 'Dal', { en: 'Dal tadka', hi: 'दाल तड़का', gu: 'દાળ તડકા' }),
  part('e2e-rice', 'Rice', { en: 'Jeera rice', hi: 'जीरा राइस', gu: 'જીરા રાઇસ' }),
  part('e2e-papad', 'Side', { en: 'Masala papad', hi: 'मसाला पापड़', gu: 'મસાલા પાપડ' }),
  part('e2e-sweet', 'Sweet', { en: 'Shrikhand', hi: 'श्रीखंड', gu: 'શ્રીખંડ' }, 2),
];

/** Index 0 is a burger combo (chips, a burger, a drink), 1 a thali combo with a long list of parts and two with a count above one (Roti, Shrikhand), 2 a plain dish. */
export const COMBO_LINES = [
  line('e2e-burger-combo:grp', 'e2e-burger-combo', { en: 'Burger combo', hi: 'बर्गर कॉम्बो', gu: 'બર્ગર કોમ્બો' }, 99, 2, [CHIPS, BURGER_PART, COKE]),
  line('e2e-thali-combo:grp', 'e2e-thali-combo', { en: 'Family thali combo', hi: 'फैमिली थाली कॉम्बो', gu: 'ફેમિલી થાળી કોમ્બો' }, 349, 1, THALI_PARTS),
  line('butter-naan', 'butter-naan', { en: 'Butter naan', hi: 'बटर नान', gu: 'બટર નાન' }, 60, 3, []),
];

/** What the parts of combo line `index` read as in a language: "Chips, Corner burger, Coke" ("Roti x2" when a part comes in a number above one). */
export const partsOf = (index: number, lang: Lang = 'en') => COMBO_LINES[index].options.map((option) => `${option.choiceName[lang]}${option.qty && option.qty > 1 ? ` x${option.qty}` : ''}`).join(', ');

// The day's top list with a combo (kds.spec.ts): one dish, the Corner burger, is sold alone (4), inside 12 burger combos that hold two of it each (24)
// and, typed "Corner barger" on an older order, 3 more: 31 of one dish, 24 of them inside combos, and the combo itself 12. Counts above any seeded dish (at most 10).
export const TOP_ALONE = { itemId: 'row-burger-alone', menuItemId: 'e2e-burger', name: CORNER_BURGER, price: 80, quantity: 4, dietary: 'veg' as const, imageUrl: null, options: [] };
export const TOP_COMBO = { ...COMBO_LINES[0], itemId: 'row-burger-combo', quantity: 12, options: [CHIPS, part('e2e-burger', 'Burger', CORNER_BURGER, 2), COKE] };
/** The same dish with its name typed another way on an older order: still the one dish, because the id is the same. */
export const TOP_TYPO = { ...TOP_ALONE, itemId: 'row-burger-typo', name: { en: 'Corner barger', hi: 'कॉर्नर बारगर', gu: 'કોર્નર બારગર' }, quantity: 3 };
