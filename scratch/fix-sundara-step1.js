const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..', 'qa-review', 'sundara-kanda');
const files = fs.readdirSync(DIR).filter(f => /^sarga-\d{3}\.txt$/.test(f)).sort();

const TOKEN_RE = /(r\u0325\u0304|l\u0325\u0304|r\u0325|l\u0325|ai|au|kh|gh|ch|jh|ṭh|ḍh|th|dh|ph|bh|[āīūēōaiueo\u1e5b\u1e5d\u1e37\u1e39]|m\u0310|[kgṅcjñṭḍṇtdnpbmyrlvśṣsh]|[ṁḥ\u1e43']|\s+|\|\|?)/g;
const VOWELS = new Set(['a', 'ā', 'i', 'ī', 'u', 'ū', 'r\u0325', 'r\u0325\u0304', 'l\u0325', 'l\u0325\u0304', 'ē', 'ō', 'ai', 'au', 'e', 'o', '\u1e5b', '\u1e5d', '\u1e37', '\u1e39']);

function countSyllables(lineText) {
  const clean = lineText.replace(/\|\|?$/g, '').replace(/[\s']/g, '');
  const tokens = clean.match(TOKEN_RE) || [];
  return tokens.filter(t => VOWELS.has(t)).length;
}

function fixShlokaLine(line) {
  let out = line;
  // 1. Strip embedded trailing verse numbers: || 16 || -> ||
  out = out.replace(/\s*\|\|\s*\d+\s*\|\|\s*$/, ' ||');
  // 2. Remove stray ;
  out = out.replace(/;/g, '');
  // 3. Fix 4 stray punctuation items
  out = out
    .replace(/hariśrēṣṭha!\s*/g, 'hariśrēṣṭha ')
    .replace(/[()]/g, '')
    .replace(/,\s*$/, '');
  // 4. Re-apply strict ISO-15919 + curly avagraha + Parasavarṇa (covers blank-line-skipped verses & sarga-059 v.30)
  out = out
    .replace(/samāgaḷita/g, 'samāgalita')
    .replace(/e/g, 'ē')
    .replace(/o/g, 'ō')
    .replace(/\u1e5b/g, 'r\u0325')
    .replace(/\u1e5d/g, 'r\u0325\u0304')
    .replace(/\u1e43/g, '\u1e41')
    .replace(/\u2019/g, "'")
    .replace(/ṁ([kgṅ])/g, 'ṅ$1')
    .replace(/ṁ([cjñ])/g, 'ñ$1')
    .replace(/ṁ([ṭḍṇ])/g, 'ṇ$1')
    .replace(/ṁ([tdn])/g, 'n$1')
    .replace(/ṁ([pbm])/g, 'm$1');

  return out;
}

let filesModified = 0;
let shlokaLinesChanged = 0;

for (const f of files) {
  const fullPath = path.join(DIR, f);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(eol);

  // Use exact validate-shlokas.js state machine (do NOT reset curVerse on blank lines)
  let curVerseLines = null;
  const verses = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t) continue;
    if (t.startsWith('=== Sarga') || t.startsWith('### ') || t === '---' || t === 'Om' || t.startsWith('>')) {
      curVerseLines = null;
      continue;
    }
    if (/^(?:Patha-\d+|\d+)\.$/i.test(t)) {
      curVerseLines = [];
      verses.push(curVerseLines);
      continue;
    }
    if (curVerseLines) {
      curVerseLines.push(i);
    }
  }

  const newLines = [...lines];
  let changed = false;

  for (const vIdxList of verses) {
    for (const idx of vIdxList) {
      const fixed = fixShlokaLine(newLines[idx]);
      if (fixed !== newLines[idx]) {
        newLines[idx] = fixed;
        shlokaLinesChanged++;
        changed = true;
      }
    }

    const isFourLineClassical = vIdxList.length === 4 && !vIdxList.every(idx => {
      const c = countSyllables(newLines[idx]);
      return c >= 15 && c <= 17;
    });

    vIdxList.forEach((idx, pos) => {
      const isLast = pos === vIdxList.length - 1;
      const orig = newLines[idx];
      const trimmed = orig.trim();
      let updated = trimmed;

      if (isLast) {
        if (!trimmed.endsWith('||')) {
          updated = trimmed.replace(/\s*\|+$/, '').trimEnd() + ' ||';
        }
      } else if (isFourLineClassical && (pos === 0 || pos === 2)) {
        if (trimmed.endsWith('||')) {
          updated = trimmed.replace(/\s*\|\|+$/, '').trimEnd();
        }
      } else {
        if (!trimmed.endsWith('|') || trimmed.endsWith('||')) {
          updated = trimmed.replace(/\s*\|+$/, '').trimEnd() + ' |';
        }
      }

      if (updated !== orig) {
        newLines[idx] = updated;
        shlokaLinesChanged++;
        changed = true;
      }
    });
  }

  // Assert zero non-shloka lines modified
  const shlokaIdxSet = new Set(verses.flat());
  for (let i = 0; i < lines.length; i++) {
    if (!shlokaIdxSet.has(i) && lines[i] !== newLines[i]) {
      throw new Error(`Non-shloka line modified in ${f}:${i + 1}`);
    }
  }

  if (changed) {
    fs.writeFileSync(fullPath, newLines.join(eol), 'utf8');
    filesModified++;
  }
}

console.log('Sundara Kanda Step 1 fixes complete:', { filesModified, shlokaLinesChanged });
