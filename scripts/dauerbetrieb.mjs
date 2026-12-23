#!/usr/bin/env node
/**
 * Dauerbetrieb: one script behind all hooks and commands of the plugin.
 *
 * - No network access, no dependencies, no telemetry.
 * - Changes Claude Code's user settings.json only after the user turned the
 *   plugin on, by picking the answer on the card or typing /dauerbetrieb:on.
 * - Never changes permissions: neither "permissions" nor auto mode.
 *
 * Usage:  dauerbetrieb.mjs hook            event as JSON on stdin
 *         dauerbetrieb.mjs on|off|status
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { TEXTS } from './texts.mjs';

const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const SETTINGS = path.join(CLAUDE_DIR, 'settings.json');
const OWN_DIR = path.join(CLAUDE_DIR, 'dauerbetrieb');
const STATE = path.join(OWN_DIR, 'state.json');
const BACKUPS = path.join(OWN_DIR, 'backups');
const RUNS = path.join(OWN_DIR, 'runs');
const LIST = 'DAUERBETRIEB.md';
const HEADER = 'Dauerbetrieb';
const MAX_WITHOUT_PROGRESS = 5;

/** Key in settings.json, value while the plugin is on, name in /config */
const VALUES = [
  ['idleCompaction', false, 'Idle compaction'],
  ['awaySummaryEnabled', false, 'Session recap'],
  ['askUserQuestionTimeout', '60s', 'Question auto-continue timeout'],
  ['autoContinueAtUsageLimit', true, 'Continue automatically at usage limit'],
  ['inputNeededNotifEnabled', false, 'Push when actions required'],
  ['agentPushNotifEnabled', false, 'Push when Claude decides'],
  ['spinnerTipsEnabled', false, 'Show tips'],
  ['promptSuggestionEnabled', false, 'Prompt suggestions'],
  ['preferredNotifChannel', 'notifications_disabled', 'Local notifications'],
];

/* -------------------------------------------------------------------- files */

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

function readJson(file, fallback) {
  try {
    const text = readText(file);
    return text === null ? fallback : JSON.parse(text);
  } catch {
    return fallback;
  }
}

/** Writes through a temporary file so that no half-written file is left behind. */
function write(file, content) {
  let target = file;
  try {
    target = fs.realpathSync(file);
  } catch {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  const text = typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n';
  const temp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(temp, text);
  try {
    fs.renameSync(temp, target);
  } catch {
    fs.writeFileSync(target, text);
    fs.rmSync(temp, { force: true });
  }
}

/** German for a German system or a German "language" setting, otherwise English. DAUERBETRIEB_LANG overrides it. */
const language =
  process.env.DAUERBETRIEB_LANG || readJson(SETTINGS, {})?.language || Intl.DateTimeFormat().resolvedOptions().locale;
const T = /^(de\b|german|deutsch)/i.test(language) ? TEXTS.de : TEXTS.en;
const RULES = T.rules(T.limits);

/* ---------------------------------------------------------- on, off, status */

const readState = () => readJson(STATE, null);
const isOn = () => readState()?.mode === 'on';

/** Reads settings.json strictly: a broken file is never overwritten. */
function readSettings() {
  const text = readText(SETTINGS);
  if (text === null || text.trim() === '') return { data: {}, created: text === null };
  const data = JSON.parse(text);
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error('not a JSON object');
  return { data, created: false, text };
}

/** "Dialog expiry" only must not be never; every other value stays. */
function targets(data, before = {}) {
  const dialog = data.dialogExpiry === 'never' || before.dialogExpiry;
  return dialog ? [...VALUES, ['dialogExpiry', '5m', 'Dialog expiry']] : VALUES;
}

function turnOn() {
  let current;
  try {
    current = readSettings();
  } catch (e) {
    return T.onFailed(SETTINGS, e.message);
  }
  const { data, created, text } = current;
  const old = readState();
  const before = old?.mode === 'on' ? { ...old.before } : {};
  const wanted = targets(data, before);

  let backup = null;
  if (text !== undefined) {
    backup = path.join(BACKUPS, `settings-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    write(backup, text);
  }
  for (const [key, value] of wanted) {
    if (!(key in before)) before[key] = key in data ? { value: data[key] } : { unset: true };
    data[key] = value;
  }
  // Remember the old values first, then change: that way everything can be undone.
  write(STATE, {
    mode: 'on',
    since: old?.mode === 'on' ? old.since : new Date().toISOString(),
    before,
    createdSettings: old?.mode === 'on' ? old.createdSettings : created,
  });
  write(SETTINGS, data);

  const check = readSettings().data;
  const wrong = wanted.filter(([key, value]) => check[key] !== value).map(([, , name]) => name);
  return [
    wrong.length ? T.onPartly(wrong.join(', ')) : T.onOk(wanted.length),
    backup ? T.backup(backup) : T.noBackup,
    permissionNote(check),
    T.onEnd,
  ].join('\n');
}

function turnOff() {
  const old = readState();
  const now = new Date().toISOString();
  fs.rmSync(RUNS, { recursive: true, force: true });
  if (old?.mode !== 'on') {
    write(STATE, { mode: 'off', since: now });
    return T.offNothing;
  }
  let data;
  try {
    ({ data } = readSettings());
  } catch (e) {
    write(STATE, { mode: 'off', since: now });
    return T.offUnreadable(SETTINGS, e.message, BACKUPS);
  }
  const kept = [];
  for (const [key, value, name] of targets(data, old.before)) {
    const was = old.before?.[key];
    if (!was) continue;
    if (data[key] !== value) kept.push(name); // changed by hand since then: leave it
    else if (was.unset) delete data[key];
    else data[key] = was.value;
  }
  if (old.createdSettings && Object.keys(data).length === 0) fs.rmSync(SETTINGS, { force: true });
  else write(SETTINGS, data);
  write(STATE, { mode: 'off', since: now });
  return [T.offRestored, kept.length ? T.offKept(kept.join(', ')) : '', T.offEnd].filter(Boolean).join('\n');
}

function permissionNote(data) {
  const mode = data.permissions?.defaultMode;
  const note = mode === undefined ? T.permsDefault : mode === 'auto' ? T.permsAuto : T.permsOther(mode);
  return data.useAutoModeDuringPlan === false ? `${note} ${T.permsPlan}` : note;
}

const show = (v) => (v === true ? 'on' : v === false ? 'off' : v === undefined ? T.unset : String(v));

function status(session) {
  const state = readState();
  let data = {};
  let warning = '';
  try {
    ({ data } = readSettings());
  } catch (e) {
    warning = T.unreadable(SETTINGS, e.message);
  }
  const run = session && activeRun(session);
  return [
    state?.mode === 'on' ? T.isOn(state.since) : state?.mode === 'off' ? T.isOff : T.undecided,
    warning,
    ...targets(data, state?.before).map(([key, value, name]) =>
      data[key] === value ? `✓ ${name}: ${show(value)}` : `– ${name}: ${show(data[key])}${T.target(show(value))}`,
    ),
    permissionNote(data),
    run ? T.run(run) : T.noRun,
  ]
    .filter(Boolean)
    .join('\n');
}

/* ---------------------------------------------------------------- work list */

const field = (name) => new RegExp(`^([ \\t]*[*_]*(?:${name})[*_]*[ \\t]*:[ \\t]*[*_]*[ \\t]*)(.*?)[ \\t]*$`, 'im');
const STATUS = field('Status');
const RUN = field('Lauf|Run');

function readList(file) {
  const text = readText(file)?.normalize('NFC');
  if (!text) return null;
  const items = [...text.matchAll(/^[ \t]*[-*+][ \t]+\[([^\]\r\n]?)\][ \t]+(.+?)[ \t]*$/gm)];
  return {
    file,
    text,
    running: /^(läuft|laeuft|running)/i.test(text.match(STATUS)?.[2] ?? ''),
    owner: (text.match(RUN)?.[2] ?? '').replace(/[`<>"']/g, '').trim(),
    items: items.length,
    // Unknown marks such as [~] count as open, so nothing is called done too early.
    open: items.filter((i) => !/[x!-]/i.test(i[1])).map((i) => i[2]),
    done: items.filter((i) => /x/i.test(i[1])).length,
    waiting: items.filter((i) => i[1] === '!').length,
  };
}

/** Changes the status line in the language the list is written in. */
function setStatus(file, word) {
  const text = readText(file)?.normalize('NFC');
  if (!text) return;
  const words = /^l(ä|ae)uft/i.test(text.match(STATUS)?.[2] ?? '') ? TEXTS.de : TEXTS.en;
  write(file, text.replace(STATUS, (_, front) => front + words[word]));
}

const runFile = (session) => path.join(RUNS, `${String(session).replace(/[^\w-]/g, '_')}.json`);
const readRun = (session) => readJson(runFile(session), null);

/** The list that exactly this window is working through, otherwise null. */
function activeRun(session) {
  const run = readRun(session);
  if (!run?.list || !(isOn() || run.allowed)) return null;
  const list = readList(run.list);
  return list?.running && list.owner === session ? list : null;
}

/* ------------------------------------------------------------------- events */

const context = (event, text) => ({ hookSpecificOutput: { hookEventName: event, additionalContext: text } });

function onSessionStart(e) {
  const mode = readState()?.mode;
  if (mode === 'off') return null;
  if (mode !== 'on') {
    if (e.source && !['startup', 'clear'].includes(e.source)) return null;
    // In scripted runs (claude -p, Agent SDK) nobody is there to answer.
    if (process.env.CLAUDE_CODE_ENTRYPOINT?.startsWith('sdk-')) return null;
    return { ...context('SessionStart', T.ask(VALUES.length)), systemMessage: T.askNotice };
  }
  const own = activeRun(e.session_id);
  if (own) return context('SessionStart', `${RULES}\n\n${T.resume(own)}`);
  const found = readList(path.join(process.env.CLAUDE_PROJECT_DIR || e.cwd || '.', LIST));
  return context('SessionStart', found?.open.length ? `${RULES}\n\n${T.found(found)}` : RULES);
}

/** The user typed /dauerbetrieb:… . Claude cannot trigger this event itself. */
function onCommand(e) {
  const command = /^\/?dauerbetrieb:(on|off|status|start)$/.exec(e.command_name ?? '')?.[1];
  if (!command) return null;
  if (command === 'start') {
    // Typed by the user: this one window may run even while the plugin is off.
    write(runFile(e.session_id), { ...readRun(e.session_id), allowed: true });
    return null;
  }
  const result = command === 'on' ? turnOn() : command === 'off' ? turnOff() : status(e.session_id);
  const rules = command === 'on' && isOn() ? `\n\n${RULES}` : '';
  return context('UserPromptExpansion', `${T.result}\n${result}${rules}`);
}

const STOP_WORDS =
  /^\s*(bitte\s+|please\s+)?(stopp?|stop it|halt|pause|pause it|pausieren|anhalten|aufhören|hör (bitte )?auf|warte( mal| kurz)?|wait)(\s+(bitte|please))?[\s.!]*$/i;

/** "stop" pauses the run even if Claude does not touch the list. */
function onPrompt(e) {
  if (!STOP_WORDS.test(e.prompt ?? '')) return null;
  const run = activeRun(e.session_id);
  if (!run) return null;
  setStatus(run.file, 'paused');
  return context('UserPromptSubmit', T.stopped(run.file));
}

/** No questions while a run is active in this window. Everywhere else they stay allowed. */
function beforeQuestion(e) {
  if (!activeRun(e.session_id)?.open.length) return null;
  return {
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: T.noQuestions },
  };
}

function afterQuestion(e) {
  const question = (e.tool_input?.questions ?? []).find((q) => q.header === HEADER);
  if (!question) return null;
  // Only the answer from the card counts, not what Claude puts into the call.
  const answer = String(e.tool_response?.answers?.[question.question] ?? '').trim();
  if (/^(einschalten|turn on|ja|yes|an|on)$/i.test(answer)) {
    return context('PostToolUse', `${T.result}\n${turnOn()}\n\n${RULES}`);
  }
  if (/^(aus lassen|leave off|nein|no|aus|off)$/i.test(answer)) {
    return context('PostToolUse', `${T.result}\n${turnOff()} ${T.offDontAsk}`);
  }
  return context('PostToolUse', T.staysOff);
}

/** Remembers which list belongs to this window. */
function afterWrite(e) {
  const named = e.tool_input?.file_path;
  if (!named || named.split(/[\\/]/).pop() !== LIST) return null;
  const run = readRun(e.session_id);
  if (!(isOn() || run?.allowed)) return null;
  const file = path.resolve(e.cwd || '.', named);
  const list = readList(file);
  if (!list?.running) return null;
  if (!list.owner) return context('PostToolUse', T.noId(e.session_id));
  if (list.owner === e.session_id && run?.list !== file) write(runFile(e.session_id), { ...run, list: file });
  return null;
}

function onStop(e) {
  const list = activeRun(e.session_id);
  if (!list?.items) return null;
  if (list.open.length === 0) {
    setStatus(list.file, list.waiting ? 'waiting' : 'done');
    return null;
  }
  const inBackground =
    (e.background_tasks ?? []).some((t) => t.status === 'running') || (e.session_crons ?? []).length > 0;
  const run = readRun(e.session_id);
  const hash = crypto.createHash('sha1').update(list.text).digest('hex');
  const idle = run.hash === hash ? (run.idle ?? 0) + 1 : 0;
  // A running build or test wakes Claude up by itself, so one reminder is enough.
  if (idle >= (inBackground ? 1 : MAX_WITHOUT_PROGRESS)) {
    write(runFile(e.session_id), { ...run, hash: null, idle: 0 });
    return inBackground ? null : { systemMessage: T.stuck(MAX_WITHOUT_PROGRESS, list.open.length) };
  }
  write(runFile(e.session_id), { ...run, hash, idle });
  return {
    decision: 'block',
    reason: T.goOn(list.open.length, list.open[0].slice(0, 200), list.file) + (inBackground ? T.goOnWaiting : ''),
  };
}

const EVENTS = {
  SessionStart: onSessionStart,
  UserPromptExpansion: onCommand,
  UserPromptSubmit: onPrompt,
  PreToolUse: beforeQuestion,
  PostToolUse: (e) => (e.tool_name === 'AskUserQuestion' ? afterQuestion(e) : afterWrite(e)),
  Stop: onStop,
};

/* -------------------------------------------------------------------- start */

async function readStdin() {
  let text = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) text += chunk;
  return text;
}

// Always exits with 0: an error in here must never block Claude Code.
const [command] = process.argv.slice(2);
try {
  if (command === 'hook') {
    const e = JSON.parse(await readStdin());
    const answer = EVENTS[e.hook_event_name]?.(e);
    if (answer) process.stdout.write(JSON.stringify(answer));
  } else {
    console.log(command === 'on' ? turnOn() : command === 'off' ? turnOff() : status());
  }
} catch (error) {
  const text = `Dauerbetrieb: ${error.message}`;
  if (command === 'hook') process.stdout.write(JSON.stringify({ systemMessage: text }));
  else console.log(text);
}
