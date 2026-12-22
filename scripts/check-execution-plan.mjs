// Read-only execution queue. Validates the DAG and reports dependency-eligible tasks.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const p=JSON.parse(readFileSync(new URL('../docs/genetic-wars/execution-plan.json',import.meta.url),'utf8'));
const m=new Map(p.tasks.map(t=>[t.id,t]));assert.equal(m.size,p.tasks.length);
function visit(id,stack=[]){assert.ok(m.has(id),'unknown dependency '+id);assert.ok(!stack.includes(id),'cycle '+id);for(const d of m.get(id).dependsOn)visit(d,[...stack,id]);}
for(const t of p.tasks){visit(t.id);assert.ok(p.policy.statusValues.includes(t.status));assert.ok(t.acceptance&&t.next);if(t.status==='verified'){assert.ok(t.evidence.length,'missing evidence '+t.id);assert.ok(t.dependsOn.every(d=>m.get(d).status==='verified'),'unverified dependency '+t.id);}}
const eligible=p.tasks.filter(t=>['ready','queued'].includes(t.status)&&t.dependsOn.every(d=>m.get(d).status==='verified'));
console.log(JSON.stringify({tasks:p.tasks.length,verified:p.tasks.filter(t=>t.status==='verified').length,eligible:eligible.map(({id,lane,title,next})=>({id,lane,title,next})),blocked:p.tasks.filter(t=>t.status==='blocked').map(({id,next})=>({id,next}))},null,2));
