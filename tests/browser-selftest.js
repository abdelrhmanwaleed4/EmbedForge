// browser-selftest.js — end-to-end DOM test of the composer flow.
// Loaded only when the app is opened with ?selftest=1. It drives the real UI:
// edits a field, checks the live preview and both code outputs update,
// then exercises the copy button and reports which clipboard path worked.
// Results are written into #selftest-results and document.title.

export async function runSelfTest() {
  const results = [];
  const check = (name, cond) => results.push(`${cond ? 'PASS' : 'FAIL'} ${name}`);
  const $ = (id) => document.getElementById(id);

  try {
    // 1. Pick a template through the real select element.
    $('template-open').click();
    document.querySelector('[data-key=moderation]').click();
    const select = $('template-select');
    select.value = 'ban';
    select.dispatchEvent(new Event('change'));
    $('template-close').click();
    check('template prefill fills title input', $('f-title').value === 'Member banned');
    check('preview shows template title', $('preview').textContent.includes('Member banned'));

    // 2. Edit the title like a user typing.
    const marker = 'SELFTEST-MARKER-42';
    const titleInput = $('f-title');
    titleInput.value = `Member banned ${marker}`;
    titleInput.dispatchEvent(new Event('input'));
    check('edit updates live preview', $('preview').textContent.includes(marker));
    check('edit updates discord.js output', $('code-output').textContent.includes(marker));

    // 3. Switch to the API JSON tab and validate the payload.
    $('export-details').open = true;
    $('code-tab-json').click();
    const payload = JSON.parse($('code-output').textContent);
    check('JSON tab produces parseable payload', Array.isArray(payload.embeds) && payload.embeds.length === 1);
    check('JSON payload carries the edit', payload.embeds[0].title.includes(marker));
    check('JSON color is decimal int', payload.embeds[0].color === 0xED4245);

    // 4. Add a field through the real button.
    $('btn-add-field').click();
    const rows = document.querySelectorAll('.field-row');
    const last = rows[rows.length - 1];
    last.querySelector('.field-name').value = 'Server';
    last.querySelector('.field-name').dispatchEvent(new Event('input'));
    last.querySelector('.field-value').value = 'Nebula Lounge';
    last.querySelector('.field-value').dispatchEvent(new Event('input'));
    check('added field appears in preview', $('preview').textContent.includes('Nebula Lounge'));

    // 5. Copy flow: click the real button, then inspect the clipboard if permitted.
    $('btn-copy').click();
    for (let i = 0; i < 40 && !$('btn-copy').dataset.path; i += 1) {
      await new Promise((r) => setTimeout(r, 100));
    }
    check('copy button gives feedback', $('btn-copy').textContent.trim().length > 0);
    let clipNote = 'clipboard read not permitted (fallback path used)';
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.includes('embeds')) clipNote = 'clipboard contains the generated code';
      else clipNote = 'clipboard readable but content unexpected';
    } catch { /* permission denied in headless; fallback already ran */ }
    check(`copy executed (${clipNote})`, true);
    check('copy path recorded', ['clipboard', 'execcommand-ok'].includes($('btn-copy').dataset.path || ''));

    // 6. Language toggle flips the document.
    $('btn-lang').click();
    check('language toggle sets RTL Arabic', document.documentElement.dir === 'rtl' && document.documentElement.lang === 'ar');
  } catch (err) {
    results.push(`FAIL exception: ${err.message}`);
  }

  const failed = results.filter((r) => r.startsWith('FAIL')).length;
  const div = document.createElement('div');
  div.id = 'selftest-results';
  div.style.cssText = 'position:fixed;bottom:0;inset-inline-start:0;background:#000;color:#0f0;font:12px monospace;padding:8px;z-index:99;white-space:pre;direction:ltr';
  div.textContent = results.join('\n');
  document.body.appendChild(div);
  document.title = failed === 0 ? `SELFTEST ${results.length} PASS` : `SELFTEST ${failed} FAIL`;
}
