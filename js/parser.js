// parser.js — parse DiscordChatExporter JSON into a normalized, render-ready model.
// Pure module: no DOM, no network. Also runnable under Node for tests.

/**
 * Parse a DiscordChatExporter-style JSON export.
 * Accepts the standard object form ({ guild, channel, messages: [...] })
 * or a bare array of message objects.
 * @param {string|object} input
 * @returns {{guild:string, channel:string, messages:object[], participants:string[], dateRange:{start:string|null,end:string|null}}}
 */
export function parseLog(input) {
  let data = input;
  if (typeof input === 'string') {
    try {
      data = JSON.parse(input);
    } catch (err) {
      throw new Error('The file is not valid JSON.');
    }
  }
  if (Array.isArray(data)) {
    data = { messages: data };
  }
  if (!data || typeof data !== 'object' || !Array.isArray(data.messages)) {
    throw new Error('Unrecognized format: expected a DiscordChatExporter JSON export containing a "messages" array.');
  }

  const messages = data.messages.map(normalizeMessage).filter(Boolean);
  messages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  const participants = [];
  for (const m of messages) {
    if (!participants.includes(m.author.name)) participants.push(m.author.name);
  }

  return {
    guild: str(data.guild && data.guild.name),
    channel: str(data.channel && data.channel.name),
    messages,
    participants,
    dateRange: {
      start: messages.length ? messages[0].timestamp : null,
      end: messages.length ? messages[messages.length - 1].timestamp : null,
    },
  };
}

function normalizeMessage(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const timestamp = str(raw.timestamp) || new Date(0).toISOString();
  const author = raw.author && typeof raw.author === 'object' ? raw.author : {};
  return {
    id: str(raw.id) || `msg-${index}`,
    type: str(raw.type) || 'Default',
    timestamp,
    edited: Boolean(raw.timestampEdited),
    pinned: Boolean(raw.isPinned),
    content: str(raw.content),
    author: {
      id: str(author.id),
      name: str(author.nickname) || str(author.name) || 'Unknown',
      color: str(author.color) || null,
      isBot: Boolean(author.isBot),
    },
    attachments: arr(raw.attachments).map((a) => ({
      url: str(a && a.url),
      fileName: str((a && a.fileName) || (a && a.url && a.url.split('/').pop()) || 'attachment'),
      fileSizeBytes: Number(a && a.fileSizeBytes) || 0,
    })),
    embeds: arr(raw.embeds).map(normalizeEmbed),
    reactions: arr(raw.reactions).map((r) => ({
      emoji: str(r && r.emoji && (r.emoji.name || r.emoji.id)) || '❓',
      count: Number(r && r.count) || 0,
    })),
    replyTo: raw.reference && raw.reference.messageId ? str(raw.reference.messageId) : null,
  };
}

function normalizeEmbed(e) {
  if (!e || typeof e !== 'object') return { title: '', description: '', color: null, fields: [], footer: '' };
  return {
    title: str(e.title),
    url: str(e.url),
    description: str(e.description),
    color: str(e.color) || null,
    author: str(e.author && e.author.name),
    footer: str(e.footer && e.footer.text),
    fields: arr(e.fields).map((f) => ({
      name: str(f && f.name),
      value: str(f && f.value),
      inline: Boolean(f && f.isInline),
    })),
  };
}

const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const arr = (v) => (Array.isArray(v) ? v : []);
