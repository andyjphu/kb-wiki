import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadKbIgnore } from '../kb-ignore.mjs';

test('literal KB-relative directory ignores aliases while preserving .kbignore events', t => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-ignore-test-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const kb = path.join(base, 'kb');
  fs.mkdirSync(path.join(kb, 'is-old', 'old'), { recursive: true });
  fs.mkdirSync(path.join(kb, 'skills', 'active'), { recursive: true });
  fs.mkdirSync(path.join(kb, 'skills', 'core', 'boid-agent-memory'), { recursive: true });
  fs.mkdirSync(path.join(base, 'outside'));
  fs.symlinkSync(path.join(kb, 'is-old'), path.join(kb, 'alias'));
  fs.symlinkSync(path.join(kb, 'skills', 'core', 'boid-agent-memory'), path.join(kb, 'skills', 'memory-alias'));
  fs.symlinkSync(path.join(base, 'outside'), path.join(kb, 'outside-alias'));
  fs.writeFileSync(path.join(kb, '.kbignore'), '# Historical\nis-old/\nskills/core/boid-agent-memory/\n');
  const { ignored } = loadKbIgnore(kb);
  assert.equal(ignored(kb), false);
  assert.equal(ignored(path.join(kb, '.kbignore')), false);
  assert.equal(ignored(path.join(kb, 'skills', 'active')), false);
  assert.equal(ignored(path.join(kb, 'skills', 'core', 'boid-agent-memory')), true);
  assert.equal(ignored(path.join(kb, 'skills', 'memory-alias')), true);
  assert.equal(ignored(path.join(kb, 'is-old')), true);
  assert.equal(ignored(path.join(kb, 'is-old', 'old')), true);
  assert.equal(ignored(path.join(kb, 'alias', 'old')), true);
  assert.equal(ignored(path.join(kb, 'outside-alias')), true);
  assert.equal(ignored(path.join(kb, 'node_modules')), true);
  for (const bad of ['../outside/\n', 'is-old//\n', 'is-old/./\n']) {
    fs.writeFileSync(path.join(kb, '.kbignore'), bad);
    assert.throws(() => loadKbIgnore(kb), /literal KB-relative directory/);
  }
});
