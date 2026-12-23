// Loads the plugin into the real Claude Code. A local server plays the model with scripted replies,
// so no account is needed and nothing is billed. Skipped when Claude Code is not installed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PLUGIN = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');
const WINDOWS = process.platform === 'win32';
const quote = (a) => (WINDOWS && /[\s"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);
const installed = spawnSync('claude', ['--version'], { shell: WINDOWS, encoding: 'utf8' });
const options = { skip: installed.status !== 0 && 'Claude Code is not installed', timeout: 300_000 };

// .native also turns short Windows names such as RUNNER~1 into long ones; Claude Code asks before writing to short ones.
const base = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'db-real-')));
const cfg = path.join(base, 'config');
const project = path.join(base, 'project');
fs.mkdirSync(cfg);
fs.mkdirSync(project);

let requests = [];
let script = [];

const server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (d) => (raw += d));
  req.on('end', () => {
    if (!req.url.startsWith('/v1/messages')) return res.writeHead(404).end('{}');
    if (req.url.includes('count_tokens')) {
      return res.writeHead(200, { 'content-type': 'application/json' }).end('{"input_tokens":10}');
    }
    const body = JSON.parse(raw);
    let blocks = [{ type: 'text', text: 'ok' }];
    if ((body.tools ?? []).some((t) => t.name === 'Write')) {
      requests.push(JSON.stringify(body.messages) + JSON.stringify(body.system ?? ''));
      const step = script.shift();
      if (step) blocks = step(requests.at(-1));
    }
    const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    send('message_start', {
      message: { id: `msg_${requests.length}`, type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } },
    });
    blocks.forEach((b, index) => {
      const isText = b.type === 'text';
      send('content_block_start', { index, content_block: isText ? { type: 'text', text: '' } : { type: 'tool_use', id: b.id, name: b.name, input: {} } });
      send('content_block_delta', { index, delta: isText ? { type: 'text_delta', text: b.text } : { type: 'input_json_delta', partial_json: JSON.stringify(b.input) } });
      send('content_block_stop', { index });
    });
    const tool = blocks.some((b) => b.type === 'tool_use');
    send('message_delta', { delta: { stop_reason: tool ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 5 } });
    send('message_stop', {});
    res.end();
  });
});

function claude(prompt, steps = [], extra = [], plugin = PLUGIN) {
  requests = [];
  script = steps;
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|ANTHROPIC|GH_|GITHUB_TOKEN)/i.test(k)));
  Object.assign(env, {
    HOME: base,
    USERPROFILE: base,
    CLAUDE_CONFIG_DIR: cfg,
    DAUERBETRIEB_LANG: 'en',
    ANTHROPIC_API_KEY: 'not-a-real-key',
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${server.address().port}`,
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
    DISABLE_AUTOUPDATER: '1',
    IS_SANDBOX: '1',
  });
  const args = ['-p', prompt, '--plugin-dir', plugin, ...extra].map(quote);
  return new Promise((resolve, reject) => {
    const p = spawn('claude', args, { cwd: project, env, shell: WINDOWS, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('error', reject);
    p.on('close', () => resolve({ out, requests: [...requests] }));
  });
}
const settings = () => {
  const file = path.join(cfg, 'settings.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
};

before(() => new Promise((ok) => server.listen(0, '127.0.0.1', ok)));
after(() => {
  server.close();
  server.closeAllConnections?.();
  try {
    fs.rmSync(base, { recursive: true, force: true, maxRetries: 5 });
  } catch {} // Windows may still hold a file for a moment
});

test('/dauerbetrieb:on sets the values, and the next window gets the rules', options, async () => {
  let r = await claude('/dauerbetrieb:on');
  assert.match(r.requests[0] ?? '', /All 9 settings are set and verified/, r.out);
  assert.equal(settings().idleCompaction, false);
  assert.equal(settings().askUserQuestionTimeout, '60s');
  assert.equal(settings().permissions, undefined);
  r = await claude('Hello');
  assert.match(r.requests[0] ?? '', /The user turned on Dauerbetrieb/, r.out);
});

test('A run goes on until every item is done', options, async () => {
  const file = path.join(project, 'DAUERBETRIEB.md');
  let id;
  const writeList = (tool, items) => [
    { type: 'tool_use', id: tool, name: 'Write', input: { file_path: file, content: `# Dauerbetrieb\n\nPlan: plan.md\nStatus: running\nRun: ${id}\n\n## Items\n${items.join('\n')}\n` } },
  ];
  const r = await claude(
    '/dauerbetrieb:start plan.md',
    [
      (request) => {
        id = /Run: ([0-9a-f-]{36})/.exec(request)?.[1];
        return writeList('toolu_1', ['- [ ] Part 1: menu', '- [ ] Part 2: map']);
      },
      () => [{ type: 'text', text: 'Shall I continue?' }],
      () => writeList('toolu_2', ['- [x] Part 1: menu (checked with: test)', '- [x] Part 2: map (checked with: test)']),
      () => [{ type: 'text', text: 'Everything is done.' }],
    ],
    ['--permission-mode', 'acceptEdits'],
  );
  assert.ok(id, `The window id did not reach the skill. ${r.out}`);
  assert.match(r.requests[0], /The user's task: plan\.md/);
  assert.ok(fs.existsSync(file), `The work list was not written. ${/"tool_result".{0,400}/.exec(r.requests[1] ?? '')?.[0]}`);
  assert.match(r.requests[2] ?? '', /2 items are still open/, `Claude was allowed to stop too early. ${r.out}`);
  assert.equal(r.requests.length, 4);
  assert.match(fs.readFileSync(file, 'utf8'), /^Status: done$/m);
});

test('/dauerbetrieb:off restores everything, new windows are normal again', options, async () => {
  let r = await claude('/dauerbetrieb:off');
  assert.match(r.requests[0] ?? '', /previous settings are restored/, r.out);
  assert.equal(settings().idleCompaction, undefined);
  r = await claude('Hello');
  assert.doesNotMatch(r.requests[0] ?? '', /The user turned on Dauerbetrieb/);
});

test('The skills-only edition starts a run and shows its progress, without hooks or settings', options, async () => {
  const edition = path.join(PLUGIN, 'skills-only');
  const old = settings();
  let r = await claude('/dauerbetrieb:start plan.md', [], [], edition);
  assert.match(r.requests[0] ?? '', /Work through a plan to the end/, r.out);
  assert.match(r.requests[0], /The user's task: plan\.md/);
  assert.equal(r.requests.length, 1);
  r = await claude('/dauerbetrieb:status', [], [], edition);
  assert.match(r.requests[0] ?? '', /Show the progress of a run/, r.out);
  assert.deepEqual(settings(), old);
});
