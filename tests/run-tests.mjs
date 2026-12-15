// EmbedForge test suite — run with: node tests/run-tests.mjs
// Covers the pure modules: composer, parser, rtl, redact, markdown, render, exporter.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { parseLog } from '../js/parser.js';
import { textDirection, hasArabic } from '../js/rtl.js';
import { redactText, redactModel } from '../js/redact.js';
import { escapeHtml, renderMarkdown } from '../js/markdown.js';
import { renderModel, renderHeader, renderEmbed, initials, avatarColor } from '../js/render.js';
import { buildStandaloneHtml } from '../js/exporter.js';
import { t } from '../js/i18n.js';
import {
  TEMPLATES, templateByKey, emptyEmbed, validateEmbed,
  toApiJson, toApiJsonString, toDiscordJs, toDiscordPy, fromApiJson, LIMITS,
} from '../js/composer.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
let passed = 0;
let failed = 0;

function check(name, cond) {
  if (cond) { passed += 1; console.log(`  ok  ${name}`); }
  else { failed += 1; console.error(`FAIL  ${name}`); }
}

// ---------- composer: templates ----------
check('composer: 28 unique templates in 8 categories', TEMPLATES.length === 28 && new Set(TEMPLATES.map((item) => item.key)).size === 28 && new Set(TEMPLATES.map((item) => item.group)).size === 8);
check('composer: 5 moderation templates retained', TEMPLATES.filter((item) => item.group === 'moderation').length === 5);
check('composer: every template has EN+AR names', TEMPLATES.every((x) => x.names.en && x.names.ar));
check('composer: templateByKey finds ban', templateByKey('ban').key === 'ban');
check('composer: unknown template returns null', templateByKey('nope') === null);
const banEn = templateByKey('ban').prefill('en');
const banAr = templateByKey('ban').prefill('ar');
check('composer: EN ban prefill is English', banEn.title === 'Member banned');
check('composer: AR ban prefill is Arabic', banAr.title === 'تم حظر عضو');
check('composer: prefills pass validation', TEMPLATES.every((x) => validateEmbed(x.prefill('en')).length === 0 && validateEmbed(x.prefill('ar')).length === 0));

// ---------- composer: validation ----------
check('composer: empty embed is valid', validateEmbed(emptyEmbed()).length === 0);
const tooLong = { ...emptyEmbed(), title: 'x'.repeat(LIMITS.title + 1) };
check('composer: over-limit title flagged', validateEmbed(tooLong).some((p) => p.startsWith('Title')));
const tooManyFields = { ...emptyEmbed(), fields: Array.from({ length: 26 }, (_, i) => ({ name: `f${i}`, value: 'v', inline: false })) };
check('composer: >25 fields flagged', validateEmbed(tooManyFields).some((p) => p.includes('Too many')));
check('composer: bad color flagged', validateEmbed({ ...emptyEmbed(), color: 'red' }).some((p) => p.includes('hex')));
const hugeTotal = { ...emptyEmbed(), description: 'x'.repeat(4000), footer: 'x'.repeat(2001) };
check('composer: footer + total limits flagged', validateEmbed(hugeTotal).length >= 1);

// ---------- composer: code generation ----------
const js = toDiscordJs(banEn);
check('codegen: discord.js imports EmbedBuilder', js.includes("require('discord.js')"));
check('codegen: color as hex int', js.includes('.setColor(0xED4245)'));
check('codegen: title escaped safely', toDiscordJs({ ...emptyEmbed(), title: 'he said "hi"' }).includes('he said \\"hi\\"'));
check('codegen: fields emitted', js.includes('.addFields(') && js.includes('"Member"'));
check('codegen: timestamp toggle respected', !toDiscordJs({ ...banEn, showTimestamp: false }).includes('.setTimestamp()'));

const api = toApiJson(banEn);
check('codegen: API color is decimal int', api.color === 0xED4245);
check('codegen: API fields shape', Array.isArray(api.fields) && api.fields[0].name === 'Member' && api.fields[0].inline === true);
check('codegen: API wraps in embeds array', JSON.parse(toApiJsonString(banEn)).embeds.length === 1);
check('codegen: empty fields omitted', !('fields' in toApiJson(emptyEmbed())));
check('codegen: valid JSON', (() => { try { JSON.parse(toApiJsonString(banAr)); return true; } catch { return false; } })());

check('discord.py flags and fields are rendered', toDiscordPy(banEn).includes('inline=True') && toDiscordPy(banEn).includes('timestamp=discord.utils.utcnow()'));
const sampleImage = { ...banEn, image: 'https://example.com/image.png', thumbnail: 'https://example.com/mark.png' };
const iso = '2026-12-15T07:45:00.000Z';
const imported = fromApiJson(toApiJsonString(sampleImage, iso));
check('image export in all 3 formats', JSON.parse(toApiJsonString(sampleImage)).embeds[0].image.url === sampleImage.image && toDiscordJs(sampleImage).includes('.setImage(') && toDiscordPy(sampleImage).includes('.set_image('));
check('single embed JSON round-trip preserves media/fields/timestamp', toApiJsonString(imported, imported.timestamp) === toApiJsonString(sampleImage, iso));
check('raw embed input accepted', fromApiJson('{"title":"Hi"}').title === 'Hi');
check('bad links are rejected', validateEmbed({ ...banEn, thumbnail: 'javascript:example' }).length > 0 && validateEmbed({ ...banEn, image: 'https://name:secret@example.com/photo' }).length > 0);
check('incomplete fields are blocked', validateEmbed({ ...emptyEmbed(), fields: [{ name: 'Some title', value: '', inline: false }] }).length === 1);
check('blank field UI rows are left out of exports', !toApiJson({ ...emptyEmbed(), fields: [{ name: '', value: '', inline:false }] }).fields);
for (const raw of ['[]','null','{"embeds":[]}', '{"embeds":[{},{}]}','{"color":16777216}','{"timestamp":"?"}','{"footer":{"text":"hi","icon_url":"https://example.com"}}','{"url":"javascript:example"}']) {
  check(`import rejects invalid/unsupported JSON ${raw}`, (() => { try { fromApiJson(raw); return false; } catch { return true; } })());
}

// ---------- parser ----------
const sample = JSON.parse(readFileSync(join(root, 'sample/sample-log.json'), 'utf8'));
const model = parseLog(sample);
check('parser: parses 7 messages', model.messages.length === 7);
check('parser: guild name', model.guild === 'Nebula Lounge');
check('parser: channel name', model.channel === 'mod-log');
check('parser: participants counted', model.participants.length === 4);
check('parser: date range ordered', model.dateRange.start < model.dateRange.end);
check('parser: bot flag', model.messages.find((m) => m.id === '910000000000000105').author.isBot === true);
check('parser: embed fields normalized', model.messages[4].embeds[0].fields.length === 4);
check('parser: bare array accepted', parseLog([{ timestamp: '2026-01-01T00:00:00Z', content: 'hi', author: { name: 'x' } }]).messages.length === 1);
check('parser: rejects junk', (() => { try { parseLog('{"nope":1}'); return false; } catch { return true; } })());

// ---------- rtl ----------
check('rtl: Arabic detected rtl', textDirection('تمام، هبدأ أراجع التقارير') === 'rtl');
check('rtl: English detected ltr', textDirection('Starting tonight review') === 'ltr');
check('rtl: mixed majority Arabic', textDirection('شغل عالي كالعادة 😂 عينك على روم') === 'rtl');
check('rtl: mixed majority Latin', textDirection('muted for 24h تم') === 'ltr');
check('rtl: empty is ltr', textDirection('') === 'ltr');
check('rtl: hasArabic works', hasArabic('مرحبا') && !hasArabic('hello'));

// ---------- redact ----------
// Generate a synthetic shape at runtime. No usable credentials are stored in this test.
const tokenMarker = 'Sample';
const fakeToken = ['A'.repeat(24), tokenMarker, 'Z'.repeat(30)].join('.');
const dirty = `token ${fakeToken} invite https://discord.gg/spamserver-example id 812345678901234567 mail me@example.com hook https://discord.com/api/webhooks/123/abc`;
const { text: cleaned, counts } = redactText(dirty);
check('redact: token removed', !cleaned.includes(tokenMarker) && counts.token === 1);
check('redact: invite removed', !cleaned.includes('spamserver-example') && counts.invite === 1);
check('redact: snowflake masked', !cleaned.includes('812345678901234567') && counts.snowflake >= 1);
check('redact: email hidden', !cleaned.includes('me@example.com') && counts.email === 1);
check('redact: webhook removed', !cleaned.includes('api/webhooks') && counts.webhook === 1);

const { model: anon, redactionCounts } = redactModel(model, { anonymize: true });
const names = new Set(anon.messages.map((m) => m.author.name));
check('redact: anonymized names', [...names].every((n) => n.startsWith('Member ')));
check('redact: anonymization stable per author', anon.messages[0].author.name === anon.messages[2].author.name);
check('redact: model untouched by anonymize', model.messages[0].author.name === 'Kite');
check('redact: sample invite counts aggregated', (redactionCounts.invite || 0) >= 1);
const modelWithSyntheticToken = { ...model, messages: model.messages.map((m, i) => i === 0 ? { ...m, content: `${m.content} ${fakeToken}` } : m) };
const simulated = redactModel(modelWithSyntheticToken, { anonymize: true });
check('redact: synthetic token counts aggregated', (simulated.redactionCounts.token || 0) >= 1);
check('redact: reply links survive anonymize', (renderModel(anon, { lang: 'en', t: t('en') }).match(/reply-line/g) || []).length === 2);
check('redact: anonymized members get distinct colors', new Set(anon.messages.map((m) => m.author.color)).size >= 3);

// ---------- markdown ----------
check('md: escapes HTML', renderMarkdown('<script>alert(1)</script>').includes('&lt;script&gt;'));
check('md: bold', renderMarkdown('**hi**') === '<strong>hi</strong>');
check('md: code block survives newlines', renderMarkdown('```\na\nb\n```').includes('a\nb'));
check('md: spoiler', renderMarkdown('||secret||').includes('class="spoiler"'));
check('md: link', renderMarkdown('go https://example.com now').includes('href="https://example.com"'));
check('md: no raw script through content with formatting', !renderMarkdown('**<img src=x onerror=alert(1)>**').includes('<img'));

// ---------- render ----------
const html = renderModel(model, { lang: 'en', t: t('en') });
check('render: contains author', html.includes('Kite'));
check('render: rtl dir on Arabic message', /<div class="msg-content" dir="rtl">تمام/.test(html));
check('render: bot tag', html.includes('bot-tag'));
check('render: embed rendered', html.includes('AutoMod Daily Summary'));
check('render: attachment chip', html.includes('mute-proof.png'));
check('render: reactions rendered', html.includes('reaction-count'));
check('render: compact grouping applied', (html.match(/avatar-spacer/g) || []).length >= 1);
check('render: search filter narrows', renderModel(model, { lang: 'en', t: t('en'), query: 'سبام' }).split('<article').length - 1 === 1);
check('render: no injection from content', !html.includes('<script>'));
check('render: initials', initials('Raven Moon') === 'RM' && initials('juna') === 'J');
check('render: avatar color deterministic', avatarColor('juna') === avatarColor('juna'));
check('render: standalone embed preview', renderEmbed(banEn).includes('Member banned'));

const header = renderHeader(model, { lang: 'ar', t: t('ar') });
check('render: header stats in Arabic', header.includes('رسالة') && header.includes('عضو'));

// ---------- exporter ----------
const css = readFileSync(join(root, 'css/app.css'), 'utf8');
const standalone = buildStandaloneHtml(anon, css, { lang: 'ar', t: t('ar'), redactionCounts });
check('export: full document', standalone.startsWith('<!doctype html>') && standalone.includes('</html>'));
check('export: rtl document for Arabic', standalone.includes('<html lang="ar" dir="rtl">'));
check('export: styles inlined', standalone.includes(':root'));
check('export: anonymized in export', standalone.includes('Member 1') && !standalone.includes('kite'));
check('export: secrets do not survive', !standalone.includes(tokenMarker) && !standalone.includes('spamserver-example') && !standalone.includes('812345678901234567'));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
