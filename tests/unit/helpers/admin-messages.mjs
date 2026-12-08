// A `t` for the back-office message files, so a unit test can say what a sentence reads like in each language (the real words, not a stub).
// Keys are the app's own: 'adminCatalog.offers.summaryBuyGetFree', 'adminOrders.activity.s.offerAdded'.
import { adminCatalogMessages } from '../../../src/i18n/messages/modules/adminCatalog.ts';
import { adminOrdersMessages } from '../../../src/i18n/messages/modules/adminOrders.ts';

const MODULES = { adminCatalog: adminCatalogMessages, adminOrders: adminOrdersMessages };

/** The message at `key` in `lang`, or undefined. */
export function messageOf(lang, key) {
  const [moduleName, ...path] = key.split('.');
  let node = MODULES[moduleName]?.[lang];
  for (const part of path) node = node?.[part];
  return typeof node === 'string' ? node : undefined;
}

/** `t(key, vars)` for one language; a missing key throws, so a test cannot pass on a typo. */
export function sayIn(lang) {
  return (key, vars = {}) => {
    const text = messageOf(lang, key);
    if (text === undefined) throw new Error(`no message ${key} in ${lang}`);
    return text.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? String(vars[name]) : `{${name}}`));
  };
}

/** Every placeholder name of a message, sorted. */
export const placeholdersOf = (text) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

/** Every message key of a module's language, as 'adminCatalog.offers.xxx' paths. */
export function keysOf(moduleName, lang) {
  const out = [];
  const walk = (node, path) => {
    for (const [name, value] of Object.entries(node)) {
      if (typeof value === 'string') out.push([...path, name].join('.'));
      else if (value && typeof value === 'object') walk(value, [...path, name]);
    }
  };
  walk(MODULES[moduleName][lang], [moduleName]);
  return out;
}
