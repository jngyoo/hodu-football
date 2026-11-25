// Lists Korean text in dist/ source so translators can see what still needs a
// locale entry. Template expressions are shown as ${…}.
// Usage: node scripts/i18n-extract.mjs [--json]
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const HANGUL = /[가-힣]/;

export function literals(src) {
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 1; if (i <= 0) break; continue; }
    if (c !== "'" && c !== '"' && c !== '`') continue;
    let j = i + 1, text = '', depth = 0;
    for (; j < src.length; j++) {
      const d = src[j];
      if (d === '\\') { text += src[j + 1] === 'n' ? '\n' : src[j + 1]; j++; continue; }
      if (c === '`' && d === '$' && src[j + 1] === '{') {
        // Skip a template expression, including nested braces and strings.
        depth = 1; j += 2;
        for (; j < src.length && depth; j++) { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; }
        j--; text += '${…}'; continue;
      }
      if (d === c) break;
      if (d === '\n' && c !== '`') break;
      text += d;
    }
    if (HANGUL.test(text)) out.push(text);
    i = j;
  }
  return out;
}

export function htmlText(src) {
  const out = [];
  const body = src.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  for (const m of body.matchAll(/>([^<]+)</g)) { const t = m[1].trim(); if (HANGUL.test(t)) out.push(t); }
  for (const m of body.matchAll(/\b(?:aria-label|title|alt|placeholder)="([^"]*)"/g)) if (HANGUL.test(m[1])) out.push(m[1]);
  return out;
}

export function extract() {
  const found = new Map();
  for (const f of readdirSync(DIST)) {
    if (!/\.(m?js|html)$/.test(f)) continue;
    const src = readFileSync(join(DIST, f), 'utf8');
    for (const t of f.endsWith('.html') ? htmlText(src) : literals(src)) {
      if (!found.has(t)) found.set(t, new Set());
      found.get(t).add(f);
    }
  }
  return found;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const found = extract();
  if (process.argv.includes('--json')) console.log(JSON.stringify([...found.keys()], null, 1));
  else for (const [t, files] of found) console.log(`${[...files].join(',')}\t${t}`);
  console.error(`${found.size} unique Korean strings`);
}
