// rtl.js — detect text direction for mixed Arabic/English content.
// Pure module: no DOM, no network.

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const LATIN = /[A-Za-z]/;

/**
 * Decide the base direction of a text run.
 * Returns 'rtl' when Arabic-script letters dominate (or tie), else 'ltr'.
 * @param {string} text
 * @returns {'rtl'|'ltr'}
 */
export function textDirection(text) {
  if (!text) return 'ltr';
  let ar = 0;
  let la = 0;
  for (const ch of text) {
    if (ARABIC.test(ch)) ar += 1;
    else if (LATIN.test(ch)) la += 1;
  }
  if (ar === 0) return 'ltr';
  return ar >= la ? 'rtl' : 'ltr';
}

/** True when the text contains any Arabic-script letters. */
export function hasArabic(text) {
  return Boolean(text) && ARABIC.test(text);
}
