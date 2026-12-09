// The icon on a category's tab in the guest menu (docs/menu/guest-v2-spec.md). An owner picks one from this list in the category editor, or leaves it on "Automatic":
// then it is chosen from the category's name. PURE: only a type import, so the unit tests run it with node's type stripping. Every name here is a Material Symbols
// glyph that `npm run icons` puts in the icon font subset; the app never draws a name that is not in this list (a stored name it does not know is treated as none).
import type { LocalizedText } from '../../i18n/types';

/** The icons an owner can choose for a category, in the order the picker shows them. */
export const CATEGORY_ICONS = [
  'restaurant',
  'restaurant_menu',
  'ramen_dining',
  'lunch_dining',
  'dinner_dining',
  'brunch_dining',
  'breakfast_dining',
  'bakery_dining',
  'local_pizza',
  'kebab_dining',
  'set_meal',
  'rice_bowl',
  'soup_kitchen',
  'tapas',
  'fastfood',
  'egg_alt',
  'icecream',
  'cake',
  'cookie',
  'local_cafe',
  'emoji_food_beverage',
  'local_bar',
  'nutrition',
  'takeout_dining',
] as const;

export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** What a category with no icon and no recognisable name gets. */
export const DEFAULT_CATEGORY_ICON: CategoryIcon = 'restaurant';

export const isCategoryIcon = (value: unknown): value is CategoryIcon => typeof value === 'string' && (CATEGORY_ICONS as readonly string[]).includes(value);

/**
 * The glyph for a category: the one the owner chose, else one picked from its name (`iconFromName`), else the default. A stored name that is not on the list
 * counts as no choice, so an icon that a newer or older version of the app knew never draws a blank.
 */
export function categoryIconOf(category: { icon?: string | null; name?: LocalizedText }): CategoryIcon {
  if (isCategoryIcon(category.icon)) return category.icon;
  return category.name ? iconFromName(category.name) : DEFAULT_CATEGORY_ICON;
}

// ── The icon a name asks for ───────────────────────────────────────────────────────────────────────────────────────────────
// The name is read in every language it is written in at once ("Breads", "रोटी और नान" and "રોટી અને નાન" all say bakery). The first rule below that finds one of its words
// wins, so the more specific food comes before the more general one: "Chinese starters" is Chinese, "Tandoori roti" is bread, "Chicken biryani" is rice, "Paneer
// starters" are starters (paneer is the weakest word of all, at the end). A word matches a WHOLE word of the name, never a piece of one ("tea" is not in "steamed");
// a trailing * means "a word that begins like this" (for Hindi and Gujarati, which add endings: रोटी, रोटियाँ). English words also match their plural.

// Folds that owners mix up freely, so one spelling of a word matches them all: Latin accents, the nukta dot, chandrabindu or anusvara, long or short i and u, the two
// letters la; and for Latin text only ph to f, a doubled letter to one ("tikka" is "tika", "lassi" is "lasi") and a word-final y to i ("idly" is "idli").
// (The same folds as `normalizeName` in src/lib/food-library/match.ts, copied here so the guest menu does not load the dish catalogue.)
const INDIC_FOLD: Record<string, string> = {
  'ँ': 'ं', 'ઁ': 'ં', // chandrabindu -> anusvara
  'ई': 'इ', 'ऊ': 'उ', 'ी': 'ि', 'ू': 'ु', // Devanagari long i and u (letters and signs) -> short
  'ઈ': 'ઇ', 'ઊ': 'ઉ', 'ી': 'િ', 'ૂ': 'ુ', // Gujarati long i and u (letters and signs) -> short
  'ळ': 'ल', 'ળ': 'લ', // retroflex la -> la
};

/** The text as one run of folded words with a space before and after each, so a whole word is found by looking for " word ". */
function fold(text: string): string {
  let s = String(text ?? '').normalize('NFKD');
  s = s.replace(/[̀-ͯ]/g, '').replace(/[​-‍⁠﻿]/g, '').toLowerCase();
  s = s.replace(/[़઼]/g, '').replace(/['’`´]/g, '');
  s = s.replace(/[ँઁईऊीूઈઊીૂळળ]/g, (c) => INDIC_FOLD[c]);
  s = s.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ');
  s = s.replace(/ph/g, 'f').replace(/([a-z])\1+/g, '$1');
  const words = s.split(' ').filter(Boolean).map((word) => (/^[a-z]{2,}y$/.test(word) ? `${word.slice(0, -1)}i` : word));
  return ` ${words.join(' ')} `;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** English plural forms of a word or a phrase (its last word): "curry" is also "curries", "sandwich" also "sandwiches". */
const pluralsOf = (word: string): string[] => [word, `${word}s`, `${word}es`, ...(word.endsWith('y') ? [`${word.slice(0, -1)}ies`] : [])];

/** One rule's words (comma separated; a trailing * is "begins like this") as a pattern over folded text. */
function wordsPattern(list: string): RegExp {
  const alternatives = new Set<string>();
  for (const entry of list.split(',')) {
    const raw = entry.trim();
    if (!raw) continue;
    const stem = raw.endsWith('*');
    const word = stem ? raw.slice(0, -1) : raw;
    const variants = !stem && /^[a-z' ]+$/i.test(word) ? pluralsOf(word) : [word];
    for (const variant of variants) {
      const folded = fold(variant).trim();
      if (folded) alternatives.add(`${escapeRegExp(folded)}${stem ? '[^ ]*' : ''}`);
    }
  }
  return new RegExp(` (?:${[...alternatives].join('|')}) `, 'u');
}

type Rule = { icon: CategoryIcon; en: string; hi: string; gu: string };

/** In order of priority: the first rule with a word in the name wins. */
const RULES: readonly Rule[] = [
  { icon: 'soup_kitchen',
    en: 'soup, broth, shorba, rasam, bisque, chowder',
    hi: 'सूप, सूप्स, शोरबा, रसम',
    gu: 'સૂપ, સૂપ્સ, શોરબા, રસમ' },
  { icon: 'local_pizza',
    en: 'pizza, calzone',
    hi: 'पिज*, पीज*',
    gu: 'પિઝ*, પિત્ઝ*' },
  { icon: 'lunch_dining',
    en: 'burger, hamburger, cheeseburger, sandwich, panini, toastie, grilled sandwich',
    hi: 'बर्गर*, सैंडविच*, सैन्डविच*, सैण्डविच*, सेंडविच*, सेन्डविच*',
    gu: 'બર્ગર*, સેન્ડવિચ*, સેંડવિચ*, સેન્ડવીચ*' },
  { icon: 'ramen_dining',
    en: 'noodle, chinese, ramen, manchurian, hakka, schezwan, szechuan, szechwan, sichuan, chowmein, chow mein, chaumin, momo, dimsum, dim sum, dumpling, spring roll, wonton, thai, oriental, asian, pan asian, wok, pho, udon, maggi, pad thai',
    hi: 'नूडल*, चाइनी*, चायनी*, रेमन, मंचूरियन*, मन्चूरियन*, हक्का, शेजवान*, सेजवान*, चाउमीन*, चौमीन*, मोमो*, डिमसम, डिम सम, स्प्रिंग रोल, थाई, ओरिएंटल, एशियन, एशियाई, मैगी',
    gu: 'નૂડલ*, ચાઇની*, ચાયની*, મંચુરિયન*, મંચુરીયન*, મન્ચુરિયન*, હક્કા, શેઝવાન*, ચાઉમીન*, મોમો*, ડિમસમ, સ્પ્રિંગ રોલ, થાઇ, ઓરિએન્ટલ, એશિયન, મેગી' },
  { icon: 'fastfood',
    en: 'fast food, junk food, street food, fries, french fries, nugget, wrap, roll, kathi roll, frankie, shawarma, hot dog, pav bhaji, vada pav, dabeli, taco, burrito, quesadilla, nachos',
    hi: 'फास्ट फूड, फास्टफूड, जंक फूड, स्ट्रीट फूड, फ्राइज, फ्राईज, रोल, रोल्स, रैप, फ्रैंकी, शावरमा, शवरमा, हॉट डॉग, पाव भाजी, पावभाजी, वड़ा पाव, दाबेली, टैको, नगेट*',
    gu: 'ફાસ્ટ ફૂડ, ફાસ્ટફૂડ, જંક ફૂડ, સ્ટ્રીટ ફૂડ, ફ્રાઇઝ, ફ્રાઇસ, રોલ, રોલ્સ, રેપ, ફ્રેન્કી, શવર્મા, શાવરમા, હોટ ડોગ, પાવ ભાજી, પાવભાજી, વડાપાવ, વડા પાવ, દાબેલી, ટેકો' },
  { icon: 'bakery_dining',
    en: 'bread, roti, naan, nan, kulcha, paratha, parantha, parotta, parota, bhakri, bhakhri, bhakari, rotli, rotlo, thepla, chapati, chapatti, phulka, bakery, bun, croissant, baguette, focaccia, rumali, laccha',
    hi: 'ब्रेड, ब्रेड्स, रोट*, नान, नान्स, कुलच*, कुल्च*, पराठ*, परांठ*, भाखरी*, थेपल*, ठेपल*, चपाति*, फुलक*, बेकरी, बन, रुमाली',
    gu: 'બ્રેડ, બ્રેડ્સ, રોટ*, નાન, કુલચા*, કુલ્ચા*, પરોઠ*, પરાઠ*, ભાખર*, થેપલ*, ચપાતી*, ફુલકા*, બેકરી, બન' },
  { icon: 'rice_bowl',
    en: 'rice, biryani, biriyani, briyani, pulao, pulav, pilaf, pilau, khichdi, khichadi, khichri, bhat, bhaat, risotto, bowl, idli, dosa, dosai, dhosa, uttapam, uttapa, uthappam, oothappam, vada, medu vada, sambar, sambhar, appam, south indian, udupi',
    hi: 'चावल, राइस, बिरि*, बिरय*, बिर्य*, ब्रियानी, पुला*, पिलाफ, खिचड*, भात, इडल*, डोस*, उत्तप*, उथप्प*, वड़ा, वडे, सांभर*, सम्भार*, अप्पम, साउथ इंडियन, साउथ इन्डियन, साउथइंडियन, दक्षिण भारत*, उडुपी, बाउल',
    gu: 'ભાત, ચોખા, રાઇસ, બિરયાની*, બિરિયાની*, બિર્યાની*, બિરયાણી*, પુલાવ, પુલાઉ, ખીચડી*, ઇડલી*, ઢોસા*, ઉત્તપમ*, ઉતપમ*, ઉત્તપ્પમ*, વડા, વડાં, સંભાર*, સાંભર*, અપ્પમ, સાઉથ ઇન્ડિયન*, સાઉથ ઇંડિયન*, દક્ષિણ ભારત*, ઉડુપી, બાઉલ' },
  { icon: 'takeout_dining',
    en: 'combo, meal deal, value meal, meal box, lunch box, lunchbox, takeaway, take away, takeout, take out, parcel, family pack, party pack, bucket, deal',
    hi: 'कॉम्बो*, कोम्बो*, कम्बो*, कॉंबो*, डील, डील्स, टेकअवे, टेक अवे, पार्सल, फैमिली पैक, मील बॉक्स, लंच बॉक्स',
    gu: 'કૉમ્બો*, કોમ્બો*, કમ્બો*, ડીલ, ડીલ્સ, ટેકઅવે, પાર્સલ, ફેમિલી પેક, મીલ બોક્સ, લંચ બોક્સ' },
  { icon: 'restaurant_menu',
    en: 'thali, meal, full meal, lunch, dinner',
    hi: 'थालि*, थाल, भोजन, खाना, लंच, डिनर, मील',
    gu: 'થાળિ*, થાળી*, ભોજન*, જમણ, લંચ, ડિનર, મીલ' },
  { icon: 'breakfast_dining',
    en: 'breakfast, nashta, nasta, naashta, morning, toast, poha, upma, pancake, waffle, cereal, oats, porridge, granola, bun maska',
    hi: 'नाश्त*, ब्रेकफास्ट, सुबह, टोस्ट, पोहा, उपमा, पैनकेक, वैफल, ओट्स',
    gu: 'બ્રેકફાસ્ટ, સવાર*, ટોસ્ટ, પૌંઆ, પૌઆ, પોહા, ઉપમા, પૅનકેક, વેફલ, ઓટ્સ' },
  { icon: 'set_meal',
    en: 'seafood, sea food, fish, prawn, shrimp, crab, lobster, squid, calamari, sushi, sashimi, japanese, pomfret, surmai, bombil, tuna, salmon, oyster, mussel',
    hi: 'सीफूड, सी फूड, मछली*, मच्छी*, झींगा*, केकड़ा*, सुशी, जापानी, फिश, प्रॉन*, प्रोन*',
    gu: 'સીફૂડ, સી ફૂડ, માછલી*, મચ્છી*, ઝીંગા*, કરચલા*, સુશી, જાપાનીઝ*, જાપાની*, ફિશ, પ્રોન*' },
  { icon: 'kebab_dining',
    en: 'kebab, kabab, kabob, kebap, seekh, tikka, tandoor, tandoori, tanduri, grill, grilled, bbq, barbecue, barbeque, skewer, sizzler, non veg, nonveg, non vegetarian, nonvegetarian, chicken, mutton, lamb, meat, keema, gosht, goat, beef, pork, bacon, sausage, turkey, duck',
    hi: 'कबाब*, कवाब*, सीख, टिक्का*, टिक्के, तंदूर*, ग्रिल*, ग्रील*, बारबेक्यू, बीबीक्यू, स्किवर, सिजलर*, नॉन वेज, नॉनवेज, नानवेज, नोन वेज, नोनवेज, नॉन वेजिटेरियन, मांस*, चिकन, मटन, लैम्ब, कीमा, गोश्त, मुर्ग*, बकरा',
    gu: 'કબાબ*, સીખ, ટિક્કા*, તંદૂર*, ગ્રિલ*, ગ્રીલ*, બાર્બેક્યુ, બીબીક્યુ, સિઝલર*, નોન વેજ, નોનવેજ, નોન વેજીટેરિયન, માંસ*, ચિકન, મટન, લેમ્બ, કીમા, ગોશ્ત, મુર્ગ*, બકરા' },
  { icon: 'egg_alt',
    en: 'egg, anda, ande, omelette, omelet',
    hi: 'अंडा, अंडे, अंडों, अण्डा, अण्डे, ऑमलेट, ओमलेट, ऑम्लेट, आमलेट, एग, एग्स',
    gu: 'ઈંડા, ઈંડું, ઈંડાં, ઈંડાની, ઈંડાના, ઈંડાનો, ઓમલેટ, ઓમેલેટ, એગ, એગ્સ' },
  { icon: 'local_cafe',
    en: 'coffee, cafe, cappuccino, espresso, latte, mocha, frappe, americano, macchiato, hot beverage, hot drink',
    hi: 'कॉफी*, कोफी*, कैफे*, कैपुचीनो, कैपचीनो, एस्प्रेसो, लाटे, मोचा, फ्रैप, हॉट बेवरेज*, हॉट ड्रिंक*, गर्म पेय, गरम पेय',
    gu: 'કોફી*, કૉફી*, કેફે*, કેપુચીનો, કેપચીનો, એસ્પ્રેસો, લાટે, મોકા, ફ્રેપ, હોટ બેવરેજ*, હોટ ડ્રિંક*, ગરમ પીણ*' },
  { icon: 'emoji_food_beverage',
    en: 'tea, chai, chay, kadha, kahwa, green tea, herbal tea',
    hi: 'चाय, चाए, टी, कहवा, काढ़ा',
    gu: 'ચા, ચાય, ચાઈ, ચાહ, ટી' },
  { icon: 'icecream',
    en: 'ice cream, icecream, kulfi, gelato, sundae, softy, soft serve, falooda, faluda, frozen, popsicle, ice candy, ice gola, gola, mastani',
    hi: 'आइसक्रीम*, आइसक्रिम*, आइस क्रीम*, कुल्फी*, जेलेटो, संडे, सॉफ्टी, सोफ्टी, फालूदा, फलूदा, मस्तानी',
    gu: 'આઇસક્રીમ*, આઇસ્ક્રીમ*, આઇસક્રિમ*, આઇસ્ક્રિમ*, આઇસ ક્રીમ*, કુલ્ફી*, જેલાટો, સન્ડે, સોફ્ટી, ફાલુદા, ફાલૂદા, મસ્તાની' },
  { icon: 'cake',
    en: 'cake, pastry, brownie, cupcake, muffin, cheesecake, donut, doughnut, tart, pie',
    hi: 'केक, केक्स, पेस्ट्री*, ब्राउनी*, कपकेक*, मफिन*, डोनट*, चीज़केक*, टार्ट',
    gu: 'કેક, કેક્સ, પેસ્ટ્રી*, બ્રાઉની*, કપકેક*, મફિન*, ડોનટ*' },
  { icon: 'cookie',
    en: 'cookie, biscuit, cracker, wafer',
    hi: 'कुकी*, कुकीज*, बिस्कुट*, बिस्किट*, क्रैकर*, वेफर*',
    gu: 'કૂકી*, કુકી*, બિસ્કિટ*, બિસ્કુટ*, ક્રેકર*, વેફર*' },
  { icon: 'local_bar',
    en: 'drink, beverage, juice, lassi, chaas, chhas, chaach, chas, buttermilk, shake, milkshake, smoothie, soda, mocktail, cocktail, lemonade, nimbu pani, sharbat, sherbet, sherbat, thandai, cold drink, soft drink, mojito, cooler, refresher, water, mineral water, beer, wine, whisky, liquor, spirits, aerated, cola, sugarcane, jaljeera, jal jeera, aam panna, coconut water, nariyal pani, sol kadhi, shikanji',
    hi: 'पेय*, ड्रिंक*, बेवरेज*, जूस*, लस्सी*, छाछ, मट्ठा, शेक, शेक्स, मिल्कशेक*, स्मूदी*, सोडा, मॉकटेल*, कॉकटेल*, शरबत*, शर्बत*, ठंडाई, कोल्ड ड्रिंक*, नींबू पानी, लेमोनेड, जलजीरा, आम पन्ना, आम का रस, गन्ने का रस, फलों का रस, मोजीतो, कूलर, बियर, वाइन, व्हिस्की, शिकंजी, नारियल पानी',
    gu: 'પીણ*, ડ્રિંક*, બેવરેજ*, જ્યુસ*, જ્યૂસ*, લસ્સી*, છાશ, છાસ, શેક, શેક્સ, મિલ્કશેક*, સ્મૂધી*, સોડા, મોકટેલ*, કોકટેલ*, શરબત*, ઠંડાઈ, કોલ્ડ ડ્રિંક*, લીંબુ પાણી, લેમોનેડ, જલજીરા, આમ પન્ના, શેરડી*, કેરીનો રસ, ફળોનો રસ, બિયર, વાઇન, શિકંજી, નારિયેળ પાણી, સોલ કઢી, કોકમ' },
  { icon: 'icecream',
    en: 'dessert, sweet, mithai, meetha, mitha, halwa, halva, kheer, jalebi, gulab jamun, rasgulla, rasmalai, pudding, custard, shrikhand, ladoo, laddu, barfi, burfi, peda',
    hi: 'डेजर्ट*, डेसर्ट*, डिजर्ट*, मिठाई*, मीठा, मीठे, मीठी, स्वीट*, हलवा, खीर, जलेबी, गुलाब जामुन, रसगुल्ला, रस गुल्ला, रसमलाई, रस मलाई, पुडिंग, श्रीखंड, लड्डू, बर्फी, पेड़ा, मिष्ठान*',
    gu: 'ડેઝર્ટ*, ડિઝર્ટ*, મીઠાઈ*, મિઠાઈ*, સ્વીટ*, હલવો, ખીર, જલેબી, ગુલાબ જાંબુ, રસગુલ્લા, રસ ગુલ્લા, રસમલાઈ, રસ મલાઈ, પુડિંગ, શ્રીખંડ, લાડુ, બરફી, પેંડા, મિષ્ટાન*' },
  { icon: 'nutrition',
    en: 'salad, fruit, healthy, health, diet, sprout, vegan, organic, detox, fitness, protein, raita',
    hi: 'सलाद*, फल, फलों, फ्रूट*, हेल्दी, स्वास्थ्य*, डाइट, अंकुरित, वीगन, ऑर्गेनिक, डिटॉक्स, रायता*, रायते',
    gu: 'સલાડ*, ફળ, ફળો, ફ્રૂટ*, ફ્રુટ*, હેલ્ધી, આરોગ્ય*, ડાયટ, અંકુરિત, વીગન, ઓર્ગેનિક, ડિટોક્સ, રાયતું, રાયતા' },
  { icon: 'tapas',
    en: 'starter, appetizer, appetiser, tapas, small plate, bite, finger food, nibble, munchie, snack, chaat, chat, farsan, namkeen, pakoda, pakora, pakode, bhajiya, bhajia, bhajji, samosa, kachori, bhel, pani puri, golgappa, golgappe, puchka, sev puri, dahi puri, tikki, khaman, dhokla, fafda, gathiya, ganthia, khakhra, handvo, muthia, patra, nasto',
    hi: 'स्टार्टर*, एपेटाइज*, अपेटाइज*, स्नैक*, चाट, चाट्स, फरसाण, फरसान, नमकीन, पकोड*, पकौड*, भजिया, भजिए, समोसा, समोसे, कचौरी, भेल, पानी पूरी, गोलगप्पा, गोलगप्पे, पुचका, सेव पूरी, दही पूरी, टपास, बाइट्स, बाइट, फिंगर फूड, ढोकला, खमण, खाखरा, टिक्की, कटलेट',
    gu: 'સ્ટાર્ટર*, એપેટાઇઝર*, સ્નેક*, ચાટ, ચાટ્સ, ફરસાણ, નમકીન, પકોડા, પકોડી, ભજીયા, ભજિયા, ભજીયાં, સમોસા, કચોરી, ભેળ, પાણીપુરી, પાણી પૂરી, ગોલગપ્પા, સેવ પુરી, દહીં પુરી, બાઇટ્સ, ફિંગર ફૂડ, ઢોકળા*, ખમણ*, ફાફડા*, ગાંઠિયા*, ખાખરા*, હાંડવો*, મુઠિયા*, પાત્રા, ટિક્કી, કટલેટ, નાસ્તો, નાસ્તા*' },
  { icon: 'dinner_dining',
    en: 'main course, maincourse, main, entree, curry, gravy, sabzi, sabji, subzi, sabzee, shaak, shak, vegetable, veggie, dal, daal, dhal, dall, paneer, panir, kofta, tadka, pasta, spaghetti, lasagna, macaroni, penne, continental, italian, north indian, punjabi, gujarati, rajasthani, kathiyawadi, kathiawadi, maharashtrian, bengali, mughlai, awadhi, hyderabadi, indian, desi, veg, vegetarian, pure veg, dish',
    hi: 'मुख्य व्यंजन, मुख्य भोजन, मेन कोर्स, मेनकोर्स, मेन, सब्ज*, शाक*, दाल*, पनीर*, कोफ्ता*, करी, ग्रेवी, तडका, तड़का, पास्ता, स्पैघेटी, कॉन्टिनेंटल, कॉन्टिनेन्टल, कांटिनेंटल, इटैलियन, इतालवी, नॉर्थ इंडियन, उत्तर भारतीय, पंजाबी, गुजराती, राजस्थानी, मुगलई, भारतीय, देसी, वेज, वेजिटेरियन, व्यंजन*, डिश*',
    gu: 'મુખ્ય વાનગી*, મુખ્ય ભોજન, મેઇન કોર્સ, મેન કોર્સ, મેઇન, મેન, શાક*, સબ્જી, સબજી, દાળ*, પનીર*, કોફતા*, કરી, ગ્રેવી, તડકા, પાસ્તા, સ્પાઘેટી, કોન્ટિનેન્ટલ, ઇટાલિયન, નોર્થ ઇન્ડિયન, ઇન્ડિયન, પંજાબી, ગુજરાતી, રાજસ્થાની, કાઠિયાવાડી, મુઘલાઈ, ભારતીય, દેશી, વેજ, વેજીટેરિયન, વાનગી*' },
  { icon: 'brunch_dining',
    en: 'brunch, platter, special, speciality, specialty, signature, chef, house special, recommended, premium, buffet, festive, festival',
    hi: 'ब्रंच*, प्लैटर*, प्लेटर*, स्पेशल*, स्पेशलिटी*, सिग्नेचर*, शेफ*, बुफे*, बफे*, रिकमेंडेड, प्रीमियम*, विशेष*, खास, फेस्टिव*, त्योहार*',
    gu: 'બ્રંચ*, પ્લેટર*, સ્પેશિયલ*, સ્પેશ્યલ*, સ્પેશલ*, સિગ્નેચર*, શેફ*, બુફે*, પ્રીમિયમ*, વિશેષ*, ખાસ, તહેવાર*' },
];

const COMPILED = RULES.map((rule) => ({ icon: rule.icon, pattern: wordsPattern([rule.en, rule.hi, rule.gu].join(',')) }));

/** A category's icon chosen from its name alone (every language it is written in), or the default when no word of any rule is in it. */
export function iconFromName(name: LocalizedText | null | undefined): CategoryIcon {
  const text = fold(Object.values(name ?? {}).filter((value): value is string => typeof value === 'string').join(' '));
  if (text.trim() === '') return DEFAULT_CATEGORY_ICON;
  return COMPILED.find((rule) => rule.pattern.test(text))?.icon ?? DEFAULT_CATEGORY_ICON;
}
