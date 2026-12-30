#!/usr/bin/env node
import {readFileSync,existsSync} from 'node:fs';import {createHash} from 'node:crypto';
const B=new URL('..',import.meta.url).pathname;let errs=[];
const J=p=>JSON.parse(readFileSync(B+p,'utf8'));
let tasks,state;try{tasks=J('docs/agent/TASKS.json');state=J('docs/agent/STATE.json')}catch(e){console.error('FAIL parse',e.message);process.exit(1)}
const ids=new Set();const STAT=['todo','in_progress','verify','done','blocked','waiting_owner'];
for(const t of tasks){if(ids.has(t.id))errs.push('dup '+t.id);ids.add(t.id);
 if(!Array.isArray(t.depends))errs.push(t.id+' depends not array');
 if(!STAT.includes(t.status))errs.push(t.id+' bad status '+t.status);
 if(t.status==='ready')errs.push(t.id+' stored ready forbidden');
 const h=createHash('sha256').update(t.acceptance).digest('hex').slice(0,16);
 if(h!==t.acceptance_sha256)errs.push(t.id+' acceptance hash mismatch');
 if(!existsSync(B+'docs/agent/'+t.prompt))errs.push(t.id+' missing prompt '+t.prompt);
 if(t.status==='done'&&!t.evidence)errs.push(t.id+' done without evidence');
 if(t.gate==='will'&&t.status==='done'&&!(t.evidence&&t.evidence.approval))errs.push(t.id+' will gate done without approval record');}
for(const t of tasks)for(const d of t.depends)if(!ids.has(d))errs.push(t.id+' unknown dep '+d);
// cycle check
const by=Object.fromEntries(tasks.map(t=>[t.id,t]));
if(by.P11?.status==='waiting_owner'&&by.P14A?.depends.includes('P11'))errs.push('P14A must not depend on title-only waiting_owner P11');
const seen={},stack=[];
function dfs(id){if(seen[id]===1)errs.push('cycle '+[...stack,id].join('>'));if(seen[id])return;seen[id]=1;stack.push(id);for(const d of by[id].depends)dfs(d);stack.pop();seen[id]=2}
tasks.forEach(t=>dfs(t.id));
if(!['demo','app'].includes(state.phase))errs.push('bad phase');
if(state.phase==='app'&&by.P60.status!=='done')errs.push('phase app before P60 done');
if(by.P61.depends.join()!=='P60')errs.push('P61 must depend only P60');
for(const f of ['AGENTS.md','docs/agent/LOCKS.md','docs/agent/COVERAGE.md','docs/agent/DEFAULTS.md','docs/agent/NEXT_STEP.md'])if(!existsSync(B+f))errs.push('missing '+f);
if(errs.length){console.error('FAIL\n'+errs.join('\n'));process.exit(1)}
console.log(`OK tasks=${tasks.length} demo=${tasks.filter(t=>t.phase==='demo').length} app=${tasks.filter(t=>t.phase==='app').length} cycles=no phase=${state.phase}`);
