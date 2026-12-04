// Language codes as the translation engines want them. Nothing here limits which languages a restaurant may use: a code that is not in
// these tables is passed to the engine as it is, and the engine answers whether it can translate it. The tables only exist because
// Cloudflare's Indian-language model names its languages differently ("guj_Gujr") and because a result can be checked by its script.
//
// Plain relative `.ts` imports are used in this folder so the Node unit tests can load it without a build step.

/** "gu-IN" and "GU" both mean "gu": the engines work on the language, not the region. */
export function baseCode(locale: string): string {
  return locale.trim().toLowerCase().split('-')[0] ?? '';
}

/** @cf/ai4bharat/indictrans2-en-indic-1B `target_language` values (from Cloudflare's model page), by ISO code. English is the only source it takes. */
export const INDICTRANS2: Readonly<Record<string, string>> = {
  as: 'asm_Beng', bn: 'ben_Beng', brx: 'brx_Deva', doi: 'doi_Deva', gu: 'guj_Gujr', hi: 'hin_Deva', kn: 'kan_Knda', ks: 'kas_Arab', kok: 'gom_Deva',
  mai: 'mai_Deva', ml: 'mal_Mlym', mni: 'mni_Mtei', mr: 'mar_Deva', ne: 'npi_Deva', or: 'ory_Orya', pa: 'pan_Guru', sa: 'san_Deva', sat: 'sat_Olck',
  sd: 'snd_Arab', ta: 'tam_Taml', te: 'tel_Telu', ur: 'urd_Arab', bho: 'bho_Deva',
};

/** The languages of Meta's M2M100 (@cf/meta/m2m100-1.2b), which translates between any two of them. */
export const M2M100: ReadonlySet<string> = new Set(
  ('af am ar ast az ba be bg bn br bs ca ceb cs cy da de el en es et fa ff fi fr fy ga gd gl gu ha he hi hr ht hu hy id ig ilo is it ja jv ka kk km kn ko lb lg ln lo lt ' +
    'lv mg mk ml mn mr ms my ne nl no ns oc or pa pl ps pt ro ru sd si sk sl so sq sr ss su sv sw ta th tl tn tr uk ur uz vi wo xh yi yo zh zu').split(' '),
);

/** Azure's code for the few languages it spells differently. */
export function azureCode(locale: string): string {
  const lower = locale.trim().toLowerCase();
  if (lower === 'zh-tw' || lower === 'zh-hant') return 'zh-Hant';
  const base = baseCode(locale);
  const special: Record<string, string> = { zh: 'zh-Hans', no: 'nb', tl: 'fil', kok: 'gom' };
  return special[base] ?? base;
}

/** The writing system of a language, where it is not Latin: a translation into it must contain letters of that script. */
const SCRIPTS: Readonly<Record<string, RegExp>> = (() => {
  const make = (ranges: string) => new RegExp(`[${ranges}]`);
  const deva = make('\\u0900-\\u097F');
  const arabic = make('\\u0600-\\u06FF\\u0750-\\u077F');
  const table: Record<string, RegExp> = {
    hi: deva, mr: deva, ne: deva, sa: deva, mai: deva, doi: deva, kok: deva, bho: deva, brx: deva,
    gu: make('\\u0A80-\\u0AFF'), pa: make('\\u0A00-\\u0A7F'), bn: make('\\u0980-\\u09FF'), as: make('\\u0980-\\u09FF'), or: make('\\u0B00-\\u0B7F'),
    ta: make('\\u0B80-\\u0BFF'), te: make('\\u0C00-\\u0C7F'), kn: make('\\u0C80-\\u0CFF'), ml: make('\\u0D00-\\u0D7F'), si: make('\\u0D80-\\u0DFF'),
    ur: arabic, ar: arabic, fa: arabic, ps: arabic, sd: arabic, ks: arabic,
    ru: make('\\u0400-\\u04FF'), uk: make('\\u0400-\\u04FF'), bg: make('\\u0400-\\u04FF'), mk: make('\\u0400-\\u04FF'),
    el: make('\\u0370-\\u03FF'), he: make('\\u0590-\\u05FF'), yi: make('\\u0590-\\u05FF'), th: make('\\u0E00-\\u0E7F'), km: make('\\u1780-\\u17FF'),
    lo: make('\\u0E80-\\u0EFF'), my: make('\\u1000-\\u109F'), ka: make('\\u10A0-\\u10FF'), hy: make('\\u0530-\\u058F'),
    ja: make('\\u3040-\\u30FF\\u4E00-\\u9FFF'), zh: make('\\u4E00-\\u9FFF'), ko: make('\\uAC00-\\uD7AF\\u1100-\\u11FF'),
  };
  return table;
})();

/** The pattern that a translation into `locale` must match, or null when the language is Latin-script (nothing to check). */
export function scriptOf(locale: string): RegExp | null {
  return SCRIPTS[baseCode(locale)] ?? null;
}
