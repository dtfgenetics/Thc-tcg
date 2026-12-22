import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readSubmittedIntake,suggestRosterLinks,verifyIntakePackage} from './submitted-intake.mjs';
const data=readSubmittedIntake(),register=JSON.parse(readFileSync(new URL('../../docs/genetic-wars/genesis-1.6-runtime-register.json',import.meta.url),'utf8'));
test('all 43 source files and 243 card appearances retained; no deck admission',()=>{
 assert.equal(data.sources.length,43);assert.equal(new Set(data.sources.map(x=>x.sha256)).size,42);
 assert.equal(data.cards.length,243);assert.equal(new Set(data.cards.map(x=>x.intakeId)).size,243);
 assert.deepEqual(Object.fromEntries(['strain','magic','trap','environment'].map(k=>[k,data.cards.filter(c=>c.category===k).length])),{strain:123,magic:66,trap:53,environment:1});
 assert.ok(data.cards.every(c=>!c.deckLegal&&c.status==='review_only'));
});
test('preserve conflicting labels and alternate versions rather than merge by printed ID',()=>{
 const names=id=>data.cards.filter(c=>c.printedId===id).map(c=>c.name);
 assert.ok(names('MAG-018').includes('Combustion Surge')&&names('MAG-018').includes('Root Network'));
 assert.equal(data.cards.filter(c=>c.name==='Blue Cali Glue').length,4);
 assert.equal(data.cards.find(c=>c.intakeId==='4532-07').printedId,null);
});
test('mapping is advisory and does not use printed collector number',()=>{
 const links=suggestRosterLinks(data,register);
 const tangie=links.find(c=>c.name==='Tangie');
 assert.equal(tangie.printedId,'026');assert.equal(tangie.candidates[0].collectorId,'060');
 assert.ok(links.find(c=>c.name==='Blue Mango').candidates.length>1);
 assert.ok(links.filter(c=>c.category==='magic'||c.category==='trap').every(c=>!c.candidates.length));
 assert.ok(links.every(c=>!c.deckLegal));
});
test('seven exact emblem hashes match frozen baseline metadata',()=>{
 const master=JSON.parse(readFileSync(new URL('../../vendor/genesis-1.6/master.json',import.meta.url),'utf8'));
 assert.deepEqual(data.sources.filter(s=>s.kind==='emblem').map(s=>s.sha256).sort(),master.environment_types.map(s=>s.sha256).sort());
});
test('fail closed for missing files, invalid labels and invalid crop',()=>{
 const dir=mkdtempSync(join(tmpdir(),'gw-intake-'));
 try{writeFileSync(join(dir,'gallery.json'),JSON.stringify({sources:[],cards:[]}));assert.throws(()=>verifyIntakePackage(dir),/count mismatch/);}
 finally{rmSync(dir,{recursive:true,force:true});}
 const src='1000024506.jpg\t'+'a'.repeat(64)+'\t1536\t864\tpair\t0,0,10,10;20,20,30,30';
 assert.throws(()=>readSubmittedIntake(src,'4506\tMAG-001:A'),/missing slots/);
 assert.throws(()=>readSubmittedIntake(src.replace('30,30','3000,30'),'4506\tMAG-001:A|TRP-001:B'),/invalid crop/);
});
