// Trail Code for Overseer: the adapter between Trail's own command line and an Overseer turn.
// Overseer runs it in the mod sandbox with the built package (argv[2]), a private read-only copy
// of the turn's workspace (argv[3]) and the turn on stdin. It indexes the copy with Trail, asks
// Trail about the turn's message, and prints {"text", "sources"}: a short, source-attributed
// code map that Overseer adds to the turn. Anything unusable prints {"bypass": "<reason>"}.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_QUERY_BYTES = 4 * 1024;
const MAX_OUTPUT = 256 * 1024;
const MAX_HITS = 128;
const MAX_DELIVERED_HITS = 24;
// Overseer's wrapper lines count toward the same 16 KiB budget as before.
const MAX_CONTEXT_BYTES = 16 * 1024;
const OPENING = '[Optional Overseer Mod: Trail Code context]';
const CLOSING = '[End Trail Code context]\n\n';

const bypass = (reason) => {
  process.stdout.write(JSON.stringify({ bypass: reason }));
  process.exit(0);
};
const bytes = (s) => Buffer.byteLength(s, 'utf8');

const input = JSON.parse(readFileSync(0, 'utf8'));
const [build, workspace] = process.argv.slice(2);
const query = typeof input.message === 'string' ? input.message : '';
const revision = typeof input.revision === 'string' ? input.revision : '';
if (!query || bytes(query) > MAX_QUERY_BYTES) bypass('query_oversized');

const cli = join(build, 'dist/cli.js');
const index = join(process.env.TMPDIR, 'trail-index');
const indexed = spawnSync(process.execPath, [cli, '--dir', index, 'build', workspace], {
  stdio: ['ignore', 'ignore', 'inherit'],
});
if (indexed.status !== 0) process.exit(1);
const asked = spawnSync(process.execPath, [cli, '--dir', index, 'ask', query, workspace, '--json'], {
  stdio: ['ignore', 'pipe', 'inherit'],
  maxBuffer: MAX_OUTPUT + 1,
});
if (asked.error || asked.status !== 0) bypass(asked.error ? 'oversized' : 'execution_failed');

let parsed;
try {
  parsed = JSON.parse(asked.stdout.toString('utf8'));
} catch {
  bypass('malformed');
}
if (parsed.query !== query) bypass('query_mismatch');
if (parsed.mode !== 'lexical') bypass('unsupported_mode');
if (!Array.isArray(parsed.hits) || parsed.hits.length === 0) bypass('no_hits');
if (parsed.hits.length > MAX_HITS) bypass('oversized');

// Plain bounded text: no control characters but newlines and tabs.
const bounded = (value, limit) =>
  typeof value === 'string' && value.length > 0 && bytes(value) <= limit &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(value);

// A relative path inside the snapshot, optionally with :L<start>[-L<end>].
const safePointer = (pointer) => {
  if (!bounded(pointer, 512) || /[\r\n\t\\]/.test(pointer)) return false;
  const at = pointer.lastIndexOf(':L');
  const path = at >= 0 ? pointer.slice(0, at) : pointer;
  const lines = at >= 0 ? pointer.slice(at + 2) : null;
  const parts = path.split('/');
  if (!path || path.startsWith('/') || parts.length > 32) return false;
  if (parts.some((p) => p === '' || p === '.' || p === '..' || p.toLowerCase() === '.git')) return false;
  if (lines === null) return true;
  const m = /^(\d+)(?:-L?(\d+))?$/.exec(lines);
  if (!m) return false;
  const start = Number(m[1]);
  const end = m[2] === undefined ? start : Number(m[2]);
  return start > 0 && end >= start;
};

const lines = [
  OPENING,
  'Use this read-only lexical map only as a navigation hint; verify source before editing.',
  `Indexed revision: ${revision}`,
  `Query: ${query}`,
  'Sources:',
];
const sources = [];
const seen = new Set();
for (const hit of parsed.hits) {
  // A file-level hit can come without a snippet: nothing to show beyond its pointer.
  if (!['symbol', 'file', 'text'].includes(hit.kind) || !bounded(hit.title, 256) ||
      !safePointer(hit.pointer) || !(hit.snippet === '' || bounded(hit.snippet, 1024))) {
    bypass('unsafe_source');
  }
  const key = `${hit.pointer}\u0000${hit.title}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const rendered = hit.snippet ? `- ${hit.title} — ${hit.pointer}\n  ${hit.snippet}` : `- ${hit.title} — ${hit.pointer}`;
  const size = lines.reduce((n, l) => n + bytes(l) + 1, 0) + bytes(rendered) + 1 + bytes(CLOSING);
  if (size > MAX_CONTEXT_BYTES || sources.length === MAX_DELIVERED_HITS) break;
  sources.push({ kind: hit.kind, title: hit.title, pointer: hit.pointer });
  lines.push(rendered);
}
if (sources.length === 0) bypass('oversized');
// Overseer adds the opening and closing lines itself.
process.stdout.write(JSON.stringify({ text: lines.slice(1).join('\n'), sources }));
