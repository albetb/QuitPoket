// Localization: every text of the interface comes from locales/<lang>.js through t().
// Italian (locales/it.js) is the reference and the fallback for a key a translation lacks.
// The language: the one chosen in the settings, else the phone's if we have it, else English.
// Static HTML is marked up and filled by translate():
//   data-i18n="key"                 -> textContent
//   data-i18n-html="key"            -> innerHTML (texts with <b>, <br>)
//   data-i18n-attr="attr:key;..."   -> attributes (aria-label, title, placeholder, content...)
// Pure at import (no DOM), so modules tested in Node can use t().
import it from '../locales/it.js';

/** Available languages: code -> name in that language, in the order of the settings buttons.
 *  To add one see README, "Tradurre l'app". */
export const LANGS = { en: 'English', es: 'Español', it: 'Italiano' };
const SOURCE_LANG = 'it';   // the texts every translation starts from, bundled with the app
const FALLBACK_LANG = 'en'; // a phone in a language we do not have
export const LANG_KEY = 'qp-lang'; // localStorage: the language chosen in the settings

let dict = it;
let rules = new Intl.PluralRules(SOURCE_LANG);
/** Current language code, also used as the locale for numbers and dates. */
export let lang = SOURCE_LANG;

/** The saved choice, else the first phone language we have (exact, then without region), else English. */
function pick() {
  let saved = null;
  try { saved = localStorage.getItem(LANG_KEY); } catch (e) { /* unavailable */ }
  if (saved && LANGS[saved]) return saved;
  for (const l of navigator.languages || [navigator.language]) {
    if (!l) continue;
    if (LANGS[l]) return l;
    const base = l.split('-')[0];
    if (LANGS[base]) return base;
  }
  return FALLBACK_LANG;
}

/** Load the language and translate the page. Call once at boot, before anything is rendered. */
export async function setupI18n() {
  const l = pick();
  if (l !== SOURCE_LANG) {
    try { dict = (await import(`../locales/${l}.js`)).default; lang = l; }
    catch (e) { console.warn('i18n: lingua non caricata', l, e); }
  }
  rules = new Intl.PluralRules(lang);
  document.documentElement.lang = lang;
  translate(document);
}

/** Save the language chosen in the settings (applied on the next load). */
export function saveLang(l) {
  try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* ignore */ }
}

/**
 * Text for a key. vars fills {name} placeholders; a plural text ({one, other, ...}) picks its form from vars.n.
 * A key missing everywhere comes back as itself, so it shows up on screen instead of failing silently.
 */
export function t(key, vars = {}) {
  let s = dict[key] ?? it[key];
  if (s === undefined) { console.warn('i18n: testo mancante', key); return key; }
  if (typeof s === 'object') s = s[rules.select(vars.n ?? 0)] ?? s.other;
  return s.replace(/\{(\w+)\}/g, (m, name) => name in vars ? vars[name] : m);
}

/** Fill the marked static texts under root. */
export function translate(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':').map(s => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    }
  }
}

/** Date in the current language, e.g. fmtDate(d, { weekday: 'long', day: 'numeric' }). */
// One formatter per set of options: toLocaleDateString builds a new one on every call (the tracker formats
// dozens of dates on each redraw). Keyed by language too.
const dateFmts = new Map();
export function fmtDate(d, opts = {}) {
  const k = lang + JSON.stringify(opts);
  if (!dateFmts.has(k)) dateFmts.set(k, new Intl.DateTimeFormat(lang, opts));
  return dateFmts.get(k).format(d);
}
