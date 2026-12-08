const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..', 'qa-review', 'sundara-kanda');
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.txt')).sort();

const counts = {
  filesTotal: files.length,
  filesModified: 0,
  linesTotal: 0,
  linesModified: 0,
  samagalita: 0,
  eToEbar: 0,
  oToObar: 0,
  rDot: 0,
  rLongDot: 0,
  mDot: 0,
  curlyApos: 0,
  paraVelar: 0,
  paraPalatal: 0,
  paraRetroflex: 0,
  paraDental: 0,
  paraLabial: 0,
  nonShlokaDiffs: 0,
};

function countReplace(str, re, repl, counterKey) {
  let n = 0;
  const out = str.replace(re, (...args) => {
    n++;
    return typeof repl === 'function' ? repl(...args) : repl.replace(/\$1/g, args[1] ?? '');
  });
  counts[counterKey] += n;
  return out;
}

function normalizeShlokaLine(line) {
  let out = line;
  // 1. Fix samāgaḷita -> samāgalita
  out = countReplace(out, /samāgaḷita/g, 'samāgalita', 'samagalita');
  // 2. IAST -> ISO-15919 vowels & anusvāra
  out = countReplace(out, /e/g, 'ē', 'eToEbar');
  out = countReplace(out, /o/g, 'ō', 'oToObar');
  out = countReplace(out, /\u1e5b/g, 'r\u0325', 'rDot');
  out = countReplace(out, /\u1e5d/g, 'r\u0325\u0304', 'rLongDot');
  out = countReplace(out, /\u1e43/g, '\u1e41', 'mDot');
  // 3. Curly avagraha -> ASCII avagraha
  out = countReplace(out, /\u2019/g, "'", 'curlyApos');
  // 4. Word-internal Parasavarṇa (after ṃ -> ṁ, strictly word-internal)
  out = countReplace(out, /ṁ([kgṅ])/g, 'ṅ$1', 'paraVelar');
  out = countReplace(out, /ṁ([cjñ])/g, 'ñ$1', 'paraPalatal');
  out = countReplace(out, /ṁ([ṭḍṇ])/g, 'ṇ$1', 'paraRetroflex');
  out = countReplace(out, /ṁ([tdn])/g, 'n$1', 'paraDental');
  out = countReplace(out, /ṁ([pbm])/g, 'm$1', 'paraLabial');
  return out;
}

for (const f of files) {
  const fullPath = path.join(DIR, f);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(eol);

  let inShloka = false;
  let fileChanged = false;
  const newLines = lines.map((line) => {
    const t = line.trim();
    if (/^(?:Patha-\d+|\d+)\.\s*$/i.test(t)) {
      inShloka = true;
      return line;
    }
    if (!t || t.startsWith('=== Sarga') || t.startsWith('### ') || t === '---' || t === 'Om' || t.startsWith('>')) {
      inShloka = false;
      return line;
    }
    if (!inShloka) {
      return line;
    }
    counts.linesTotal++;
    const updated = normalizeShlokaLine(line);
    if (updated !== line) {
      counts.linesModified++;
      fileChanged = true;
    }
    return updated;
  });

  // Safety assertion: zero non-shloka lines may differ
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith('=== Sarga') || t.startsWith('### ') || t === '---' || t === 'Om' || t.startsWith('>') || /^(?:Patha-\d+|\d+)\.\s*$/i.test(t)) {
      if (lines[i] !== newLines[i]) {
        counts.nonShlokaDiffs++;
        throw new Error(`Non-shloka line modified in ${f}:${i + 1}`);
      }
    }
  }

  if (fileChanged) {
    fs.writeFileSync(fullPath, newLines.join(eol), 'utf8');
    counts.filesModified++;
  }
}

const totalPara = counts.paraVelar + counts.paraPalatal + counts.paraRetroflex + counts.paraDental + counts.paraLabial;
console.log('Normalization complete:', { ...counts, totalPara });
