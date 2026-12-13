const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const cards=require('./cards.json'),slots=require('./slots.json'),effects=require('./effects.json'),rules=require('./rules.json'),g=require('./engine');
const uniq=(a)=>assert.equal(new Set(a).size,a.length);
uniq(slots.map(x=>x.id));uniq(cards.map(x=>x.id));uniq(effects.map(x=>x.key));assert.equal(slots.length,1000);assert.equal(g.cards.length,cards.filter(c=>["prototype","released"].includes(c.status)).length);
for(const c of cards){assert.equal(slots.find(s=>s.id===c.id).type,c.type);assert.equal(slots.find(s=>s.id===c.id).status,c.status);assert.ok(effects.find(e=>e.key===c.effect&&e.cardType===c.type));if(c.type==='Strain'){assert.ok(Number.isInteger(c.atk)&&Number.isInteger(c.def));}if(c.status==='draft')assert.equal(g.db[c.id],undefined);}
assert.equal(rules.deckSize,g.starter.length);const d=[...g.starter];d[0]='S14';assert.throws(()=>g.validate(d));
// Synthetic full-scale lookup stress test, not 1000 approved playable cards.
const sandbox={};vm.createContext(sandbox);vm.runInContext('globalThis.GW_RULES='+JSON.stringify(rules)+';globalThis.GW_CATALOG='+JSON.stringify(slots.map(s=>({id:s.id,type:s.type,status:'prototype'})))+';'+fs.readFileSync('engine.js','utf8'),sandbox);assert.equal(sandbox.GW.cards.length,1000);assert.equal(Object.keys(sandbox.GW.db).length,1000);assert.ok(sandbox.GW.db.S500);assert.ok(sandbox.GW.db.P150);
console.log('Catalog validation, draft exclusion, and 1000-record engine index test passed');
