import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const d=JSON.parse(readFileSync(new URL('../../catalog/strain-emblem-breeder-contract.json',import.meta.url),'utf8'));
test('owner allows one through four types without adding types',()=>{assert.equal(d.policy.ownerMaximumTypes,4);assert.equal(d.emblems.length,7);assert.equal(d.recipes.length,98);assert.equal(new Set(d.recipes.map(r=>r.id)).size,98);for(const n of [1,2,3,4])assert.equal(d.recipes.filter(r=>r.types.length===n).length,[7,21,35,35][n-1]);for(const r of d.recipes){assert.equal(new Set(r.types).size,r.types.length);assert.equal(r.newEnvironment,false);assert.deepEqual(r.assets,r.types.map(t=>d.emblems.find(e=>e.type===t).path));}});
test('unverified cards and runtime boundary stay held',()=>{assert.equal(d.policy.engineMigrationRequired,true);assert.equal(d.policy.currentFrozenEngineMaximum,2);assert.equal(d.runtimeStrainAudit.filter(c=>!c.currentTypes.length).length,6);assert.equal(d.expansionHolds.length,90);assert.ok(d.registeredStrains.every(c=>c.release==='review_only'));assert.deepEqual(d.acceptedChimera.types,['earth','gas']);});
