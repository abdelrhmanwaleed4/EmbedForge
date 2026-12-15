// composer.js — embed model, moderation-log templates, validation, and code generation.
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
    fields: [],
    showTimestamp: true,
  };
}

/**
 * Moderation-log templates. Each prefill(lang) returns a fully editable embed model.
 * All names, servers and brands below are invented.
 */
export const TEMPLATES = [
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

export function templateByKey(key) {
  return TEMPLATES.find((tpl) => tpl.key === key) || null;
}

// ---------- validation ----------

/**
 * Validate an embed model against Discord's limits.
 * @returns {string[]} list of problem strings (empty = valid)
 */
export function validateEmbed(embed, labels = {}) {
  const L = { exceeded: 'exceeds the limit', tooMany: 'Too many fields', total: 'Total characters exceed', ...labels };
  const problems = [];
  const over = (what, len, max) => problems.push(`${what} ${L.exceeded} (${len}/${max})`);
  if (embed.title.length > LIMITS.title) over('Title', embed.title.length, LIMITS.title);
  if (embed.description.length > LIMITS.description) over('Description', embed.description.length, LIMITS.description);
  if (embed.footer.length > LIMITS.footer) over('Footer', embed.footer.length, LIMITS.footer);
  if (embed.author.length > LIMITS.author) over('Author', embed.author.length, LIMITS.author);
  if (embed.fields.length > LIMITS.maxFields) problems.push(`${L.tooMany} (${embed.fields.length}/${LIMITS.maxFields})`);
  embed.fields.forEach((f, i) => {
    if (f.name.length > LIMITS.fieldName) over(`Field ${i + 1} name`, f.name.length, LIMITS.fieldName);
    if (f.value.length > LIMITS.fieldValue) over(`Field ${i + 1} value`, f.value.length, LIMITS.fieldValue);
  });
  const total =
    embed.title.length + embed.description.length + embed.footer.length + embed.author.length +
    embed.fields.reduce((n, f) => n + f.name.length + f.value.length, 0);
  if (total > LIMITS.total) problems.push(`${L.total} ${LIMITS.total} (${total}/${LIMITS.total})`);
  if (embed.color && !/^#[0-9a-fA-F]{6}$/.test(embed.color)) problems.push('Color must be a #RRGGBB hex value');
  return problems;
}

// ---------- code generation ----------

const jsString = (s) => JSON.stringify(String(s));
const hexToInt = (hex) => parseInt(hex.replace('#', ''), 16);

/** Raw Discord API embed JSON (the object inside message payload's "embeds" array). */
export function toApiJson(embed) {
  const out = {};
  if (embed.title) out.title = embed.title;
  if (embed.description) out.description = embed.description;
  if (embed.url) out.url = embed.url;
  if (embed.color) out.color = hexToInt(embed.color);
  if (embed.author) out.author = { name: embed.author };
  if (embed.footer) out.footer = { text: embed.footer };
  if (embed.showTimestamp) out.timestamp = new Date().toISOString();
  if (embed.fields.length) {
    out.fields = embed.fields.map((f) => ({ name: f.name, value: f.value, inline: Boolean(f.inline) }));
  }
  return out;
}

export function toApiJsonString(embed) {
  return JSON.stringify({ embeds: [toApiJson(embed)] }, null, 2);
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
  if (embed.author) lines.push(`  .setAuthor({ name: ${jsString(embed.author)} })`);
  if (embed.fields.length) {
    const fieldLines = embed.fields.map(
      (f) => `    { name: ${jsString(f.name)}, value: ${jsString(f.value)}, inline: ${Boolean(f.inline)} },`
    );
    lines.push(`  .addFields(\n${fieldLines.join('\n')}\n  )`);
  }
  if (embed.footer) lines.push(`  .setFooter({ text: ${jsString(embed.footer)} })`);
  if (embed.showTimestamp) lines.push('  .setTimestamp()');
  lines[lines.length - 1] += ';';
  lines.push('');
  lines.push('// Example: send it to your log channel');
  lines.push('// channel.send({ embeds: [embed] });');
  return lines.join('\n');
}
