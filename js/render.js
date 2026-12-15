// render.js — turn a parsed log model into safe HTML strings.
// Pure module: returns strings only, so the exact same rendering is used
// by the live app, the standalone HTML export, and the Node tests.

import { escapeHtml, renderMarkdown } from './markdown.js';
import { textDirection } from './rtl.js';

const GROUP_WINDOW_MS = 7 * 60 * 1000;

/** Deterministic pastel-ish color for locally generated avatars. */
export function avatarColor(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return `hsl(${h % 360}, 55%, 52%)`;
}

export function initials(name) {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const first = [...words[0]][0] || '?';
  const last = words.length > 1 ? [...words[words.length - 1]][0] : '';
  return (first + last).toUpperCase();
}

function formatTime(iso, lang) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const locale = lang === 'ar' ? 'ar' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d);
}

function formatBytes(bytes) {
  if (!bytes) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let n = bytes;
  let u = 0;
  while (n >= 1024 && u < units.length - 1) { n /= 1024; u += 1; }
  return `${n.toFixed(n >= 10 || u === 0 ? 0 : 1)} ${units[u]}`;
}

export function renderEmbed(embed) {
  const parts = [];
  const color = embed.color && /^#[0-9a-fA-F]{3,8}$/.test(embed.color) ? embed.color : '#5865F2';
  parts.push(`<div class="embed" style="border-inline-start-color:${color}">`);
  if (embed.thumbLabel) parts.push(`<div class="embed-media thumbnail">${escapeHtml(embed.thumbLabel)}</div>`);
  if (embed.author) parts.push(`<div class="embed-author">${escapeHtml(embed.author)}</div>`);
  if (embed.title) {
    const title = escapeHtml(embed.title);
    parts.push(
      embed.url && /^https?:\/\//i.test(embed.url)
        ? `<a class="embed-title" href="${escapeHtml(embed.url)}" target="_blank" rel="noopener noreferrer nofollow">${title}</a>`
        : `<div class="embed-title">${title}</div>`
    );
  }
  if (embed.description) parts.push(`<div class="embed-desc" dir="${textDirection(embed.description)}">${renderMarkdown(embed.description)}</div>`);
  if (embed.fields.length) {
    parts.push('<div class="embed-fields">');
    for (const f of embed.fields) {
      parts.push(
        `<div class="embed-field${f.inline ? ' inline' : ''}">` +
          `<div class="embed-field-name" dir="${textDirection(f.name)}">${escapeHtml(f.name)}</div>` +
          `<div class="embed-field-value" dir="${textDirection(f.value)}">${renderMarkdown(f.value)}</div>` +
        '</div>'
      );
    }
    parts.push('</div>');
  }
  if (embed.imageLabel) parts.push(`<div class="embed-media">${escapeHtml(embed.imageLabel)}</div>`);
  if (embed.footer) parts.push(`<div class="embed-footer">${escapeHtml(embed.footer)}</div>`);
  parts.push('</div>');
  return parts.join('');
}

function renderAttachment(a) {
  const size = formatBytes(a.fileSizeBytes);
  const name = escapeHtml(a.fileName);
  const href = a.url && /^https?:\/\//.test(a.url) ? a.url : '';
  return (
    `<div class="attachment">` +
    `<span class="attachment-icon" aria-hidden="true">📎</span>` +
    (href
      ? `<a class="attachment-name" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer nofollow">${name}</a>`
      : `<span class="attachment-name">${name}</span>`) +
    (size ? `<span class="attachment-size">${size}</span>` : '') +
    `</div>`
  );
}

function avatarHtml(author) {
  const color = author.color && /^#[0-9a-fA-F]{3,8}$/.test(author.color) ? author.color : avatarColor(author.name);
  return `<span class="avatar" style="background:${color}">${escapeHtml(initials(author.name))}</span>`;
}

/**
 * Render the full message list.
 * @param {object} model parsed (and optionally redacted) log model
 * @param {{lang?:string, t?:object, query?:string}} opts
 * @returns {string} HTML
 */
export function renderModel(model, opts = {}) {
  const lang = opts.lang === 'ar' ? 'ar' : 'en';
  const t = opts.t || {};
  const query = (opts.query || '').trim().toLowerCase();

  const byId = new Map(model.messages.map((m) => [m.id, m]));
  const out = [];
  let prev = null;

  for (const m of model.messages) {
    if (query) {
      const hay = `${m.author.name}\n${m.content}\n${m.embeds.map((e) => `${e.title} ${e.description}`).join(' ')}`.toLowerCase();
      if (!hay.includes(query)) continue;
    }

    const time = new Date(m.timestamp).getTime();
    const compact =
      prev &&
      prev.author.name === m.author.name &&
      !m.replyTo &&
      time - new Date(prev.timestamp).getTime() < GROUP_WINDOW_MS;

    out.push(`<article class="msg${compact ? ' compact' : ''}${m.pinned ? ' pinned' : ''}">`);

    if (m.replyTo && byId.has(m.replyTo)) {
      const target = byId.get(m.replyTo);
      const snippet = (target.content || target.embeds[0]?.title || '…').slice(0, 80);
      out.push(
        `<div class="reply-line">${escapeHtml(t.replyTo || 'reply to')} <strong>${escapeHtml(target.author.name)}</strong>: ${escapeHtml(snippet)}</div>`
      );
    }

    out.push('<div class="msg-row">');
    out.push(compact ? '<span class="avatar-spacer"></span>' : avatarHtml(m.author));
    out.push('<div class="msg-body">');

    if (!compact) {
      const nameColor = m.author.color && /^#[0-9a-fA-F]{3,8}$/.test(m.author.color) ? ` style="color:${m.author.color}"` : '';
      out.push(
        `<header class="msg-head">` +
          `<span class="msg-author"${nameColor}>${escapeHtml(m.author.name)}</span>` +
          (m.author.isBot ? `<span class="bot-tag">${escapeHtml(t.bot || 'BOT')}</span>` : '') +
          `<time class="msg-time">${escapeHtml(formatTime(m.timestamp, lang))}</time>` +
          (m.pinned ? `<span class="pin-tag">📌 ${escapeHtml(t.pinned || 'Pinned')}</span>` : '') +
        `</header>`
      );
    }

    if (m.content) {
      out.push(`<div class="msg-content" dir="${textDirection(m.content)}">${renderMarkdown(m.content)}${m.edited ? ` <span class="edited">${escapeHtml(t.edited || '(edited)')}</span>` : ''}</div>`);
    }
    for (const a of m.attachments) out.push(renderAttachment(a));
    for (const e of m.embeds) out.push(renderEmbed(e));

    if (m.reactions.length) {
      out.push('<div class="reactions">');
      for (const r of m.reactions) {
        out.push(`<span class="reaction">${escapeHtml(r.emoji)} <span class="reaction-count">${r.count}</span></span>`);
      }
      out.push('</div>');
    }

    out.push('</div></div></article>');
    prev = m;
  }
  return out.join('\n');
}

/** Render the header/meta block above the message list. */
export function renderHeader(model, opts = {}) {
  const t = opts.t || {};
  const lang = opts.lang === 'ar' ? 'ar' : 'en';
  const scrubbed = Object.values(opts.redactionCounts || {}).reduce((a, b) => a + b, 0);
  const range =
    model.dateRange.start && model.dateRange.end
      ? `${formatTime(model.dateRange.start, lang)} — ${formatTime(model.dateRange.end, lang)}`
      : '';
  const title = [model.guild, model.channel ? `#${model.channel}` : ''].filter(Boolean).join(' · ');
  return (
    `<section class="log-meta">` +
    (title ? `<h2 class="log-title">${escapeHtml(title)}</h2>` : '') +
    `<div class="log-stats">` +
    `<span><strong>${model.messages.length}</strong> ${escapeHtml(t.statsMessages || 'messages')}</span>` +
    `<span><strong>${model.participants.length}</strong> ${escapeHtml(t.statsMembers || 'members')}</span>` +
    (range ? `<span>${escapeHtml(range)}</span>` : '') +
    (scrubbed ? `<span class="scrubbed"><strong>${scrubbed}</strong> ${escapeHtml(t.statsRedacted || 'items scrubbed')}</span>` : '') +
    `</div></section>`
  );
}
