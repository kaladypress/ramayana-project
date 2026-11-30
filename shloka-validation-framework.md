# Śloka Validation & Quality Assurance Framework
**Kalady Press — High-End Publication Standard**

This document defines the **5-Step Verification Protocol** executed by `src/validate-shlokas.js` to guarantee textual integrity, metrical accuracy, ISO-15919 transliteration fidelity, and KDP print readiness for the Valmiki Rāmāyaṇa.

---

## Governing Principle

> **Authority resides in the Gorakhpur (Gita Press) Telugu physical edition and the curated `qa-review/<kanda>/sarga-NNN.txt` working files (including orally dictated verses, `Patha-N` variant readings, and Vulgate restorations). All 5 validation steps run through a single command (`node src/validate-shlokas.js <kanda>`) directly against `qa-review/`.**

---

## Architecture of the 5-Step Single-Script Validator

```
┌──────────────────────────────────────────────────────────────┐
│  Working Manuscript: qa-review/<kanda>/sarga-NNN.txt         │
│  (Gorakhpur-aligned shlokas, dictated Pathas, & Meanings)    │
└──────────────────────────────┬───────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────┐
│  Step 1: Structural, ISO-15919 & Parasavarṇa Audit           │
│  - Strict ISO-15919 character whitelist (ē, ō, r̥, r̥̄, l̥)     │
│  - Parasavarṇa nasal rules (homorganic inside, ṁ at bounds)  │
│  - Verse numbering sequence (1..N, Patha-N) & danda check    │
└──────────────────────────────┬───────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────┐
│  Step 2: Mathematical Chandas (Syllable & Metre) Engine      │
│  - Akṣara count check (16 per Anuṣṭubh half-line / 32 total) │
│  - Laghu/Guru cadence check (Pathyā ~ - ~ in even pādas)     │
│  - Sarga-final classical metres (11/12/variable akṣaras)     │
└──────────────────────────────┬───────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────┐
│  Step 3: Vulgate Cross-Collation (valmikiramayan.net)        │
│  - Compares qa-review shlokas against cached/fetched Vulgate │
│  - Distinguishes intentional Gorakhpur pāṭhas from typos     │
└──────────────────────────────┬───────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────┐
│  Step 4: Round-Trip Script Check & Physical Book Shortlist   │
│  - ISO-15919 ➔ Devanagari ➔ ISO-15919 deterministic check    │
│  - Detects orphaned virāmas, vowel loss, or conjunct errors  │
│  - Generates targeted shortlist for Gorakhpur physical check │
└──────────────────────────────┬───────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────┐
│  Step 5: Pre-KDP Print, Unicode & Meaning Rules Audit        │
│  - Font glyph & Unicode normalization check (zero tofu □)    │
│  - Banned terms, archaisms, em-dash (—), and line-wrap audit │
└──────────────────────────────────────────────────────────────┘
```

---

### Step 1: Structural, ISO-15919 & Parasavarṇa Audit
**Objective:** Guarantee that every shloka (whether sourced from digital text or orally dictated) strictly obeys Kalady Press ISO-15919 and structural formatting rules.

1. **Strict ISO-15919 Character Whitelist:**
   - Only authorized ISO-15919 Latin characters, diacritics, and punctuation are permitted in shloka lines:
     - Vowels: `a, ā, i, ī, u, ū, r̥, r̥̄, l̥, l̥̄, ē, ai, ō, au`
     - Consonants & Modifiers: `k, kh, g, gh, ṅ, c, ch, j, jh, ñ, ṭ, ṭh, ḍ, ḍh, ṇ, t, th, d, dh, n, p, ph, b, bh, m, y, r, l, v, ś, ṣ, s, h, ṁ, ḥ, '` (avagraha)
   - Flags any legacy IAST characters (`e` or `o` outside `ai`/`au`, underdot `ṛ`, `ṝ`, `ḷ`, `ṃ`), stray Devanagari characters, digits, or invalid punctuation.
2. **Parasavarṇa (Homorganic Nasal) & Authentic *Saṁhitā-Pāṭha* Sandhi Enforcement:**
   - **Strict *Saṁhitā-Pāṭha* (No *Pada-Pāṭha* or Breath-Pause Splitting):** Shlokas must preserve authentic printed manuscript *saṁhitā-pāṭha* (continuous joined sandhi as in the Devanagari/Gorakhpur print tradition). Words fused by vowel sandhi (e.g., `caiva`, never split to `ca ēva`) or consonant/visarga sandhi (e.g., `vālmīkirmunipuṅgavam`, never split with spaces or hyphens for oral chanting breath pauses) must remain joined so the 16-syllable metrical structure and Devanagari ligature equivalence stay intact. Spaces are permitted only where a word terminates cleanly (in a vowel, `ṁ`, or assimilated `ḥ`).
   - **Within a Word / Fused Sandhi Unit:** Anusvāra (`ṁ`) immediately preceding a stop consonant (`k–m`) is flagged as an error; it must use the homorganic class nasal (`ṅ` for *ka*-varga, `ñ` for *ca*-varga, `ṇ` for *ṭa*-varga, `n` for *ta*-varga, `m` for *pa*-varga).
   - **At Word Boundaries:** Anusvāra at the end of a standalone word before a space stays `ṁ` (or before semivowels/sibilants `y, r, l, v, ś, ṣ, s, h`).
   - **At Half-Verse / Full-Verse Endings:** A line ending before `|` or `||` must not terminate with a dangling `ṁ` where `m` is grammatically required.
3. **Verse Numbering, Dandas & Meaning Alignment:**
   - Standard verses (`1.`, `2.`, ...) must be strictly sequential with no gaps or duplicates.
   - Variant/extra verses (`Patha-1.`, `Patha-2.`, ...) are validated alongside their matching `Patha-N` meaning headers.
   - Every intermediate line of a verse must end with a single danda (`|`), and the final line must end with a double danda (`||`).
   - Every verse block must be paired with a corresponding `> **Meaning ...:**` blockquote covering those exact verse numbers.

---

### Step 2: Mathematical Chandas (Syllable & Metre) Engine
**Objective:** Use the mathematical rules of Sanskrit prosody (*chandas*) to catch dropped vowels, extra syllables, missing conjuncts, or short/long vowel errors—especially in orally dictated or manually edited verses.

1. **Syllable (*Akṣara*) Decomposition & Counting:**
   - Every Sanskrit syllable contains exactly one vowel nucleus (`a, ā, i, ī, u, ū, r̥, r̥̄, l̥, l̥̄, ē, ō, ai, au`).
   - **Standard Anuṣṭubh:** Each half-verse (*ardha-śloka*) consists of 2 *pādas* of 8 syllables = **16 syllables per line** (32 syllables for a 2-line verse; 48 syllables for a 3-line *mahā-anuṣṭubh*).
   - **Sarga-Final & Classical Metres:** Automatically recognizes 11-syllable *pādas* (*Triṣṭubh / Indravajrā / Upēndravajrā / Upajāti* = 22 syllables per half-line or 11 per 4-line *pāda*), 12-syllable *pādas* (*Jagatī / Vaṁśastha* = 24 per half-line), and *Puṣpitāgrā* (12 + 13 = 25 per half-line).
   - Any line that deviates from a valid metrical syllable count is flagged for inspection.
2. **Laghu / Guru Weighting & Cadence Check:**
   - A syllable is **Guru (`-`)** if it contains a long vowel (`ā, ī, ū, r̥̄, ē, ō, ai, au`), ends in `ṁ` or `ḥ`, or is followed by a consonant cluster (2+ consonants, ignoring spaces). Otherwise it is **Laghu (`~`)**.
   - In standard 16-syllable Anuṣṭubh half-lines, syllables 13–15 (positions 5–7 of the even *pāda*) are checked against the classical *Pathyā* cadence (`~ - ~`). Deviations are logged as cadence warnings to help spot subtle macron typos (`a` vs. `ā`, `i` vs. `ī`).

---

### Step 3: Vulgate Cross-Collation — Mechanism A (`valmikiramayan.net` Letter & Word Diff)
**Objective:** Catch same-metre letter or word substitutions (e.g., `vanaṁ` vs. `dhanaṁ`, where syllable count and Laghu/Guru cadence are identical) by cross-checking `qa-review/` against `valmikiramayan.net` (Southern/Gorakhpur Vulgate).

1. **On-Demand Caching (`--fetch-vulgate`) & Fuzzy Window Alignment:**
   - Uses cached HTML in `scratch/valmiki-cache/<kanda>-NNN.htm` (or downloads and caches it automatically when `--fetch-vulgate` is passed).
   - Aligns verses dynamically across a $\pm 5$ verse window using Levenshtein phonetic similarity so shifted verse numbers never cause false mismatches.
2. **Word-by-Word & Letter-by-Letter Diff Reporting:**
   - **Exact Phonetic Match:** Confirms zero transcription or dictation typos.
   - **Near Match ($\ge 70\%$ similarity):** Prints the exact differing words side-by-side (`"wordA" vs vulgate "wordB"`) so the editor can immediately tell whether a letter/word in `qa-review/` is a typo or an intentional Gorakhpur *pāṭha-bheda*.
   - **Gorakhpur-Unique Verse (`Patha-N` or $< 70\%$ match):** Flags the verse for Step 4 semantic & physical book verification.

---

### Step 4: Deterministic Round-Trip, Semantic Anchor Check (Mechanism B) & Physical Book Shortlist
**Objective:** Ensure zero transliteration ambiguity, verify that the Sanskrit words in the shloka match the names/terms in the Gorakhpur Telugu meaning block below it, and compile a focused human review list.

1. **ISO-15919 ➔ Devanagari ➔ ISO-15919 Round-Trip:**
   - Converts every shloka line from ISO-15919 into Devanagari and back into ISO-15919 via `@indic-transliteration/sanscript`.
   - Any difference between the original ISO line and the round-tripped ISO line flags malformed vowel sequences, illegal consonant clusters, or encoding anomalies.
2. **Mechanism B — Semantic Shloka-to-Meaning Anchor Cross-Check:**
   - Extracts distinctive Sanskrit proper nouns, epithets, and technical terms from each `> **Meaning X:**` block and verifies that their Sanskrit stems actually appear in the paired shloka lines above it (catching cases where a meaning translates a word or epithet that was accidentally omitted or mistyped in the Sanskrit shloka).
   - Paired with the `scripture.proofread` skill for full semantic verification of Gorakhpur-only (`Patha-N`) verses.
3. **Targeted Physical Book Shortlist:**
   - Consolidates all verses flagged by Steps 1–4 into `qa-review/<kanda>/validation-report.md` so the editor only needs to check flagged verses (plus a 5% random baseline sample) against the physical Gorakhpur Telugu book.

---

### Step 5: Pre-KDP Print, Unicode & Meaning Rules Audit
**Objective:** Ensure both the Sanskrit shlokas and the English meaning blocks meet Kalady Press typographical and editorial standards before PDF compilation.

1. **Unicode & KDP Font Safety:**
   - Verifies that `r̥` (`r` + `\u0325`), `r̥̄` (`r` + `\u0325\u0304`), `l̥` (`l` + `\u0325`), and precomposed NFC vowels (`ā, ī, ū, ē, ō`) use consistent canonical sequences supported by the embedded KDP font (`Noto Sans`).
   - Checks for zero invisible control characters, zero-width joiners, or non-breaking spaces that could corrupt PDF justification.
2. **Translation Guidelines & Formatting Lint:**
   - Scans every `> **Meaning ...:**` block for:
     - **Forbidden terms:** `monkey`, `monkeys`, `lord`, `lords`, `sacrifice`, `tiger among men`, `limb`/`limbs` in beauty contexts.
     - **Banned archaisms:** `shall`, `shalt`, `thou`, `thee`, `thy`, `thine`, `ye`, `behold`, `lo`, `dwell`, `abide`, `hither`, `thither`, `ere`, `wherefore`, `whereupon`, `thereupon`.
     - **Punctuation & Layout:** Absolute ban on em-dashes (`—`), line-length wrapping validation (`> ` prefix, target ~80 chars), and balanced quotation marks.

---

## Single-Command Usage

Run all 5 steps across an entire Kāṇḍa or a single sarga:

```bash
# Validate all completed sargas in Bāla Kāṇḍa and write qa-review/bala-kanda/validation-report.md
node src/validate-shlokas.js bala-kanda

# Validate a single sarga with detailed per-verse diagnostics
node src/validate-shlokas.js bala-kanda 18

# Include live fetch of valmikiramayan.net HTML for Step 3 collation if not cached
node src/validate-shlokas.js bala-kanda --fetch-vulgate
```

---

## Verification Matrix Summary

| Step | Validation Layer | What It Catches | Execution |
|---|---|---|---|
| **Step 1** | Structural, ISO-15919 & Parasavarṇa | Invalid diacritics (`e/o/ṛ/ṃ`), nasal rule violations, missing dandas, numbering gaps | Automated (`validate-shlokas.js`) |
| **Step 2** | Chandas (Syllable & Metre) Engine | Dropped/added vowels, broken 16-syllable half-lines, macron errors via Laghu/Guru cadence | Automated (`validate-shlokas.js`) |
| **Step 3** | Vulgate Cross-Collation | Dictation/copy typos vs. `valmikiramayan.net`, verse count differences | Automated (`validate-shlokas.js`) |
| **Step 4** | Round-Trip & Physical Shortlist | Malformed consonant/vowel clusters + generates exact checklist for Gorakhpur Telugu book | Automated + Human Spot-Check |
| **Step 5** | Pre-KDP Print & Meaning Lint | Font/Unicode normalization issues, banned words, em-dashes (`—`), line-wrap errors | Automated (`validate-shlokas.js`) |
