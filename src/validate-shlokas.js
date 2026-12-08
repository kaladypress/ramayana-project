#!/usr/bin/env node
/**
 * validate-shlokas.js — 5-Step Single-Script Shloka & KDP Readiness Validator
 *
 * Implements the 5-step protocol documented in shloka-validation-framework.md
 * directly on qa-review/<kanda>/sarga-NNN.txt:
 *
 *   Step 1: Structural, ISO-15919 & Parasavarṇa Audit
 *   Step 2: Mathematical Chandas (Syllable & Metre) Engine
 *   Step 3: Vulgate Cross-Collation (valmikiramayan.net cache / optional fetch)
 *   Step 4: Deterministic Round-Trip Transliteration (ISO ➔ Devanagari ➔ ISO)
 *   Step 5: Pre-KDP Print, Unicode & Meaning Rules Audit
 *
 * Usage:
 *   node src/validate-shlokas.js bala-kanda
 *   node src/validate-shlokas.js bala-kanda 18
 *   node src/validate-shlokas.js bala-kanda --fetch-vulgate
 *   node src/validate-shlokas.js bala-kanda --strict-cadence
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const Sanscript = require('@indic-transliteration/sanscript');

const ROOT = path.resolve(__dirname, '..');

const VULGATE_SITE = {
  'bala-kanda':       { book: 1, dir: 'baala',      prefix: 'balasans' },
  'ayodhya-kanda':    { book: 2, dir: 'ayodhya',    prefix: 'ayodhyasans' },
  'aranya-kanda':     { book: 3, dir: 'aranya',     prefix: 'aranyasans' },
  'kishkindha-kanda': { book: 4, dir: 'kishkindha', prefix: 'kishkindhasans' },
  'sundara-kanda':    { book: 5, dir: 'sundara',    prefix: 'sundarasans' },
  'yuddha-kanda':     { book: 6, dir: 'yuddha',     prefix: 'yuddhasans' },
};

// ─── Step 1 & 2 Constants: ISO-15919 Phonology ──────────────────────────────

// Tokenize an ISO-15919 string into ordered vowel and consonant tokens.
// Also includes legacy IAST vowels (e, o, ṛ, ṝ, ḷ, ḹ) and ṃ so Step 2 syllable counts remain accurate even when Step 1 flags IAST characters.
const TOKEN_RE = /(r\u0325\u0304|l\u0325\u0304|r\u0325|l\u0325|ai|au|kh|gh|ch|jh|ṭh|ḍh|th|dh|ph|bh|[āīūēōaiueo\u1e5b\u1e5d\u1e37\u1e39]|m\u0310|[kgṅcjñṭḍṇtdnpbmyrlvśṣsh]|[ṁḥ\u1e43']|\s+|\|\|?)/g;
const STRICT_ISO_TOKEN_RE = /(r\u0325\u0304|l\u0325\u0304|r\u0325|l\u0325|ai|au|kh|gh|ch|jh|ṭh|ḍh|th|dh|ph|bh|[āīūēōaiu]|m\u0310|[kgṅcjñṭḍṇtdnpbmyrlvśṣsh]|[ṁḥ']|\s+|\|\|?)/g;

const VOWELS = new Set(['a', 'ā', 'i', 'ī', 'u', 'ū', 'r\u0325', 'r\u0325\u0304', 'l\u0325', 'l\u0325\u0304', 'ē', 'ō', 'ai', 'au', 'e', 'o', '\u1e5b', '\u1e5d', '\u1e37', '\u1e39']);
const LONG_VOWELS = new Set(['ā', 'ī', 'ū', 'r\u0325\u0304', 'l\u0325\u0304', 'ē', 'ō', 'ai', 'au', 'e', 'o', '\u1e5d', '\u1e39']);
const CONSONANTS = new Set([
  'k', 'kh', 'g', 'gh', 'ṅ',
  'c', 'ch', 'j', 'jh', 'ñ',
  'ṭ', 'ṭh', 'ḍ', 'ḍh', 'ṇ',
  't', 'th', 'd', 'dh', 'n',
  'p', 'ph', 'b', 'bh', 'm',
  'y', 'r', 'l', 'v', 'ś', 'ṣ', 's', 'h'
]);

// Forbidden IAST / legacy characters in ISO-15919 shlokas:
// - bare 'e' or 'o' (not preceded by 'a' as in 'ai'/'au')
// - precomposed underdot ṛ (\u1e5b), ṝ (\u1e5d), ḷ (\u1e37), ḹ (\u1e39), ṃ (\u1e43)
const FORBIDDEN_IAST_RE = /[\u1e5b\u1e5d\u1e37\u1e39\u1e43]|(?<!a)[eo]/g;

// Word-internal anusvara before a stop consonant (violates Parasavarna rule)
const BAD_PARASAVARNA_RE = /ṁ([kgṅcjñṭḍṇtdnpbm])/g;

// ─── Step 5 Constants: Translation & Print Rules ────────────────────────────

const BANNED_WORDS_RE = /\b(monkeys?|lords?|sacrifices?|shall|shalt|thou|thee|thy|thine|ye|behold|lo|dwell|abide|hither|thither|ere|wherefore|whereupon|thereupon|wifehood)\b/gi;
const BANNED_PHRASES_RE = /\b(tiger among men|tiger among monkeys|leader of monkeys|hold in high esteem|consent to|utterly dejected)\b/gi;

// ─── Sarga Parser ────────────────────────────────────────────────────────────

function parseQaSarga(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  const lines = raw.split('\n');

  const verses = []; // { label, num, isPatha, lines: [{text, lineNo}], blockIndex }
  const meanings = []; // { label, coveredLabels: [], lines: [{text, lineNo}], text, lineNo }
  const structuralIssues = [];

  let curVerse = null;
  let curMeaning = null;

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      if (curMeaning) curMeaning = null;
      continue;
    }

    if (trimmed.startsWith('=== Sarga') || trimmed.startsWith('### ') || trimmed === '---' || trimmed === 'Om') {
      curVerse = null;
      curMeaning = null;
      continue;
    }

    // Meaning blockquote line
    if (trimmed.startsWith('>')) {
      curVerse = null;
      const headerMatch = trimmed.match(/^>\s*\*\*Meaning\s+([^*]+?):\*\*\s*(.*)$/);
      if (headerMatch) {
        const label = headerMatch[1].trim();
        curMeaning = {
          label,
          coveredLabels: expandMeaningLabel(label),
          lines: [{ text: rawLine, lineNo }],
          text: headerMatch[2],
          lineNo
        };
        meanings.push(curMeaning);
      } else if (curMeaning) {
        curMeaning.lines.push({ text: rawLine, lineNo });
        curMeaning.text += ' ' + trimmed.replace(/^>\s?/, '');
      } else {
        structuralIssues.push({
          lineNo,
          step: 1,
          severity: 'ERROR',
          msg: `Orphaned blockquote line without "**Meaning X:**" header`
        });
      }
      continue;
    }

    // Verse number or Patha header: "1.", "18.", "Patha-1."
    const vMatch = trimmed.match(/^((?:Patha-\d+)|\d+)\.$/i);
    if (vMatch) {
      curMeaning = null;
      const label = vMatch[1];
      const isPatha = /^Patha-/i.test(label);
      const num = isPatha ? null : parseInt(label, 10);
      curVerse = { label, num, isPatha, lineNo, lines: [] };
      verses.push(curVerse);
      continue;
    }

    // If inside a verse, collect shloka lines
    if (curVerse) {
      curVerse.lines.push({ text: trimmed, lineNo });
    } else if (i > 3) {
      // Allow title line on line 2-3 right after === Sarga N ===
      structuralIssues.push({
        lineNo,
        step: 1,
        severity: 'WARN',
        msg: `Unrecognized line outside verse/meaning block: "${trimmed.slice(0, 50)}"`
      });
    }
  }

  return { verses, meanings, structuralIssues, rawLines: lines };
}

function expandMeaningLabel(label) {
  // Supports "1", "17-18", "Patha-1", "14-15"
  if (/^Patha-\d+$/i.test(label)) return [label];
  const rangeMatch = label.match(/^(\d+)-(\d+)$/);
  if (rangeMatch) {
    const start = parseInt(rangeMatch[1], 10);
    const end = parseInt(rangeMatch[2], 10);
    const out = [];
    if (end >= start && end - start <= 50) {
      for (let n = start; n <= end; n++) out.push(String(n));
    }
    return out;
  }
  if (/^\d+$/.test(label)) return [label];
  return [label];
}

// ─── Step 1: Structural, ISO-15919 & Parasavarna Audit ──────────────────────

function runStep1(parsed) {
  const issues = [...parsed.structuralIssues];
  const { verses, meanings } = parsed;

  // 1a. Sequential verse numbering check
  let expectedNum = 1;
  const seenLabels = new Set();
  for (const v of verses) {
    if (seenLabels.has(v.label)) {
      issues.push({ lineNo: v.lineNo, verse: v.label, step: 1, severity: 'ERROR', msg: `Duplicate verse label "${v.label}."` });
    }
    seenLabels.add(v.label);

    if (!v.isPatha) {
      if (v.num !== expectedNum) {
        issues.push({
          lineNo: v.lineNo,
          verse: v.label,
          step: 1,
          severity: 'ERROR',
          msg: `Verse numbering gap/jump: expected ${expectedNum}., found ${v.num}.`
        });
      }
      expectedNum = v.num + 1;
    }

    if (v.lines.length === 0) {
      issues.push({ lineNo: v.lineNo, verse: v.label, step: 1, severity: 'ERROR', msg: `Verse ${v.label} has no shloka lines` });
      continue;
    }

    // Detect 4-line classical-metre verses (4 quarter-verse pādas, as opposed to 4-line Anuṣṭubh of ~16 syl/line).
    // In 4-line classical metres, lines 1 and 3 (odd pādas) do not require a trailing "|"; line 2 ends with "|" and line 4 with "||".
    const isFourLineClassical = v.lines.length === 4 && !v.lines.every(l => {
      const c = analyzeLineSyllables(l.text).length;
      return c >= 15 && c <= 17;
    });

    // 1b. Danda, ISO-15919 whitelist, and Parasavarna check on each line
    v.lines.forEach((lObj, idx) => {
      const isLast = idx === v.lines.length - 1;
      const line = lObj.text;

      // Danda check
      if (isLast) {
        if (!line.endsWith('||')) {
          issues.push({ lineNo: lObj.lineNo, verse: v.label, step: 1, severity: 'ERROR', msg: `Final line of verse ${v.label} must end with "||"` });
        }
      } else if (isFourLineClassical && (idx === 0 || idx === 2)) {
        if (line.endsWith('||')) {
          issues.push({ lineNo: lObj.lineNo, verse: v.label, step: 1, severity: 'ERROR', msg: `Non-final line ${idx + 1} of verse ${v.label} must not end with "||"` });
        }
      } else {
        if (!line.endsWith('|') || line.endsWith('||')) {
          issues.push({ lineNo: lObj.lineNo, verse: v.label, step: 1, severity: 'ERROR', msg: `Non-final line ${idx + 1} of verse ${v.label} must end with single "|"` });
        }
      }

      // Forbidden IAST characters (e, o, ṛ, ṃ)
      const iastHits = [...line.matchAll(FORBIDDEN_IAST_RE)].map(m => m[0]);
      if (iastHits.length > 0) {
        issues.push({
          lineNo: lObj.lineNo,
          verse: v.label,
          step: 1,
          severity: 'ERROR',
          msg: `Non-ISO-15919 character(s) [${[...new Set(iastHits)].join(', ')}] (use ē, ō, r̥, ṁ)`
        });
      }

      // Check for any completely unknown characters after stripping valid tokens (and already-reported IAST characters)
      const stripped = line.replace(STRICT_ISO_TOKEN_RE, '').replace(FORBIDDEN_IAST_RE, '');
      if (stripped.length > 0) {
        const codes = [...stripped].map(c => `"${c}" (U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')})`).join(', ');
        issues.push({
          lineNo: lObj.lineNo,
          verse: v.label,
          step: 1,
          severity: 'ERROR',
          msg: `Unauthorized character(s) in shloka line: ${codes}`
        });
      }

      // Parasavarna check: word-internal ṁ before stop consonant
      const paraHits = [...line.matchAll(BAD_PARASAVARNA_RE)].map(m => m[0]);
      if (paraHits.length > 0) {
        issues.push({
          lineNo: lObj.lineNo,
          verse: v.label,
          step: 1,
          severity: 'ERROR',
          msg: `Parasavarṇa violation: word-internal "${paraHits.join(', ')}" must convert to class nasal (ṅ/ñ/ṇ/n/m)`
        });
      }

      // Line-final anusvara before | or ||
      if (/ṁ\s*\|\|?$/.test(line)) {
        issues.push({
          lineNo: lObj.lineNo,
          verse: v.label,
          step: 1,
          severity: 'WARN',
          msg: `Half-verse ends with "ṁ" before danda (should normally be "m")`
        });
      }
    });
  }

  // 1c. Meaning coverage check
  const coveredByMeanings = new Set();
  for (const m of meanings) {
    for (const lbl of m.coveredLabels) {
      if (!seenLabels.has(lbl)) {
        issues.push({ lineNo: m.lineNo, verse: m.label, step: 1, severity: 'ERROR', msg: `Meaning ${m.label} references non-existent verse ${lbl}` });
      }
      if (coveredByMeanings.has(lbl)) {
        issues.push({ lineNo: m.lineNo, verse: m.label, step: 1, severity: 'ERROR', msg: `Verse ${lbl} is covered by multiple Meaning blocks` });
      }
      coveredByMeanings.add(lbl);
    }
  }
  for (const v of verses) {
    if (!coveredByMeanings.has(v.label)) {
      issues.push({ lineNo: v.lineNo, verse: v.label, step: 1, severity: 'ERROR', msg: `Verse ${v.label} is missing a Meaning block` });
    }
  }

  return issues;
}

// ─── Step 2: Mathematical Chandas (Syllable & Metre) Engine ─────────────────

function analyzeLineSyllables(lineText) {
  // Strip dandas, spaces, and avagrahas to get a continuous phoneme stream for the half-verse
  const clean = lineText.replace(/\|\|?$/g, '').replace(/[\s']/g, '');
  const tokens = clean.match(TOKEN_RE) || [];

  // Build syllable objects: each vowel forms 1 syllable.
  // Look ahead after the vowel to see if it has ṁ/ḥ or is followed by >=2 consonants.
  const syllables = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!VOWELS.has(tok)) continue;

    let hasAnusvaraVisarga = false;
    let followingConsonants = 0;
    let j = i + 1;
    while (j < tokens.length && !VOWELS.has(tokens[j])) {
      if (tokens[j] === 'ṁ' || tokens[j] === 'ḥ' || tokens[j] === 'm\u0310') {
        hasAnusvaraVisarga = true;
      } else if (CONSONANTS.has(tokens[j])) {
        followingConsonants++;
      }
      j++;
    }

    const isLongVowel = LONG_VOWELS.has(tok);
    const weight = (isLongVowel || hasAnusvaraVisarga || followingConsonants >= 2) ? '-' : '~';
    syllables.push({ vowel: tok, weight });
  }

  return syllables;
}

function runStep2(parsed, { strictCadence = false } = {}) {
  const issues = [];
  const { verses } = parsed;

  for (let vIdx = 0; vIdx < verses.length; vIdx++) {
    const v = verses[vIdx];
    const isEndingRegion = vIdx >= verses.length - 3; // Sarga-final verses often switch to Vamsastha / Upajati / Puspitagra

    const lineCounts = v.lines.map(l => {
      const syls = analyzeLineSyllables(l.text);
      return { lineNo: l.lineNo, text: l.text, count: syls.length, syls };
    });

    // Check if the verse is in a known classical metre (22, 24, 25 syllables per half-verse, or 4 lines of 11/12/13)
    const allCounts = lineCounts.map(l => l.count);
    const isClassicalHalfLine = allCounts.every(c => c === 22 || c === 24 || c === 25);
    const isClassicalQuarterLine = v.lines.length === 4 && allCounts.every(c => c === 11 || c === 12 || c === 13);

    if (isClassicalHalfLine || isClassicalQuarterLine) {
      continue; // Valid classical metre (Upajati, Vamsastha, Puspitagra, etc.)
    }

    for (const l of lineCounts) {
      // Standard Anustubh half-line = 16 syllables (or single pada = 8 syllables)
      // Epic Ramayana occasionally has 15 or 17 (arsha hypermetric/hypometric) or 22-26 in final verses
      if (l.count === 16 || l.count === 8) {
        if (strictCadence && l.count === 16) {
          // Positions 13, 14, 15 (0-indexed: 12, 13, 14) in Pathya Anustubh are ~ - ~
          const cadence = l.syls.slice(12, 15).map(s => s.weight).join('');
          if (cadence !== '~-~') {
            issues.push({
              lineNo: l.lineNo,
              verse: v.label,
              step: 2,
              severity: 'INFO',
              msg: `Non-pathyā even-pāda cadence (${cadence} at syl 13–15)`
            });
          }
        }
      } else if (isEndingRegion && (l.count >= 21 && l.count <= 27)) {
        // Sarga-ending classical metre with minor variant
      } else {
        const sev = (l.count < 14 || l.count > 18) ? 'WARN' : 'INFO';
        issues.push({
          lineNo: l.lineNo,
          verse: v.label,
          step: 2,
          severity: sev,
          msg: `Syllable count is ${l.count} (expected 16 for Anuṣṭubh half-line)`
        });
      }
    }
  }

  return issues;
}

// ─── Step 3: Vulgate Cross-Collation (Mechanism A: Letter/Word Diff) ─────────

const DEV_DIGITS = '०१२३४५६७८९';
const devToInt = (s) => parseInt([...s].map((c) => DEV_DIGITS.indexOf(c)).join(''), 10);

function downloadUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    }).on('error', reject);
  });
}

function applyParasavarnaDev(text) {
  const nasalFor = (cp) => {
    if (cp >= 0x0915 && cp <= 0x0919) return '\u0919';
    if (cp >= 0x091A && cp <= 0x091E) return '\u091E';
    if (cp >= 0x091F && cp <= 0x0923) return '\u0923';
    if (cp >= 0x0924 && cp <= 0x0928) return '\u0928';
    if (cp >= 0x092A && cp <= 0x092E) return '\u092E';
    return null;
  };
  return text.replace(/\u0902([\u0915-\u092E])/g, (m, c) => {
    const n = nasalFor(c.codePointAt(0));
    return n ? `${n}\u094D${c}` : m;
  });
}

function parseCachedVulgateHtml(html, sargaNum, bookNum = 1) {
  const verses = new Map();
  const paras = [...html.matchAll(/<p class="SanSloka">([\s\S]*?)<\/p>/g)]
    .map((m) => m[1])
    .filter((p) => /[\u0900-\u097F]/.test(p));
  const bookDev = DEV_DIGITS[bookNum] || '१';
  const sargaDev = [...String(sargaNum)].map((d) => DEV_DIGITS[d]).join('');
  const markerRe = new RegExp(`\\s*[|।॥]*\\s*${bookDev}-${sargaDev}-([०-९]+)\\s*$`);
  let cur = [];
  for (const body of paras) {
    const lines = body.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').split('\n');
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      const m = line.match(markerRe);
      const text = line.replace(markerRe, '').replace(/\s*[|।॥]+\s*$/, '').trim();
      if (text) cur.push(Sanscript.t(applyParasavarnaDev(text), 'devanagari', 'iso'));
      if (m) {
        const n = devToInt(m[1]);
        verses.set(n, cur);
        cur = [];
      }
    }
  }
  return verses;
}

function normalizeForCollation(str) {
  return str
    .toLowerCase()
    .replace(/\|\|?/g, '')
    .replace(/[\s';.,-]/g, '')
    .replace(/e/g, 'ē')
    .replace(/o/g, 'ō')
    .replace(/aē/g, 'ai')
    .replace(/aō/g, 'au')
    .replace(/\u1e5b/g, 'r\u0325')
    .replace(/\u1e5d/g, 'r\u0325\u0304')
    .replace(/\u1e37/g, 'l\u0325')
    .replace(/[ṅñṇnmṁ\u1e43]/g, 'M') // normalize nasal sandhi equivalents
    .replace(/ḥ/g, '');
}

// Compute concise word-level diff between qa-review verse and vulgate verse
function describeVerseDiff(qaLines, vulLines) {
  const qaWords = qaLines.join(' ').replace(/\|\|?/g, '').trim().split(/\s+/);
  const vulWords = vulLines.join(' ').replace(/\|\|?/g, '').trim().split(/\s+/);
  const diffs = [];
  const maxLen = Math.max(qaWords.length, vulWords.length);
  for (let i = 0; i < maxLen; i++) {
    const qw = qaWords[i] || '∅';
    const vw = vulWords[i] || '∅';
    if (normalizeForCollation(qw) !== normalizeForCollation(vw)) {
      diffs.push(`"${qw}" vs vulgate "${vw}"`);
      if (diffs.length >= 3) break;
    }
  }
  return diffs.length ? diffs.join('; ') : 'phonetic difference across fused compound';
}

function levenshteinSimilarity(a, b) {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
      prev = temp;
    }
  }
  return 1 - dp[a.length] / Math.max(a.length, b.length);
}

async function runStep3(parsed, kanda, sargaNum, { fetchVulgate = false } = {}) {
  const issues = [];
  const nn = String(sargaNum).padStart(3, '0');
  const cacheDir = path.join(ROOT, 'scratch', 'valmiki-cache');
  const cachePath = path.join(cacheDir, `${kanda}-${nn}.htm`);
  const cfg = VULGATE_SITE[kanda];

  if (!fs.existsSync(cachePath)) {
    if (!fetchVulgate || !cfg) {
      return { collated: false, issues };
    }
    fs.mkdirSync(cacheDir, { recursive: true });
    const url = `https://www.valmikiramayan.net/${cfg.dir}/sarga${sargaNum}/${cfg.prefix}${sargaNum}.htm`;
    try {
      const htmlDownloaded = await downloadUrl(url);
      fs.writeFileSync(cachePath, htmlDownloaded, 'utf8');
    } catch (err) {
      issues.push({
        lineNo: 1,
        verse: 'Sarga',
        step: 3,
        severity: 'WARN',
        msg: `Could not fetch valmikiramayan.net HTML (${err.message})`
      });
      return { collated: false, issues };
    }
  }

  const html = fs.readFileSync(cachePath, 'utf8');
  const vulgateVerses = parseCachedVulgateHtml(html, sargaNum, cfg ? cfg.book : 1);
  if (vulgateVerses.size === 0) return { collated: false, issues };

  const stdVerses = parsed.verses.filter(v => !v.isPatha);
  if (stdVerses.length !== vulgateVerses.size) {
    issues.push({
      lineNo: 1,
      verse: 'Sarga',
      step: 3,
      severity: 'INFO',
      msg: `Verse count differs from valmikiramayan.net (qa-review: ${stdVerses.length}, vulgate: ${vulgateVerses.size})`
    });
  }

  // Fuzzy window alignment (+/- 3 verses) so shifted verse numbers still match their true counterpart
  const vulEntries = [...vulgateVerses.entries()].map(([num, lines]) => ({
    num,
    lines,
    norm: normalizeForCollation(lines.join(''))
  }));

  for (const v of stdVerses) {
    const qaLines = v.lines.map(l => l.text);
    const qaNorm = normalizeForCollation(qaLines.join(''));

    // 1. Check exact match at same number or nearby window
    const exactHit = vulEntries.find(ve => Math.abs(ve.num - v.num) <= 5 && ve.norm === qaNorm);
    if (exactHit) continue;

    // 2. Find closest phonetic match within +/- 5 verses
    let best = null;
    let bestSim = 0;
    for (const ve of vulEntries) {
      if (Math.abs(ve.num - v.num) > 5) continue;
      const sim = levenshteinSimilarity(qaNorm, ve.norm);
      if (sim > bestSim) {
        bestSim = sim;
        best = ve;
      }
    }

    if (best && bestSim >= 0.70) {
      const diffDesc = describeVerseDiff(qaLines, best.lines);
      const sev = bestSim >= 0.92 ? 'WARN' : 'INFO';
      issues.push({
        lineNo: v.lineNo,
        verse: v.label,
        step: 3,
        severity: sev,
        msg: `Letter/word difference vs vulgate #${best.num} (${(bestSim * 100).toFixed(0)}% match): ${diffDesc}`
      });
    } else {
      issues.push({
        lineNo: v.lineNo,
        verse: v.label,
        step: 3,
        severity: 'INFO',
        msg: `Verse not present in valmikiramayan.net window (Gorakhpur-specific pāṭha — verify in physical book)`
      });
    }
  }

  return { collated: true, issues };
}

// ─── Step 4: Round-Trip Check & Mechanism B (Shloka-to-Meaning Anchor Audit) ─

function stemAnchor(word) {
  return normalizeForCollation(word)
    .replace(/(sya|ṇām|nām|bhyām|bhiḥ|bhyaḥ|ṣu|su|āya|āt|ēna|ēṇa|ē|au|āḥ|aḥ|am|aM|īm|im|um|ūm)$/i, '');
}

function extractMeaningProperAnchors(meaningText) {
  // Find Sanskrit proper names / terms with diacritics (or capitalized Sanskrit names) in the English meaning
  const rawTokens = meaningText.match(/[A-ZĀĪŪĒŌŚṢṬḌṆṚ][a-zāīūēōśṣṭḍṇṛr̥ṁḥṅñ']+/g) || [];
  const englishStop = new Set([
    'The', 'Then', 'When', 'While', 'After', 'Before', 'With', 'Without', 'From', 'Into',
    'Upon', 'Over', 'Under', 'Through', 'Having', 'Seeing', 'Hearing', 'Knowing', 'Speaking',
    'Saying', 'Thus', 'There', 'Here', 'Where', 'Who', 'Whom', 'Whose', 'What', 'Which',
    'That', 'This', 'These', 'Those', 'They', 'Their', 'Them', 'His', 'Her', 'Him', 'She',
    'You', 'Your', 'Our', 'All', 'Every', 'Each', 'Both', 'Many', 'Some', 'Such', 'Other',
    'King', 'Queen', 'Prince', 'Sage', 'Great', 'Lord', 'God', 'Goddess', 'Son', 'Sons',
    'Daughter', 'Daughters', 'Brother', 'Brothers', 'Father', 'Mother', 'Wife', 'Wives',
    'City', 'Forest', 'Mountain', 'River', 'Ocean', 'Earth', 'Heaven', 'World', 'Worlds',
    'Bow', 'Arrow', 'Arrows', 'Weapon', 'Weapons', 'Army', 'Chariot', 'Horse', 'Horses',
    'Elephant', 'Elephants', 'Men', 'Man', 'Woman', 'Women', 'People', 'Brāhmaṇa', 'Brāhmaṇas',
    'Kṣatriya', 'Kṣatriyas', 'Vaiśya', 'Vaiśyas', 'Śūdra', 'Śūdras', 'Vedas', 'Veda',
    'Dharma', 'Adharma', 'Tapas', 'Yajña', 'Yagna', 'Kratu', 'Devas', 'Devatās', 'Devatā',
    'Rākṣasa', 'Rākṣasas', 'Rākṣasī', 'Rākṣasīs', 'Vānara', 'Vānaras', 'Muni', 'Munis',
    'R̥ṣi', 'R̥ṣis', 'Āśrama', 'Yojana', 'Yojanas', 'Brahmalōka', 'Indra', 'Viṣṇu', 'Śiva',
    'Brahmā', 'Rāma', 'Lakṣmaṇa', 'Bharata', 'Śatrughna', 'Daśaratha', 'Viśvāmitra', 'Vasiṣṭha',
    'Janaka', 'Sītā', 'Hanumān', 'Rāvaṇa', 'Kausalyā', 'Sumitrā', 'Kaikeyī'
  ]);
  // Only check distinctive diacritic-bearing Sanskrit epithets/terms explicitly transliterated in the meaning
  return rawTokens.filter(w =>
    w.length >= 5 &&
    !englishStop.has(w) &&
    /[āīūēōśṣṭḍṇṛṁḥṅñ]|r\u0325/i.test(w)
  );
}

function runStep4(parsed) {
  const issues = [];
  const verseMap = new Map(parsed.verses.map(v => [v.label, v]));

  // 4a. Deterministic ISO ➔ Devanagari ➔ ISO Round-Trip Check
  for (const v of parsed.verses) {
    for (const lObj of v.lines) {
      const body = lObj.text.replace(/\s*\|\|?$/, '').trim();
      const dev = Sanscript.t(body, 'iso', 'devanagari');
      const back = Sanscript.t(dev, 'devanagari', 'iso');

      if (body.normalize('NFD') !== back.normalize('NFD')) {
        issues.push({
          lineNo: lObj.lineNo,
          verse: v.label,
          step: 4,
          severity: 'ERROR',
          msg: `Round-trip mismatch: "${body}" ➔ "${back}" (check vowel/conjunct clustering)`
        });
      }
    }
  }

  // 4b. Mechanism B: Semantic Shloka-to-Meaning Anchor Cross-Check
  // Checks whether distinctive transliterated Sanskrit terms/epithets in the Meaning actually appear in the paired Shloka(s),
  // and flags uncollated/dictated verses that require a semantic meaning-vs-shloka review.
  for (const m of parsed.meanings) {
    const shlokaNorm = m.coveredLabels
      .map(lbl => verseMap.get(lbl))
      .filter(Boolean)
      .map(v => normalizeForCollation(v.lines.map(l => l.text).join('')))
      .join('');

    if (!shlokaNorm) continue;

    const anchors = extractMeaningProperAnchors(m.text);
    for (const anchor of anchors) {
      const stem = stemAnchor(anchor);
      if (stem.length >= 4 && !shlokaNorm.includes(stem.slice(0, 4))) {
        issues.push({
          lineNo: m.lineNo,
          verse: m.label,
          step: 4,
          severity: 'INFO',
          msg: `Semantic anchor check: Meaning mentions "${anchor}", which is not directly visible in Shloka ${m.label} (verify epithet/word in shloka)`
        });
      }
    }
  }

  return issues;
}

// ─── Step 5: Pre-KDP Print, Unicode & Meaning Rules Audit ───────────────────

function runStep5(parsed) {
  const issues = [];

  // 5a. Check shloka lines for hidden control characters or bad Unicode sequences
  for (const v of parsed.verses) {
    for (const lObj of v.lines) {
      if (/[\u200B-\u200F\uFEFF\u00A0]/.test(lObj.text)) {
        issues.push({
          lineNo: lObj.lineNo,
          verse: v.label,
          step: 5,
          severity: 'ERROR',
          msg: `Hidden zero-width or non-breaking space character found in shloka`
        });
      }
    }
  }

  // 5b. Check meaning blocks against translation-guidelines.md
  for (const m of parsed.meanings) {
    // Em-dash ban
    for (const lObj of m.lines) {
      if (lObj.text.includes('—')) {
        issues.push({
          lineNo: lObj.lineNo,
          verse: m.label,
          step: 5,
          severity: 'ERROR',
          msg: `Em-dash ("—") found in Meaning ${m.label} (strictly banned by translation guidelines)`
        });
      }

      // Line length check (allow slight margin up to 90 chars for long Sanskrit compound names)
      if (lObj.text.length > 90) {
        issues.push({
          lineNo: lObj.lineNo,
          verse: m.label,
          step: 5,
          severity: 'WARN',
          msg: `Meaning line exceeds 80-char wrap limit (${lObj.text.length} chars)`
        });
      }
    }

    // Banned words
    const wordHits = [...m.text.matchAll(BANNED_WORDS_RE)].map(x => x[0].toLowerCase());
    if (wordHits.length > 0) {
      issues.push({
        lineNo: m.lineNo,
        verse: m.label,
        step: 5,
        severity: 'ERROR',
        msg: `Banned word(s) in Meaning ${m.label}: [${[...new Set(wordHits)].join(', ')}]`
      });
    }

    // Banned phrases
    const phraseHits = [...m.text.matchAll(BANNED_PHRASES_RE)].map(x => x[0].toLowerCase());
    if (phraseHits.length > 0) {
      issues.push({
        lineNo: m.lineNo,
        verse: m.label,
        step: 5,
        severity: 'ERROR',
        msg: `Banned phrase(s) in Meaning ${m.label}: [${[...new Set(phraseHits)].join(', ')}]`
      });
    }
  }

  return issues;
}

// ─── Main Runner & Report Generator ─────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const kanda = args.find(a => !a.startsWith('--') && !/^\d+$/.test(a)) || 'bala-kanda';
  const singleSarga = args.find(a => /^\d+$/.test(a));
  const strictCadence = args.includes('--strict-cadence');
  const fetchVulgate = args.includes('--fetch-vulgate');

  const kandaDir = path.join(ROOT, 'qa-review', kanda);
  if (!fs.existsSync(kandaDir)) {
    console.error(`❌ Directory not found: ${kandaDir}`);
    process.exit(1);
  }

  let files = fs.readdirSync(kandaDir)
    .filter(f => /^sarga-\d{3}\.txt$/.test(f))
    .sort();

  if (singleSarga) {
    const target = `sarga-${String(singleSarga).padStart(3, '0')}.txt`;
    files = files.filter(f => f === target);
    if (files.length === 0) {
      console.error(`❌ File not found: ${path.join(kandaDir, target)}`);
      process.exit(1);
    }
  }

  let totalVerses = 0;
  let totalMeanings = 0;
  const allIssues = [];
  const sargaSummaries = [];

  for (const file of files) {
    const sargaNum = parseInt(file.match(/\d{3}/)[0], 10);
    const filePath = path.join(kandaDir, file);
    const parsed = parseQaSarga(filePath);

    totalVerses += parsed.verses.length;
    totalMeanings += parsed.meanings.length;

    const s1 = runStep1(parsed);
    const s2 = runStep2(parsed, { strictCadence });
    const s3 = await runStep3(parsed, kanda, sargaNum, { fetchVulgate });
    const s4 = runStep4(parsed);
    const s5 = runStep5(parsed);

    const combined = [...s1, ...s2, ...s3.issues, ...s4, ...s5].map(iss => ({
      ...iss,
      sarga: sargaNum,
      file
    }));

    allIssues.push(...combined);
    sargaSummaries.push({
      sargaNum,
      file,
      verses: parsed.verses.length,
      meanings: parsed.meanings.length,
      collated: s3.collated,
      errors: combined.filter(x => x.severity === 'ERROR').length,
      warns: combined.filter(x => x.severity === 'WARN').length,
      infos: combined.filter(x => x.severity === 'INFO').length
    });
  }

  // Group counts by step & severity
  const errors = allIssues.filter(x => x.severity === 'ERROR');
  const warns = allIssues.filter(x => x.severity === 'WARN');
  const infos = allIssues.filter(x => x.severity === 'INFO');

  console.log(`\n╔══════════════════════════════════════════════════════════════════╗`);
  console.log(`║   Kalady Press — 5-Step Shloka & KDP Readiness Validator         ║`);
  console.log(`╚══════════════════════════════════════════════════════════════════╝`);
  console.log(`  Kāṇḍa            : ${kanda}`);
  console.log(`  Sargas Scanned   : ${files.length}`);
  console.log(`  Total Shlokas    : ${totalVerses}`);
  console.log(`  Total Meanings   : ${totalMeanings}`);
  console.log(`────────────────────────────────────────────────────────────────────`);
  for (let step = 1; step <= 5; step++) {
    const stepErr = errors.filter(x => x.step === step).length;
    const stepWarn = warns.filter(x => x.step === step).length;
    const stepInfo = infos.filter(x => x.step === step).length;
    const stepNames = {
      1: 'Step 1 (Structure, ISO-15919 & Parasavarṇa)',
      2: 'Step 2 (Chandas Syllable & Metre Engine)   ',
      3: 'Step 3 (Vulgate Cache Cross-Collation)     ',
      4: 'Step 4 (Devanagari Round-Trip Verification)',
      5: 'Step 5 (Pre-KDP Print & Meaning Lint)      '
    };
    console.log(`  ${stepNames[step]} : ${stepErr} errors, ${stepWarn} warnings, ${stepInfo} notes`);
  }
  console.log(`────────────────────────────────────────────────────────────────────`);

  // Write detailed markdown report if scanning full kanda
  if (!singleSarga) {
    const reportPath = path.join(kandaDir, 'validation-report.md');
    const md = [];
    md.push(`# 5-Step Validation Report — ${kanda}`);
    md.push(`* **Sargas Scanned:** ${files.length}`);
    md.push(`* **Total Shlokas:** ${totalVerses}`);
    md.push(`* **Total Meaning Blocks:** ${totalMeanings}`);
    md.push(`* **Summary:** ${errors.length} Errors | ${warns.length} Warnings | ${infos.length} Notes\n`);

    if (errors.length > 0) {
      md.push(`## ❌ Errors (Must Fix Before KDP Compilation)\n`);
      for (const e of errors) {
        md.push(`- **Sarga ${e.sarga}, Verse ${e.verse || '?'} (line ${e.lineNo}) [Step ${e.step}]:** ${e.msg}`);
      }
      md.push('');
    }

    if (warns.length > 0) {
      md.push(`## ⚠️ Warnings (Inspect Against Physical Gorakhpur Telugu Book)\n`);
      for (const w of warns) {
        md.push(`- **Sarga ${w.sarga}, Verse ${w.verse || '?'} (line ${w.lineNo}) [Step ${w.step}]:** ${w.msg}`);
      }
      md.push('');
    }

    if (infos.length > 0) {
      md.push(`## ℹ️ Metrical / Collation Notes (Epic Ārṣa Syllable Variants & Pāṭhas)\n`);
      for (const inf of infos) {
        md.push(`- **Sarga ${inf.sarga}, Verse ${inf.verse || '?'} (line ${inf.lineNo}) [Step ${inf.step}]:** ${inf.msg}`);
      }
      md.push('');
    }

    fs.writeFileSync(reportPath, md.join('\n'), 'utf8');
    console.log(`  📄 Detailed report saved to: qa-review/${kanda}/validation-report.md\n`);
  } else {
    // Print issues directly for single sarga
    for (const iss of allIssues) {
      console.log(`  [${iss.severity}] Step ${iss.step} | Verse ${iss.verse || '?'} (line ${iss.lineNo}): ${iss.msg}`);
    }
    if (allIssues.length === 0) {
      console.log(`  ✅ Sarga passed all 5 steps with zero issues!\n`);
    } else {
      console.log('');
    }
  }
}

main().catch(err => {
  console.error(`❌ Error: ${err.message}`);
  process.exit(1);
});
