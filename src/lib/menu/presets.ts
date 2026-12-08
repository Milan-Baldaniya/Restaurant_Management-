// Common choice names an owner can tap instead of typing: sizes, extras, preferences, drinks, breads and rice. Each one carries its name in
// all three languages, written as people say it (a real Hindi or Gujarati word where there is one), so a dish gets a Hindi and a Gujarati
// choice name without the owner knowing either script. A preset only FILLS a choice: the names stay editable afterwards.
// PURE: only `import type`, so the unit tests run this file under node's type stripping.
import type { LocalizedText } from '../../i18n/types';

export type PresetGroup = 'size' | 'extra' | 'preference' | 'drink' | 'bread-rice';

export interface ChoicePreset {
  /** Stable id (lower case letters and underscores). Never shown. */
  key: string;
  name: Required<LocalizedText>;
  group: PresetGroup;
}

/** The sets, in the order they are offered. */
export const PRESET_GROUPS: readonly PresetGroup[] = ['size', 'extra', 'preference', 'drink', 'bread-rice'];

const p = (key: string, group: PresetGroup, en: string, hi: string, gu: string): ChoicePreset => ({ key, group, name: { en, hi, gu } });

export const CHOICE_PRESETS: readonly ChoicePreset[] = [
  // Sizes
  p('half', 'size', 'Half', 'आधा', 'અડધો'),
  p('full', 'size', 'Full', 'पूरा', 'પૂરો'),
  p('small', 'size', 'Small', 'छोटा', 'નાનો'),
  p('regular', 'size', 'Regular', 'सामान्य', 'સામાન્ય'),
  p('medium', 'size', 'Medium', 'मध्यम', 'મધ્યમ'),
  p('large', 'size', 'Large', 'बड़ा', 'મોટો'),

  // Extras
  p('extra_butter', 'extra', 'Extra butter', 'अतिरिक्त मक्खन', 'વધારાનું માખણ'),
  p('extra_cheese', 'extra', 'Extra cheese', 'अतिरिक्त चीज़', 'વધારાનું ચીઝ'),
  p('extra_gravy', 'extra', 'Extra gravy', 'अतिरिक्त ग्रेवी', 'વધારાની ગ્રેવી'),
  p('extra_chutney', 'extra', 'Extra chutney', 'अतिरिक्त चटनी', 'વધારાની ચટણી'),
  p('extra_salad', 'extra', 'Extra salad', 'अतिरिक्त सलाद', 'વધારાનું સલાડ'),
  p('extra_papad', 'extra', 'Extra papad', 'अतिरिक्त पापड़', 'વધારાનો પાપડ'),
  p('extra_raita', 'extra', 'Extra raita', 'अतिरिक्त रायता', 'વધારાનું રાયતું'),
  p('extra_onion', 'extra', 'Extra onion', 'अतिरिक्त प्याज़', 'વધારાની ડુંગળી'),
  p('extra_pav', 'extra', 'Extra pav', 'अतिरिक्त पाव', 'વધારાનો પાવ'),
  p('extra_roti', 'extra', 'Extra roti', 'अतिरिक्त रोटी', 'વધારાની રોટલી'),
  p('extra_ghee', 'extra', 'Extra ghee', 'अतिरिक्त घी', 'વધારાનું ઘી'),
  p('extra_paneer', 'extra', 'Extra paneer', 'अतिरिक्त पनीर', 'વધારાનું પનીર'),
  p('extra_egg', 'extra', 'Extra egg', 'अतिरिक्त अंडा', 'વધારાનું ઈંડું'),

  // Preferences
  p('less_spicy', 'preference', 'Less spicy', 'कम तीखा', 'ઓછું તીખું'),
  p('medium_spicy', 'preference', 'Medium spicy', 'मध्यम तीखा', 'મધ્યમ તીખું'),
  p('extra_spicy', 'preference', 'Extra spicy', 'ज़्यादा तीखा', 'વધુ તીખું'),
  p('no_onion', 'preference', 'No onion', 'बिना प्याज़', 'ડુંગળી વગર'),
  p('no_garlic', 'preference', 'No garlic', 'बिना लहसुन', 'લસણ વગર'),
  p('jain', 'preference', 'Jain', 'जैन', 'જૈન'),
  p('less_oil', 'preference', 'Less oil', 'कम तेल', 'ઓછું તેલ'),
  p('less_salt', 'preference', 'Less salt', 'कम नमक', 'ઓછું મીઠું'),
  p('less_sugar', 'preference', 'Less sugar', 'कम चीनी', 'ઓછી ખાંડ'),
  p('no_sugar', 'preference', 'No sugar', 'बिना चीनी', 'ખાંડ વગર'),
  p('no_ice', 'preference', 'No ice', 'बिना बर्फ़', 'બરફ વગર'),
  p('no_coriander', 'preference', 'No coriander', 'बिना हरा धनिया', 'કોથમીર વગર'),

  // Drinks
  p('cold_drink', 'drink', 'Cold drink', 'ठंडा पेय', 'ઠંડું પીણું'),
  p('sweet_lassi', 'drink', 'Sweet lassi', 'मीठी लस्सी', 'મીઠી લસ્સી'),
  p('salted_lassi', 'drink', 'Salted lassi', 'नमकीन लस्सी', 'નમકીન લસ્સી'),
  p('chaas', 'drink', 'Chaas', 'छाछ', 'છાશ'),
  p('masala_chaas', 'drink', 'Masala chaas', 'मसाला छाछ', 'મસાલા છાશ'),
  p('lemon_soda', 'drink', 'Lemon soda', 'नींबू सोडा', 'લીંબુ સોડા'),
  p('fresh_lime', 'drink', 'Fresh lime water', 'नींबू पानी', 'લીંબુ પાણી'),
  p('packaged_water', 'drink', 'Packaged water', 'बोतलबंद पानी', 'બોટલનું પાણી'),
  p('tea', 'drink', 'Tea', 'चाय', 'ચા'),
  p('hot_coffee', 'drink', 'Coffee', 'कॉफ़ी', 'કૉફી'),

  // Breads and rice
  p('plain_roti', 'bread-rice', 'Plain roti', 'सादी रोटी', 'સાદી રોટલી'),
  p('butter_roti', 'bread-rice', 'Butter roti', 'बटर रोटी', 'બટર રોટલી'),
  p('tandoori_roti', 'bread-rice', 'Tandoori roti', 'तंदूरी रोटी', 'તંદૂરી રોટલી'),
  p('naan', 'bread-rice', 'Naan', 'नान', 'નાન'),
  p('butter_naan', 'bread-rice', 'Butter naan', 'बटर नान', 'બટર નાન'),
  p('garlic_naan', 'bread-rice', 'Garlic naan', 'लहसुन नान', 'લસણ નાન'),
  p('kulcha', 'bread-rice', 'Kulcha', 'कुलचा', 'કુલચા'),
  p('paratha', 'bread-rice', 'Paratha', 'पराठा', 'પરોઠા'),
  p('puri', 'bread-rice', 'Puri', 'पूरी', 'પૂરી'),
  p('bhakri', 'bread-rice', 'Bhakri', 'भाखरी', 'ભાખરી'),
  p('rice', 'bread-rice', 'Rice', 'चावल', 'ભાત'),
  p('jeera_rice', 'bread-rice', 'Jeera rice', 'जीरा चावल', 'જીરા ભાત'),
];

/** The presets of one set, in the order above. */
export const presetsIn = (group: PresetGroup): ChoicePreset[] => CHOICE_PRESETS.filter((preset) => preset.group === group);

export const presetByKey = (key: string): ChoicePreset | undefined => CHOICE_PRESETS.find((preset) => preset.key === key);

/** The sets offered on a "choose one" group, where the choices are breads, drinks or preferences rather than sizes or extras. */
export const CHOOSE_ONE_SETS: readonly PresetGroup[] = ['bread-rice', 'drink', 'preference'];
