#!/usr/bin/env node
import Ajv2020 from 'ajv/dist/2020.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schema = JSON.parse(readFileSync(path.join(root, 'data/schema/search-index.schema.json'), 'utf8'));
const index = JSON.parse(readFileSync(path.join(root, 'data/packs/search-index.json'), 'utf8'));
const tracksPack = JSON.parse(readFileSync(path.join(root, 'data/packs/tracks.json'), 'utf8'));
const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
const errors = [];
if (!validate(index)) errors.push(...(validate.errors ?? []).map((e) => `schema ${e.instancePath || '/'} ${e.message}`));
if (!Array.isArray(index.entries)) {
  errors.push('entries must be an array');
} else {
  const ids = new Set();
  for (const entry of index.entries) {
    if (ids.has(entry.id)) errors.push(`duplicate id ${entry.id}`);
    ids.add(entry.id);
    if (entry.kind === 'track') {
      if (entry.targetId !== entry.trackId) errors.push(`track ${entry.id}: targetId and trackId differ`);
      if (entry.status !== 'unverified' || entry.trace?.status !== 'unverified') errors.push(`track ${entry.id}: track content must remain unverified`);
    }
    if (entry.trace && entry.trace.status !== entry.status) errors.push(`${entry.id}: trace status must match entry status`);
    if (entry.kind === 'door' && entry.status === 'verified' && !entry.sourceText.trim()) errors.push(`${entry.id}: verified door has no source text`);
  }
  const trackEntries = index.entries.filter((entry) => entry.kind === 'track');
  if (trackEntries.length !== tracksPack.tracks.length) errors.push(`track entries ${trackEntries.length} expected ${tracksPack.tracks.length}`);
  for (const track of tracksPack.tracks) {
    if (!ids.has(`track:${track.id}`)) errors.push(`missing track index entry ${track.id}`);
  }
  if (!index.entries.some((entry) => entry.kind === 'door')) errors.push('no door entries');
}
if (errors.length) {
  process.stderr.write(`FAIL search-index\n- ${errors.join('\n- ')}\n`);
  process.exit(1);
}
const counts = {
  entries: index.entries.length,
  tracks: index.entries.filter((entry) => entry.kind === 'track').length,
  doors: index.entries.filter((entry) => entry.kind === 'door').length,
  verified: index.entries.filter((entry) => entry.status === 'verified').length,
  unverified: index.entries.filter((entry) => entry.status === 'unverified').length,
  gaps: index.entries.filter((entry) => entry.status === 'gap').length,
};
process.stdout.write(`OK search-index ${JSON.stringify(counts)} version=${index.appVersion}\n`);
