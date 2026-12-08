const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..', 'qa-review', 'bala-kanda');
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
  // 1. Stray ; fixes (special sandhi first, then strip ;)
  out = out.replace(/dr̥ḍhatōraṇārgalā;mgr̥hairvicitrairupaśōbhitāṁ/g, 'dr̥ḍhatōraṇārgalāṁ gr̥hairvicitrairupaśōbhitāṁ');
  out = out.replace(/;/g, '');

  // 2. Stray - hyphens (specific compounds & trailing -)
  out = out
    .replace(/vikrama-saṁyutāḥ/g, 'vikramasaṁyutāḥ')
    .replace(/putra-pautraiḥ/g, 'putrapautraiḥ')
    .replace(/bhadra-mandra-mr̥gaiḥ/g, 'bhadramandramr̥gaiḥ')
    .replace(/bhadra-mandraiḥ bhadra-mr̥gaiḥ mr̥ga-mandraiḥ/g, 'bhadramandraiḥ bhadramr̥gaiḥ mr̥gamandraiḥ')
    .replace(/śamita-amitraḥ/g, 'śamitāmitraḥ')
    .replace(/hutāśanādityasamānatējasō-$/g, 'hutāśanādityasamānatējasō');

  // 3. Non-ISO-15919 specific fixes + ṃ -> ṁ
  out = out
    .replace(/vainatēyasamo/g, 'vainatēyasamō')
    .replace(/\u1e43/g, '\u1e41')
    .replace(/kuḷīrē'bhyuditē/g, "kulīrē'bhyuditē")
    .replace(/sumahānviveśa/g, 'sumahānvivēśa')
    .replace(/kārtikeyey/g, 'kārtikēyē');

  // 4. Word-internal Parasavarṇa
  out = out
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

  // Parse verse line indices using exact validate-shlokas.js state machine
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
    // First apply inline shloka fixes
    for (const idx of vIdxList) {
      const fixed = fixShlokaLine(newLines[idx]);
      if (fixed !== newLines[idx]) {
        newLines[idx] = fixed;
        shlokaLinesChanged++;
        changed = true;
      }
    }

    // Then normalize trailing dandas respecting isFourLineClassical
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

  if (changed) {
    fs.writeFileSync(fullPath, newLines.join(eol), 'utf8');
    filesModified++;
  }
}

console.log('Bala Kanda fixes complete:', { filesModified, shlokaLinesChanged });
