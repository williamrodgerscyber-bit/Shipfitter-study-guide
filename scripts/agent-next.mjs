#!/usr/bin/env node
import {readFileSync} from 'node:fs';const B=new URL('..',import.meta.url).pathname;
const tasks=JSON.parse(readFileSync(B+'docs/agent/TASKS.json','utf8'));
const state=JSON.parse(readFileSync(B+'docs/agent/STATE.json','utf8'));
const by=Object.fromEntries(tasks.map(t=>[t.id,t]));const now=Date.now();
const live=tasks.filter(t=>t.status==='in_progress'&&t.claim&&Date.parse(t.claim.expires_at)>now);
const blocked=tasks.filter(t=>['blocked','waiting_owner'].includes(t.status));
if(blocked.length)console.log('BLOCKED/WAITING:',blocked.map(t=>t.id).join(', '));
if(live.length){console.log('RESUME',live[0].id,live[0].title);process.exit(0)}
const ready=tasks.filter(t=>t.phase===state.phase&&t.status==='todo'&&t.depends.every(d=>by[d].status==='done'))
 .sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
if(ready.length)console.log('NEXT',ready[0].id,ready[0].title,'prompt docs/agent/'+ready[0].prompt);
else console.log('NEXT none (phase',state.phase+') — see BLOCKED/WAITING or phase gate');
