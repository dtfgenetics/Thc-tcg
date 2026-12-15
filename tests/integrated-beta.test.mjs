import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {startPracticeWeb} from '../packages/server/practice-web.mjs';
import {engine} from '../packages/engine/integrated-runtime.mjs';
const manifest=JSON.parse(readFileSync(new URL('../catalog/artwork-editions.json',import.meta.url)));
const digest=b=>createHash('sha256').update(b).digest('hex');
test('integrated beta serves all 26 exact mapped review images and seven original emblems',async()=>{
 const w=await startPracticeWeb();try{
 const headers={Authorization:'Bearer '+new URL(w.launchUrl).hash.slice(1)};
 const catalog=await (await fetch(w.origin+'/api/catalog',{headers})).json();
 assert.equal(catalog.artCoverage.verifiedReview,26);assert.equal(catalog.decks.length,7);
 const ids=Object.keys(catalog.cards).filter(id=>catalog.cards[id].artwork);
 assert.equal(ids.length,26);assert.ok(!ids.includes('S143'));assert.ok(ids.includes('S209'));
 for(const id of ids){const c=engine.db[id],record=[...manifest.artwork,...manifest.supportArtwork].find(x=>x.collectorId===c.collectorId);assert.ok(record,id);const r=await fetch(w.origin+catalog.cards[id].artwork);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp');assert.equal(digest(Buffer.from(await r.arrayBuffer())),record.sha256);}
 for(const e of manifest.emblems){const name=e.path.split('/').at(-1);const r=await fetch(w.origin+'/emblems/'+name);assert.equal(r.status,200);assert.equal(digest(Buffer.from(await r.arrayBuffer())),e.sha256);}
 assert.equal((await fetch(w.origin+'/card-art/S143.webp')).status,404);
 }finally{await w.close();}
});
