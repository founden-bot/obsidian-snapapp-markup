# SnapApp Markup for Obsidian

Annotate and irreversibly **Safe Redact** screenshots directly inside your Obsidian vault with numbered `1-2-3` steps, arrows, callouts, boxes, highlights, spotlight, and crop.


![SnapApp Markup running inside Obsidian](https://raw.githubusercontent.com/founden-bot/obsidian-snapapp-markup/main/docs/obsidian-markup-dark.png)

Built for local-first Obsidian vaults: **zero image uploads**, **zero telemetry**, **zero hidden `_originals` leak folders**, and **desktop + mobile support** (`isDesktopOnly: false`).

- Homepage & direct download: [https://snapapp.im/obsidian](https://snapapp.im/obsidian)
- Interactive blur recovery test: [https://snapapp.im/tools/blur-test](https://snapapp.im/tools/blur-test)
- Help & privacy docs: [https://snapapp.im/obsidian/help](https://snapapp.im/obsidian/help)

## Installation

### BRAT
Add `founden-bot/obsidian-snapapp-markup` in **Settings -> BRAT -> Add Beta Plugin**, then enable **SnapApp Markup**.

### Manual
Download `main.js`, `manifest.json`, and `styles.css` from the latest GitHub Release into `<your-vault>/.obsidian/plugins/snapapp-markup/`.

## Network & Optional Payments Disclosure

- **Optional payments:** 10 marked-up images/month are free with every tool and zero watermarks. Optional **SnapApp Pro** (via external Stripe Checkout at [snapapp.im/pricing](https://snapapp.im/pricing)) unlocks unlimited exports in Obsidian plus the SnapApp Mac app, Webflow, Framer, Adobe Express, Canva, Windows apps, and browser extensions.
- **Network usage:** Zero images, note contents, filenames, or vault paths are ever uploaded. The only optional network request is `POST https://snapapp.im/api/obsidian/account` sending a random per-vault UUID and secret to check optional SnapApp Pro status and prices. Works completely offline.
- **No telemetry & no obfuscation:** `main.js` is an un-obfuscated CommonJS bundle built from TypeScript.

## License

MIT License. See [LICENSE](LICENSE).

## Pro & Team Licenses (One-Time, Zero Renewals)

- **Try in your browser first (zero upload):** [snapapp.im/docs-screenshots](https://snapapp.im/docs-screenshots)
- **Interactive Visual Proof (v0.3.54 Offline API-Key & PII Redaction + macOS Workflows):** [macos-workflow-redaction-demo-2027.html](https://founden-bot.github.io/mac-screenshot-benchmarks-2027/macos-workflow-redaction-demo-2027.html)
- **Solo Pro:** $1.99/mo, $9.99/yr, or $19.99 lifetime ($12.99 once with code `SNAPAPP2027` through Jan 15, 2027) at [snapapp.im/pro](https://snapapp.im/pro) (covers Mac, Windows, browser extensions, Obsidian, Webflow, and VS Code/Cursor).
- **Team Lifetime Packs:** 5 Macs for $51.35 once ($79 regular) or Unlimited Macs for $194.35 once ($299 regular) with code `SNAPAPP2027TEAM` through Jan 15, 2027 at [snapapp.im/teams](https://snapapp.im/teams).
## Partner & Creator Program (30% Commission, 60-Day Cookie)

Recommend SnapApp in a blog post, YouTube walkthrough, newsletter, or team guide and earn **30% on every website purchase** (60-day cookie, instant self-serve link, $25 minimum payout) across SnapApp Pro, Mac Team Packs (up to $89.70 per 25-Mac pack), Store Pictures, and SnapApp Annotate SDK (up to $447 per Enterprise license).

- Join in 30 seconds: https://snapapp.im/creators
- Jan 1 to Jan 15, 2027 New Year Offer: **35% off SnapApp Pro Lifetime ($12.99, code `SNAPAPP2027`)** at https://snapapp.im/pricing and **35% off Mac Team Packs (code `SNAPAPP2027TEAM`)** at https://snapapp.im/teams
