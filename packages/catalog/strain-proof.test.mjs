import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {emblemMarkup,attribution,renderProof} from './strain-proof.mjs';
const d=JSON.parse(readFileSync(new URL('../../catalog/strain-emblem-breeder-contract.json',import.meta.url)));
test('all 98 layouts use precisely the canonical image paths',()=>{for(const r of d.recipes){const h=emblemMarkup(r.types);assert.equal((h.match(/<img /g)||[]).length,r.types.length);for(const a of r.assets)assert.ok(h.includes('../'+a));}});
test('invalid types and invalid placement rejected',()=>{for(const v of [[],['gas','gas'],['solar'],['gas','earth','forest','berry','sweet']])assert.throws(()=>emblemMarkup(v));assert.throws(()=>emblemMarkup(['gas'],'bad'));});
test('unverified lineage is not replaced with ancestral claims',()=>{const row=d.registeredStrains.find(c=>c.collectorId==='005');assert.equal(attribution(row).lineage,null);assert.equal(attribution(row).credit,'DTF Genetics');});
test('candidate breeder not promoted and unsafe text escaped',()=>{const row=d.registeredStrains.find(c=>c.collectorId==='022');assert.equal(attribution(row,{catalogAssociation:'Nirvana Seeds'}).credit,null);const h=renderProof({collectorId:'X',name:'<script>',types:['gas'],attribution:{}});assert.ok(h.includes('&lt;script&gt;'));assert.ok(!h.includes('<script>'));});
