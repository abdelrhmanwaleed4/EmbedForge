// composer.js — embed model, moderation-log templates, validation, and code generation.
import { createLibrary } from './library.js';

// Pure module: no DOM, no network. Runs in the browser and in Node tests.

/** Discord embed limits (from the official API docs). */
export const LIMITS = {
  title: 256,
  description: 4096,
  fieldName: 256,
  fieldValue: 1024,
  footer: 2048,
  author: 256,
  maxFields: 25,
  total: 6000,
};

export function emptyEmbed() {
  return {
    title: '',
    description: '',
    color: '#5865F2',
    author: '',
    footer: '',
    url: '',
    image: '',
    thumbnail: '',
    fields: [],
    showTimestamp: true,
  };
}

/**
 * Moderation-log templates. Each prefill(lang) returns a fully editable embed model.
 * All names, servers and brands below are invented.
 */
const MODERATION = [
  {
    key: 'ban',
    names: { en: 'Ban log', ar: 'سجل حظر' },
    prefill(lang) {
      const ar = lang === 'ar';
      return {
        ...emptyEmbed(),
        color: '#ED4245',
        title: ar ? 'تم حظر عضو' : 'Member banned',
        description: ar ? 'تم تطبيق حظر دائم على العضو التالي.' : 'A permanent ban was applied to the following member.',
        author: ar ? 'سجلات بيكون' : 'Beacon Logs',
        footer: ar ? 'القضية #1042' : 'Case #1042',
        fields: [
          { name: ar ? 'العضو' : 'Member', value: ar ? 'نوفا#0001' : 'Nova#0001', inline: true },
          { name: ar ? 'المشرف' : 'Moderator', value: ar ? 'كايت' : 'Kite', inline: true },
          { name: ar ? 'السبب' : 'Reason', value: ar ? 'سبام متكرر بعد تحذيرين' : 'Repeated spam after two warnings', inline: false },
        ],
      };
    },
  },
  {
    key: 'mute',
    names: { en: 'Timeout log', ar: 'سجل كتم' },
    prefill(lang) {
      const ar = lang === 'ar';
      return {
        ...emptyEmbed(),
        color: '#FEE75C',
        title: ar ? 'تم كتم عضو مؤقتًا' : 'Member timed out',
        description: ar ? 'تم تطبيق كتم مؤقت على العضو التالي.' : 'A temporary timeout was applied to the following member.',
        author: ar ? 'سجلات بيكون' : 'Beacon Logs',
        footer: ar ? 'القضية #1043' : 'Case #1043',
        fields: [
          { name: ar ? 'العضو' : 'Member', value: ar ? 'ميسو' : 'Miso', inline: true },
          { name: ar ? 'المدة' : 'Duration', value: ar ? '٢٤ ساعة' : '24 hours', inline: true },
          { name: ar ? 'السبب' : 'Reason', value: ar ? 'مشاركة روابط دعوات ممنوعة' : 'Posting invite links', inline: false },
        ],
      };
    },
  },
  {
    key: 'warn',
    names: { en: 'Warning log', ar: 'سجل تحذير' },
    prefill(lang) {
      const ar = lang === 'ar';
      return {
        ...emptyEmbed(),
        color: '#F47FFF',
        title: ar ? 'تحذير جديد' : 'Warning issued',
        description: ar ? 'تم إصدار تحذير للعضو التالي.' : 'A warning was issued to the following member.',
        author: ar ? 'سجلات بيكون' : 'Beacon Logs',
        footer: ar ? 'القضية #1044' : 'Case #1044',
        fields: [
          { name: ar ? 'العضو' : 'Member', value: ar ? 'رافن' : 'Raven', inline: true },
          { name: ar ? 'عدد التحذيرات' : 'Total warnings', value: ar ? '٢' : '2', inline: true },
          { name: ar ? 'السبب' : 'Reason', value: ar ? 'كلام غير لائق في الشات العام' : 'Inappropriate language in general chat', inline: false },
        ],
      };
    },
  },
  {
    key: 'msgdelete',
    names: { en: 'Deleted message log', ar: 'سجل رسالة محذوفة' },
    prefill(lang) {
      const ar = lang === 'ar';
      return {
        ...emptyEmbed(),
        color: '#FF8C42',
        title: ar ? 'تم حذف رسالة' : 'Message deleted',
        description: ar ? 'رصد النظام رسالة محذوفة واحتفظ بنسخة منها.' : 'The system detected a deleted message and kept a copy.',
        author: ar ? 'سجلات بيكون' : 'Beacon Logs',
        footer: ar ? 'سجل تلقائي' : 'Automatic log',
        fields: [
          { name: ar ? 'العضو' : 'Member', value: ar ? 'جونا' : 'Juna', inline: true },
          { name: ar ? 'القناة' : 'Channel', value: ar ? '#الشات-العام' : '#general-chat', inline: true },
          { name: ar ? 'محتوى الرسالة' : 'Message content', value: ar ? 'نص الرسالة المحذوفة يظهر هنا' : 'The deleted message text appears here', inline: false },
        ],
      };
    },
  },
  {
    key: 'join',
    names: { en: 'Join log', ar: 'سجل انضمام' },
    prefill(lang) {
      const ar = lang === 'ar';
      return {
        ...emptyEmbed(),
        color: '#57F287',
        title: ar ? 'عضو جديد انضم' : 'Member joined',
        description: ar ? 'انضم عضو جديد إلى السيرفر.' : 'A new member joined the server.',
        author: ar ? 'سجلات بيكون' : 'Beacon Logs',
        footer: ar ? 'سجل تلقائي' : 'Automatic log',
        fields: [
          { name: ar ? 'العضو' : 'Member', value: ar ? 'بيكسل' : 'Pixel', inline: true },
          { name: ar ? 'عدد الأعضاء' : 'Member count', value: ar ? '١٬٢٥٠' : '1,250', inline: true },
        ],
      };
    },
  },
];

export const TEMPLATES = [...createLibrary(emptyEmbed), ...MODERATION.map((item) => ({ ...item, group: 'moderation' }))];

export function templateByKey(key) {
  return TEMPLATES.find((tpl) => tpl.key === key) || null;
}

// ---------- validation ----------

/**
 * Validate an embed model against Discord's limits.
 * @returns {string[]} list of problem strings (empty = valid)
 */
export function validateEmbed(embed, labels = {}) {
  const L = { title: 'Title', description: 'Description', footer: 'Footer', author: 'Author', field: 'Field', name: 'name', value: 'value', exceeded: 'exceeds the limit', tooMany: 'Too many fields', total: 'Total characters exceed', ...labels };
  const problems = [];
  const over = (what, len, max) => problems.push(`${what} ${L.exceeded} (${len}/${max})`);
  if (embed.title.length > LIMITS.title) over(L.title, embed.title.length, LIMITS.title);
  if (embed.description.length > LIMITS.description) over(L.description, embed.description.length, LIMITS.description);
  if (embed.footer.length > LIMITS.footer) over(L.footer, embed.footer.length, LIMITS.footer);
  if (embed.author.length > LIMITS.author) over(L.author, embed.author.length, LIMITS.author);
  if (embed.fields.length > LIMITS.maxFields) problems.push(`${L.tooMany} (${embed.fields.length}/${LIMITS.maxFields})`);
  embed.fields.forEach((f, i) => {
    if (f.name.length > LIMITS.fieldName) over(`${L.field} ${i + 1} ${L.name}`, f.name.length, LIMITS.fieldName);
    if (f.value.length > LIMITS.fieldValue) over(`${L.field} ${i + 1} ${L.value}`, f.value.length, LIMITS.fieldValue);
  });
  const total =
    embed.title.length + embed.description.length + embed.footer.length + embed.author.length +
    embed.fields.reduce((n, f) => n + f.name.length + f.value.length, 0);
  if (total > LIMITS.total) problems.push(`${L.total} ${LIMITS.total} (${total}/${LIMITS.total})`);
  if (embed.color && !/^#[0-9a-fA-F]{6}$/.test(embed.color)) problems.push(L.color || 'Color must be a #RRGGBB hex value');
  if (['url', 'image', 'thumbnail'].some((key) => embed[key] && !validHttpUrl(embed[key]))) problems.push(L.link || 'Links need a full http:// or https:// URL');
  if (embed.fields.some((f) => Boolean(f.name.trim()) !== Boolean(f.value.trim()))) problems.push(L.incomplete || 'Add both a name and value for each field');
  return problems;
}

// ---------- code generation ----------

const jsString = (s) => JSON.stringify(String(s));
const hexToInt = (hex) => parseInt(hex.replace('#', ''), 16);
const fieldHasContent = (f) => f.name.trim() || f.value.trim();

export function validHttpUrl(input) {
  try {
    const url = new URL(input);
    return /^https?:\/\//i.test(input) && ['http:', 'https:'].includes(url.protocol) && !!url.hostname && !url.username && !url.password && !/\s/.test(input);
  } catch { return false; }
}

/** Raw Discord API embed JSON (the object inside message payload's "embeds" array). */
export function toApiJson(embed, timestamp = new Date().toISOString()) {
  const out = {};
  if (embed.title) out.title = embed.title;
  if (embed.description) out.description = embed.description;
  if (embed.url) out.url = embed.url;
  if (embed.image) out.image = { url: embed.image };
  if (embed.thumbnail) out.thumbnail = { url: embed.thumbnail };
  if (embed.color) out.color = hexToInt(embed.color);
  if (embed.author) out.author = { name: embed.author };
  if (embed.footer) out.footer = { text: embed.footer };
  if (embed.showTimestamp) out.timestamp = timestamp;
  if (embed.fields.some(fieldHasContent)) {
    out.fields = embed.fields.filter(fieldHasContent).map((f) => ({ name: f.name, value: f.value, inline: Boolean(f.inline) }));
  }
  return out;
}

export function toApiJsonString(embed, timestamp) {
  return JSON.stringify({ embeds: [toApiJson(embed, timestamp)] }, null, 2);
}

/** discord.js v14 EmbedBuilder code. */
export function toDiscordJs(embed) {
  const lines = [];
  lines.push("const { EmbedBuilder } = require('discord.js');");
  lines.push('');
  lines.push('const embed = new EmbedBuilder()');
  if (embed.color) lines.push(`  .setColor(0x${embed.color.replace('#', '').toUpperCase()})`);
  if (embed.title) lines.push(`  .setTitle(${jsString(embed.title)})`);
  if (embed.description) lines.push(`  .setDescription(${jsString(embed.description)})`);
  if (embed.url) lines.push(`  .setURL(${jsString(embed.url)})`);
  if (embed.image) lines.push(`  .setImage(${jsString(embed.image)})`);
  if (embed.thumbnail) lines.push(`  .setThumbnail(${jsString(embed.thumbnail)})`);
  if (embed.author) lines.push(`  .setAuthor({ name: ${jsString(embed.author)} })`);
  if (embed.fields.some(fieldHasContent)) {
    const fieldLines = embed.fields.filter(fieldHasContent).map(
      (f) => `    { name: ${jsString(f.name)}, value: ${jsString(f.value)}, inline: ${Boolean(f.inline)} },`
    );
    lines.push(`  .addFields(\n${fieldLines.join('\n')}\n  )`);
  }
  if (embed.footer) lines.push(`  .setFooter({ text: ${jsString(embed.footer)} })`);
  if (embed.showTimestamp) lines.push(embed.timestamp ? `  .setTimestamp(new Date(${jsString(embed.timestamp)}))` : '  .setTimestamp()');
  lines[lines.length - 1] += ';';
  lines.push('');
  lines.push('// Example: send it to your channel');
  lines.push('// channel.send({ embeds: [embed] });');
  return lines.join('\n');
}

/** discord.py 2.x; generated code is displayed, never executed by the studio. */
export function toDiscordPy(embed) {
  const args = [];
  if (embed.title) args.push(`    title=${jsString(embed.title)},`);
  if (embed.description) args.push(`    description=${jsString(embed.description)},`);
  if (embed.url) args.push(`    url=${jsString(embed.url)},`);
  if (embed.color) args.push(`    colour=0x${embed.color.slice(1).toUpperCase()},`);
  if (embed.showTimestamp) args.push(embed.timestamp ? `    timestamp=datetime.fromisoformat(${jsString(embed.timestamp.replace(/Z$/, '+00:00'))}),` : '    timestamp=discord.utils.utcnow(),');
  const lines = ['import discord', ...(embed.showTimestamp && embed.timestamp ? ['from datetime import datetime'] : []), '', args.length ? ['embed = discord.Embed(', ...args, ')'].join('\n') : 'embed = discord.Embed()'];
  if (embed.author) lines.push(`embed.set_author(name=${jsString(embed.author)})`);
  if (embed.footer) lines.push(`embed.set_footer(text=${jsString(embed.footer)})`);
  if (embed.image) lines.push(`embed.set_image(url=${jsString(embed.image)})`);
  if (embed.thumbnail) lines.push(`embed.set_thumbnail(url=${jsString(embed.thumbnail)})`);
  for (const field of embed.fields.filter(fieldHasContent)) {
    lines.push(`embed.add_field(name=${jsString(field.name)}, value=${jsString(field.value)}, inline=${field.inline ? 'True' : 'False'})`);
  }
  return [...lines, '', '# Example: await channel.send(embed=embed)'].join('\n');
}

/** Import a single rich embed. Reject unsupported values rather than silently losing them. */
export function fromApiJson(raw) {
  if (typeof raw !== 'string' || raw.length > 100_000) throw new Error('size');
  const outer = JSON.parse(raw);
  const object = (item) => item !== null && typeof item === 'object' && !Array.isArray(item);
  if (!object(outer)) throw new Error('shape');
  const only = (item, allowed) => object(item) && Object.keys(item).every((key) => allowed.includes(key));
  const read = (item, key) => {
    if (!Object.hasOwn(item, key)) return '';
    if (typeof item[key] !== 'string') throw new Error('text');
    return item[key];
  };
  const wrapped = Object.hasOwn(outer, 'embeds');
  if (wrapped && (!only(outer, ['embeds']) || !Array.isArray(outer.embeds) || outer.embeds.length !== 1)) throw new Error('one embed');
  const data = wrapped ? outer.embeds[0] : outer;
  if (!only(data, ['title', 'description', 'url', 'color', 'author', 'footer', 'timestamp', 'fields', 'image', 'thumbnail', 'type']) || (Object.hasOwn(data, 'type') && data.type !== 'rich')) throw new Error('unsupported embed');
  const model = { ...emptyEmbed(), showTimestamp: false };
  for (const key of ['title', 'description', 'url']) model[key] = read(data, key);
  for (const [key, prop] of [['author','name'],['footer','text'],['image','url'],['thumbnail','url']]) {
    if (Object.hasOwn(data, key)) {
      if (!only(data[key], [prop])) throw new Error('unsupported detail');
      model[key] = read(data[key], prop);
    }
  }
  if (Object.hasOwn(data, 'color')) {
    if (!Number.isInteger(data.color) || data.color < 0 || data.color > 0xffffff) throw new Error('color');
    model.color = `#${data.color.toString(16).padStart(6, '0').toUpperCase()}`;
  }
  if (Object.hasOwn(data, 'timestamp')) {
    if (!Number.isFinite(Date.parse(read(data, 'timestamp')))) throw new Error('timestamp');
    model.showTimestamp = true;
    model.timestamp = new Date(data.timestamp).toISOString();
  }
  if (Object.hasOwn(data, 'fields')) {
    if (!Array.isArray(data.fields) || data.fields.length > LIMITS.maxFields) throw new Error('fields');
    model.fields = data.fields.map((field) => {
      if (!only(field, ['name', 'value', 'inline']) || (Object.hasOwn(field, 'inline') && typeof field.inline !== 'boolean')) throw new Error('field');
      return { name: read(field, 'name'), value: read(field, 'value'), inline: !!field.inline };
    });
  }
  if (validateEmbed(model).length) throw new Error('invalid embed');
  return model;
}
