// The skills-only edition goes to Anthropic's plugin directory. Without Verified status the directory
// accepts instructions and images only. These tests keep hooks, scripts and settings out of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../skills-only/', import.meta.url));
const files = (dir = ROOT) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? files(full) : [path.relative(ROOT, full).split(path.sep).join('/')];
  });
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const skills = files().filter((f) => f.endsWith('SKILL.md'));

test('It holds the manifest, two skills, readme, license and icon, nothing else', () => {
  assert.deepEqual(files().sort(), [
    '.claude-plugin/icon.png',
    '.claude-plugin/plugin.json',
    'LICENSE',
    'README.md',
    'skills/start/SKILL.md',
    'skills/status/SKILL.md',
  ]);
});

test('The manifest has only the fields the directory knows', () => {
  const manifest = JSON.parse(read('.claude-plugin/plugin.json'));
  assert.deepEqual(Object.keys(manifest).sort(), ['author', 'description', 'displayName', 'keywords', 'license', 'name', 'repository', 'version']);
  assert.equal(manifest.name, 'dauerbetrieb');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
});

test('The skills run no commands and pre-approve nothing beyond reading', () => {
  for (const file of skills) {
    const text = read(file);
    const [, head, body] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text) ?? [];
    assert.ok(head, `${file} has no front matter`);
    assert.match(head, /^description: ".+"$/m, `${file}: put the description in double quotes`);
    const tools = /^allowed-tools: (.+)$/m.exec(head)?.[1].split(/,\s*/) ?? [];
    for (const tool of tools) assert.ok(['Read', 'Grep', 'Glob', 'LS'].includes(tool), `${file}: ${tool}`);
    assert.doesNotMatch(head, /hooks|mcpServers/);
    assert.doesNotMatch(body, /!`|```!|\$\{|(^|\s)@\S/m, `${file} runs a command or loads a file`);
  }
});

test('Text files are plain, and the readme promises no hooks', () => {
  for (const file of files().filter((f) => !f.endsWith('.png'))) {
    const text = read(file);
    assert.doesNotMatch(text, /^#!|\0/, file);
    assert.doesNotMatch(text, /npx|npm |pip |curl|\/plugin (install|marketplace)/, file);
  }
  assert.match(read('README.md'), /It contains no hooks and no scripts/);
});
