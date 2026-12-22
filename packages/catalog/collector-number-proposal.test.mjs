// Review-only validation. No runtime definitions are imported or mutated.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const p=JSON.parse(readFileSync(new URL('../../catalog/collector-number-proposal-20261213.json',import.meta.url),'utf8'));
test('support proposals are unique and preserve evidence',()=>{assert.equal(p.status,'proposal_only');assert.equal(p.supportConcepts.length,162);assert.equal(new Set(p.supportConcepts.map(c=>c.proposedCollectorId)).size,162);for(const c of p.supportConcepts){assert.ok(c.effect);assert.ok(c.printedId);assert.equal(c.status,'review_only');assert.match(c.proposedCollectorId,c.category==='magic'?/^MAG-\d{3}$/:/^TRP-\d{3}$/);}});
test('alternate appearances and strain identity holds are preserved',()=>{assert.equal(p.unresolvedSupportAppearances.length,38);assert.equal(p.strainIdentityReview.length,90);assert.ok(p.strainIdentityReview.every(c=>c.proposedCollectorId===null));assert.equal(new Set(p.supportConcepts.map(c=>c.conceptKey)).size,162);});
test('reserved missing printed ranges are not allocated',()=>{for(const c of p.supportConcepts)assert.ok(!/^(MAG-00[6-9]|MAG-010|TRP-00[5-8])$/.test(c.proposedCollectorId));});
