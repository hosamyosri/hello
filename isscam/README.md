# isScam? 🛡️

**isScam?** is a mobile app that helps people check whether a message, link, phone number or email is a scam — instantly and privately.

Paste a suspicious SMS, WhatsApp message, URL, phone number or sender email and get:

- a **risk score (0–100)** with an animated gauge
- a clear verdict: **Looks Safe**, **Be Careful** or **Likely a Scam**
- the **red flags** that were detected, ranked by severity, with plain-language explanations
- **what to do next**, tailored to the type of scam

## Features

| Tab | What it does |
| --- | --- |
| **Check** | Paste or type content, pick a type (Message / Link / Phone / Email), tap *Check now*. One-tap clipboard paste and ready-made examples. |
| **History** | Every check you’ve done, with Scam / Suspicious / Safe counters and filters. |
| **Report** | Submit a scam you received (type, source channel, notes). If you lost money it shows urgent next steps. |
| **Learn** | Golden rules plus the most common scam types and their warning signs. |

### What the detector looks for

- **Messages:** urgency, account threats, requests for passwords/OTP/CVV, prizes, fake deliveries, gift-card/crypto payments, investment and job promises, government impersonation, “Hi Mum” new-number scams, secrecy, romance patterns, links inside the text.
- **Links:** brand impersonation (`paypal-secure-login.xyz`), look-alike spellings (`paypa1.com`, `arnazon.com`), raw IP addresses, the `@` trick, URL shorteners, high-risk domain endings, stacked sub-domains, non-HTTPS.
- **Phone numbers:** premium-rate and “Wangiri” prefixes, invalid lengths, spoof-like patterns.
- **Emails:** brands sending from free webmail, non-official brand domains, fake “support” addresses.

All analysis runs **on the device**: nothing is uploaded. History and reports are stored locally with AsyncStorage.

> Reports are stored on the device for now. To build a shared community scam database, connect `addReport` in `src/lib/store.tsx` to a backend (e.g. Supabase or Firebase).

## Tech stack

- [Expo](https://expo.dev) SDK 58 + React Native 0.88, TypeScript
- Expo Router (file-based navigation, bottom tabs)
- `expo-linear-gradient`, `react-native-svg` (risk gauge), `expo-haptics`, `expo-clipboard`, `@expo/vector-icons`
- `@react-native-async-storage/async-storage` for local history

## Getting started

```bash
npm install
npx expo start        # then press i (iOS), a (Android) or scan the QR code with Expo Go
npm run web           # run in the browser
npm run typecheck     # TypeScript
npm run test:analyzer # sanity tests for the scam detector (Node 22.18+)
```

## Publishing to the App Store / Google Play

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform all
npx eas-cli@latest submit --platform all
```

Bundle identifiers are set to `com.isscam.app` in `app.json`. Change them to your own before publishing.

## Project structure

```
src/
  app/
    _layout.tsx          # root stack + providers
    result.tsx           # scan result screen
    (tabs)/
      _layout.tsx        # bottom tab bar
      index.tsx          # Check (home)
      history.tsx
      report.tsx
      learn.tsx
  components/            # RiskGauge, PageHeader, HistoryItem, buttons & cards
  lib/
    analyzer.ts          # the scam-detection engine
    store.tsx            # history & reports (AsyncStorage)
    theme.ts             # colors, gradients, radii
scripts/test-analyzer.mjs
```

## Disclaimer

isScam? uses pattern analysis and cannot guarantee accuracy. When in doubt, contact the organisation directly through its official channels.
