# Publishing & Anti-Abuse Strategy (Free Digital + At-Cost KDP Print)

This document outlines the licensing, formatting, and launch strategy for publishing the Rāmāyaṇa project as a **100% free digital resource** (Read Online + Free Downloadable PDF) and a **zero-profit (at-cost) Amazon KDP print edition**, while preventing automated piracy, commercial paywalling, and Amazon KDP duplicate-content flags.

---

## 1. Licensing Strategy: Free to Share, Forbidden to Sell (`CC BY-NC-ND 4.0`)

While Vālmīki’s original Sanskrit text is public domain scripture, **this specific edition**—including the modern English translations, ISO-15919 + *parasavarṇa* typesetting, structural layout, and curated appendices—is an original derivative work.

Instead of releasing under "No Copyright / Public Domain (CC0)" (which legally permits bad actors to re-upload your exact PDF to Amazon KDP for profit or alter translations under your imprint name), release the work under **Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (`CC BY-NC-ND 4.0`)**:

* **100% Free for Devotees & Readers:** Anyone can freely download, read, print at home, distribute at temples, share via WhatsApp/Telegram, or use in study/*pārāyaṇa* groups at zero cost.
* **Non-Commercial (`NC`):** Strictly prohibits anyone from selling the PDF, uploading it to commercial print/eBook platforms (Amazon KDP, Apple Books, Google Play), or locking the text behind paid apps/ad-farms.
* **No Derivatives (`ND`):** Prevents third parties from altering the translations or corrupting the Sanskrit text while distributing the work under your name/imprint.

---

## 2. Two Distinct PDF Builds (KDP Interior vs. Free Web Edition)

Never upload the raw KDP print-interior PDF directly to the public website. Maintain two build targets in the rendering pipeline:

| Feature | 1. KDP Print Interior PDF | 2. Website Free Digital PDF |
| :--- | :--- | :--- |
| **Margins & Layout** | Asymmetric (inner gutter + outer margins for physical book binding and trim size) | Symmetric margins (optimized for tablets, laptops, and standard home A4/Letter printing) |
| **Page Footer** | Clean page numbers / running headers only | Subtle running footer on every page: *"Free Digital Edition • [your-website.org] • Not for Commercial Sale"* |
| **Why It Protects You** | Meets Amazon KDP strict print specifications without watermarks | Completely ruins the file for automated KDP pirate bots (Amazon rejects print uploads stamped *"Free Digital Edition — Not for Commercial Sale"* on every page) |

---

## 3. Ready-to-Use Colophon / Copyright Page Template

Place this block on the copyright page (front matter, page 2 or 3) of both the **KDP Print Edition** and the **Free Digital PDF**:

```text
Śrīmad Vālmīki Rāmāyaṇam — [Kāṇḍa Name]
Sanskrit Text (ISO-15919 & Parasavarṇa) with Modern English Translation & Appendices

Translation, Typesetting, Layout & Appendices © 2026 [Kalady Press / Your Name]
Offered as Vidyā-Dāna (Free Gift of Sacred Knowledge).

License: Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 (CC BY-NC-ND 4.0)
• You are free to download, print, and share this work unchanged for any non-commercial,
  educational, or devotional purpose with attribution.
• Commercial sale, paywalling, alteration of text, or unauthorized uploading to third-party
  print-on-demand or eBook platforms (including Amazon KDP) is strictly prohibited.

Official Print Edition ISBN: [Insert KDP Print ISBN]
Official Free Digital & Online Edition: https://[your-website-domain]
Contact / Verification: [contact@your-website-domain]
```

---

## 4. Launch Order (Preventing KDP Automated Account Flags)

Amazon runs automated web crawlers to check if newly uploaded KDP books were scraped from free websites. Follow this exact launch sequence for every volume:

1. **Step 1 — Publish on Amazon KDP First:**
   Upload the KDP Print Interior PDF and cover to Amazon KDP and hit **Publish**.
2. **Step 2 — Wait for "Live" Status (24–48 Hours):**
   Wait until the book passes KDP review, goes **Live** on Amazon, and receives its permanent **ASIN** and **Publication Date** timestamp in Amazon's database.
3. **Step 3 — Publish the Free PDF & Read-Online Version on Your Website:**
   Once the KDP edition is live, publish the Read-Online chapters and the Free Digital PDF on your website, and link directly to your official Amazon KDP listing (quoting the official ASIN and ISBN).

*Why this sequence matters:* Because your KDP publication timestamp predates the public web availability of the text, Amazon's automated scanners recognize your KDP listing as the primary original source, and any subsequent uploader is automatically flagged as the duplicate.

---

## 5. How to Prove Ownership & Take Down Copycats (5-Point Evidence Checklist)

If a third party ever copies your PDF or scrapes your website to publish on KDP (or if Amazon KDP requests verification of publishing rights), you have 5 undeniable proofs of ownership:

1. **Website-to-KDP Cross-Linking (Primary Check):**
   * Your official website (`https://[your-website-domain]`) explicitly lists your KDP Publisher/Imprint name, your KDP ISBN/ASIN, and your contact email (`contact@your-website-domain`, matching your KDP account or verified on your site's About/Colophon page).
   * When an Amazon reviewer checks the website URL, they immediately see your website endorsing your specific KDP ASIN/ISBN—not the pirate's.
2. **KDP Publication Timestamp:**
   * Because you published on KDP 24–48 hours before releasing the web version, your KDP ASIN holds the earliest publication date in Amazon's system.
3. **Git Repository & Build Pipeline Source Files:**
   * Pirates only possess the flattened final output (PDF or scraped HTML). You possess the timestamped Git commit history (`ramayana-project`), raw sarga translation working files (`qa-review/`), and rendering scripts (`kalady.renderer`).
4. **Embedded Colophon & ISBN Inside the PDF:**
   * The front matter of the PDF itself names your website domain, imprint, and official KDP ISBN.
5. **Embedded PDF Metadata Fingerprint:**
   * Embed `Author`, `Title`, `Creator` (`Kalady Press`), and custom document metadata inside the generated PDF properties during compilation so ownership remains in the file headers even if a cover page is stripped.
