// app.js — wires the UI to the pure modules. Browser-only entry point.
// Two tabs: Embed composer (core) and Log viewer (optional extra).

import { parseLog } from './parser.js';
import { redactModel } from './redact.js';
import { renderModel, renderHeader, renderEmbed, avatarColor, initials } from './render.js';
import { buildStandaloneHtml } from './exporter.js';
import { t } from './i18n.js';
import { LIMITS, TEMPLATES, templateByKey, emptyEmbed, validateEmbed, toDiscordJs, toDiscordPy, toApiJsonString, fromApiJson, validHttpUrl } from './composer.js';
import { GROUPS } from './library.js';
import { escapeHtml } from './markdown.js';

const $ = (id) => document.getElementById(id);
const els = {
  tabComposer: $('tab-composer'),
  tabViewer: $('tab-viewer'),
  composerPane: $('composer-pane'),
  viewerPane: $('viewer-pane'),
  error: $('error'),
  // composer
  template: $('template-select'),
  inTitle: $('f-title'),
  inDescription: $('f-description'),
  inColor: $('f-color'),
  inColorHex: $('f-color-hex'),
  inAuthor: $('f-author'),
  inFooter: $('f-footer'),
  inUrl: $('f-url'),
  inTimestamp: $('f-timestamp'),
  inImage: $('f-image'),
  inThumbnail: $('f-thumbnail'),
  groupChoices: $('group-choices'),
  templateList: $('template-list'),
  templateSearch: $('template-search'),
  fieldsList: $('fields-list'),
  addField: $('btn-add-field'),
  preview: $('preview'),
  warnings: $('warnings'),
  codeOut: $('code-output'),
  codeJs: $('code-tab-js'),
  codePy: $('code-tab-py'),
  codeJson: $('code-tab-json'),
  copy: $('btn-copy'),
  countTitle: $('count-title'),
  countDesc: $('count-description'),
  // viewer
  dropzone: $('dropzone'),
  fileInput: $('file-input'),
  choose: $('btn-choose'),
  sample: $('btn-sample'),
  viewerControls: $('viewer-controls'),
  meta: $('meta'),
  messages: $('messages'),
  anonymize: $('opt-anonymize'),
  scrub: $('opt-scrub'),
  search: $('search'),
  exportHtml: $('btn-export-html'),
  exportJson: $('btn-export-json'),
  lang: $('btn-lang'),
};

const state = {
  lang: 'en',
  tab: 'composer',
  embed: emptyEmbed(),
  codeTab: 'js',
  raw: null, // viewer: parsed log
  query: '',
  group: 'community', selection: 'welcome', libraryQuery: '', dirty: false,
  timestamp: new Date().toISOString(), hasExport: false,
};

const currentT = () => t(state.lang);

// ================= i18n =================

function applyI18n() {
  const s = currentT();
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (s[el.dataset.i18n]) el.textContent = s[el.dataset.i18n];
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    if (s[el.dataset.i18nPlaceholder]) el.placeholder = s[el.dataset.i18nPlaceholder];
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', s[el.dataset.i18nAria]));
  els.lang.textContent = s.langToggle;
  document.title = `${s.appName} — ${s.tagline}`;
  fillTemplateSelect();
}

function fillTemplateSelect() {
  const labels = currentT();
  const active = document.activeElement;
  $('library-count').textContent = labels.libraryCount.replace('{n}', TEMPLATES.length).replace('{g}', GROUPS.length);
  els.groupChoices.replaceChildren();
  els.template.replaceChildren(new Option(labels.filterPrompt, ''));
  els.templateList.replaceChildren();
  const named = (item) => item.names[state.lang] || item.names.en;
  const requested = (item) => Object.values(item.names).some((name) => name.toLowerCase().includes(state.libraryQuery));
  const matching = TEMPLATES.filter((item) => state.libraryQuery ? requested(item) : state.group === 'all' || item.group === state.group);
  const refocus = (parent, key) => [...parent.children].find((item) => item.dataset.key === key)?.focus({ preventScroll: true });
  for (const [key, icon, en, ar] of [['all', '▦', labels.allGroups, labels.allGroups], ...GROUPS]) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'group-button'; button.dataset.key = key;
    button.setAttribute('aria-pressed', String(!state.libraryQuery && state.group === key));
    const entries = TEMPLATES.filter((item) => key === 'all' || item.group === key).length;
    button.innerHTML = `<span class="lib-icon" aria-hidden="true">${escapeHtml(icon)}</span><span>${escapeHtml(state.lang === 'ar' ? ar : en)}</span><span class="lib-count" aria-hidden="true">${entries}</span>`;
    button.addEventListener('click', () => {
      state.group = key; state.libraryQuery = ''; els.templateSearch.value = '';
      fillTemplateSelect(); refocus(els.groupChoices, key);
    });
    els.groupChoices.appendChild(button);
  }
  for (const item of matching) {
    els.template.appendChild(new Option(named(item), item.key));
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'template-option'; button.dataset.key = item.key;
    button.setAttribute('aria-pressed', String(item.key === state.selection));
    button.textContent = named(item);
    button.addEventListener('click', () => {
      if (chooseTemplate(item.key) && $('template-dialog').open) $('template-dialog').close();
    });
    els.templateList.appendChild(button);
  }
  els.template.disabled = matching.length === 0;
  if (!matching.length) {
    const note = document.createElement('p'); note.className = 'library-empty'; note.textContent = labels.noTemplates;
    els.template.options[0].textContent = labels.noTemplates;
    els.templateList.appendChild(note);
  }
  els.template.value = matching.some((item) => item.key === state.selection) ? state.selection : '';
  const category = GROUPS.find((g) => g[0] === templateByKey(state.selection)?.group);
  const preset = templateByKey(state.selection);
  $('toolbar-context').textContent = preset ? named(preset) : state.selection === 'imported' ? labels.imported : labels.blank;
  $('editor-context').textContent = preset ? `${category[state.lang === 'ar' ? 3 : 2]} / ${named(preset)}` : state.selection === 'imported' ? labels.imported : labels.blankContext;
  if (active?.classList.contains('template-option')) refocus(els.templateList, active.dataset.key);
}

function chooseTemplate(key) {
  if (key === state.selection && !state.dirty) return true;
  if (state.dirty && !window.confirm(currentT().replaceDraft)) { fillTemplateSelect(); return false; }
  const preset = templateByKey(key);
  state.selection = key;
  state.embed = preset ? preset.prefill(state.lang) : emptyEmbed();
  state.dirty = false;
  state.timestamp = new Date().toISOString();
  fillTemplateSelect(); writeEmbedToForm();
  return true;
}

// ================= composer =================

function readFormIntoEmbed() {
  const e = state.embed;
  e.title = els.inTitle.value;
  e.description = els.inDescription.value;
  e.color = els.inColorHex.value.trim() || els.inColor.value;
  e.author = els.inAuthor.value;
  e.footer = els.inFooter.value;
  e.url = els.inUrl.value.trim();
  e.image = els.inImage.value.trim();
  e.thumbnail = els.inThumbnail.value.trim();
  e.showTimestamp = els.inTimestamp.checked;
  e.fields = [...els.fieldsList.querySelectorAll('.field-row')].map((row) => ({
    name: row.querySelector('.field-name').value,
    value: row.querySelector('.field-value').value,
    inline: row.querySelector('.field-inline').checked,
  }));
}

function writeEmbedToForm() {
  const e = state.embed;
  els.inTitle.value = e.title;
  els.inDescription.value = e.description;
  if (/^#[0-9a-fA-F]{6}$/.test(e.color)) els.inColor.value = e.color;
  els.inColorHex.value = e.color;
  els.inAuthor.value = e.author;
  els.inFooter.value = e.footer;
  els.inUrl.value = e.url;
  els.inImage.value = e.image;
  els.inThumbnail.value = e.thumbnail;
  els.inTimestamp.checked = e.showTimestamp;
  els.fieldsList.innerHTML = '';
  e.fields.forEach((f) => addFieldRow(f));
  renderComposer();
}

function markEdit() { state.dirty = true; renderComposer(); }

function addFieldRow(field = { name: '', value: '', inline: false }) {
  const s = currentT();
  const row = document.createElement('div');
  row.className = 'field-row';
  row.innerHTML =
    `<span class="field-index" aria-hidden="true"></span>` +
    `<textarea class="field-name" dir="auto" rows="1" aria-label="${escapeHtml(s.fieldName)}" placeholder="${escapeHtml(s.fieldName)}"></textarea>` +
    `<textarea class="field-value" dir="auto" rows="1" aria-label="${escapeHtml(s.fieldValue)}" placeholder="${escapeHtml(s.fieldValue)}"></textarea>` +
    `<label class="toggle small"><input type="checkbox" class="field-inline"${field.inline ? ' checked' : ''}><span>${escapeHtml(s.inline)}</span></label>` +
    `<div class="field-moves"><button type="button" class="secondary small move-up" title="${escapeHtml(s.moveUp)}" aria-label="${escapeHtml(s.moveUp)}">↑</button>` +
    `<button type="button" class="secondary small move-down" title="${escapeHtml(s.moveDown)}" aria-label="${escapeHtml(s.moveDown)}">↓</button>` +
    `<button type="button" class="secondary small field-remove">${escapeHtml(s.remove)}</button></div>`;
  row.querySelector('.field-name').value = field.name;
  row.querySelector('.field-value').value = field.value;
  row.querySelector('.field-remove').addEventListener('click', () => {
    const target = row.nextElementSibling || row.previousElementSibling;
    row.remove(); markEdit(); (target?.querySelector('.field-name') || els.addField).focus();
  });
  row.querySelector('.move-up').addEventListener('click', () => {
    if (!row.previousElementSibling) return;
    row.previousElementSibling.before(row);
    markEdit(); (row.querySelector('.move-up:not(:disabled)') || row.querySelector('.move-down')).focus();
  });
  row.querySelector('.move-down').addEventListener('click', () => {
    if (!row.nextElementSibling) return;
    row.nextElementSibling.after(row);
    markEdit(); (row.querySelector('.move-down:not(:disabled)') || row.querySelector('.move-up')).focus();
  });
  row.querySelectorAll('input,textarea').forEach((inp) => inp.addEventListener('input', markEdit));
  els.fieldsList.appendChild(row);
  return row;
}

function renderComposer() {
  const s = currentT();
  readFormIntoEmbed();
  const e = state.embed;
  const rows = [...els.fieldsList.children];
  rows.forEach((row, i) => {
    row.querySelector('.field-index').textContent = String(i + 1).padStart(2, '0');
    row.querySelector('.move-up').disabled = i === 0;
    row.querySelector('.move-down').disabled = i === rows.length - 1;
  });
  els.addField.disabled = rows.length >= LIMITS.maxFields;
  const timestamp = e.timestamp || state.timestamp;
  const previewEmbed = {
    title: e.title, url: validHttpUrl(e.url) ? e.url : '', description: e.description,
    color: /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color : '#5865F2', author: e.author,
    footer: [e.footer, e.showTimestamp ? new Intl.DateTimeFormat(state.lang, { dateStyle:'medium', timeStyle:'short' }).format(new Date(timestamp)) : ''].filter(Boolean).join(' · '),
    fields: e.fields.filter((f) => f.name || f.value),
    imageLabel: validHttpUrl(e.image) ? s.imageMark : '', thumbLabel: validHttpUrl(e.thumbnail) ? s.thumbMark : '',
  };
  els.preview.innerHTML = `<div class="msg"><div class="msg-row">` +
    `<span class="avatar" style="background:${avatarColor(s.previewBot)}">${escapeHtml(initials(s.previewBot))}</span>` +
    `<div class="msg-body"><header class="msg-head"><span class="msg-author">${escapeHtml(s.previewBot)}</span><span class="bot-tag">${escapeHtml(s.bot)}</span>` +
    `<time class="msg-time">${escapeHtml(s.todayAt)}</time></header>${renderEmbed(previewEmbed)}</div></div></div>`;
  els.countTitle.textContent = `${e.title.length}/${LIMITS.title}`;
  els.countDesc.textContent = `${e.description.length}/${LIMITS.description}`;
  const problems = validateEmbed(e, s.validationLabels);
  const hasContent = Boolean([e.title, e.description, e.author, e.footer, e.image, e.thumbnail, ...e.fields.flatMap((f) => [f.name, f.value])].some((value) => value.trim()));
  state.hasExport = hasContent && !problems.length;
  els.warnings.innerHTML = problems.length ? `<strong>${escapeHtml(s.limits)}:</strong><ul>${problems.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>` : '';
  const status = $('preview-status');
  status.className = `preview-validation ${problems.length ? 'bad' : !hasContent ? 'neutral' : ''}`;
  status.textContent = problems.length ? s.limitStatus : !hasContent ? s.emptyStatus : s.readyStatus;
  els.codeOut.textContent = !state.hasExport ? status.textContent : state.codeTab === 'js' ? toDiscordJs(e) : state.codeTab === 'py' ? toDiscordPy(e) : toApiJsonString(e, timestamp);
  els.copy.disabled = !state.hasExport; $('download-json').disabled = !state.hasExport;
}

let copyTimer;
async function copyCode() {
  if (!state.hasExport) return;
  const text = els.codeOut.textContent;
  let path = 'clipboard';
  try {
    await Promise.race([navigator.clipboard.writeText(text), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 500))]);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta); ta.focus(); ta.select();
    try { path = document.execCommand('copy') ? 'execcommand-ok' : 'execcommand-failed'; }
    catch { path = 'execcommand-failed'; }
    ta.remove(); els.copy.focus();
  }
  els.copy.dataset.path = path;
  const success = path !== 'execcommand-failed';
  clearTimeout(copyTimer);
  $('copy-feedback').textContent = success ? currentT().copied : currentT().copyFailed;
  if (success) els.copy.textContent = currentT().copied;
  else { const range = document.createRange(); range.selectNodeContents(els.codeOut); window.getSelection().removeAllRanges(); window.getSelection().addRange(range); els.codeOut.focus(); }
  copyTimer = setTimeout(() => { els.copy.textContent = currentT().copy; }, 1700);
}

// ================= viewer =================

function processedModel() {
  if (!state.raw) return { model: null, redactionCounts: {} };
  if (!els.anonymize.checked && !els.scrub.checked) return { model: state.raw, redactionCounts: {} };
  return redactModel(state.raw, {
    anonymize: els.anonymize.checked,
    scrub: els.scrub.checked,
    memberLabel: currentT().member,
  });
}

function renderViewer() {
  const s = currentT();
  const { model, redactionCounts } = processedModel();
  if (!model) return;
  els.meta.innerHTML = renderHeader(model, { lang: state.lang, t: s, redactionCounts });
  els.messages.innerHTML = renderModel(model, { lang: state.lang, t: s, query: state.query });
  els.meta.hidden = false;
}

function showError(message) {
  els.error.textContent = `${currentT().parseError}: ${message}`;
  els.error.classList.remove('hidden');
}

async function loadLogText(text) {
  try {
    els.error.classList.add('hidden');
    state.raw = parseLog(text);
    els.dropzone.classList.add('hidden');
    els.viewerControls.hidden = false;
    renderViewer();
  } catch (err) {
    showError(err.message);
  }
}

function loadFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => loadLogText(String(reader.result));
  reader.onerror = () => showError('read failed');
  reader.readAsText(file);
}

async function loadSample() {
  try {
    const bundled = $('offline-sample');
    if (bundled) { await loadLogText(bundled.textContent); return; }
    const res = await fetch('sample/sample-log.json');
    if (!res.ok) throw new Error(`sample HTTP ${res.status}`);
    loadLogText(await res.text());
  } catch (err) {
    showError(err.message);
  }
}

function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function exportHtmlReport() {
  const s = currentT();
  const { model, redactionCounts } = processedModel();
  const bundled = $('offline-style');
  const css = bundled ? bundled.textContent : (await (await fetch('css/app.css')).text()).replace(/@font-face\s*\{[^}]+\}/g, '');
  const html = buildStandaloneHtml(model, css, { lang: state.lang, t: s, redactionCounts });
  download(`embedforge-log.html`, html, 'text/html');
}

function exportJsonReport() {
  const { model } = processedModel();
  download(`embedforge-log.json`, JSON.stringify(model, null, 2), 'application/json');
}

// ================= events =================

function switchTab(tab) {
  state.tab = tab;
  els.tabComposer.classList.toggle('active', tab === 'composer');
  els.tabViewer.classList.toggle('active', tab === 'viewer');
  els.tabComposer.setAttribute('aria-pressed', String(tab === 'composer'));
  els.tabViewer.setAttribute('aria-pressed', String(tab === 'viewer'));
  els.composerPane.hidden = tab !== 'composer';
  els.viewerPane.hidden = tab !== 'viewer';
}

$('brand-link').addEventListener('click', (event) => { event.preventDefault(); switchTab('composer'); window.scrollTo(0, 0); });
els.tabComposer.addEventListener('click', () => switchTab('composer'));
els.tabViewer.addEventListener('click', () => switchTab('viewer'));

els.template.addEventListener('change', () => { if (els.template.value) chooseTemplate(els.template.value); });
els.templateSearch.addEventListener('input', () => {
  state.libraryQuery = els.templateSearch.value.trim().toLowerCase();
  fillTemplateSelect();
});
const libraryDialog = $('template-dialog');
$('template-open').addEventListener('click', () => {
  libraryDialog.showModal();
  if (!matchMedia('(max-width:690px)').matches) els.templateSearch.focus();
});
$('template-close').addEventListener('click', () => libraryDialog.close());
$('blank-embed').addEventListener('click', () => { if (chooseTemplate('')) libraryDialog.close(); });

for (const inp of [els.inTitle, els.inDescription, els.inColorHex, els.inAuthor, els.inFooter, els.inUrl, els.inImage, els.inThumbnail]) {
  inp.addEventListener('input', markEdit);
}
els.inColorHex.addEventListener('input', () => {
  if (/^#[0-9a-f]{6}$/i.test(els.inColorHex.value.trim())) els.inColor.value = els.inColorHex.value.trim();
});
els.inColor.addEventListener('input', () => { els.inColorHex.value = els.inColor.value; markEdit(); });
els.inTimestamp.addEventListener('change', markEdit);
els.addField.addEventListener('click', () => {
  if (els.fieldsList.children.length >= LIMITS.maxFields) return;
  addFieldRow().querySelector('.field-name').focus(); markEdit();
});
const codeTabs = { js: els.codeJs, py: els.codePy, json: els.codeJson };
function selectCode(key) {
  state.codeTab = key;
  for (const [id, button] of Object.entries(codeTabs)) {
    button.classList.toggle('active', key === id);
    button.setAttribute('aria-pressed', String(key === id));
  }
}
for (const [key, button] of Object.entries(codeTabs)) button.addEventListener('click', () => { selectCode(key); renderComposer(); });
els.copy.addEventListener('click', copyCode);
$('download-json').addEventListener('click', () => {
  if (state.hasExport) download('embedforge-embed.json', toApiJsonString(state.embed, state.embed.timestamp || state.timestamp), 'application/json');
});
const dialog = $('import-dialog');
$('import-open').addEventListener('click', () => { $('import-error').hidden = true; $('import-text').value = ''; dialog.showModal(); });
$('import-close').addEventListener('click', () => dialog.close());
$('import-form').addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    state.embed = fromApiJson($('import-text').value);
    state.dirty = true; state.selection = 'imported';
    fillTemplateSelect(); writeEmbedToForm(); dialog.close();
  } catch { $('import-error').textContent = currentT().importError; $('import-error').hidden = false; }
});

els.choose.addEventListener('click', () => els.fileInput.click());
els.fileInput.addEventListener('change', () => loadFile(els.fileInput.files[0]));
els.sample.addEventListener('click', loadSample);
['dragover', 'dragleave', 'drop'].forEach((evt) => {
  els.dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    els.dropzone.classList.toggle('dragover', evt === 'dragover');
    if (evt === 'drop') loadFile(e.dataTransfer.files[0]);
  });
});
els.anonymize.addEventListener('change', renderViewer);
els.scrub.addEventListener('change', renderViewer);
els.search.addEventListener('input', () => {
  state.query = els.search.value;
  renderViewer();
});
els.exportHtml.addEventListener('click', exportHtmlReport);
els.exportJson.addEventListener('click', exportJsonReport);

els.lang.addEventListener('click', () => {
  state.lang = state.lang === 'en' ? 'ar' : 'en';
  readFormIntoEmbed();
  const activePreset = templateByKey(state.selection);
  if (!state.dirty && activePreset) state.embed = activePreset.prefill(state.lang);
  applyI18n();
  writeEmbedToForm();
  if (state.raw) renderViewer();
});

document.addEventListener('click', (e) => {
  const sp = e.target.closest('.spoiler');
  if (sp) sp.classList.toggle('revealed');
});

// ================= boot =================

const params = new URLSearchParams(location.search);
if (params.get('lang') === 'ar') state.lang = 'ar';
if (Object.hasOwn(codeTabs, params.get('code'))) selectCode(params.get('code'));
const requestedTemplate = params.get('template');
const preset = templateByKey(requestedTemplate) || templateByKey('welcome');
state.selection = preset.key;
state.group = preset.group;
state.embed = preset.prefill(state.lang);
applyI18n();
writeEmbedToForm();
if (params.has('code')) $('export-details').open = true;
if (params.get('tab') === 'viewer') switchTab('viewer');
if (params.get('sample') === '1') {
  switchTab('viewer');
  loadSample().then(() => {
    if (params.get('redact') === '1') {
      els.anonymize.checked = true;
      els.scrub.checked = true;
      renderViewer();
    }
  });
}

// In-page end-to-end test hook: open with ?selftest=1 (see tests/browser-selftest.js).
if (params.get('selftest') === '1') {
  import('../tests/browser-selftest.js').then((m) => m.runSelfTest());
}
