const fs = require('fs');
const path = require('path');
const Sanscript = require('@indic-transliteration/sanscript');

const ROOT = path.resolve(__dirname, '..');
const TEL_DIR = path.join(ROOT, 'scratch', 'telugu-proofread');
const STORY_DIR = path.join(ROOT, 'scratch', 'story-meanings');
fs.mkdirSync(TEL_DIR, { recursive: true });
fs.mkdirSync(STORY_DIR, { recursive: true });

function escHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseFlags(kanda) {
  const reportPath = path.join(ROOT, 'qa-review', kanda, 'validation-report.md');
  const lines = fs.readFileSync(reportPath, 'utf8').split(/\r?\n/);
  const flags = new Map(); // key: `${sarga}:${verse}` -> Set of short reasons

  const addFlag = (sarga, verse, reason) => {
    const key = `${sarga}:${verse}`;
    if (!flags.has(key)) flags.set(key, []);
    const arr = flags.get(key);
    if (!arr.includes(reason)) arr.push(reason);
  };

  let section = '';
  for (const line of lines) {
    if (line.startsWith('## ❌ Errors')) { section = 'ERROR'; continue; }
    if (line.startsWith('## ⚠️ Warnings')) { section = 'WARN'; continue; }
    if (line.startsWith('## ℹ️')) { section = 'INFO'; continue; }
    if (!line.startsWith('- ')) continue;

    const m = line.match(/^\-\s+\*\*Sarga\s+(\d+),\s+Verse\s+([^\s(]+)\s+\(line\s+\d+\)\s+\[Step\s+(\d+)\]:\*\*\s*(.+)$/);
    if (!m) continue;
    const sarga = Number(m[1]);
    const verse = m[2];
    const step = Number(m[3]);
    const msg = m[4];

    if (step === 1 && (section === 'ERROR' || section === 'WARN')) {
      if (msg.includes('Verse numbering gap/jump')) {
        addFlag(sarga, verse, `Numbering gap (${msg.replace('Verse numbering gap/jump: ', '')})`);
      } else if (msg.includes('ends with "ṁ"')) {
        addFlag(sarga, verse, 'Line ends with ṁ before danda');
      } else {
        addFlag(sarga, verse, msg);
      }
    } else if (step === 2 && section === 'WARN') {
      const sm = msg.match(/Syllable count is (\d+)/);
      addFlag(sarga, verse, sm ? `Metre/syllable count ${sm[1]}` : msg);
    } else if (step === 3 && msg.includes('Letter/word difference vs vulgate')) {
      const pm = msg.match(/\((\d+)% match\)/);
      if (pm && Number(pm[1]) < 95) {
        addFlag(sarga, verse, `Vulgate diff (${pm[1]}%)`);
      }
    }
  }

  if (kanda === 'bala-kanda') {
    addFlag(77, '4', 'Doubt: verify "santatiśca svamahārāja" vs "sāntvayasva mahārāja"');
    addFlag(77, '14', 'Doubt: verify whether 14cd is duplicated in 15cd');
    addFlag(77, '15', 'Doubt: verify whether 14cd is duplicated in 15cd');
  }

  return flags;
}

function parseSargaFile(kanda, sargaNum) {
  const nn = String(sargaNum).padStart(3, '0');
  const filePath = path.join(ROOT, 'qa-review', kanda, `sarga-${nn}.txt`);
  const lines = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n').split('\n');

  let title = '';
  if (lines[1]) {
    const t2 = lines[1].trim();
    if (t2 && !t2.startsWith('---') && !t2.startsWith('===') && t2 !== 'Om' && !/^(?:Patha-\d+|\d+)\.$/.test(t2)) {
      title = t2;
    }
  }

  const verses = [];
  const meanings = [];
  let curVerse = null;
  let curMeaning = null;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      if (curMeaning) curMeaning = null;
      continue;
    }
    if (trimmed.startsWith('=== Sarga') || trimmed.startsWith('### ') || trimmed === '---' || trimmed === 'Om') {
      curVerse = null;
      curMeaning = null;
      continue;
    }
    if (trimmed.startsWith('>')) {
      curVerse = null;
      const hm = trimmed.match(/^>\s*\*\*Meaning\s+([^*]+?):\*\*\s*(.*)$/);
      if (hm) {
        curMeaning = { label: hm[1].trim(), text: hm[2].trim() };
        meanings.push(curMeaning);
      } else if (curMeaning) {
        const body = trimmed.replace(/^>\s?/, '').trim();
        if (body) curMeaning.text += (curMeaning.text ? ' ' : '') + body;
      }
      continue;
    }
    const vm = trimmed.match(/^((?:Patha-\d+)|\d+)\.$/i);
    if (vm) {
      curMeaning = null;
      curVerse = { label: vm[1], isoLines: [], telLines: [] };
      verses.push(curVerse);
      continue;
    }
    if (curVerse) {
      curVerse.isoLines.push(trimmed);
      curVerse.telLines.push(Sanscript.t(trimmed, 'iso', 'telugu'));
    }
  }

  return { sargaNum, title, verses, meanings };
}

const TELUGU_CHUNKS = [
  { kanda: 'bala-kanda', start: 1, end: 25, title: 'Bala Kanda - Telugu Shlokas (Sargas 01-25)' },
  { kanda: 'bala-kanda', start: 26, end: 50, title: 'Bala Kanda - Telugu Shlokas (Sargas 26-50)' },
  { kanda: 'bala-kanda', start: 51, end: 77, title: 'Bala Kanda - Telugu Shlokas (Sargas 51-77)' },
  { kanda: 'sundara-kanda', start: 1, end: 22, title: 'Sundara Kanda - Telugu Shlokas (Sargas 01-22)' },
  { kanda: 'sundara-kanda', start: 23, end: 45, title: 'Sundara Kanda - Telugu Shlokas (Sargas 23-45)' },
  { kanda: 'sundara-kanda', start: 46, end: 68, title: 'Sundara Kanda - Telugu Shlokas (Sargas 46-68)' },
];

const balaFlags = parseFlags('bala-kanda');
const sundaraFlags = parseFlags('sundara-kanda');
const parsedCache = {
  'bala-kanda': Array.from({ length: 77 }, (_, i) => parseSargaFile('bala-kanda', i + 1)),
  'sundara-kanda': Array.from({ length: 68 }, (_, i) => parseSargaFile('sundara-kanda', i + 1)),
};

// ─── Generate 6 Telugu Proofread Chunks (Ślokas ONLY) ────────────────────────
const teluguSummary = [];

for (const chunk of TELUGU_CHUNKS) {
  const flagMap = chunk.kanda === 'bala-kanda' ? balaFlags : sundaraFlags;
  const sargas = parsedCache[chunk.kanda].slice(chunk.start - 1, chunk.end);

  const baselineOut = [];
  const htmlOut = [
    '<!DOCTYPE html>',
    '<html><head><meta charset="utf-8">',
    `<title>${escHtml(chunk.title)}</title>`,
    '<style>',
    "body { font-family: 'Noto Sans Telugu', sans-serif; color: #111111; line-height: 1.5; }",
    'h1 { font-family: sans-serif; font-size: 18pt; margin-bottom: 4pt; }',
    'h2 { font-family: sans-serif; font-size: 13.5pt; margin-top: 16pt; margin-bottom: 6pt; color: #222222; }',
    '.guide { font-family: sans-serif; font-size: 10pt; color: #444444; margin-bottom: 12pt; }',
    '.verse { font-size: 13pt; margin-top: 6pt; margin-bottom: 8pt; }',
    '.flag { font-family: sans-serif; background-color: #fff3cd; font-size: 9.5pt; padding: 1pt 4pt; }',
    '</style></head><body>',
    `<h1>${escHtml(chunk.title)}</h1>`,
    '<p class="guide"><b>Proofreading Guide:</b> Edit Telugu śloka text directly (or in Suggesting mode) against the physical Gita Press Telugu book. Keep verse numbers (e.g., <code>12.</code>) intact for automated diff-back. Verses marked with ⚠️ have metre, Vulgate, pāṭha, or doubt notes to double-check.</p>',
  ];

  let verseCount = 0;
  let flaggedCount = 0;

  for (const sg of sargas) {
    const heading = sg.title ? `Sarga ${sg.sargaNum} — ${sg.title}` : `Sarga ${sg.sargaNum}`;
    baselineOut.push(`=== Sarga ${sg.sargaNum} ===`);
    htmlOut.push(`<h2>${escHtml(heading)}</h2>`);

    for (const v of sg.verses) {
      verseCount++;
      baselineOut.push(`${v.label}.`);
      for (const tl of v.telLines) baselineOut.push(tl);
      baselineOut.push('');

      const reasons = [...(flagMap.get(`${sg.sargaNum}:${v.label}`) || [])];
      if (/^Patha-/i.test(v.label) && !reasons.some(r => r.includes('Patha'))) {
        reasons.unshift('Patha variant — verify in Gita Press book');
      }
      if (reasons.length > 0) flaggedCount++;

      const flagHtml = reasons.length > 0
        ? ` <span class="flag">⚠️ ${escHtml(reasons.join(' | '))}</span>`
        : '';
      const linesHtml = v.telLines.map(tl => escHtml(tl)).join('<br>\n');
      htmlOut.push(`<p class="verse"><b>${escHtml(v.label)}.</b>${flagHtml}<br>\n${linesHtml}</p>`);
    }
  }

  htmlOut.push('</body></html>');

  const basePath = path.join(TEL_DIR, `${chunk.title}.baseline.txt`);
  const htmlPath = path.join(TEL_DIR, `${chunk.title}.html`);
  const baseText = baselineOut.join('\n');
  const htmlText = htmlOut.join('\n');

  // Assert zero English Meaning markers in Telugu outputs
  if (baseText.includes('**Meaning') || htmlText.includes('Meaning ')) {
    throw new Error(`Unexpected meaning marker in Telugu chunk ${chunk.title}`);
  }

  fs.writeFileSync(basePath, baseText, 'utf8');
  fs.writeFileSync(htmlPath, htmlText, 'utf8');

  teluguSummary.push({
    title: chunk.title,
    sargas: sargas.length,
    verses: verseCount,
    flagged: flaggedCount,
    htmlBytes: Buffer.byteLength(htmlText, 'utf8'),
    basePath,
    htmlPath,
  });
}

// ─── Generate 2 English Story Docs (Meanings ONLY) ───────────────────────────
const STORY_SPECS = [
  {
    kanda: 'bala-kanda',
    display: 'Bāla Kāṇḍa',
    title: 'Bala Kanda - Complete Story (Meanings Only)',
    mdName: 'bala-kanda-story-meanings.md',
  },
  {
    kanda: 'sundara-kanda',
    display: 'Sundara Kāṇḍa',
    title: 'Sundara Kanda - Complete Story (Meanings Only)',
    mdName: 'sundara-kanda-story-meanings.md',
  },
];

function groupMeaningsIntoParagraphs(meanings) {
  const paras = [];
  let cur = [];
  let curChars = 0;

  for (const m of meanings) {
    const txt = m.text.replace(/\s+/g, ' ').trim();
    const startsQuote = /^["'“‘]/.test(txt);
    const prevEndedQuote = cur.length > 0 && /["'”’][.!?]?$/.test(cur[cur.length - 1].text);

    if (
      cur.length >= 5 ||
      (cur.length >= 2 && curChars + txt.length > 620) ||
      (cur.length > 0 && (startsQuote || prevEndedQuote) && curChars > 220)
    ) {
      paras.push(cur);
      cur = [];
      curChars = 0;
    }
    cur.push({ label: m.label, text: txt });
    curChars += txt.length + 1;
  }
  if (cur.length > 0) paras.push(cur);
  return paras;
}

const storySummary = [];

for (const spec of STORY_SPECS) {
  const sargas = parsedCache[spec.kanda];
  const mdOut = [
    `# ${spec.display} — Complete Story (Meanings Only)`,
    '',
    '*Continuous English reading edition compiled from the verse-by-verse meanings. Bracketed numbers like `[12]` mark śloka references.*',
    '',
  ];
  const htmlOut = [
    '<!DOCTYPE html>',
    '<html><head><meta charset="utf-8">',
    `<title>${escHtml(spec.title)}</title>`,
    '<style>',
    'body { font-family: Georgia, serif; font-size: 11.5pt; line-height: 1.6; color: #1a1a1a; }',
    'h1 { font-size: 20pt; margin-bottom: 6pt; }',
    'h2 { font-size: 14pt; margin-top: 18pt; margin-bottom: 8pt; color: #2b2b2b; }',
    '.note { font-style: italic; color: #555555; font-size: 10pt; margin-bottom: 14pt; }',
    'p { margin-top: 0; margin-bottom: 9pt; }',
    '.ref { color: #777777; font-size: 9pt; font-family: sans-serif; }',
    '</style></head><body>',
    `<h1>${escHtml(spec.display)} — Complete Story (Meanings Only)</h1>`,
    '<p class="note">Continuous English reading edition compiled from the verse-by-verse meanings. Subtle bracketed numbers like [12] mark śloka references.</p>',
  ];

  let totalWords = 0;
  let totalMeaningBlocks = 0;

  for (const sg of sargas) {
    const heading = sg.title ? `Sarga ${sg.sargaNum} — ${sg.title}` : `Sarga ${sg.sargaNum}`;
    mdOut.push(`## ${heading}`, '');
    htmlOut.push(`<h2>${escHtml(heading)}</h2>`);

    const paras = groupMeaningsIntoParagraphs(sg.meanings);
    for (const para of paras) {
      totalMeaningBlocks += para.length;
      const mdSegs = para.map(item => `[${item.label}] ${item.text}`);
      mdOut.push(mdSegs.join(' '), '');

      const htmlSegs = para.map(item => `<span class="ref">[${escHtml(item.label)}]</span> ${escHtml(item.text)}`);
      htmlOut.push(`<p>${htmlSegs.join(' ')}</p>`);

      for (const item of para) {
        totalWords += item.text.split(/\s+/).filter(Boolean).length;
      }
    }
  }

  htmlOut.push('</body></html>');

  const mdPath = path.join(STORY_DIR, spec.mdName);
  const htmlPath = path.join(STORY_DIR, `${spec.title}.html`);
  const mdText = mdOut.join('\n');
  const htmlText = htmlOut.join('\n');

  // Assert zero Telugu script characters in story outputs
  if (/[\u0C00-\u0C7F]/.test(mdText) || /[\u0C00-\u0C7F]/.test(htmlText)) {
    throw new Error(`Unexpected Telugu script character in story file ${spec.title}`);
  }

  fs.writeFileSync(mdPath, mdText, 'utf8');
  fs.writeFileSync(htmlPath, htmlText, 'utf8');

  storySummary.push({
    title: spec.title,
    sargas: sargas.length,
    meaningBlocks: totalMeaningBlocks,
    words: totalWords,
    htmlBytes: Buffer.byteLength(htmlText, 'utf8'),
    mdPath,
    htmlPath,
  });
}

console.log('=== TELUGU SHLOKA CHUNKS ===');
console.table(teluguSummary.map(({ title, sargas, verses, flagged, htmlBytes }) => ({ title, sargas, verses, flagged, htmlKB: (htmlBytes / 1024).toFixed(1) })));
console.log('=== STORY MEANINGS ONLY ===');
console.table(storySummary.map(({ title, sargas, meaningBlocks, words, htmlBytes }) => ({ title, sargas, meaningBlocks, words, htmlKB: (htmlBytes / 1024).toFixed(1) })));
