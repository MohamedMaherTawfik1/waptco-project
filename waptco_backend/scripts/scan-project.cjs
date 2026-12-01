'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { TextDecoder } = require('node:util');

let scanned = 0;
let findings = 0;
let failed = false;

function report(file, location, reason) {
  findings += 1;
  console.log(`${JSON.stringify(file)}: ${location}: ${reason}`);
}

// Do not follow a symlink at any level, even if a tracked directory was replaced.
function regularFile(root, relative) {
  let current = root;
  for (const component of relative.split('/')) {
    current = path.join(current, component);
    let stat;
    try {
      stat = fs.lstatSync(current);
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false;
      throw error;
    }
    if (stat.isSymbolicLink()) return false;
    if (current === path.join(root, ...relative.split('/'))) return stat.isFile();
    if (!stat.isDirectory()) return false;
  }
  return false;
}

function textOf(bytes) {
  let encoding = 'utf-8';
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    encoding = 'utf-16le';
  } else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    encoding = 'utf-16be';
  } else if (bytes.includes(0)) {
    return null;
  }
  try {
    const text = new TextDecoder(encoding, { fatal: true }).decode(bytes);
    return /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text) ? null : text;
  } catch {
    return null;
  }
}

// Match a node command at a shell command boundary, including ./ and .\ paths.
const initCommand = /(?:^|[;&|()\r\n])\s*(?:[A-Za-z_]\w*=\S+\s+)*["']?node(?:\.exe)?["']?\s+["']?(?:\.[\\/])?init(?:\.(?:js|cjs|mjs))?(?=$|[\s"';&|()])/i;

try {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  const entries = execFileSync(
    'git',
    ['-C', root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z', '--full-name'],
    { maxBuffer: 128 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] },
  )
    .toString('utf8')
    .split('\0')
    .filter(Boolean);

  for (const file of new Set(entries)) {
    try {
      if (!regularFile(root, file)) continue;
      const text = textOf(fs.readFileSync(path.join(root, file)));
      if (text === null) {
        if (path.posix.basename(file) === 'package.json')
          report(file, 'package.json', 'invalid JSON or non-text file');
        continue;
      }
      scanned += 1;

      const lines = text.split(/\r\n|\n|\r/);
      for (let i = 0; i < lines.length; i += 1) {
        if (/[ \t]{100,}[^ \t\r\n]/.test(lines[i]))
          report(file, `line ${i + 1}`, 'long whitespace before content');
      }

      if (path.posix.basename(file) === 'package.json') {
        let pkg;
        try {
          pkg = JSON.parse(text);
        } catch {
          report(file, 'package.json', 'invalid JSON');
          continue;
        }
        if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) {
          report(file, 'package.json', 'invalid package object');
          continue;
        }
        if (
          pkg.scripts !== undefined &&
          (!pkg.scripts || typeof pkg.scripts !== 'object' || Array.isArray(pkg.scripts))
        ) {
          report(file, 'package.json', 'invalid scripts object');
          continue;
        }
        if (pkg && typeof pkg.scripts === 'object' && pkg.scripts !== null) {
          for (const [name, command] of Object.entries(pkg.scripts)) {
            if (typeof command === 'string' && initCommand.test(command))
              report(file, `npm script ${JSON.stringify(name)}`, 'node init command');
          }
        }
      }
    } catch (error) {
      failed = true;
      console.error(`${JSON.stringify(file)}: unable to scan file (${error.code || 'error'})`);
    }
  }
} catch {
  failed = true;
  console.error('Unable to enumerate project files with Git.');
}

console.log(`Scanned ${scanned} text files. Findings: ${findings}`);
process.exitCode = failed ? 2 : findings ? 1 : 0;
