# Little Star Chinese (小星星中文学习岛 · Overseas Heritage Edition)

Self-paced Mandarin reading, character literacy, and 20-minute daily habit web/PWA app for overseas Chinese heritage families (ages 5–10). Built in a standalone repository isolated from the domestic `little-star-learning` release.

## Key Overseas Features (Path C P0)

- **Simplified & Traditional Chinese Toggle (`简体 / 繁體`)**: Powered by `opencc-js/cn2t` with automatic `zh-TW` Mandarin TTS voice preference in Traditional mode.
- **Heritage Starter (Level 0–1) + Grade 2 Full Bank**: Smooth 100–300 character starter deck (`public/bank_heritage_starter.json`) with 15 everyday overseas-life tap-each-sentence stories, plus 1-tap upgrade to the full Grade 2 bank (`public/bank_g2.json`).
- **COPPA 2026 Compliance**:
  - Static crawlable [Privacy Policy](public/privacy.html) and [Terms & 30-Day Refund Policy](public/terms.html)
  - Zero ads, zero third-party ad/analytics SDKs (enforced by automated guardrail tests)
  - Mandatory 18+ parental consent checkbox on cloud signup
  - Randomized adult arithmetic **Parental Gate** before Parent Center, billing checkout, or data deletion
  - One-click **Permanently Delete All Family Data** (`deleteAllFamilyData`)
- **English-First Bilingual Parent Center**: Instant `EN / 中文` switch for weekly progress reports, focus subject controls, backups, billing, and privacy controls.
- **USD Anti-Subscription-Fatigue Billing Interface**: Supports Creem / Lemon Squeezy / Paddle / Stripe checkout links via `.env` (`VITE_CHECKOUT_URL_LIFETIME`, `VITE_CHECKOUT_URL_ANNUAL`) + `LSC-XXXX-XXXX` pass-code activation.
- **GEO-Ready Static Discovery Pages**: English `index.html` (`WebApplication` + `FAQPage` JSON-LD), `/guide/`, `/guide/vs-ihuman-lingoace.html`, `/guide/heritage-chinese-reading.html`, `/llms.txt`, `robots.txt` (explicitly welcoming `OAI-SearchBot`, `PerplexityBot`, `Bingbot`, `Googlebot`), and `sitemap.xml`.

## Local Development

```sh
npm ci
npm run dev
```

## Verification & Build

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

## Enabling USD Checkout

Copy `.env.example` to `.env.local` (or set repository variables in GitHub Actions / Vercel) and fill in your Creem / Lemon Squeezy / Paddle / Stripe checkout links:

```sh
VITE_PAYMENT_PROVIDER=creem
VITE_CHECKOUT_URL_LIFETIME=https://...
VITE_CHECKOUT_URL_ANNUAL=https://...
VITE_SUPPORT_EMAIL=hello@littlestarchinese.com
```
