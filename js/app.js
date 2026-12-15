// app.js — wires the UI to the pure modules. Browser-only entry point.
// Two tabs: Embed composer (core) and Log viewer (optional extra).

import { parseLog } from './parser.js';
import { redactModel } from './redact.js';
import { renderModel, renderHeader, renderEmbed, avatarColor, initials } from './render.js';
import { buildStandaloneHtml } from './exporter.js';
import { t } from './i18n.js';
import { TEMPLATES, templateByKey, emptyEmbed, validateEmbed, toDiscordJs, toApiJsonString } from './composer.js';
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
  fieldsList: $('fields-list'),
  addField: $('btn-add-field'),
  preview: $('preview'),
  warnings: $('warnings'),
  codeOut: $('code-output'),
  codeJs: $('code-tab-js'),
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
  els.lang.textContent = s.langToggle;
  document.title = `${s.appName} — ${s.tagline}`;
  fillTemplateSelect();
}

function fillTemplateSelect() {
  const s = currentT();
  const current = els.template.value;
  els.template.innerHTML = '';
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = s.blank;
  els.template.appendChild(blank);
  for (const tpl of TEMPLATES) {
    const opt = document.createElement('option');
    opt.value = tpl.key;
    opt.textContent = tpl.names[state.lang] || tpl.names.en;
    els.template.appendChild(opt);
  }
  els.template.value = current;
}

// ================= composer =================

function readFormIntoEmbed() {
  const e = state.embed;
  e.title = els.inTitle.value;
  e.description = els.inDescription.value;
  e.color = els.inColorHex.value.trim() || els.inColor.value;
  e.author = els.inAuthor.value;
  e.footer = els.inFooter.value;
  e.url = els.inUrl.value;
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
  els.inTimestamp.checked = e.showTimestamp;
  els.fieldsList.innerHTML = '';
  e.fields.forEach((f) => addFieldRow(f));
  renderComposer();
}

function addFieldRow(field = { name: '', value: '', inline: false }) {
  const s = currentT();
  const row = document.createElement('div');
  row.className = 'field-row';
  row.innerHTML =
    `<input class="field-name" placeholder="${escapeHtml(s.fieldName)}" value="${escapeHtml(field.name)}">` +
    `<input class="field-value" placeholder="${escapeHtml(s.fieldValue)}" value="${escapeHtml(field.value)}">` +
    `<label class="toggle small"><input type="checkbox" class="field-inline"${field.inline ? ' checked' : ''}><span>${escapeHtml(s.inline)}</span></label>` +
    `<button type="button" class="secondary small field-remove">${escapeHtml(s.remove)}</button>`;
  row.querySelector('.field-remove').addEventListener('click', () => {
    row.remove();
    renderComposer();
  });
  row.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', renderComposer));
  els.fieldsList.appendChild(row);
}

function renderComposer() {
  const s = currentT();
  readFormIntoEmbed();
  const e = state.embed;

  // live preview: a fake log-channel message from the invented preview bot
  const previewEmbed = {
    title: e.title,
    url: e.url,
    description: e.description,
    color: /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color : '#5865F2',
    author: e.author,
    footer: e.footer,
    fields: e.fields.filter((f) => f.name || f.value),
  };
  const botColor = avatarColor(s.previewBot);
  els.preview.innerHTML =
    `<div class="msg"><div class="msg-row">` +
    `<span class="avatar" style="background:${botColor}">${escapeHtml(initials(s.previewBot))}</span>` +
    `<div class="msg-body">` +
    `<header class="msg-head"><span class="msg-author">${escapeHtml(s.previewBot)}</span>` +
    `<span class="bot-tag">${escapeHtml(s.bot)}</span>` +
    `<time class="msg-time">${escapeHtml(s.todayAt)}</time></header>` +
    (renderEmbed(previewEmbed) || '') +
    (e.showTimestamp ? '' : '') +
    `</div></div></div>`;

  // counters + limit warnings
  els.countTitle.textContent = `${e.title.length}/256`;
  els.countDesc.textContent = `${e.description.length}/4096`;
  const problems = validateEmbed(e);
  els.warnings.innerHTML = problems.length
    ? `<strong>${escapeHtml(s.limits)}:</strong><ul>${problems.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
    : '';

  // code output
  els.codeOut.textContent = state.codeTab === 'js' ? toDiscordJs(e) : toApiJsonString(e);
}

async function copyCode() {
  const text = els.codeOut.textContent;
  let path = 'clipboard';
  try {
    // Some environments (headless, no permission policy) leave the clipboard
    // promise pending forever; fall back to execCommand after a short timeout.
    await Promise.race([
      navigator.clipboard.writeText(text),
      new Promise((_, reject) => setTimeout(() => reject(new Error('clipboard timeout')), 500)),
    ]);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    path = document.execCommand('copy') ? 'execcommand-ok' : 'execcommand-failed';
    ta.remove();
  }
  els.copy.dataset.path = path;
  const s = currentT();
  els.copy.textContent = s.copied;
  setTimeout(() => { els.copy.textContent = s.copy; }, 1500);
}

// ================= viewer =================

function processedModel() {
  if (!state.raw) return { model: null, redactionCounts: {} };
  if (!els.anonymize.checked && !els.scrub.checked) return { model: state.raw, redactionCounts: {} };
  return redactModel(state.raw, {
    anonymize: els.anonymize.checked,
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
  const css = await (await fetch('css/app.css')).text();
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
  els.composerPane.hidden = tab !== 'composer';
  els.viewerPane.hidden = tab !== 'viewer';
}

els.tabComposer.addEventListener('click', () => switchTab('composer'));
els.tabViewer.addEventListener('click', () => switchTab('viewer'));

els.template.addEventListener('change', () => {
  const tpl = templateByKey(els.template.value);
  state.embed = tpl ? tpl.prefill(state.lang) : emptyEmbed();
  writeEmbedToForm();
});

[els.inTitle, els.inDescription, els.inColorHex, els.inAuthor, els.inFooter, els.inUrl].forEach((inp) =>
  inp.addEventListener('input', renderComposer)
);
els.inColor.addEventListener('input', () => {
  els.inColorHex.value = els.inColor.value;
  renderComposer();
});
els.inTimestamp.addEventListener('change', renderComposer);
els.addField.addEventListener('click', () => {
  addFieldRow();
  renderComposer();
});
els.codeJs.addEventListener('click', () => {
  state.codeTab = 'js';
  els.codeJs.classList.add('active');
  els.codeJson.classList.remove('active');
  renderComposer();
});
els.codeJson.addEventListener('click', () => {
  state.codeTab = 'json';
  els.codeJson.classList.add('active');
  els.codeJs.classList.remove('active');
  renderComposer();
});
els.copy.addEventListener('click', copyCode);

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
  applyI18n();
  renderComposer();
  if (state.raw) renderViewer();
});

document.addEventListener('click', (e) => {
  const sp = e.target.closest('.spoiler');
  if (sp) sp.classList.toggle('revealed');
});

// ================= boot =================

const params = new URLSearchParams(location.search);
if (params.get('lang') === 'ar') state.lang = 'ar';
if (params.get('code') === 'json') {
  state.codeTab = 'json';
  els.codeJson.classList.add('active');
  els.codeJs.classList.remove('active');
}
applyI18n();
const requestedTemplate = params.get('template');
if (requestedTemplate && templateByKey(requestedTemplate)) {
  els.template.value = requestedTemplate;
  state.embed = templateByKey(requestedTemplate).prefill(state.lang);
}
writeEmbedToForm();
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
