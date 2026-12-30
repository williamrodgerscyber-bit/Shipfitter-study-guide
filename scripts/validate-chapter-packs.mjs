#!/usr/bin/env node
import Ajv2020 from 'ajv/dist/2020.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_PATH = path.join(ROOT, 'data/schema/chapter-pack.schema.json');
const PACK_PATH = path.join(ROOT, 'data/packs/chapter-12.json');
const schema = JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'));
const pack = JSON.parse(readFileSync(PACK_PATH, 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: true });
const validate = ajv.compile(schema);
const errors = [];

if (!validate(pack)) {
  for (const error of validate.errors ?? []) {
    errors.push(\`schema \${error.instancePath || '/'} \${error.message ?? 'is invalid'}\`);
  }
}

const allIds = [];
const traceIds = new Set();
const verifyTrace = (owner, traces, expectedKind) => {
  if (!Array.isArray(traces) || traces.length === 0) {
    errors.push(\`\${owner}: source trace missing\`);
    return;
  }
  for (const trace of traces) {
    if (traceIds.has(trace.id)) errors.push(\`\${owner}: duplicate trace id \${trace.id}\`);
    traceIds.add(trace.id);
    if (expectedKind && !traces.some((item) => item.kind === expectedKind && item.status === 'verified')) {
      errors.push(\`\${owner}: requires a verified \${expectedKind} trace\`);
    }
  }
};

for (const skill of pack.skills ?? []) {
  allIds.push(skill.id);
  verifyTrace(\`skill \${skill.id}\`, skill.trace);
  if (skill.status === 'verified') {
    if (skill.trace?.some((trace) => trace.status !== 'verified')) errors.push(\`skill \${skill.id}: verified lesson has an unverified/gap trace\`);
    if (skill.workedExample?.type !== 'random-only') errors.push(\`skill \${skill.id}: worked example must be random-only\`);
    if (skill.twin?.type !== 'random-only') errors.push(\`skill \${skill.id}: twin must be random-only\`);
    if (skill.practice?.seeded !== true || skill.practice?.mode !== 'one-question-at-a-time') errors.push(\`skill \${skill.id}: practice must be seeded and one-question-at-a-time\`);
    if (skill.print?.separateJobs !== true || skill.print?.sanitizedOnly !== true) errors.push(\`skill \${skill.id}: print must be separate and sanitized\`);
    if (skill.review?.intervalDays?.join(',') !== '1,3,7,14,30') errors.push(\`skill \${skill.id}: review intervals must be 1,3,7,14,30\`);
  }
}

for (const workflow of pack.workflows ?? []) {
  allIds.push(workflow.id);
  verifyTrace(\`workflow \${workflow.id}\`, workflow.trace, 'classroom');
  const orders = (workflow.steps ?? []).map((step) => step.order);
  if (orders.some((order, index) => index > 0 && order <= orders[index - 1])) {
    errors.push(\`workflow \${workflow.id}: steps must be in strictly increasing order\`);
  }
  if (!workflow.steps?.some((step) => /teacher check/i.test(step.action))) errors.push(\`workflow \${workflow.id}: teacher-check gate missing\`);
  if (!workflow.steps?.some((step) => /break down/i.test(step.action))) errors.push(\`workflow \${workflow.id}: cell breakdown step missing\`);
}

for (const gap of pack.gaps ?? []) {
  allIds.push(gap.id);
  verifyTrace(\`gap \${gap.id}\`, gap.trace);
  if (gap.status !== 'gap' || gap.drill !== false || gap.answerKey !== false) {
    errors.push(\`gap \${gap.id}: must remain gap, unscored, and without answer key\`);
  }
  if (!gap.trace?.some((trace) => trace.status === 'gap' || trace.status === 'unverified')) {
    errors.push(\`gap \${gap.id}: gap trace status missing\`);
  }
}

if (new Set(allIds).size !== allIds.length) errors.push('chapter pack: duplicate skill/workflow/gap id');

if (errors.length) {
  console.error(\`FAIL Chapter 12 pack validation (\${errors.length} errors)\`);
  for (const error of errors) console.error(\`- \${error}\`);
  process.exit(1);
}

console.log(\`OK chapter=12 skills=\${pack.skills.length} workflows=\${pack.workflows.length} gaps=\${pack.gaps.length} source_traces=verified-and-explicit\`);
