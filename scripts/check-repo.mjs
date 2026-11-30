// Repository hygiene checks: tracked paths, debugging leftovers, local paths in docs and
// the ADR index. These are the mechanical standards that a reviewer would otherwise grep by hand.
import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';

const TEXT_FILE = /\.(?:md|ts|tsx|mjs|js|json|yml|yaml|css|html|sh|txt)$/;
const FORBIDDEN_TRACKED = ['.agent-notes/', '.npm-cache/', '.tmp', '.worktrees/', 'dist/', 'internal/', 'node_modules/'];
const DEBUG_CALL = /\bconsole\.(?:log|debug)\(/;
const DEBUGGER = /\bdebugger\b/;
const MARKER = /\b(?:TODO|FIXME|XXX)\b/;
const HOME_PATH = /(?:^|[\s"'`(=])(~\/[^\s)`'"]+|\/(?:home|Users|root|mnt)\/[^\s)`'"]*|[A-Za-z]:\\[^\s)`'"]+)/g;
const ALLOWED_HOME_PATH = '~/.dsh/AGENTS.md';

// This file spells the forbidden patterns out, so it is not a subject of its own checks.
const SELF = 'scripts/check-repo.mjs';

const failures = [];

function fail(file, line, message) {
  failures.push({ file, line, message });
}

function linesOf(text) {
  return text.split('\n');
}

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((file) => file.length > 0);

for (const file of tracked) {
  const badPrefix = FORBIDDEN_TRACKED.find((prefix) => file === prefix.replace(/\/$/, '') || file.startsWith(prefix));
  if (badPrefix) fail(file, 0, `tracked path must never be committed (${badPrefix})`);
  if (!TEXT_FILE.test(file)) continue;

  const text = await readFile(file, 'utf8');
  linesOf(text).forEach((line, index) => {
    const lineNumber = index + 1;

    const isSelf = file === SELF;
    if (!isSelf && file.startsWith('src/') && DEBUG_CALL.test(line)) fail(file, lineNumber, 'console.log/debug in src; use the UI or remove it');
    if (!isSelf && DEBUGGER.test(line)) fail(file, lineNumber, 'debugger statement left in the code');
    if (!isSelf && (file.startsWith('src/') || file.startsWith('scripts/') || file.startsWith('.github/'))) {
      if (MARKER.test(line)) fail(file, lineNumber, 'TODO/FIXME/XXX marker left in the code');
    }

    for (const match of line.matchAll(HOME_PATH)) {
      const value = match[1];
      if (value === ALLOWED_HOME_PATH) continue;
      fail(file, lineNumber, `local path "${value}" in a tracked document; point inside the repository instead`);
    }
  });
}

// A new ADR is unreachable until the domain doc names it, so the index is checked, not
// reviewed by eye.
const ADR_DIR = 'docs/adr';
const ADR_INDEX = 'docs/agents/domain.md';
const adrIndex = await readFile(ADR_INDEX, 'utf8').catch(() => null);
if (adrIndex !== null) {
  const adrs = (await readdir(ADR_DIR).catch(() => [])).filter((name) => /^\d{4}-.+\.md$/.test(name)).sort();
  for (const adr of adrs) {
    if (!adrIndex.includes(adr)) fail(ADR_INDEX, 0, `ADR ${adr} is not listed in the decision tree`);
  }
}

if (failures.length > 0) {
  console.error('[check-repo] Repository hygiene failed:');
  for (const failure of failures) {
    console.error(`  - ${failure.file}${failure.line ? `:${failure.line}` : ''}: ${failure.message}`);
  }
  process.exit(1);
}

console.log('[check-repo] OK: tracked paths, debugging leftovers, local paths and the ADR index are clean.');
