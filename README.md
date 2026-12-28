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
- **Solo Pro Lifetime:** $9.99 once through December 31 ($19.99 regular) at [snapapp.im/pricing](https://snapapp.im/pricing) (covers Mac, Windows, browser extensions, Obsidian, Webflow, and VS Code/Cursor).
- **Team Lifetime Packs:** 5 people for $39.50 once ($79 regular), 10 for $69.50 once ($139 regular), or everyone at your company for $149.50 once ($299 regular) at [snapapp.im/teams](https://snapapp.im/teams).
