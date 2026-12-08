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

const line = (itemId: string, menuItemId: string, name: Names, price: number, quantity: number, options: ReturnType<typeof choice>[]) => ({ itemId, menuItemId, name, price, quantity, dietary: 'veg' as const, imageUrl: null, options });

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

/** A dish sold in two sizes: 30 Full (with extra butter) and 20 Half make 50 of one dish for the day's top list. Its name is not in the demo menu. */
export const HISTORY_LINES = [
  { ...OPTION_LINES[0], itemId: 'row-full', name: { en: 'Corner special', hi: 'कॉर्नर स्पेशल', gu: 'કોર્નર સ્પેશિયલ' }, quantity: 30 },
  { ...OPTION_LINES[1], itemId: 'row-half', name: { en: 'Corner special', hi: 'कॉर्नर स्पेशल', gu: 'કોર્નર સ્પેશિયલ' }, quantity: 20 },
];
