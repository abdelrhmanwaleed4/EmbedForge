// markdown.js — a small, safe subset of Discord markdown.
// Input is escaped BEFORE any formatting, so message content can never inject HTML.
// Pure module: no DOM, no network.

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Render Discord-flavored markdown to HTML.
 * Supported: code blocks, inline code, bold, underline, italics,
 * strikethrough, spoilers, and bare http(s) links.
 * @param {string} source raw message content
 * @returns {string} safe HTML
 */
export function renderMarkdown(source) {
  let s = escapeHtml(source);

  // Pull fenced code blocks out first so their contents are never formatted.
  const blocks = [];
  s = s.replace(/```(?:\w*\n)?([\s\S]*?)```/g, (_m, code) => {
    blocks.push(code.replace(/\n$/, ''));
    return `￨BLOCK${blocks.length - 1}￨`;
  });

  s = s.replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_]+)__/g, '<u>$1</u>');
  s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  s = s.replace(/\|\|([^|]+)\|\|/g, '<span class="spoiler" tabindex="0">$1</span>');

  // Bare links.
  s = s.replace(
    /(https?:\/\/[^\s<>"']+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer nofollow">$1</a>'
  );

  // Newlines become line breaks (code blocks are not in the string yet).
  s = s.replace(/\n/g, '<br>');

  // Restore code blocks last.
  s = s.replace(/￨BLOCK(\d+)￨/g, (_m, i) => `<pre class="code-block">${blocks[Number(i)]}</pre>`);

  return s;
}
