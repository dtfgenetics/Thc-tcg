import test from 'node:test';
import assert from 'node:assert/strict';
import {readSupportConcepts,supportConflicts} from './submitted-support.mjs';
const data=readSupportConcepts();
test('81 source concepts cover all 119 support appearances, without admission',()=>{
 assert.equal(data.length,81);
 assert.equal(data.filter(c=>c.category==='magic').length,45);
 assert.equal(data.filter(c=>c.category==='trap').length,36);
 const ids=data.flatMap(c=>c.appearanceIds);
 assert.equal(ids.length,119);assert.equal(new Set(ids).size,119);
 assert.ok(data.every(c=>c.printedEffect&&c.requires.length&&!c.deckLegal));
});
test('conflicting labels remain independently identified',()=>{
 const {printedIdConflicts,nameConflicts}=supportConflicts(data);
 assert.ok(printedIdConflicts.some(c=>c.printedId==='MAG-018'&&c.records.length===2));
 assert.ok(nameConflicts.some(c=>c.nameKey==='magic|sugarrush'));
});
test('external collection conflicts never overwrite original cards',()=>{
 const conflicts=supportConflicts(data,[{source:'other',name:'Nitrogen Surge',category:'magic',printedId:'MAG-032'}]);
 assert.ok(conflicts.printedIdConflicts.some(c=>c.printedId==='MAG-032'&&c.records.length===2));
 assert.equal(data.length,81);
});
test('undefined level, fusion and persistent rules are explicit holds',()=>{
 for(const name of ['Apex Hybridization','Greenhouse Bloom','Crossbreed Lab','Frostbite Lock','Crystal Cure']){
  assert.ok(data.find(c=>c.name===name).reviewNotes.length);
 }
});
