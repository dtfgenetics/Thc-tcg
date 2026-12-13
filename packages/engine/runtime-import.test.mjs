import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const root=new URL('../../vendor/genesis-1.6-runtime/',import.meta.url);
const g=require('../../vendor/genesis-1.6-runtime/engine.js');
const m=require('../../vendor/genesis-1.6-runtime/master.json');
const manifest=JSON.parse(readFileSync(new URL('IMPORT.json',root),'utf8'));
// Verify the frozen code against original Git object IDs, not newly computed expectations.
test('exact recovered source objects',()=>{for(const [path,expected] of Object.entries(manifest.files)){const bytes=readFileSync(new URL(path,root));const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');assert.equal(actual,expected,path);}});
test('140 registered, 137 mapped, 28 canonical environments',()=>{assert.equal(m.strains.length,140);const mapped=m.strains.filter(c=>c.engine_id);assert.equal(mapped.length,137);assert.equal(m.environment_card_register.length,28);assert.equal(new Set(g.cards.map(c=>c.id)).size,g.cards.length);for(const c of mapped){const d=g.db[c.engine_id];assert.equal(d.collectorId,c.collector_id);assert.equal(d.atk,c.atk);assert.equal(d.def,c.defense);assert.equal(d.text,c.engine_effect_text);}});
test('seeded opening and all starter deck legality',()=>{for(const deck of [g.starter,g.starterTwo,g.starterExpansion])assert.ok(g.validate(deck));const make=()=>g.make([g.starter,g.starterTwo],()=>0.5,[false,false]);const s=make();assert.deepEqual(s,make());assert.equal(s.p[0].hand.length,7);assert.equal(s.p[1].lp,10000);g.start(s);assert.equal(s.p[0].hand.length,8);assert.equal(s.phase,'equipment');assert.throws(()=>g.validate([]));});
const unit=(id,pos='attack')=>({id,pos,ascend:0,loss:0,eq:[],attacked:false,changed:false,born:-1,first:true});
test('combat and opening-turn restriction',()=>{const s=g.make();s.phase='battle';s.p[0].field=[unit('S01')];assert.throws(()=>g.declare(s,0,-1));s.turn=2;g.declare(s,0,-1);while(s.pending)g.pass(s,s.pending.priority);assert.equal(s.p[1].lp,7600);});
test('all 28 environments, single and dual affinities, visible and hidden',()=>{const types=m.environment_types.map(t=>t.id);const groups=types.flatMap((a,i)=>[[a],...types.slice(i+1).map(b=>[a,b])]);const c=g.db.S01,old=c.environmentTypes;try{for(const env of m.environment_card_register)for(const group of groups){c.environmentTypes=group;const s=g.make();s.environment={id:env.engine_id,owner:0};for(const pos of ['attack','hidden']){const a=unit('S01',pos),b=unit('S01',pos);s.p[0].field=[a];s.p[1].field=[b];for(const k of ['atk','def']){const bonus=pos==='hidden'?0:group.reduce((v,t)=>v+(env.type_bonuses[t]?.[k]||0),0);assert.equal(g.stat(s,a,k),c[k]+bonus);assert.equal(g.stat(s,b,k),c[k]+bonus);}}}}finally{c.environmentTypes=old;}});
test('explicitly ineligible player cannot ascend',()=>{const s=g.make([g.starter,g.starterTwo],()=>0.5,[false,false]);s.phase='deploy';s.p[0].hand=['S01'];assert.throws(()=>g.deploy(s,0,'attack',6));assert.deepEqual(s.p[0].hand,['S01']);});
