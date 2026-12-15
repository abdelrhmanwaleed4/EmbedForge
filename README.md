# EmbedForge 🛠️

**Discord log embed composer — private, local, bilingual (English / العربية)**

EmbedForge lets you design the moderation-log embeds your Discord bot sends — bans, timeouts, warnings, deleted-message logs, join logs — with a live Discord-style preview, and gives you ready-to-copy **discord.js (EmbedBuilder) code** or **Discord API JSON**. No token, no Discord login, no server: everything runs in your browser.

[النسخة العربية من هذا الملف](README.ar.md)

## Why EmbedForge

Bot developers usually build log embeds by editing code, restarting the bot, and eyeballing the result in a test server. EmbedForge closes that loop:

- **Live preview** that looks like Discord's dark chat: color bar, author, fields (inline or stacked), footer, timestamp — updating on every keystroke.
- **Moderation log templates** in English and Arabic: ban, timeout, warning, deleted message, member joined. Pick one, edit anything, make it yours.
- **Real Discord limits built in.** Title 256, description 4096, 25 fields, 6000 total characters — the composer counts and warns before Discord rejects your embed.
- **Copy-paste output.** One click copies valid discord.js v14 `EmbedBuilder` code or raw API embed JSON. Nothing is ever sent anywhere — there is no send button and no network call.
- **Bilingual to the core.** The whole UI flips between English and Arabic with proper RTL layout, and every piece of content gets its own direction detection.

## Bonus: log viewer

The second tab turns a [DiscordChatExporter](https://github.com/Tyrrrz/DiscordChatExporter) JSON export into a readable Discord-style page with search, and exports a standalone offline HTML report or JSON.

It includes optional anonymization (stable `Member 1`, `Member 2`… labels) and pattern-based scrubbing of tokens, webhook URLs, invite links, snowflake IDs, and emails. **That scrubbing is a convenience, not a guarantee:** it only catches what its patterns recognize, and it can miss obfuscated or unusual data. Always review the output yourself before sharing a log.

## Quick start

```bash
# any static server works; or just double-click index.html
python3 -m http.server 8000
# open http://localhost:8000
```

## Development

No build step. Plain ES modules.

```
index.html          app shell (composer + viewer tabs)
css/app.css         Discord-inspired dark theme (RTL-aware, logical properties)
js/composer.js      embed model, moderation templates, limit validation, code generation
js/render.js        model → safe HTML strings (shared by preview, viewer, and export)
js/markdown.js      safe Discord-markdown subset (escapes first, always)
js/parser.js        DiscordChatExporter JSON → normalized model (viewer)
js/redact.js        pattern scrubbing + anonymizer (viewer)
js/rtl.js           per-message Arabic/Latin direction detection
js/exporter.js      standalone offline HTML report builder (viewer)
js/i18n.js          English + Arabic UI strings
tests/run-tests.mjs  assertion suite for every pure module
tests/browser-selftest.js  in-page end-to-end UI test (open the app with ?selftest=1)
tests/cdp-clipboard-test.mjs  DevTools-protocol check of the edit/preview/copy flow
sample/             a fictional mixed Arabic/English mod-log (all identities invented)
```

Run the tests:

```bash
node tests/run-tests.mjs
# and open http://localhost:8000/?selftest=1 for the in-browser UI test
```

## Security model

- No external requests: avatars are generated locally, no CDN fetches, `referrer: no-referrer`.
- Content is HTML-escaped **before** any markdown formatting, so neither an embed field nor a chat log can inject markup.
- Generated code is text you copy yourself; EmbedForge never sends anything to Discord.

## Roadmap ideas

- More template packs (welcome cards, tickets, giveaways)
- Import an existing API JSON embed to edit it visually
- Slash-command builder for log configuration
- Persian/Urdu direction support (same detection engine)

## License

MIT — see [LICENSE](LICENSE).
