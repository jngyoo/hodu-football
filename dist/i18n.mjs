// Display-language layer. Korean remains the source text in game code; a locale
// translates text where it reaches the screen (DOM text, labels, canvas text).
// Order: exact entry → pattern → line split → sentence split → " · " split.
export const SOURCE_LANG = 'ko';
export const LANGUAGES = [{code: 'ko', label: '한국어'}, {code: 'en', label: 'English'}];
export const LANG_KEY = 'hodu-lang';
const HANGUL = /[가-힣]/;
const ATTRS = ['aria-label', 'title', 'alt', 'placeholder'];
const supported = code => LANGUAGES.some(l => l.code === code);

export function pickLanguage({search = '', stored = null, languages = []} = {}) {
  const asked = new URLSearchParams(search).get('lang');
  if (supported(asked)) return asked;
  if (supported(stored)) return stored;
  for (const l of languages) { const code = String(l).toLowerCase().split('-')[0]; if (supported(code)) return code; }
  return 'en';
}

const normalize = s => s.replace(/\s+/g, ' ').trim();

// Pure translation of one string with a locale {text, patterns, html}.
export function translate(text, locale, missing) {
  if (!locale || typeof text !== 'string' || !HANGUL.test(text)) return text;
  const cache = locale._cache ??= new Map();
  if (cache.has(text)) return cache.get(text);
  const lead = text.match(/^\s*/)[0], trail = text.slice(lead.length).match(/\s*$/)[0];
  const core = text.slice(lead.length, text.length - trail.length);
  const out = lead + translateCore(core, locale, missing) + trail;
  if (cache.size > 5000) cache.clear();
  cache.set(text, out);
  return out;
}

function translateCore(s, locale, missing) {
  const exact = locale.text[s] ?? locale.text[normalize(s)];
  if (exact !== undefined) return exact;
  const sub = t => translate(t, locale, missing);
  for (const [re, fn] of locale.patterns) {
    const m = s.match(re);
    if (m) return typeof fn === 'function' ? fn(m, sub) : fn;
  }
  if (s.includes('\n')) return s.split('\n').map(sub).join('\n');
  const sentences = s.split(/(?<=[.!?…”])\s+(?=\S)/);
  if (sentences.length > 1) return sentences.map(sub).join(' ');
  for (const sep of [' · ', ' — ', ' → ']) {
    if (s.includes(sep)) return s.split(sep).map(sub).join(sep);
  }
  missing?.add(s);
  return s;
}

// Runtime: chosen language, loaded locale and DOM localization.
const env = typeof document !== 'undefined' ? globalThis : null;
const readStored = () => { try { return env?.localStorage?.getItem(LANG_KEY); } catch { return null; } };
export const lang = env ? pickLanguage({search: location.search, stored: readStored(), languages: navigator.languages ?? [navigator.language]}) : SOURCE_LANG;
export const missing = new Set();
let locale = null;
if (env && lang !== SOURCE_LANG) {
  try { locale = (await import(`./locales/${lang}.mjs`)).default; } catch (err) { console.warn('Hodu: locale failed to load', err); }
}
if (env) try { localStorage.setItem(LANG_KEY, lang); } catch {}

export const tr = text => translate(text, locale, missing);

function localizeAttrs(el) {
  for (const a of ATTRS) { const v = el.getAttribute?.(a); if (v && HANGUL.test(v)) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } }
}
export function localize(node) {
  if (!locale || !node) return;
  if ((node.nodeType === 1 ? node : node.parentElement)?.closest?.('[data-i18n-skip]')) return;
  if (node.nodeType === 3) { const v = node.nodeValue; if (HANGUL.test(v)) { const t = tr(v); if (t !== v) node.nodeValue = t; } return; }
  if (node.nodeType !== 1 && node.nodeType !== 9 && node.nodeType !== 11) return;
  if (node.nodeType === 1) {
    if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
    localizeAttrs(node);
    const content = node.textContent;
    if (!HANGUL.test(content)) { node.querySelectorAll?.('[aria-label],[title],[alt],[placeholder]').forEach(localizeAttrs); return; }
    // Mixed markup such as "안녕, 난 <strong>호두</strong>야." is translated as a whole.
    const html = locale.html?.[normalize(content)];
    if (html !== undefined && node.children.length) { node.innerHTML = html; return; }
  }
  for (const child of [...node.childNodes]) localize(child);
}

function observe(doc) {
  new MutationObserver(records => {
    for (const r of records) {
      if (r.type === 'characterData') localize(r.target);
      else if (r.type === 'attributes') localizeAttrs(r.target);
      else localize(r.target);
    }
  }).observe(doc.documentElement, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS});
}

export function setLanguage(code) {
  if (!supported(code)) return;
  try { localStorage.setItem(LANG_KEY, code); } catch {}
  if (code === lang) return;
  // A hash-only change would not reload, so reload when only ?lang differs.
  const url = new URL(location.href); url.searchParams.delete('lang');
  if (url.href === location.href) location.reload(); else location.replace(url.href);
}

// A compact language menu; a <select> scales to more languages.
export function languagePicker(doc = document) {
  const select = doc.createElement('select');
  select.className = 'language-picker'; select.dataset.i18nSkip = ''; select.setAttribute('aria-label', 'Language / 언어');
  for (const l of LANGUAGES) { const o = doc.createElement('option'); o.value = l.code; o.lang = l.code; o.textContent = l.label; o.selected = l.code === lang; select.appendChild(o); }
  select.addEventListener('change', () => setLanguage(select.value));
  // Arrow keys move Hodu; keep them from also changing the menu by accident.
  select.addEventListener('keydown', e => e.stopPropagation());
  return select;
}

if (env) {
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  if (locale) { localize(document.documentElement); observe(document); }
  document.documentElement.classList.remove('i18n-pending');
  // Every page has the shared info dialog; offer the language choice there.
  // Always reachable, under the shared pause/info buttons (top right).
  const menu = languagePicker(); menu.id = 'language-menu'; document.body.appendChild(menu);
  const details = document.querySelector('#experience-details');
  if (details) { const close = details.querySelector('#experience-close'); details.insertBefore(languagePicker(), close ?? null); }
  // Audit aid: ?i18n=audit lists untranslated text in the console.
  // The list is kept in sessionStorage so it survives chapter navigation.
  if (new URLSearchParams(location.search).get('i18n') === 'audit' || sessionStorage.getItem('hodu-i18n-audit')) {
    sessionStorage.setItem('hodu-i18n-audit', '1');
    try { for (const s of JSON.parse(sessionStorage.getItem('hodu-i18n-missing') || '[]')) missing.add(s); } catch {}
    globalThis.hoduI18nMissing = missing;
    addEventListener('pagehide', () => { sessionStorage.setItem('hodu-i18n-missing', JSON.stringify([...missing])); console.table([...missing]); });
  }
}
