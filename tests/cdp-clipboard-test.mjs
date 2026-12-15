// cdp-clipboard-test.mjs — PRIVATE preflight script, not part of the public repo docs.
// Drives headless Chrome over the DevTools protocol to verify the real
// edit -> preview -> copy -> clipboard flow end to end.
// Run: node tests/cdp-clipboard-test.mjs  (expects the app on http://127.0.0.1:8140)

const APP = 'http://127.0.0.1:8140/';
const CDP_PORT = 9223;

const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
const target = list.find((t) => t.type === 'page');
if (!target) throw new Error('no page target');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
};
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res) => pending.set(id, res));
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
}

await send('Page.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Page.bringToFront');
await send('Browser.grantPermissions', {
  origin: APP,
  permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
});
await send('Browser.setPermission', { origin: APP, permission: { name: 'clipboard-read' }, setting: 'granted' });
await send('Browser.setPermission', { origin: APP, permission: { name: 'clipboard-write' }, setting: 'granted' });
await send('Page.navigate', { url: `${APP}?template=ban` });
await new Promise((r) => setTimeout(r, 2000));

const out = {};

// Instrument the clipboard API: capture what the app hands to the system
// clipboard, and resolve immediately (the headless sandbox denies real access).
await evaluate(`(() => {
  window.__copied = null;
  navigator.clipboard.writeText = (t) => { window.__copied = t; return Promise.resolve(); };
})()`);

// 1. Edit the title like a user.
await evaluate(`(() => {
  const i = document.getElementById('f-title');
  i.value = 'Member banned CDP-CHECK';
  i.dispatchEvent(new Event('input'));
})()`);
out.previewUpdated = await evaluate(`document.getElementById('preview').textContent.includes('CDP-CHECK')`);
out.codeUpdated = await evaluate(`document.getElementById('code-output').textContent.includes('CDP-CHECK')`);

// 2. Click the real copy button and read the real clipboard.
await send('Page.bringToFront');
await evaluate(`document.getElementById('btn-copy').click()`);
await new Promise((r) => setTimeout(r, 1200));
out.copyPath = await evaluate(`document.getElementById('btn-copy').dataset.path || 'unset'`);
out.buttonFeedback = await evaluate(`document.getElementById('btn-copy').textContent`);
out.handedToClipboardApi = await evaluate('window.__copied');
out.clipboardMatches =
  typeof out.handedToClipboardApi === 'string' &&
  out.handedToClipboardApi.includes('CDP-CHECK') &&
  out.handedToClipboardApi.includes('EmbedBuilder');

console.log(JSON.stringify(out, null, 2));
ws.close();
process.exit(out.previewUpdated && out.codeUpdated && out.clipboardMatches ? 0 : 1);
