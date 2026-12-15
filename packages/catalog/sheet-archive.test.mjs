import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateSheetArchive,buildSheetGallery} from './sheet-archive.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const a=JSON.parse(read('catalog/sheet-intake-20261213.json')),c=JSON.parse(read('vendor/genesis-1.6/cards.json'));
test('ten original files and 90 archived positions have verified identity and source bytes',()=>{assert.deepEqual(validateSheetArchive(a,c,read),{sheets:10,editions:90});assert.equal(a.editions.filter(e=>e.candidateGameplayId).length,46);assert.equal(a.editions.filter(e=>e.status==='expansion_intake').length,44);assert.equal(a.editions.find(e=>e.editionId==='sheet-4551-03').candidateCollectorId,'086');});
test('reject changed source, unsafe crop, wrong candidate and duplicate slot',()=>{assert.throws(()=>validateSheetArchive(a,c,()=>Buffer.from('bad')),/checksum/);for(const patch of [{cropBox:[-1,0,1,1]},{candidateGameplayId:'S02'},{slot:2},{status:'released'}]){const b=structuredClone(a);Object.assign(b.editions[0],patch);assert.throws(()=>validateSheetArchive(b,c));}});
test('gallery has 90 clipped original views, not game cards',()=>{const h=buildSheetGallery('<style></style><div id="board"></div>',a,c);assert.equal((h.match(/class="gw-sheet-edition"/g)||[]).length,90);assert.match(h,/Historical proofs/);assert.match(h,/Expansion intake · not playable/);assert.match(h,/assets\/source-sheets\/1000024553.jpg/);assert.throws(()=>buildSheetGallery('bad',a,c));});
