import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {engine} from '../engine/integrated-runtime.mjs';
import {buildReviewArtwork} from './practice-artwork.mjs';
const json=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url)));
function fixture(){return {manifest:json('catalog/artwork-editions.json'),baseCards:json('vendor/genesis-1.6/cards.json'),roster:json('docs/genetic-wars/genesis-140-proposal.json'),approval:json('catalog/approved-playtest-cards.json'),runtimeCards:engine.cards};}
test('no local bytes means no artwork or broken URLs',()=>{assert.equal(buildReviewArtwork({...fixture(),readAsset:()=>null}).size,0);});
test('verified mapped review bytes served, unapproved expansions remain isolated',()=>{const f=fixture(),bytes=Buffer.from('RIFF1234WEBPsynthetic-test');const hash=createHash('sha256').update(bytes).digest('hex');for(const e of [...f.manifest.artwork,...(f.manifest.supportArtwork??[])])e.sha256=hash;const readAsset=path=>path.startsWith('assets/artwork/')?bytes:null;const a=buildReviewArtwork({...f,readAsset});assert.equal(a.get('S01').url,'/card-art/S01.webp');assert.equal(a.get('S209').url,'/card-art/S209.webp');assert.equal(a.has('S143'),false);assert.ok([...a.keys()].every(id=>engine.db[id]));assert.equal(a.size,22+(f.manifest.supportArtwork??[]).filter(e=>['prototype','released'].includes(engine.db[e.gameplayId]?.status)).length);});
test('wrong hash or wrong format fails closed',()=>{const f=fixture();assert.throws(()=>buildReviewArtwork({...f,readAsset:()=>Buffer.from('RIFF1234WEBPbad')}),/REVIEW_ART_CHECKSUM/);assert.throws(()=>buildReviewArtwork({...f,readAsset:()=>Buffer.from('bad')}),/REVIEW_ART_CHECKSUM/);});

test('canonical support artwork resolves by runtime identity, not collector number',()=>{const f=fixture(),bytes=Buffer.from('RIFF1234WEBPsynthetic-support'),hash=createHash('sha256').update(bytes).digest('hex'),c=engine.db.N03;f.manifest.supportArtwork=[{gameplayId:c.id,category:c.type,collectorId:c.collectorId,path:'assets/artwork/support/N03.webp',sha256:hash,status:'review_only'}];const a=buildReviewArtwork({...f,readAsset:path=>path==='assets/artwork/support/N03.webp'?bytes:null});assert.equal(a.size,1);assert.equal(a.get('N03').url,'/card-art/N03.webp');});
