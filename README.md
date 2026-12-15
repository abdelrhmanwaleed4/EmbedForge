# EmbedForge Studio

Design Discord embeds for any channel. Start with one of **28 presets in 8 categories**, edit it with a live preview, then export discord.js v14, discord.py 2.x, or Discord API JSON. The studio runs in the browser and never sends to Discord.

[اقرأ بالعربية](README.ar.md)

## Open the studio

**Run it from the GitHub download (no install):**

1. At the top of this repository, choose **Code → Download ZIP**.
2. Extract the ZIP, then open the extracted `EmbedForge-main` folder.
3. Double-click [`EmbedForge-Studio.html`](EmbedForge-Studio.html) to open the standalone studio in your browser.

Don't double-click `index.html`: it is the source entry point, and browsers can block its JavaScript when opened as a local file. If you're working on the source, run a static server in the project folder instead:

```sh
python3 -m http.server 8000
# Open http://localhost:8000
```

## What you can make

| Category | Examples |
| --- | --- |
| Community | Welcome card, rules, roles, FAQ |
| Updates | Announcement, patch notes, maintenance |
| Support | Ticket panel, bug report, ticket resolved |
| Events | Event invite, giveaway, tournament |
| Engagement | Poll, suggestions, milestone |
| Operations | Status, incident, staff handoff, schedule |
| Moderation | Ban, timeout, warning, deleted message, join |
| Showcase | Project, live stream, resource |

Search in either language. Edit the title, author, text, color, fields and their order, timestamps, and media links. The preview shows media placement without loading external image URLs. Invalid limits or links block export; paste a supported single-embed JSON object or a payload with one embed to edit it visually. The UI is available in English and Arabic with a right-to-left layout.

The separate **Log viewer** opens a [DiscordChatExporter](https://github.com/Tyrrrz/DiscordChatExporter) JSON export locally, with search, anonymization, pattern-based scrubbing and downloadable HTML/JSON. Scrubbing can miss content. Read the complete output before sharing it.

## Bot spotlight and contact

**[FVox](https://fvox-dashboard.vercel.app)** is a Discord bot for moderation, tickets, server logs, and more. Try the Ticket panel template for a setup like FVox.

Questions, ideas or feedback? Find Abdelrahman’s contact links on [his site](https://abdelrhman-hub.vercel.app).

## Development

The source is plain HTML, CSS, and JavaScript with no runtime dependencies. To run tests and optionally build a single-file offline release asset:

```sh
node tests/run-tests.mjs
# For the UI self-test, serve the source and open /?selftest=1.
# Optional offline asset build (Node/npm downloads a pinned bundler if needed):
node scripts/build-offline.mjs EmbedForge-Studio.html
```

Embed drafts and log files are processed locally. The studio does not require a login or token and does not automatically load external images. External links open only when you choose them. The generated code is shown as text; it runs only if you put it in your own bot or API workflow. This preview is not an exact copy of every Discord client.

MIT, see [LICENSE](LICENSE).
