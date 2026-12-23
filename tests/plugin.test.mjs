// Calls the plugin the way Claude Code does: event as JSON on stdin, answer on stdout.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SCRIPT = fileURLToPath(new URL('../scripts/dauerbetrieb.mjs', import.meta.url));
const QUESTION = 'Should Claude work in continuous mode?';
let cfg, project, lang, entrypoint;

beforeEach(() => {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'db-')));
  cfg = path.join(base, 'config with spaces');
  project = path.join(base, 'My Project');
  fs.mkdirSync(cfg);
  fs.mkdirSync(project);
  [lang, entrypoint] = ['en', 'cli'];
});

const settingsFile = () => path.join(cfg, 'settings.json');
const settings = () => JSON.parse(fs.readFileSync(settingsFile(), 'utf8'));
const setSettings = (s) => fs.writeFileSync(settingsFile(), typeof s === 'string' ? s : JSON.stringify(s, null, 2));
const listFile = () => path.join(project, 'DAUERBETRIEB.md');
const listText = () => fs.readFileSync(listFile(), 'utf8');

function run(args, input) {
  const env = { ...process.env, CLAUDE_CONFIG_DIR: cfg, CLAUDE_PROJECT_DIR: project, CLAUDE_CODE_ENTRYPOINT: entrypoint, DAUERBETRIEB_LANG: lang };
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { input, encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '');
  return r.stdout;
}
function hook(event, more = {}) {
  const out = run(['hook'], JSON.stringify({ session_id: 'window-1', cwd: project, hook_event_name: event, ...more }));
  return out ? JSON.parse(out) : null;
}
const start = (source = 'startup', session_id = 'window-1') => hook('SessionStart', { source, session_id });
const command = (name, session_id = 'window-1') =>
  hook('UserPromptExpansion', { command_name: `dauerbetrieb:${name}`, command_args: '', session_id });
const card = (answer) =>
  hook('PostToolUse', {
    tool_name: 'AskUserQuestion',
    tool_input: { questions: [{ question: QUESTION, header: 'Dauerbetrieb', options: [{ label: 'Turn on' }, { label: 'Leave off' }] }] },
    tool_response: { answers: answer === undefined ? {} : { [QUESTION]: answer } },
  });
function writeList(items, { status = 'running', id = 'window-1', session = 'window-1' } = {}) {
  fs.writeFileSync(listFile(), `# Dauerbetrieb\n\nPlan: plan.md\nStatus: ${status}\n${id ? `Run: ${id}\n` : ''}\n## Items\n${items.join('\n')}\n`);
  return hook('PostToolUse', { tool_name: 'Write', tool_input: { file_path: listFile() }, tool_response: {}, session_id: session });
}
const text = (r) => r?.hookSpecificOutput?.additionalContext ?? '';

const VALUES = {
  idleCompaction: false,
  awaySummaryEnabled: false,
  askUserQuestionTimeout: '60s',
  autoContinueAtUsageLimit: true,
  inputNeededNotifEnabled: false,
  agentPushNotifEnabled: false,
  spinnerTipsEnabled: false,
  promptSuggestionEnabled: false,
  preferredNotifChannel: 'notifications_disabled',
};

/* ------------------------------------------------------------ asking first */

test('Freshly installed: asks first and changes nothing', () => {
  setSettings({ model: 'opus' });
  const r = start();
  assert.match(text(r), /AskUserQuestion/);
  assert.match(text(r), /label "Turn on"/);
  assert.match(text(r), /label "Leave off"/);
  assert.match(r.systemMessage, /still off/);
  assert.deepEqual(settings(), { model: 'opus' });
  assert.equal(start('compact'), null);
});

test('Scripted runs without a user are not bothered with the question', () => {
  entrypoint = 'sdk-cli';
  assert.equal(start(), null);
  entrypoint = 'claude-desktop';
  assert.match(text(start()), /AskUserQuestion/);
});

test('"Leave off" changes nothing and is not asked again', () => {
  setSettings({ model: 'opus' });
  assert.match(text(card('Leave off')), /is off/);
  assert.deepEqual(settings(), { model: 'opus' });
  assert.equal(start(), null);
});

test('No answer is not a yes, and Claude cannot agree on its own', () => {
  setSettings({});
  card(undefined);
  hook('PostToolUse', {
    tool_name: 'AskUserQuestion',
    tool_input: { questions: [{ question: QUESTION, header: 'Dauerbetrieb' }], answers: { [QUESTION]: 'Turn on' } },
    tool_response: { answers: {} },
  });
  assert.deepEqual(settings(), {});
  assert.match(text(start()), /AskUserQuestion/);
});

test('Cards of other tools and unknown commands do nothing', () => {
  hook('PostToolUse', {
    tool_name: 'AskUserQuestion',
    tool_input: { questions: [{ question: 'Color?', header: 'Color' }] },
    tool_response: { answers: { 'Color?': 'Turn on' } },
  });
  for (const command_name of ['commit', 'on', 'other:on', 'dauerbetrieb:delete']) {
    assert.equal(hook('UserPromptExpansion', { command_name }), null);
  }
  assert.equal(fs.existsSync(settingsFile()), false);
  assert.equal(fs.existsSync(path.join(cfg, 'dauerbetrieb')), false);
});

/* ------------------------------------------------------------- on and off */

test('"Turn on" sets exactly the documented values and keeps a backup', () => {
  const before = { model: 'opus', permissions: { defaultMode: 'default', deny: ['Read(.env)'] }, spinnerTipsEnabled: true, dialogExpiry: '10m' };
  setSettings(before);
  assert.match(text(card('Turn on')), /All 9 settings are set and verified/);
  assert.deepEqual(settings(), { ...before, ...VALUES });
  const dir = path.join(cfg, 'dauerbetrieb', 'backups');
  const backups = fs.readdirSync(dir);
  assert.equal(backups.length, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, backups[0]), 'utf8')), before);
});

test('Permissions are never touched', () => {
  for (const permissions of [undefined, { defaultMode: 'default' }, { defaultMode: 'plan', ask: ['Bash'] }]) {
    setSettings({ ...(permissions && { permissions }), useAutoModeDuringPlan: false });
    for (const name of ['on', 'off']) {
      command(name);
      assert.deepEqual(settings().permissions, permissions);
      assert.equal(settings().useAutoModeDuringPlan, false);
    }
  }
});

test('Dialog expiry: only "never" is changed and put back later', () => {
  setSettings({ dialogExpiry: 'never' });
  command('on');
  assert.equal(settings().dialogExpiry, '5m');
  command('on');
  command('off');
  assert.deepEqual(settings(), { dialogExpiry: 'never' });
});

test('Turning off restores everything, even after turning on twice', () => {
  const before = { model: 'opus', idleCompaction: true, preferredNotifChannel: 'terminal_bell' };
  setSettings(before);
  command('on');
  command('on');
  assert.match(text(command('off')), /previous settings are restored/);
  assert.deepEqual(settings(), before);
  assert.equal(start(), null);
});

test('Values changed by hand in the meantime stay', () => {
  setSettings({});
  command('on');
  setSettings({ ...settings(), askUserQuestionTimeout: '10m' });
  assert.match(text(command('off')), /Question auto-continue timeout/);
  assert.deepEqual(settings(), { askUserQuestionTimeout: '10m' });
});

test('Without settings.json: created when on, removed when off', () => {
  command('on');
  assert.deepEqual(settings(), VALUES);
  command('off');
  assert.equal(fs.existsSync(settingsFile()), false);
});

test('A broken settings.json is never overwritten', () => {
  setSettings('{ "model": "opus", ');
  assert.match(text(command('on')), /Not turned on/);
  assert.equal(fs.readFileSync(settingsFile(), 'utf8'), '{ "model": "opus", ');
  assert.match(text(start()), /has not decided yet/);
});

test('Status shows the real state', () => {
  setSettings({ permissions: { defaultMode: 'auto' } });
  assert.match(text(command('status')), /undecided/);
  command('on');
  writeList(['- [ ] A', '- [x] B', '- [!] C']);
  const t = text(command('status'));
  assert.match(t, /Dauerbetrieb is on/);
  assert.equal((t.match(/✓/g) ?? []).length, 9);
  assert.match(t, /1 open, 1 done, 1 waiting for you/);
  command('off');
  setSettings({ permissions: { defaultMode: 'plan' } });
  assert.match(text(command('status')), /Default permission mode is plan\. If/);
});

/* ------------------------------------------------------------------ rules */

test('The rules reach every new window, also after compaction', () => {
  command('on');
  for (const source of ['startup', 'resume', 'clear', 'compact', 'fork']) {
    const t = text(start(source, `new-${source}`));
    for (const rule of [/No questions, no interim reports/, /by best practice/, /Never wait for manual tests/, /without a break/, /without asking for confirmation/, /not consent/]) {
      assert.match(t, rule);
    }
    assert.ok(t.length < 10000);
  }
});

/* ------------------------------------------------------------------- runs */

test('Keeps going while items are open and stops afterwards', () => {
  command('on');
  writeList(['- [x] Part 1 (checked with: tests)', '- [ ] Part 2: map', '- [ ] Part 3']);
  const r = hook('Stop', { stop_hook_active: false });
  assert.equal(r.decision, 'block');
  assert.match(r.reason, /2 items are still open. Next: "Part 2: map"/);
  writeList(['- [x] Part 1', '- [x] Part 2', '- [~] Part 3 in progress']);
  assert.match(hook('Stop', { stop_hook_active: true }).reason, /1 item is still open/);
  writeList(['- [x] Part 1', '- [x] Part 2', '- [-] Part 3 (duplicate)']);
  assert.equal(hook('Stop', { stop_hook_active: true }), null);
  assert.match(listText(), /^Status: done$/m);
});

test('Items that need the user do not hold up the run', () => {
  command('on');
  writeList(['- [x] Part 1', '- [!] Publish on Steam (needs you)']);
  assert.equal(hook('Stop'), null);
  assert.match(listText(), /^Status: waiting for you$/m);
});

test('Stops after five attempts without progress instead of using up the limit', () => {
  command('on');
  writeList(['- [ ] Part 1']);
  const all = Array.from({ length: 6 }, () => hook('Stop', { stop_hook_active: true }));
  assert.deepEqual(all.map((r) => r.decision ?? 'stop'), ['block', 'block', 'block', 'block', 'block', 'stop']);
  assert.match(all[5].systemMessage, /stopped/);
});

test('While a build runs in the background, one reminder is enough', () => {
  command('on');
  writeList(['- [ ] Part 1', '- [ ] Part 2']);
  const build = { background_tasks: [{ id: 'b1', type: 'shell', status: 'running', description: 'Build' }] };
  assert.equal(hook('Stop', build).decision, 'block');
  assert.equal(hook('Stop', { ...build, stop_hook_active: true }), null);
  writeList(['- [x] Part 1', '- [ ] Part 2']);
  assert.equal(hook('Stop', { ...build, stop_hook_active: true }).decision, 'block');
});

test('Other windows stay free', () => {
  command('on');
  writeList(['- [ ] Part 1']);
  assert.equal(hook('Stop', { session_id: 'window-2' }), null);
  // Window 2 only adds an item; that does not make it the owner of the run.
  writeList(['- [ ] Part 1', '- [ ] Part 2'], { id: 'window-1', session: 'window-2' });
  assert.equal(hook('Stop', { session_id: 'window-2' }), null);
  assert.equal(hook('Stop').decision, 'block');
  assert.match(text(start('startup', 'window-3')), /Only pick it up if the user wants to continue/);
});

test('List in a subfolder, bold labels, Windows line endings', () => {
  command('on');
  const sub = path.join(project, 'Unreal Engine');
  fs.mkdirSync(sub);
  const file = path.join(sub, 'DAUERBETRIEB.md');
  fs.writeFileSync(file, '# Dauerbetrieb\r\n\r\n**Status:** running\r\n**Run:** `window-1`\r\n\r\n- [ ] Part 1\r\n- [x] Part 0\r\n');
  hook('PostToolUse', { tool_name: 'Edit', tool_input: { file_path: file }, tool_response: {} });
  assert.match(hook('Stop').reason, /Next: "Part 1"/);
  hook('UserPromptSubmit', { prompt: 'stop' });
  assert.match(fs.readFileSync(file, 'utf8'), /\*\*Status:\*\* paused\r\n/);
});

test('A list without an id gets a hint', () => {
  command('on');
  assert.match(text(writeList(['- [ ] Part 1'], { id: '' })), /Run: window-1/);
});

test('"stop" pauses the run, normal messages do not', () => {
  command('on');
  writeList(['- [ ] Part 1']);
  for (const prompt of ['Stop the music when the menu opens', 'How far are you?', 'continue']) {
    assert.equal(hook('UserPromptSubmit', { prompt }), null, prompt);
  }
  assert.equal(hook('Stop').decision, 'block');
  for (const prompt of ['stop', 'Stopp!', 'pause please', 'hör auf', 'warte mal']) {
    writeList(['- [ ] Part 1']);
    assert.match(text(hook('UserPromptSubmit', { prompt })), /pausing the run/, prompt);
    assert.equal(hook('Stop'), null, prompt);
  }
});

test('Questions are blocked only during a run, and only in its window', () => {
  const question = { tool_name: 'AskUserQuestion', tool_input: { questions: [{ question: 'Red or blue?', header: 'Color' }] } };
  assert.equal(hook('PreToolUse', question), null);
  command('on');
  assert.equal(hook('PreToolUse', question), null);
  writeList(['- [ ] Part 1']);
  const r = hook('PreToolUse', question).hookSpecificOutput;
  assert.equal(r.permissionDecision, 'deny');
  assert.match(r.permissionDecisionReason, /Decide a design or technical question yourself/);
  assert.equal(hook('PreToolUse', { ...question, session_id: 'window-2' }), null);
});

test('/dauerbetrieb:off ends a run', () => {
  command('on');
  writeList(['- [ ] Part 1']);
  command('off');
  assert.equal(hook('Stop'), null);
});

test('/dauerbetrieb:start covers just this window while the plugin is off', () => {
  setSettings({ model: 'opus' });
  command('off');
  writeList(['- [ ] Part 1']);
  assert.equal(hook('Stop'), null);
  command('start');
  writeList(['- [ ] Part 1']);
  assert.equal(hook('Stop').decision, 'block');
  assert.deepEqual(settings(), { model: 'opus' });
  assert.equal(start('startup', 'window-2'), null);
});

/* --------------------------------------------------------------- languages */

test('German: question, rules, list and messages', () => {
  lang = 'de';
  assert.match(text(start()), /label „Einschalten“/);
  assert.match(text(card('Einschalten')), /Alle 9 Einstellungen sind gesetzt/);
  assert.match(text(start()), /Keine Rückfragen, keine Zwischenberichte/);
  const german = (items) => {
    fs.writeFileSync(listFile(), `# Dauerbetrieb\n\nPlan: plan.md\nStatus: läuft\nLauf: window-1\n\n## Punkte\n${items.join('\n')}\n`);
    hook('PostToolUse', { tool_name: 'Write', tool_input: { file_path: listFile() }, tool_response: {} });
  };
  german(['- [ ] Teil 1']);
  assert.match(hook('Stop').reason, /1 Punkt ist noch offen. Nächster: „Teil 1“/);
  hook('UserPromptSubmit', { prompt: 'stopp' });
  assert.match(listText(), /^Status: pausiert$/m);
  german(['- [x] Teil 1']);
  hook('Stop');
  assert.match(listText(), /^Status: fertig$/m);
  assert.match(text(command('off')), /wiederhergestellt/);
});

test('The language setting of Claude Code is respected', () => {
  lang = '';
  setSettings({ language: 'german' });
  assert.match(text(start()), /„Einschalten“/);
  setSettings({ language: 'english' });
  assert.match(text(start()), /"Turn on"/);
});

test('Both languages have the same texts, and all of them are used', async () => {
  const { TEXTS } = await import(new URL('../scripts/texts.mjs', import.meta.url));
  assert.deepEqual(Object.keys(TEXTS.de), Object.keys(TEXTS.en));
  const used = [...fs.readFileSync(SCRIPT, 'utf8').matchAll(/\bT\.(\w+)/g)].map((m) => m[1]);
  for (const name of used) assert.ok(name in TEXTS.en, name);
  for (const name of Object.keys(TEXTS.en)) {
    assert.ok(used.includes(name) || ['running', 'paused', 'done', 'waiting'].includes(name), `unused: ${name}`);
  }
});

/* -------------------------------------------------------------- robustness */

test('Broken input never blocks Claude Code', () => {
  assert.match(run(['hook'], 'not json'), /systemMessage/);
  assert.equal(hook('Unknown'), null);
  assert.equal(hook('Stop', { session_id: undefined }), null);
  assert.equal(hook('PostToolUse', { tool_name: 'Write' }), null);
});
