# Kalady Press — QA, Hardcover Formatting & Publishing Master Plan

**Status:** Stage 1 In Progress — Bāla Kāṇḍa Sargas 1–2 Proofread Reviewed & Validated (Pending Sync)  
**Target Volumes:** Bāla Kāṇḍa (77 sargas) & Sundara Kāṇḍa (68 sargas)  
**Supersedes:** Earlier `8 × 10 in` / block-meaning notes in `implementation_plan.md` and `6 × 9 in` trim spec in `kalady.renderer`.

---

## 1. Locked Kalady Press Hardcover Specifications

| Element | Locked Decision |
|---|---|
| **Binding & Trim Size** | Amazon KDP Case Laminate Hardcover, **`8.25 × 11 in`** |
| **Paper & Ink** | **Cream paper**, black ink (KDP hardcover limit: **75–550 pages**, even page count required) |
| **Page Layout** | Continuous **14pt** Sanskrit ślokas at top → horizontal divider → matching **10–10.5pt** English meanings on the same page (compare **Adaptive single-column** vs **2-column compact meanings** on a 2-page on-screen sample before locking) |
| **Typography & Fonts** | Start with **Noto Sans** (hard-embedded), with a 2-page on-screen comparison against a book serif (e.g., Gentium Plus / Noto Serif) + **400% zoom** check of ISO-15919 combining diacritics (`r̥`, `r̥̄`, `l̥`, `ē`, `ō`) |
| **Sarga Opening** | Sarga number + descriptive English title + Sanskrit start colophon (`atha <ordinal> sargaḥ`) |
| **Sarga Closing** | Sanskrit end colophon (`ityārṣē śrīmadrāmāyaṇē vālmīkīyē ādikāvyē <kāṇḍē> <ordinal> sargaḥ ||`) |
| **Footnotes** | Curated **End-of-Sarga Notes** (subtle superscript markers in English meanings only; zero clutter on ślokas or chanting pages) |
| **Transliteration Standard** | Strict **ISO-15919 + Parasavarṇa + *saṁhitā-pāṭha*** across all ślokas, colophons, and front/back matter |
| **Dual PDF Builds** | **1. KDP Hardcover Interior** (asymmetric hardcover gutters, clean running headers) + **2. Free Web Edition** (symmetric margins, subtle non-commercial footer, `CC BY-NC-ND 4.0`) |

---

## 2. Current Workspace State Snapshot

* **Bāla Kāṇḍa (`qa-review/bala-kanda/`):**
  * 77 `.txt` sargas complete, **0 unfilled meaning placeholders**, and full appendices (`glossary-terms`, `Foot-Notes`, `Flora-Fauna`, `Geography`, `Introduction.md`, `Rituals-and-Samskaras.md`, etc.).
  * Existing `qa-review/bala-kanda/validation-report.md` only scanned **52 of 77 sargas** and reports **123 errors** (stray `;`/`-`, missing `|` on 4-line verses, non-ISO characters like `e`/`o`/`ṃ`/`ḷ`, Parasavarṇa slips, and banned meaning words like `sacrifice`/`lord`/`behold`).
  * `qa-review/bala-kanda/doubts` has 5 open items (including Sarga 77 v.4 and v.14–15).
* **Sundara Kāṇḍa (`qa-review/sundara-kanda/`):**
  * 68 sargas total, **0 unfilled meaning placeholders**, but mixed formats: `sarga-001.md` has no `.txt`, Sargas 2–24 have both `.txt` (newer) and `.md` (older), and Sargas 25–68 are `.txt` only.
  * Text currently uses plain IAST `e`/`o` and word-internal `ṁ` before stops rather than strict ISO-15919 (`ē`/`ō`) + Parasavarṇa.
  * Sarga titles are missing (e.g., Sargas 1–2), and Sundara Kāṇḍa's tracking/appendix files currently sit at the root of `qa-review/` instead of `qa-review/sundara-kanda/`.

---

## 3. Stage 1 Checklist — Śloka Normalization & 5-Step Validation (Both Kāṇḍas)

- [x] **Unify Sundara Kāṇḍa files:** Promote `qa-review/sundara-kanda/sarga-001.md` → `sarga-001.txt` and archive older `.md` duplicates for Sargas 2–24.
- [x] **Normalize Sundara Kāṇḍa transliteration:** Convert IAST `e`/`o` → `ē`/`ō` and word-internal `ṁ` before stops → class nasals (Parasavarṇa) across all 68 sargas.
- [x] **Update validator:** Patch `src/validate-shlokas.js` so 4-line classical-metre verses do not trigger false-positive danda errors on lines 1 and 3.
- [x] **Run full 5-step audit across all 145 sargas:**
  - `node src/validate-shlokas.js bala-kanda --fetch-vulgate --strict-cadence`
  - `node src/validate-shlokas.js sundara-kanda --fetch-vulgate --strict-cadence`
- [x] **Apply mechanical auto-fixes:** Clear unambiguous Step 1 & Step 5 errors (stray `;`/`-`, missing dandas, Parasavarṇa misses, IAST remnants, banned words, em-dashes).
- [x] **Generate Telugu Proofread Google Docs (iPad workflow):**
  - Convert cleaned ISO-15919 ślokas to Telugu script locally (verify 1 sample sarga against Aksharamukha to confirm identical *ottus* and long `ఏ`/`ఓ`), saving clean baseline files in `scratch/telugu-proofread/`.
  - Tag Step 1–4 flagged verses inline with `⚠️` markers (Tier 1: metre/cadence/round-trip/Vulgate diffs + `doubts`; Tier 2: Gorakhpur-unique / `Patha-N` verses pre-screened via `scripture.proofread`).
  - Export to Google Docs (split into ~20–25 sarga chunks if needed so iPad Google Docs stays fast).
- [ ] **iPad Telugu Proofread against Gita Press book:**
  - Read the Telugu Google Docs on iPad beside the physical Gita Press Telugu edition and make corrections directly (or in Suggesting mode).
  - *Progress (2026-12-07):* Bāla Kāṇḍa Sargas 1–2 reviewed in Drive doc `Bala Kanda - Telugu Shlokas (Sargas 01-25)` (`1lwR-o-M2GgVJtjCjVX_5uYH8E6GRqD_iHf4Gjmt-AkQ`) and validated against baseline; ready to sync 14 confirmed fixes and lock Option 1 before continuing from Sarga 3.
- [ ] **Diff-back & sync to ISO source:**
  - Export the edited Google Docs back to `scratch/telugu-proofread/` and run a local diff script against the baseline Telugu export so **only the exact verses you edited** are identified, converted back to strict ISO-15919 + Parasavarṇa, reviewed, and patched into `qa-review/<kanda>/sarga-NNN.txt` (leaving all untouched ISO verses intact).
- [ ] **Final re-validation:** Re-run `validate-shlokas.js` across both Kāṇḍas until **0 errors**.

---

## 4. Stage 2 Checklist — Apparatus, Sarga Titles, Colophons & Footnotes

- [ ] **Organize Sundara Kāṇḍa folder:** Move Sundara Kāṇḍa's root-level `qa-review/` tracking/appendix files into `qa-review/sundara-kanda/`.
- [ ] **Sarga titles:** Audit Bāla Kāṇḍa's 77 titles for consistency; draft concise descriptive English titles for Sundara Kāṇḍa's 68 sargas for user review.
- [ ] **Programmatic colophons:** Generate verified Sanskrit ordinal start (`atha <ordinal> sargaḥ`) and end (`ityārṣē śrīmadrāmāyaṇē vālmīkīyē ādikāvyē <kāṇḍē> <ordinal> sargaḥ ||`) colophons in strict ISO-15919 + Parasavarṇa (verify exact template against Gita Press edition).
- [ ] **Footnote curation:** User trims `Foot-Notes` to genuine keepers per sarga (moving simple term definitions into `glossary-terms`); ensure subtle superscript anchors in English meanings only.
- [ ] **Apparatus & prose polish:** Deduplicate and alphabetize `glossary-terms` and thematic appendices; audit `Foot-Notes` for zero publisher names; fix minor prose diacritics (e.g., `kṛpā` → `kr̥pā` in `qa-review/Note-on-This-Edition.md`).
- [ ] **Standardize front/back matter sequence per volume:** Half-Title → Blank → Full Title → Copyright/Colophon (`CC BY-NC-ND 4.0` from `docs/publishing-and-anti-abuse-plan.md`) → Dedication → Note on This Edition → Kāṇḍa Introduction → Pronunciation Guide → Table of Contents → Body (Sarga 1 starting recto, Arabic `1`) → Glossary & Appendices → Final Page (`svasti prajābhyaḥ` + Kalady Press branding).

---

## 5. Stage 3 Checklist — KDP Hardcover Renderer & Pre-Press

- [ ] **Build `src/compile-pdf.js` with dual targets:** KDP Hardcover Interior (`8.25 × 11 in`, asymmetric gutters, clean headers) and Free Web Edition (symmetric margins, non-commercial footer).
- [ ] **On-screen 4-page layout prototype:** Compare Adaptive single-column vs 2-column meanings and Noto Sans vs Serif; inspect combining diacritics (`r̥`, `r̥̄`, `l̥`, `ē`, `ō`) at 400% zoom, End-of-Sarga notes, and start/end colophons.
- [ ] **Compile full volumes (once Stage 1 hits 0 errors):**
  - Confirm both Kāṇḍas stay under **550 pages** (and have an **even** page count).
  - Verify alternating hardcover inside gutters, Roman front matter + Arabic body starting recto, widow/orphan control, pure black text, 100% hard-embedded fonts (`pdffonts`), and embedded PDF metadata (`Author`, `Title`, `Creator: Kalady Press`).
- [ ] **Hardcover wrap covers:** Calculate exact hardcover wrap dimensions (spine width for final cream-paper page count + wrap bleed) from `cover-assets/`.
- [ ] **Pre-press & launch:** Verify in Amazon KDP Print Previewer, inspect a physical author proof copy, then follow the **KDP Live → 48h later Free Website Release** sequence in `docs/publishing-and-anti-abuse-plan.md`.

---

## 6. How to Resume Tomorrow

Open a new session and say:

> **"Continue from `docs/kdp-qa-and-publishing-roadmap.md` — sync Bāla Kāṇḍa Sargas 1–2 fixes and prep Telugu proofread docs for Sarga 3+."**

### 1. Three Quick Gita Press Book Checks Before Syncing Sargas 1–2
- **Bāla 1.64:** Confirm `rāghavaḥ pratyayārthaṁ` vs `rāghavapratyayārthaṁ` (compound).
- **Bāla 1.91:** Confirm `nāryaścāvidhavā nityaṁ` (check what mark appeared at comment `[f]`; avagraha `'` is not grammatically valid after `ā` before `n`).
- **Bāla 2.26 (3rd line):** Confirm exact reading `brahmaṇā samanujñātaḥ sō'pyupāviśadāsanē ||` (`బ్రహ్మణా సమనుజ్ఞాతః సోఽప్యుపావిశదాసనే ||`).

### 2. Confirmed Sargas 1–2 Fixes Ready to Patch into `qa-review/bala-kanda/sarga-001.txt` & `sarga-002.txt` (14 Verses)
- **1.15:** `sarvaśāstrārthatattvajña` → `sarvaśāstrārthatattvajñaḥ`
- **1.25:** Add missing 3rd line `bhrātaraṁ dayitō bhrātuḥ saubhrātramanudarśayan ||` (and update Meaning 25)
- **1.29:** `śr̥ṅgavērapurē` → `śr̥ṅgibērapurē`
- **1.40:** `tatrāgamanamēkāgrē` → `tatrāgamanamēkāgrō`
- **1.62:** Swap lines 1 & 2 (`pratijñātaṁ ca rāmēṇa...` first, `vālinaśca balaṁ...` second; reorder Meaning 62)
- **1.76:** `astrēṇōnmuhamātmānaṁ` → `astrēṇōnmuktamātmānaṁ`
- **1.85:** `abhyaṣiñcatsa laṅkāyāṁ` → `abhiṣicya ca laṅkāyāṁ` (gerund is `abhiṣicya`, not `abhyaṣicya`)
- **1.86:** `varānprāpya` → `varaṁ prāpya`
- **1.87:** `hanumantaṁ` → `hanūmantaṁ`
- **1.90:** `nirāyamō arōgaśca` → `nirāmayō hyarōgaśca`
- **1.97:** `gamiṣyati` → `prayāsyati`
- **1.100:** Format as 4 pāda lines (`|` after line 2, `||` after line 4)
- **2.26:** Add missing 3rd line `brahmaṇā samanujñātaḥ sō'pyupāviśadāsanē ||` (pending confirmation; update Meaning 26)
- **2.42:** Format as 4 pāda lines and remove stray `s` in `manōramaiḥ stadāsya` → `manōramaiḥ` / `tadāsya`
- *Explicitly skip when syncing:* the 6 accidental iPad typos (`1.3` dropped `kaḥ`/`s`, `1.4` `kO`, `1.6` `trī`, `1.18` `priyarśanaḥ`, `1.42` `tuṇī`, `1.70` `tt`), keep space in `1.26` (`prāṇasamā hitā`), and keep comments `[a]` (`1.27` `sampannā`), `[b]` (`1.35` `dharmajña`), `[d]` (`1.63` `āsīnnityam`), `[e]` (`1.88` `sugrīvasahitaśca saḥ`), and `[g]` (`2.23` `mahātējā draṣṭum`) unchanged.

### 3. Proofreading Rules & Option 1 Decision Before Starting Sarga 3+
- **Recommended standard (Option 1):** Keep continuous *saṁhitā-pāṭha* (`sādhuradīnātmā`, `rāmastēṣām`, `rāmō`, `yaśasvinō`) and add clean halanta breaks at unmodified `-n`/`-t`/`-d` word boundaries (e.g., `sōmavat priyadarśanaḥ`, `dyutimān dhr̥timān vaśī`, `daṇḍakān pravivēśa`) to eliminate 3-consonant stacked Telugu *ottus* (`త్ప్రి`, `న్ప్ర`, `త్త్రి`), then optionally refresh the unreviewed Drive docs (listed in `scratch/telugu-proofread/manifest.json`).
- **iPad proofreading checklist for Sargas 3–77 & Sundara Kāṇḍa:**
  1. Follow **Gita Press** over TTD YouTube captions.
  2. Ignore TTD un-sandhied `-aḥ` / `ః` / `త్` differences (`rāmaḥ`, `yaśasvinaḥ`, `mahātējāḥ`, `āsīt`).
  3. Ignore Gita Press syllable-8 pāda pauses (`sādhuḥ adīnātmā`, `rāmaḥ tēṣām`) and optional `ḥ s` vs `ss` / `śś`.
  4. **Do NOT manually split words on iPad** — focus strictly on letter/vowel typos, missing/swapped lines, and genuine Gita Press *pāṭha-bhedas*.
