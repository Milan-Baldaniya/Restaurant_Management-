// The food image library: the 120 dishes an owner can pick a ready-made picture for, one entry per row of docs/menu/image-library-dishes.md (the table is the
// source; tests/unit/food-library.test.mjs proves the two agree row for row). PURE data: only a type import, so node runs this file with type stripping.
// The key is the dish id and the picture's file name (public/food-library/KEY.webp); it is fixed, never rename one. The aliases are extra search spellings,
// written by hand: the Hinglish and spelling variants of the SAME dish that an owner may type (a different dish never goes in, for example dal fry is not
// dal tadka). The Hindi and Gujarati names are matched through the name. How it all fits together: docs/12-food-image-library.md.
import type { Dietary } from '../services/types';

export type FoodLibraryGroup =
  | 'gujarati'
  | 'north-veg'
  | 'non-veg'
  | 'breads-rice'
  | 'thali'
  | 'south-indian'
  | 'street'
  | 'chinese-soups'
  | 'fast-food'
  | 'beverages'
  | 'desserts';

export type FoodLibraryEntry = {
  key: string;
  name: { en: string; hi: string; gu: string };
  diet: Dietary;
  group: FoodLibraryGroup;
  aliases: string[];
};

/** The groups in the order a picker lists them (the order of the sections of the dish table). */
export const GROUP_ORDER: readonly FoodLibraryGroup[] = [
  'gujarati',
  'north-veg',
  'non-veg',
  'breads-rice',
  'thali',
  'south-indian',
  'street',
  'chinese-soups',
  'fast-food',
  'beverages',
  'desserts',
];

/** Where a library picture is served from (the processing script writes it; the app copies it into the restaurant's own folder when an owner picks it). */
export const libraryImagePath = (key: string): string => `/food-library/${key}.webp`;

export const FOOD_LIBRARY: readonly FoodLibraryEntry[] = [
  { key: 'gujarati_thali', name: { en: 'Gujarati Thali', hi: 'गुजराती थाली', gu: 'ગુજરાતી થાળી' }, diet: 'veg', group: 'gujarati', aliases: ['gujrati thali', 'gujju thali', 'gujarathi thali', 'gujrathi thali'] },
  { key: 'dhokla', name: { en: 'Dhokla', hi: 'ढोकला', gu: 'ઢોકળા' }, diet: 'veg', group: 'gujarati', aliases: ['dhokala', 'khatta dhokla', 'white dhokla'] },
  { key: 'khaman', name: { en: 'Khaman', hi: 'खमण', gu: 'ખમણ' }, diet: 'veg', group: 'gujarati', aliases: ['khaman dhokla', 'besan khaman', 'nylon khaman'] },
  { key: 'fafda_jalebi', name: { en: 'Fafda Jalebi', hi: 'फाफड़ा जलेबी', gu: 'ફાફડા જલેબી' }, diet: 'veg', group: 'gujarati', aliases: ['fafda', 'fafda jilebi'] },
  { key: 'thepla', name: { en: 'Thepla', hi: 'थेपला', gu: 'થેપલા' }, diet: 'veg', group: 'gujarati', aliases: ['methi thepla', 'methi na thepla', 'thepla roti'] },
  { key: 'undhiyu', name: { en: 'Undhiyu', hi: 'ऊंधियू', gu: 'ઊંધિયું' }, diet: 'veg', group: 'gujarati', aliases: ['undhiyo', 'undhiya', 'undhiu', 'undhyu'] },
  { key: 'khandvi', name: { en: 'Khandvi', hi: 'खांडवी', gu: 'ખાંડવી' }, diet: 'veg', group: 'gujarati', aliases: ['khandavi', 'khandwi', 'suralichi vadi'] },
  { key: 'handvo', name: { en: 'Handvo', hi: 'हांडवो', gu: 'હાંડવો' }, diet: 'veg', group: 'gujarati', aliases: ['handwo', 'handavo', 'handva', 'vegetable handvo'] },
  { key: 'kadhi_khichdi', name: { en: 'Kadhi Khichdi', hi: 'कढ़ी खिचड़ी', gu: 'કઢી ખીચડી' }, diet: 'veg', group: 'gujarati', aliases: ['khichdi kadhi', 'kadi khichdi', 'kadhi khichadi', 'kadhi khichri', 'khichri kadhi'] },
  { key: 'sev_tameta', name: { en: 'Sev Tameta Sabzi', hi: 'सेव टमाटर की सब्ज़ी', gu: 'સેવ ટામેટાનું શાક' }, diet: 'veg', group: 'gujarati', aliases: ['sev tameta', 'sev tameta nu shaak', 'sev tamatar', 'sev tamatar sabji', 'sev tamatar ki sabzi', 'sev tomato', 'sev tomato sabzi'] },
  { key: 'dal_dhokli', name: { en: 'Dal Dhokli', hi: 'दाल ढोकली', gu: 'દાળ ઢોકળી' }, diet: 'veg', group: 'gujarati', aliases: ['dal dhokali', 'dal dhokri'] },
  { key: 'patra', name: { en: 'Patra', hi: 'पात्रा', gu: 'પાત્રા' }, diet: 'veg', group: 'gujarati', aliases: ['patrel', 'patrode', 'alu vadi', 'aluvadi'] },
  { key: 'paneer_butter_masala', name: { en: 'Paneer Butter Masala', hi: 'पनीर बटर मसाला', gu: 'પનીર બટર મસાલા' }, diet: 'veg', group: 'north-veg', aliases: ['paneer butter', 'paneer makhani', 'paneer makhni'] },
  { key: 'paneer_tikka', name: { en: 'Paneer Tikka', hi: 'पनीर टिक्का', gu: 'પનીર ટિક્કા' }, diet: 'veg', group: 'north-veg', aliases: ['tandoori paneer tikka', 'tandoori paneer', 'paneer ka tikka', 'paneer tikka dry'] },
  { key: 'palak_paneer', name: { en: 'Palak Paneer', hi: 'पालक पनीर', gu: 'પાલક પનીર' }, diet: 'veg', group: 'north-veg', aliases: ['spinach paneer'] },
  { key: 'kadai_paneer', name: { en: 'Kadai Paneer', hi: 'कढ़ाई पनीर', gu: 'કઢાઈ પનીર' }, diet: 'veg', group: 'north-veg', aliases: ['kadhai paneer', 'karahi paneer', 'kadahi paneer', 'karai paneer'] },
  { key: 'shahi_paneer', name: { en: 'Shahi Paneer', hi: 'शाही पनीर', gu: 'શાહી પનીર' }, diet: 'veg', group: 'north-veg', aliases: ['sahi paneer'] },
  { key: 'matar_paneer', name: { en: 'Matar Paneer', hi: 'मटर पनीर', gu: 'મટર પનીર' }, diet: 'veg', group: 'north-veg', aliases: ['mutter paneer', 'muttar paneer', 'peas paneer', 'green peas paneer', 'mater paneer'] },
  { key: 'paneer_bhurji', name: { en: 'Paneer Bhurji', hi: 'पनीर भुर्जी', gu: 'પનીર ભુર્જી' }, diet: 'veg', group: 'north-veg', aliases: ['paneer burji', 'scrambled paneer', 'paneer bhurji masala'] },
  { key: 'dal_makhani', name: { en: 'Dal Makhani', hi: 'दाल मखनी', gu: 'દાલ મખની' }, diet: 'veg', group: 'north-veg', aliases: ['dal makhni', 'black dal'] },
  { key: 'dal_tadka', name: { en: 'Dal Tadka', hi: 'दाल तड़का', gu: 'દાળ તડકા' }, diet: 'veg', group: 'north-veg', aliases: ['dal tarka', 'yellow dal tadka'] },
  { key: 'rajma_masala', name: { en: 'Rajma Masala', hi: 'राजमा मसाला', gu: 'રાજમા મસાલા' }, diet: 'veg', group: 'north-veg', aliases: ['rajma', 'rajma curry', 'rajmah', 'kidney bean curry', 'rajma gravy'] },
  { key: 'chole_masala', name: { en: 'Chole Masala', hi: 'छोले मसाला', gu: 'છોલે મસાલા' }, diet: 'veg', group: 'north-veg', aliases: ['chole', 'chana masala', 'chola', 'chickpea curry', 'chole curry', 'chana curry', 'chana chole'] },
  { key: 'aloo_gobi', name: { en: 'Aloo Gobi', hi: 'आलू गोभी', gu: 'આલુ ગોબી' }, diet: 'veg', group: 'north-veg', aliases: ['aloo gobhi', 'aloo gobi masala', 'aloo gobi sabzi'] },
  { key: 'mix_veg', name: { en: 'Mix Veg', hi: 'मिक्स वेज', gu: 'મિક્સ વેજ' }, diet: 'veg', group: 'north-veg', aliases: ['mixed veg', 'mix vegetable', 'mixed vegetable', 'mix vegetables', 'mixed vegetables', 'mix sabzi', 'mix veg sabji'] },
  { key: 'malai_kofta', name: { en: 'Malai Kofta', hi: 'मलाई कोफ्ता', gu: 'મલાઈ કોફ્તા' }, diet: 'veg', group: 'north-veg', aliases: ['kofta curry', 'malai kofta curry', 'malai koftha'] },
  { key: 'veg_kolhapuri', name: { en: 'Veg Kolhapuri', hi: 'वेज कोल्हापुरी', gu: 'વેજ કોલ્હાપુરી' }, diet: 'veg', group: 'north-veg', aliases: ['vegetable kolhapuri', 'kolhapuri sabzi', 'kolhapuri', 'veg kolapuri', 'veg kolhapuri curry'] },
  { key: 'bhindi_masala', name: { en: 'Bhindi Masala', hi: 'भिंडी मसाला', gu: 'ભીંડા મસાલા' }, diet: 'veg', group: 'north-veg', aliases: ['bhindi', 'okra masala', 'lady finger masala', 'ladyfinger masala', 'bhindi sabzi', 'bhindi ki sabzi', 'bhendi masala', 'bhindi fry'] },
  { key: 'baingan_bharta', name: { en: 'Baingan Bharta', hi: 'बैंगन भर्ता', gu: 'રીંગણનો ઓળો' }, diet: 'veg', group: 'north-veg', aliases: ['baigan bharta', 'brinjal bharta', 'eggplant bharta', 'baingan ka bharta', 'bharta', 'ringan no olo', 'ringna olo'] },
  { key: 'butter_chicken', name: { en: 'Butter Chicken', hi: 'बटर चिकन', gu: 'બટર ચિકન' }, diet: 'non_veg', group: 'non-veg', aliases: ['chicken makhani', 'murgh makhani', 'murg makhani', 'chicken butter masala'] },
  { key: 'chicken_tikka', name: { en: 'Chicken Tikka', hi: 'चिकन टिक्का', gu: 'ચિકન ટિક્કા' }, diet: 'non_veg', group: 'non-veg', aliases: ['murgh tikka', 'murg tikka', 'chicken tikka dry'] },
  { key: 'tandoori_chicken', name: { en: 'Tandoori Chicken', hi: 'तंदूरी चिकन', gu: 'તંદૂરી ચિકન' }, diet: 'non_veg', group: 'non-veg', aliases: ['chicken tandoori', 'tandoori murgh', 'tandoori murg'] },
  { key: 'chicken_curry', name: { en: 'Chicken Curry', hi: 'चिकन करी', gu: 'ચિકન કરી' }, diet: 'non_veg', group: 'non-veg', aliases: ['chicken gravy', 'chicken masala', 'murgh curry', 'chicken kari', 'homestyle chicken curry'] },
  { key: 'mutton_rogan_josh', name: { en: 'Mutton Rogan Josh', hi: 'मटन रोगन जोश', gu: 'મટન રોગન જોશ' }, diet: 'non_veg', group: 'non-veg', aliases: ['rogan josh', 'roghan josh', 'lamb rogan josh', 'rogan josh mutton', 'mutton roghan josh'] },
  { key: 'egg_curry', name: { en: 'Egg Curry', hi: 'अंडा करी', gu: 'ઈંડા કરી' }, diet: 'egg', group: 'non-veg', aliases: ['anda curry', 'anda masala', 'egg masala', 'egg gravy', 'boiled egg curry', 'anda gravy', 'ande ki sabzi'] },
  { key: 'fish_curry', name: { en: 'Fish Curry', hi: 'फिश करी', gu: 'ફિશ કરી' }, diet: 'non_veg', group: 'non-veg', aliases: ['machli curry', 'macchi curry', 'fish masala', 'fish gravy', 'fish kari'] },
  { key: 'chicken_biryani', name: { en: 'Chicken Biryani', hi: 'चिकन बिरयानी', gu: 'ચિકન બિરયાની' }, diet: 'non_veg', group: 'non-veg', aliases: ['chicken biriyani', 'chicken briyani', 'chicken biriani', 'chicken dum biryani', 'murgh biryani'] },
  { key: 'mutton_biryani', name: { en: 'Mutton Biryani', hi: 'मटन बिरयानी', gu: 'મટન બિરયાની' }, diet: 'non_veg', group: 'non-veg', aliases: ['mutton biriyani', 'mutton briyani', 'mutton biriani', 'mutton dum biryani', 'gosht biryani', 'lamb biryani', 'goat biryani'] },
  { key: 'egg_biryani', name: { en: 'Egg Biryani', hi: 'अंडा बिरयानी', gu: 'ઈંડા બિરયાની' }, diet: 'egg', group: 'non-veg', aliases: ['egg biriyani', 'egg briyani', 'egg biriani', 'anda biryani', 'egg dum biryani'] },
  { key: 'chicken_65', name: { en: 'Chicken 65', hi: 'चिकन 65', gu: 'ચિકન 65' }, diet: 'non_veg', group: 'non-veg', aliases: ['chicken sixty five', 'chicken65', 'chicken 65 dry'] },
  { key: 'butter_naan', name: { en: 'Butter Naan', hi: 'बटर नान', gu: 'બટર નાન' }, diet: 'veg', group: 'breads-rice', aliases: ['buttered naan'] },
  { key: 'garlic_naan', name: { en: 'Garlic Naan', hi: 'गार्लिक नान', gu: 'ગાર્લિક નાન' }, diet: 'veg', group: 'breads-rice', aliases: ['garlic coriander naan', 'lehsun naan', 'lasun naan', 'garlic butter naan'] },
  { key: 'tandoori_roti', name: { en: 'Tandoori Roti', hi: 'तंदूरी रोटी', gu: 'તંદૂરી રોટી' }, diet: 'veg', group: 'breads-rice', aliases: ['tandoor roti'] },
  { key: 'butter_roti', name: { en: 'Butter Roti', hi: 'बटर रोटी', gu: 'બટર રોટી' }, diet: 'veg', group: 'breads-rice', aliases: ['buttered roti'] },
  { key: 'aloo_paratha', name: { en: 'Aloo Paratha', hi: 'आलू पराठा', gu: 'આલુ પરોઠા' }, diet: 'veg', group: 'breads-rice', aliases: ['aloo parantha', 'aloo parotha', 'aloo parontha', 'potato paratha', 'aloo ka paratha', 'stuffed aloo paratha'] },
  { key: 'paneer_paratha', name: { en: 'Paneer Paratha', hi: 'पनीर पराठा', gu: 'પનીર પરોઠા' }, diet: 'veg', group: 'breads-rice', aliases: ['paneer parantha', 'paneer parotha', 'paneer parontha', 'stuffed paneer paratha', 'paneer ka paratha'] },
  { key: 'laccha_paratha', name: { en: 'Laccha Paratha', hi: 'लच्छा पराठा', gu: 'લચ્છા પરોઠા' }, diet: 'veg', group: 'breads-rice', aliases: ['lachcha paratha', 'lacha parantha', 'lacha parotha', 'layered paratha', 'lachcha parantha'] },
  { key: 'jeera_rice', name: { en: 'Jeera Rice', hi: 'जीरा राइस', gu: 'જીરા રાઈસ' }, diet: 'veg', group: 'breads-rice', aliases: ['zeera rice', 'jeera chawal', 'cumin rice'] },
  { key: 'veg_pulao', name: { en: 'Veg Pulao', hi: 'वेज पुलाव', gu: 'વેજ પુલાવ' }, diet: 'veg', group: 'breads-rice', aliases: ['vegetable pulao', 'veg pulav', 'vegetable pulav', 'veg pilaf', 'veg pilau'] },
  { key: 'veg_biryani', name: { en: 'Veg Biryani', hi: 'वेज बिरयानी', gu: 'વેજ બિરયાની' }, diet: 'veg', group: 'breads-rice', aliases: ['vegetable biryani', 'veg biriyani', 'veg briyani', 'veg biriani', 'vegetable biriyani', 'veg dum biryani'] },
  { key: 'punjabi_thali', name: { en: 'Punjabi Thali', hi: 'पंजाबी थाली', gu: 'પંજાબી થાળી' }, diet: 'veg', group: 'thali', aliases: ['panjabi thali'] },
  { key: 'south_indian_thali', name: { en: 'South Indian Thali', hi: 'साउथ इंडियन थाली', gu: 'સાઉથ ઇન્ડિયન થાળી' }, diet: 'veg', group: 'thali', aliases: ['south thali', 'south indian meals', 'south indian meal'] },
  { key: 'special_thali', name: { en: 'Special Thali', hi: 'स्पेशल थाली', gu: 'સ્પેશિયલ થાળી' }, diet: 'veg', group: 'thali', aliases: ['spl thali', 'sp thali', 'veg special thali', 'special veg thali'] },
  { key: 'masala_dosa', name: { en: 'Masala Dosa', hi: 'मसाला डोसा', gu: 'મસાલા ઢોસા' }, diet: 'veg', group: 'south-indian', aliases: ['masaladosa', 'masala dosai', 'masala dosha', 'masala dose'] },
  { key: 'plain_dosa', name: { en: 'Plain Dosa', hi: 'सादा डोसा', gu: 'સાદો ઢોસા' }, diet: 'veg', group: 'south-indian', aliases: ['sada dosa', 'plain dosai', 'simple dosa', 'normal dosa', 'sada dosai'] },
  { key: 'mysore_masala_dosa', name: { en: 'Mysore Masala Dosa', hi: 'मैसूर मसाला डोसा', gu: 'મૈસૂર મસાલા ઢોસા' }, diet: 'veg', group: 'south-indian', aliases: ['mysore dosa', 'mysore masala dosai', 'mysuru masala dosa', 'mysuru dosa', 'mysore dosai'] },
  { key: 'rava_dosa', name: { en: 'Rava Dosa', hi: 'रवा डोसा', gu: 'રવા ઢોસા' }, diet: 'veg', group: 'south-indian', aliases: ['rawa dosa', 'rava dosai', 'rawa dosai', 'sooji dosa', 'semolina dosa'] },
  { key: 'cheese_dosa', name: { en: 'Cheese Dosa', hi: 'चीज़ डोसा', gu: 'ચીઝ ઢોસા' }, diet: 'veg', group: 'south-indian', aliases: ['cheese dosai', 'cheesy dosa'] },
  { key: 'idli_sambar', name: { en: 'Idli Sambar', hi: 'इडली सांभर', gu: 'ઈડલી સાંભાર' }, diet: 'veg', group: 'south-indian', aliases: ['idli', 'idli sambhar', 'idli with sambar'] },
  { key: 'medu_vada', name: { en: 'Medu Vada', hi: 'मेदू वड़ा', gu: 'મેદુ વડા' }, diet: 'veg', group: 'south-indian', aliases: ['medhu vada', 'medu vadai', 'medu wada', 'medhu wada'] },
  { key: 'uttapam', name: { en: 'Uttapam', hi: 'उत्तपम', gu: 'ઉત્તપમ' }, diet: 'veg', group: 'south-indian', aliases: ['uthappam', 'uttapa', 'uthapa', 'onion uttapam', 'veg uttapam', 'onion tomato uttapam', 'vegetable uttapam'] },
  { key: 'curd_rice', name: { en: 'Curd Rice', hi: 'दही चावल', gu: 'દહીં ભાત' }, diet: 'veg', group: 'south-indian', aliases: ['dahi chawal', 'dahi bhat', 'yogurt rice', 'yoghurt rice', 'thayir sadam'] },
  { key: 'pav_bhaji', name: { en: 'Pav Bhaji', hi: 'पाव भाजी', gu: 'પાવ ભાજી' }, diet: 'veg', group: 'street', aliases: ['pavbhaji', 'pao bhaji', 'pau bhaji', 'mumbai pav bhaji'] },
  { key: 'vada_pav', name: { en: 'Vada Pav', hi: 'वड़ा पाव', gu: 'વડા પાવ' }, diet: 'veg', group: 'street', aliases: ['wada pav', 'vadapav', 'wadapav', 'vada pao', 'wada pao', 'batata vada pav', 'mumbai vada pav'] },
  { key: 'samosa', name: { en: 'Samosa', hi: 'समोसा', gu: 'સમોસા' }, diet: 'veg', group: 'street', aliases: ['aloo samosa', 'punjabi samosa', 'veg samosa', 'samosha', 'samosas'] },
  { key: 'kachori', name: { en: 'Kachori', hi: 'कचौरी', gu: 'કચોરી' }, diet: 'veg', group: 'street', aliases: ['kachauri', 'kachouri', 'khasta kachori'] },
  { key: 'chole_bhature', name: { en: 'Chole Bhature', hi: 'छोले भटूरे', gu: 'છોલે ભટુરે' }, diet: 'veg', group: 'street', aliases: ['chole bhatura', 'chola bhatura', 'chole batura', 'chole bature', 'chana bhatura'] },
  { key: 'pani_puri', name: { en: 'Pani Puri', hi: 'पानी पूरी', gu: 'પાણીપુરી' }, diet: 'veg', group: 'street', aliases: ['panipuri', 'pani poori', 'golgappa', 'gol gappa', 'golgappe', 'gol gappe', 'puchka', 'phuchka'] },
  { key: 'bhel_puri', name: { en: 'Bhel Puri', hi: 'भेल पूरी', gu: 'ભેળ પૂરી' }, diet: 'veg', group: 'street', aliases: ['bhel', 'bhelpuri', 'bhel poori', 'bhel chaat'] },
  { key: 'sev_puri', name: { en: 'Sev Puri', hi: 'सेव पूरी', gu: 'સેવ પૂરી' }, diet: 'veg', group: 'street', aliases: ['sevpuri', 'sev poori', 'sev puri chaat'] },
  { key: 'dahi_puri', name: { en: 'Dahi Puri', hi: 'दही पूरी', gu: 'દહીં પૂરી' }, diet: 'veg', group: 'street', aliases: ['dahipuri', 'dahi poori', 'curd puri', 'dahi batata puri'] },
  { key: 'dabeli', name: { en: 'Dabeli', hi: 'दाबेली', gu: 'દાબેલી' }, diet: 'veg', group: 'street', aliases: ['kutchi dabeli', 'kachchhi dabeli', 'kutch dabeli', 'cutchi dabeli', 'kacchi dabeli'] },
  { key: 'misal_pav', name: { en: 'Misal Pav', hi: 'मिसल पाव', gu: 'મિસળ પાવ' }, diet: 'veg', group: 'street', aliases: ['misal', 'misal pao', 'misal pau'] },
  { key: 'aloo_tikki_chaat', name: { en: 'Aloo Tikki Chaat', hi: 'आलू टिक्की चाट', gu: 'આલુ ટિક્કી ચાટ' }, diet: 'veg', group: 'street', aliases: ['aloo tikki', 'tikki chaat'] },
  { key: 'papdi_chaat', name: { en: 'Papdi Chaat', hi: 'पापड़ी चाट', gu: 'પાપડી ચાટ' }, diet: 'veg', group: 'street', aliases: ['papri chaat', 'papdi', 'papri', 'dahi papdi chaat', 'dahi papdi'] },
  { key: 'bhajiya', name: { en: 'Bhajiya (Pakoda)', hi: 'भजिया (पकौड़ा)', gu: 'ભજીયા' }, diet: 'veg', group: 'street', aliases: ['bhajia', 'pakoda', 'pakora', 'pakode', 'pakoras', 'kanda bhaji', 'kanda bhajiya', 'onion pakoda', 'onion bhajiya', 'mixed pakoda', 'mix pakora', 'mixed bhajiya'] },
  { key: 'french_fries', name: { en: 'French Fries', hi: 'फ्रेंच फ्राइज़', gu: 'ફ્રેન્ચ ફ્રાઈઝ' }, diet: 'veg', group: 'street', aliases: ['fries', 'french fry', 'finger chips', 'potato fries', 'frenchfries', 'salted fries'] },
  { key: 'veg_sandwich', name: { en: 'Veg Sandwich', hi: 'वेज सैंडविच', gu: 'વેજ સેન્ડવિચ' }, diet: 'veg', group: 'street', aliases: ['vegetable sandwich', 'veg sandwhich', 'veg sandwitch', 'veg sandwiches'] },
  { key: 'veg_hakka_noodles', name: { en: 'Veg Hakka Noodles', hi: 'वेज हक्का नूडल्स', gu: 'વેજ હક્કા નૂડલ્સ' }, diet: 'veg', group: 'chinese-soups', aliases: ['hakka noodles', 'veg noodles', 'vegetable noodles', 'veg hakka noodle', 'chowmein', 'veg chowmein'] },
  { key: 'schezwan_noodles', name: { en: 'Schezwan Noodles', hi: 'शेज़वान नूडल्स', gu: 'શેઝવાન નૂડલ્સ' }, diet: 'veg', group: 'chinese-soups', aliases: ['szechuan noodles', 'schezuan noodles', 'sezwan noodles', 'szechwan noodles', 'shezwan noodles', 'sichuan noodles', 'sechuan noodles', 'schezwan chowmein', 'veg schezwan noodles', 'schezwan hakka noodles'] },
  { key: 'veg_manchurian', name: { en: 'Veg Manchurian', hi: 'वेज मंचूरियन', gu: 'વેજ મંચુરિયન' }, diet: 'veg', group: 'chinese-soups', aliases: ['manchurian', 'manchurian gravy', 'veg manchurian gravy', 'veg manchurian balls', 'vegetable manchurian', 'veg manchuria'] },
  { key: 'gobi_manchurian', name: { en: 'Gobi Manchurian', hi: 'गोबी मंचूरियन', gu: 'ગોબી મંચુરિયન' }, diet: 'veg', group: 'chinese-soups', aliases: ['gobi manchurian dry', 'dry gobi manchurian', 'gobhi manchurian', 'cauliflower manchurian', 'gobi manchuria'] },
  { key: 'veg_fried_rice', name: { en: 'Veg Fried Rice', hi: 'वेज फ्राइड राइस', gu: 'વેજ ફ્રાઈડ રાઈસ' }, diet: 'veg', group: 'chinese-soups', aliases: ['fried rice', 'vegetable fried rice', 'veg friedrice', 'veg fry rice', 'chinese fried rice', 'veg chinese fried rice'] },
  { key: 'paneer_chilli', name: { en: 'Paneer Chilli', hi: 'पनीर चिली', gu: 'પનીર ચિલી' }, diet: 'veg', group: 'chinese-soups', aliases: ['chilli paneer', 'chilli paneer dry', 'chilli paneer gravy', 'paneer chilli dry', 'paneer chilli gravy'] },
  { key: 'veg_spring_roll', name: { en: 'Veg Spring Roll', hi: 'वेज स्प्रिंग रोल', gu: 'વેજ સ્પ્રિંગ રોલ' }, diet: 'veg', group: 'chinese-soups', aliases: ['spring roll', 'spring rolls', 'veg spring rolls', 'vegetable spring roll', 'veg springroll'] },
  { key: 'chilli_potato', name: { en: 'Chilli Potato', hi: 'चिली पोटैटो', gu: 'ચિલી પોટેટો' }, diet: 'veg', group: 'chinese-soups', aliases: ['crispy chilli potato', 'chilli aloo'] },
  { key: 'tomato_soup', name: { en: 'Tomato Soup', hi: 'टमाटर सूप', gu: 'ટામેટા સૂપ' }, diet: 'veg', group: 'chinese-soups', aliases: ['tamatar soup', 'cream of tomato soup', 'cream of tomato'] },
  { key: 'sweet_corn_soup', name: { en: 'Sweet Corn Soup', hi: 'स्वीट कॉर्न सूप', gu: 'સ્વીટ કોર્ન સૂપ' }, diet: 'veg', group: 'chinese-soups', aliases: ['corn soup', 'veg sweet corn soup', 'sweet corn veg soup', 'sweetcorn soup'] },
  { key: 'chicken_fried_rice', name: { en: 'Chicken Fried Rice', hi: 'चिकन फ्राइड राइस', gu: 'ચિકન ફ્રાઈડ રાઈસ' }, diet: 'non_veg', group: 'chinese-soups', aliases: ['chicken friedrice', 'chicken fry rice'] },
  { key: 'chicken_noodles', name: { en: 'Chicken Noodles', hi: 'चिकन नूडल्स', gu: 'ચિકન નૂડલ્સ' }, diet: 'non_veg', group: 'chinese-soups', aliases: ['chicken hakka noodles', 'chicken chowmein', 'chicken noodle'] },
  { key: 'veg_burger', name: { en: 'Veg Burger', hi: 'वेज बर्गर', gu: 'વેજ બર્ગર' }, diet: 'veg', group: 'fast-food', aliases: ['vegetable burger', 'veggie burger', 'veg burgar', 'aloo tikki burger', 'veg patty burger'] },
  { key: 'cheese_burger', name: { en: 'Cheese Burger', hi: 'चीज़ बर्गर', gu: 'ચીઝ બર્ગર' }, diet: 'veg', group: 'fast-food', aliases: ['cheeseburger', 'veg cheese burger', 'cheesy burger', 'cheese burgar'] },
  { key: 'chicken_burger', name: { en: 'Chicken Burger', hi: 'चिकन बर्गर', gu: 'ચિકન બર્ગર' }, diet: 'non_veg', group: 'fast-food', aliases: ['chicken burgar', 'chicken patty burger'] },
  { key: 'margherita_pizza', name: { en: 'Margherita Pizza', hi: 'मार्गरीटा पिज़्ज़ा', gu: 'માર્ગેરિટા પિઝા' }, diet: 'veg', group: 'fast-food', aliases: ['margarita pizza', 'margharita pizza', 'margherita', 'margarita', 'margerita pizza', 'cheese margherita pizza'] },
  { key: 'farmhouse_pizza', name: { en: 'Farmhouse Pizza', hi: 'फार्महाउस पिज़्ज़ा', gu: 'ફાર્મહાઉસ પિઝા' }, diet: 'veg', group: 'fast-food', aliases: ['farm house pizza', 'veg farmhouse pizza', 'veg farm house pizza'] },
  { key: 'white_sauce_pasta', name: { en: 'White Sauce Pasta', hi: 'व्हाइट सॉस पास्ता', gu: 'વ્હાઇટ સોસ પાસ્તા' }, diet: 'veg', group: 'fast-food', aliases: ['white pasta', 'pasta white sauce', 'pasta in white sauce', 'white sauce penne', 'alfredo pasta', 'creamy pasta', 'veg white sauce pasta'] },
  { key: 'red_sauce_pasta', name: { en: 'Red Sauce Pasta', hi: 'रेड सॉस पास्ता', gu: 'રેડ સોસ પાસ્તા' }, diet: 'veg', group: 'fast-food', aliases: ['red pasta', 'pasta red sauce', 'pasta in red sauce', 'red sauce penne', 'arrabbiata pasta', 'tomato pasta', 'pasta tomato sauce', 'veg red sauce pasta'] },
  { key: 'veg_momos', name: { en: 'Veg Momos', hi: 'वेज मोमोज़', gu: 'વેજ મોમોઝ' }, diet: 'veg', group: 'fast-food', aliases: ['veg momo', 'vegetable momos', 'vegetable momo', 'veg steamed momos', 'steamed veg momos', 'veg momoz', 'veg dumpling'] },
  { key: 'garlic_bread', name: { en: 'Garlic Bread', hi: 'गार्लिक ब्रेड', gu: 'ગાર્લિક બ્રેડ' }, diet: 'veg', group: 'fast-food', aliases: ['garlic toast', 'garlic bread slices'] },
  { key: 'grilled_sandwich', name: { en: 'Grilled Sandwich', hi: 'ग्रिल्ड सैंडविच', gu: 'ગ્રિલ્ડ સેન્ડવિચ' }, diet: 'veg', group: 'fast-food', aliases: ['veg grilled sandwich', 'vegetable grilled sandwich', 'grill sandwich', 'veg grill sandwich', 'cheese grilled sandwich', 'grilled cheese sandwich', 'grilled veg sandwich'] },
  { key: 'chicken_momos', name: { en: 'Chicken Momos', hi: 'चिकन मोमोज़', gu: 'ચિકન મોમોઝ' }, diet: 'non_veg', group: 'fast-food', aliases: ['chicken momo', 'chicken steamed momos', 'steamed chicken momos', 'chicken momoz', 'chicken dumpling'] },
  { key: 'paneer_pizza', name: { en: 'Paneer Pizza', hi: 'पनीर पिज़्ज़ा', gu: 'પનીર પિઝા' }, diet: 'veg', group: 'fast-food', aliases: ['veg paneer pizza'] },
  { key: 'masala_chai', name: { en: 'Masala Chai', hi: 'मसाला चाय', gu: 'મસાલા ચા' }, diet: 'veg', group: 'beverages', aliases: ['chai', 'tea', 'masala tea', 'cutting chai', 'kadak chai', 'elaichi chai', 'special chai'] },
  { key: 'filter_coffee', name: { en: 'Filter Coffee', hi: 'फ़िल्टर कॉफ़ी', gu: 'ફિલ્ટર કોફી' }, diet: 'veg', group: 'beverages', aliases: ['filter kaapi', 'kaapi', 'south indian coffee', 'south indian filter coffee', 'madras coffee', 'degree coffee'] },
  { key: 'cold_coffee', name: { en: 'Cold Coffee', hi: 'कोल्ड कॉफ़ी', gu: 'કોલ્ડ કોફી' }, diet: 'veg', group: 'beverages', aliases: ['iced coffee', 'ice coffee'] },
  { key: 'sweet_lassi', name: { en: 'Sweet Lassi', hi: 'मीठी लस्सी', gu: 'મીઠી લસ્સી' }, diet: 'veg', group: 'beverages', aliases: ['lassi', 'mithi lassi', 'meetha lassi', 'punjabi lassi', 'dahi lassi', 'curd lassi'] },
  { key: 'mango_lassi', name: { en: 'Mango Lassi', hi: 'मैंगो लस्सी', gu: 'મેંગો લસ્સી' }, diet: 'veg', group: 'beverages', aliases: ['aam lassi', 'mango curd lassi', 'mango dahi lassi'] },
  { key: 'chaas', name: { en: 'Chaas (Buttermilk)', hi: 'छाछ', gu: 'છાશ' }, diet: 'veg', group: 'beverages', aliases: ['chaas', 'chaach', 'buttermilk', 'butter milk', 'masala chaas', 'masala buttermilk', 'mattha', 'jeera chaas', 'spiced buttermilk'] },
  { key: 'fresh_lime_soda', name: { en: 'Fresh Lime Soda', hi: 'फ्रेश लाइम सोडा', gu: 'ફ્રેશ લાઈમ સોડા' }, diet: 'veg', group: 'beverages', aliases: ['lime soda', 'nimbu soda', 'lemon soda', 'fresh lemon soda', 'salted lime soda'] },
  { key: 'mango_shake', name: { en: 'Mango Shake', hi: 'मैंगो शेक', gu: 'મેંગો શેક' }, diet: 'veg', group: 'beverages', aliases: ['mango milkshake', 'mango milk shake', 'aam shake', 'fresh mango shake'] },
  { key: 'watermelon_juice', name: { en: 'Watermelon Juice', hi: 'तरबूज़ का जूस', gu: 'તરબૂચનો જ્યુસ' }, diet: 'veg', group: 'beverages', aliases: ['water melon juice', 'tarbuj juice', 'tarbooz juice', 'watermelon fresh juice', 'tarbooz ka juice', 'fresh watermelon juice', 'watermelon'] },
  { key: 'gulab_jamun', name: { en: 'Gulab Jamun', hi: 'गुलाब जामुन', gu: 'ગુલાબ જાંબુ' }, diet: 'veg', group: 'desserts', aliases: ['gulabjamun', 'gulab jaman', 'gulab jambu', 'gulab jamuns', 'hot gulab jamun'] },
  { key: 'rasmalai', name: { en: 'Rasmalai', hi: 'रसमलाई', gu: 'રસમલાઈ' }, diet: 'veg', group: 'desserts', aliases: ['ras malai', 'ras malayi', 'rasamalai', 'rasmalayi'] },
  { key: 'jalebi', name: { en: 'Jalebi', hi: 'जलेबी', gu: 'જલેબી' }, diet: 'veg', group: 'desserts', aliases: ['jilebi', 'jilapi', 'zalebi', 'hot jalebi', 'jalebis', 'desi ghee jalebi'] },
  { key: 'kheer', name: { en: 'Kheer', hi: 'खीर', gu: 'ખીર' }, diet: 'veg', group: 'desserts', aliases: ['khir', 'rice kheer', 'chawal ki kheer', 'rice pudding', 'payasam'] },
  { key: 'gajar_halwa', name: { en: 'Gajar Halwa', hi: 'गाजर का हलवा', gu: 'ગાજરનો હલવો' }, diet: 'veg', group: 'desserts', aliases: ['gajar ka halwa', 'gajar halva', 'gajar ka halva', 'carrot halwa', 'carrot halva', 'gajrela'] },
  { key: 'shrikhand', name: { en: 'Shrikhand', hi: 'श्रीखंड', gu: 'શ્રીખંડ' }, diet: 'veg', group: 'desserts', aliases: ['srikhand', 'shikhand', 'kesar shrikhand', 'shree khand'] },
  { key: 'kulfi', name: { en: 'Kulfi', hi: 'कुल्फी', gu: 'કુલ્ફી' }, diet: 'veg', group: 'desserts', aliases: ['malai kulfi', 'pista kulfi', 'kesar pista kulfi', 'kulfi ice cream', 'kulfi stick'] },
  { key: 'ice_cream_sundae', name: { en: 'Ice Cream Sundae', hi: 'आइसक्रीम संडे', gu: 'આઈસ્ક્રીમ સન્ડે' }, diet: 'veg', group: 'desserts', aliases: ['sundae', 'sunday', 'ice cream sunday', 'icecream sundae', 'chocolate sundae', 'hot fudge sundae'] },
  { key: 'chocolate_ice_cream', name: { en: 'Chocolate Ice Cream', hi: 'चॉकलेट आइसक्रीम', gu: 'ચોકલેટ આઈસ્ક્રીમ' }, diet: 'veg', group: 'desserts', aliases: ['choco ice cream', 'dark chocolate ice cream', 'choc ice cream', 'chocolate ice cream scoop'] },
];
