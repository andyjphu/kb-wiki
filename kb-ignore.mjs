// A small, explicit directory-ignore format shared by KB staging and watching.
// Each non-comment line is a literal KB-relative directory ending in '/'.
import fs from 'node:fs';
import path from 'node:path';

const builtIn = new Set(['.git', 'node_modules', '.obsidian']);

export function loadKbIgnore(source) {
  const lexicalRoot = path.resolve(source);
  const root = fs.realpathSync(source);
  const file = path.join(lexicalRoot, '.kbignore');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') text = '';
    else throw error;
  }
  const directories = [];
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const rule = raw.trim();
    if (!rule || rule.startsWith('#')) continue;
    const relative = rule.replace(/^\//, '').replace(/\/$/, '');
    const parts = relative.split('/');
    if (!rule.endsWith('/') || parts.some(part => !part || part === '.' || part === '..' || /[\\*?]/.test(part))) {
      throw new Error(`${file}:${index + 1}: expected a literal KB-relative directory ending in /`);
    }
    directories.push({ lexical: path.join(lexicalRoot, ...parts), canonical: path.join(root, ...parts) });
  }
  function ignored(candidate) {
    const absolute = path.resolve(candidate);
    const relative = path.relative(lexicalRoot, absolute);
    if (relative === '.kbignore') return false; // Watch changes to this file.
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return true;
    if (relative.split(path.sep).some(part => builtIn.has(part))) return true;
    if (directories.some(({ lexical }) => absolute === lexical || absolute.startsWith(`${lexical}${path.sep}`))) return true;
    let actual;
    try { actual = fs.realpathSync(absolute); } catch (error) {
      if (error.code === 'ENOENT') return false;
      throw error;
    }
    if (!actual.startsWith(`${root}${path.sep}`) && actual !== root) return true;
    return directories.some(({ canonical }) => actual === canonical || actual.startsWith(`${canonical}${path.sep}`));
  }
  return { file, ignored };
}
