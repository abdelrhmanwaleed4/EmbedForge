// exporter.js — build a standalone, self-contained HTML report of a log.
// Pure module: takes the CSS as a string so it works in the browser and in Node tests.

import { renderModel, renderHeader } from './render.js';
import { escapeHtml } from './markdown.js';

/**
 * Build a complete standalone HTML document for the given model.
 * The result works offline: styles are inlined, avatars are generated,
 * and nothing is fetched from the network.
 *
 * @param {object} model parsed (and optionally redacted) log model
 * @param {string} css the app's stylesheet text
 * @param {{lang?:string, t?:object, redactionCounts?:object}} opts
 * @returns {string} full HTML document
 */
export function buildStandaloneHtml(model, css, opts = {}) {
  const lang = opts.lang === 'ar' ? 'ar' : 'en';
  const t = opts.t || {};
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const body = renderHeader(model, { lang, t, redactionCounts: opts.redactionCounts }) + renderModel(model, { lang, t });
  const generated = new Date().toISOString();

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${escapeHtml(model.channel ? `#${model.channel}` : 'LogLens export')}</title>
<style>
${css}
body{padding:24px;max-width:980px;margin:0 auto}
.export-note{margin:16px 0 32px;padding:10px 14px;border-radius:8px;background:var(--bg-alt);color:var(--text-dim);font-size:13px}
</style>
</head>
<body>
${body}
<footer class="export-note">${escapeHtml(t.exportedBy || 'Generated locally with LogLens.')} · ${escapeHtml(generated)}</footer>
</body>
</html>`;
}
