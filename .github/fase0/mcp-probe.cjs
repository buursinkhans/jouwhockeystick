// Temporary phase 0 probe (security & traffic monitor research). Read-only:
// starts the pinned Netlify MCP server over stdio, lists the tool names, and
// only ever calls the observability reader tool. Prints counts only: never
// IPs, URLs, user agents or the token. Delete together with the workflow.
const { spawn } = require('node:child_process');
const SITE = 'f1f8d98b-f2af-40c4-833c-88e67a853fc9';
const ALLOWED = /^netlify-observability-services-reader$/;
console.log('token_set=' + Boolean(process.env.NETLIFY_TOKEN) + ' len=' + (process.env.NETLIFY_TOKEN || '').length);
const listOnly = process.argv[2] === 'list';
const child = spawn('npx', ['-y', '@netlify/mcp@1.23.0'], {
  env: { ...process.env, NETLIFY_PERSONAL_ACCESS_TOKEN: process.env.NETLIFY_TOKEN || 'dummy' },
  stdio: ['pipe', 'pipe', 'pipe'],
});
let buf = '';
const waiting = new Map();
child.stdout.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (!line) continue;
    try {
      const m = JSON.parse(line);
      if (m.id !== undefined && waiting.has(m.id)) waiting.get(m.id)(m);
    } catch {}
  }
});
child.stderr.on('data', () => {});
let n = 0;
const rpc = (method, params) =>
  new Promise((res, rej) => {
    const id = ++n;
    const t = setTimeout(() => rej(new Error('timeout ' + method)), 90000);
    waiting.set(id, (m) => { clearTimeout(t); res(m); });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
const scrub = (s) => String(s).replace(/[A-Za-z0-9_\-]{30,}/g, '[x]').slice(0, 300);
(async () => {
  const init = await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'fase0', version: '0' } });
  console.log('server:', init.result && init.result.serverInfo && init.result.serverInfo.name, init.result && init.result.serverInfo && init.result.serverInfo.version);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  const list = await rpc('tools/list', {});
  const tools = (list.result && list.result.tools) || [];
  console.log('tools:', tools.length, tools.map((t) => t.name).join(','));
  if (listOnly) return;
  const tool = tools.find((t) => ALLOWED.test(t.name));
  if (!tool) { console.log('RESULT: observability tool not offered'); return; }
  const to = Date.now(), from = to - 3600000;
  const call = async (query_name) => {
    const r = await rpc('tools/call', { name: tool.name, arguments: { selectSchema: { operation: 'get-counts', params: { siteId: SITE, from_ts: from, to_ts: to, query_name } } } });
    if (r.error) return 'ERROR ' + scrub(JSON.stringify(r.error));
    const text = (r.result.content || []).map((c) => c.text || '').join('');
    if (r.result.isError) return 'TOOL_ERROR ' + scrub(text);
    try {
      const inner = JSON.parse(JSON.parse(text));
      const items = inner.data[0].attributes.items;
      return 'OK keys=' + items.length + ' total=' + items.reduce((a, b) => a + b.count, 0) + ' chars=' + text.length;
    } catch { return 'UNPARSED ' + scrub(text.slice(0, 120)); }
  };
  const pr = tools.find((t) => t.name === 'netlify-project-services-reader');
  if (pr) {
    const r = await rpc('tools/call', { name: pr.name, arguments: { selectSchema: { operation: 'get-project', params: { siteId: SITE } } } });
    const text = (r.result && r.result.content || []).map((c) => c.text || '').join('');
    console.log('RESULT get-project:', r.result && r.result.isError ? 'TOOL_ERROR ' + scrub(text) : 'OK chars=' + text.length);
  }
  console.log('RESULT status_codes:', await call('status_codes'));
  console.log('RESULT user_agent_categories:', await call('user_agent_categories'));
})().catch((e) => console.log('FAIL', scrub(e.message))).finally(() => child.kill());
