import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {artworkQueue} from './artwork-queue.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const cards=read('vendor/genesis-1.6/cards.json'),roster=read('docs/genetic-wars/genesis-140-proposal.json'),manifest=read('catalog/artwork-editions.json'),approval=read('catalog/approved-playtest-cards.json');
const run=m=>artworkQueue({cards,roster,manifest:m,approval});
test('queue follows actual mappings and excludes held and legacy cards',()=>{const q=run(manifest);assert.equal(q.counts.mappedRuntimeStrains,manifest.artwork.filter(e=>e.gameplayId!==null).length+approval.cards.length);assert.equal(q.counts.environmentLandscapeMappings,28-(manifest.supportArtwork??[]).filter(e=>e.category==='Environment').length);assert.equal(q.counts.heldPreviewArt,2);assert.ok(!q.queue.some(c=>['141','142','143'].includes(c.collectorId)));assert.ok(q.queue.filter(c=>c.category==='Environment').every(c=>/^ENV-/.test(c.collectorId)));});
test('four recovered landscapes remove exactly four missing entries; mapping is not release approval',()=>{const empty={...manifest,supportArtwork:[]};const ids=['N03','N10','N11','N12'];const filled={...empty,supportArtwork:ids.map(id=>{const c=cards.find(c=>c.id===id);return {gameplayId:id,category:c.type,collectorId:c.collectorId,path:'assets/artwork/support/'+id+'.webp',sha256:'1'.repeat(64),status:'review_only'};})};const a=run(empty),b=run(filled);assert.equal(a.queue.length-b.queue.length,4);assert.equal(b.counts.environmentLandscapeMappings,24);assert.ok(ids.every(id=>!b.queue.some(c=>c.gameplayId===id)));});
