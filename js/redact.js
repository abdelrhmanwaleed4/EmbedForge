// redact.js — privacy scrubbing for logs before they are shared.
// Pure module: no DOM, no network.

export const PATTERNS = {
  // Discord bot/user tokens: three base64url-ish segments.
  token: /\b[A-Za-z\d_-]{23,28}\.[A-Za-z\d_-]{6}\.[A-Za-z\d_-]{27,}\b/g,
  // Webhook URLs.
  webhook: /https?:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\/[^\s"'<>)\]]+/gi,
  // Invite links.
  invite: /(?:https?:\/\/)?(?:www\.)?(?:discord\.gg\/|discord(?:app)?\.com\/invite\/)[A-Za-z0-9-]+/gi,
  // Snowflake IDs (17–20 digits).
  snowflake: /\b\d{17,20}\b/g,
  // Email addresses.
  email: /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g,
};

const LABELS = {
  token: '[token removed]',
  webhook: '[webhook removed]',
  invite: '[invite removed]',
  snowflake: '[ID hidden]',
  email: '[email hidden]',
};

/**
 * Scrub sensitive patterns from a text string.
 * @param {string} text
 * @returns {{text:string, counts:Object<string,number>}}
 */
export function redactText(text) {
  const counts = {};
  let out = String(text ?? '');
  for (const [key, re] of Object.entries(PATTERNS)) {
    re.lastIndex = 0;
    out = out.replace(re, () => {
      counts[key] = (counts[key] || 0) + 1;
      return LABELS[key];
    });
  }
  return { text: out, counts };
}

/**
 * Return a redacted deep copy of a parsed log model.
 * @param {object} model  output of parseLog()
 * @param {{anonymize?:boolean, scrub?:boolean, memberLabel?:string}} options
 *   anonymize: replace author names with stable "Member N" labels and drop colors.
 *   memberLabel: base label for anonymized members (default "Member").
 */
const ANON_COLORS = ['#5865F2', '#57F287', '#FEE75C', '#EB459E', '#ED4245', '#F47FFF', '#FF8C42', '#3BA55D', '#1ABC9C', '#E91E63'];

export function redactModel(model, options = {}) {
  const { anonymize = false, scrub = true, memberLabel = 'Member' } = options;
  const totals = {};
  const alias = new Map();

  // Message IDs are remapped (not scrubbed as snowflakes) so reply links survive.
  const idAlias = new Map();
  const mapId = (id) => {
    if (!id) return '';
    if (!idAlias.has(id)) idAlias.set(id, `id-${idAlias.size + 1}`);
    return idAlias.get(id);
  };

  const clean = (text) => {
    if (!scrub) return text;
    const { text: out, counts } = redactText(text);
    for (const [k, v] of Object.entries(counts)) totals[k] = (totals[k] || 0) + v;
    return out;
  };

  const anonymizeAuthor = (author) => {
    if (!anonymize) return { ...author, id: author.id ? clean(author.id) : '' };
    if (!alias.has(author.id)) {
      const n = alias.size;
      alias.set(author.id, { name: `${memberLabel} ${n + 1}`, color: ANON_COLORS[n % ANON_COLORS.length] });
    }
    const a = alias.get(author.id);
    return { id: '', name: a.name, color: a.color, isBot: author.isBot };
  };

  const messages = model.messages.map((m) => ({
    ...m,
    id: mapId(m.id),
    replyTo: m.replyTo ? mapId(m.replyTo) : null,
    content: clean(m.content),
    author: anonymizeAuthor(m.author),
    attachments: m.attachments.map((a) => ({
      ...a,
      url: clean(a.url),
      fileName: clean(a.fileName),
    })),
    embeds: m.embeds.map((e) => ({
      ...e,
      title: clean(e.title),
      description: clean(e.description),
      url: clean(e.url),
      author: anonymize ? '' : clean(e.author),
      footer: clean(e.footer),
      fields: e.fields.map((f) => ({ ...f, name: clean(f.name), value: clean(f.value) })),
    })),
  }));

  const participants = anonymize
    ? [...alias.values()].map((a) => a.name)
    : model.participants.map((p) => clean(p));

  return {
    model: {
      ...model,
      guild: clean(model.guild),
      channel: clean(model.channel),
      messages,
      participants,
    },
    redactionCounts: totals,
  };
}
