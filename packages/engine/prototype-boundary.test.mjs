import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPrototypeMatch,playerView,applyPrototypeCommand} from './prototype-boundary.mjs';
const require=createRequire(import.meta.url),g=require('../../vendor/genesis-1.6/engine.js');
const rng=(min)=>min;
const make=(eligible=[false,false])=>createPrototypeMatch({matchId:'m1',decks:[g.starter,g.starterTwo],rng,eligible});
const command=(s,action)=>({protocol:1,matchId:s.matchId,commandId:'cmd'+s.version,expectedVersion:s.version,action});
const apply=(s,seat,action)=>applyPrototypeCommand(s,seat,command(s,action),{rng});
// Private-state fixtures are seeded explicitly; production identities are assigned by the adapter.
const seedFields=(s)=>{s.fieldHandles=s.state.p.flatMap(p=>p.field).map(unit=>({unit,handle:'u'+s.nextFieldHandle++}));};
const setup=()=>{let s=make();s=apply(s,0,{kind:'draw'});s=apply(s,0,{kind:'advance'});return s;};
test('explicit RNG gives same shuffled state as legacy and requires two decks',()=>{
 const s=make();assert.deepEqual(s.state,g.make([g.starter,g.starterTwo],()=>0,[false,false]));
 assert.throws(()=>createPrototypeMatch({matchId:'m1',decks:[g.starter],rng}));
 assert.throws(()=>createPrototypeMatch({matchId:'m1',decks:[g.starter,g.starterTwo],rng:(_,max)=>max}));
});
test('seat views never expose enemy hand, set, hidden identity, deck or logs',()=>{
 const s=make();s.state.p[1].field=[{id:'S01',pos:'hidden',ascend:0,eq:[],loss:0}];
 seedFields(s);s.state.p[1].set=['P01'];s.state.log=['secret'];const v=playerView(s,0),p=v.players[1];
 assert.equal(p.handCount,7);assert.equal(p.setCount,1);
 for(const k of ['hand','deck','set'])assert.equal(Object.hasOwn(p,k),false);
 assert.deepEqual(Object.keys(p.field[0]).sort(),['handle','position']);
 assert.equal(Object.hasOwn(v,'log'),false);assert.equal(Object.hasOwn(v,'state'),false);
 assert.equal(playerView(s,1).players[1].field[0].cardId,'S01');
 assert.throws(()=>playerView(s,2),/UNAUTHORIZED/);
 v.players[0].discard.push('fake');assert.equal(s.state.p[0].discard.length,0);
});
test('seat, version and rejected command leave private state unchanged',()=>{
 const s=make(),before=structuredClone(s);
 assert.throws(()=>apply(s,1,{kind:'draw'}),/ILLEGAL_ACTION/);
 assert.throws(()=>applyPrototypeCommand(s,0,{...command(s,{kind:'draw'}),expectedVersion:1}),/STALE_VERSION/);
 assert.throws(()=>applyPrototypeCommand(s,0,{...command(s,{kind:'draw'}),matchId:'other'}),/INVALID_MATCH/);
 assert.deepEqual(s,before);
});
test('deployment, response priority and reference-safe cloning preserve reveal',()=>{
 let s=setup();const card=s.state.p[0].hand.findIndex(x=>g.db[x].type==='Strain');
 const handle=playerView(s,0).players[0].hand[card].handle;
 const prior=structuredClone(s);
 s=apply(s,0,{kind:'deploy',cardId:handle,position:'attack',ascend:false});
 assert.equal(s.state.pending.a,s.state.p[0].field[0]);assert.equal(prior.state.p[0].field.length,0);
 assert.throws(()=>apply(s,0,{kind:'pass'}),/ILLEGAL_ACTION/);
 s=apply(s,1,{kind:'pass'});assert.equal(s.state.pending.a,s.state.p[0].field[0]);
 s=apply(s,0,{kind:'pass'});assert.equal(s.state.pending,null);assert.equal(s.state.p[0].field.length,1);
});
test('own handles cannot be replaced by opponent or stale handles; dice cannot be injected',()=>{
 const s=setup(),p=playerView(s,0).players[0],enemy=playerView(s,1).players[1];
 const own=p.hand.find(x=>g.db[x.cardId].type==='Strain').handle;
 const a={kind:'deploy',cardId:own,position:'attack',ascend:false};
 assert.throws(()=>apply(s,0,{...a,cardId:enemy.hand[0].handle}),/ILLEGAL_ACTION/);
 assert.throws(()=>apply(s,0,{...a,cardId:own.replace(/^v\d+_/,'v0_')}),/ILLEGAL_ACTION/);
 assert.throws(()=>apply(s,0,{...a,die:6}),/INVALID_COMMAND/);
 assert.throws(()=>apply(s,0,{...a,ascend:true}),/ILLEGAL_ACTION/);
});
test('server dice only, terminal state and no mutation of original',()=>{
 let s=make([true,false]);s=apply(s,0,{kind:'draw'});s=apply(s,0,{kind:'advance'});
 const card=playerView(s,0).players[0].hand.find(x=>g.db[x.cardId].type==='Strain');
 const n=applyPrototypeCommand(s,0,command(s,{kind:'deploy',cardId:card.handle,position:'attack',ascend:true}),{rng:(min,max)=>max-1});
 assert.equal(n.state.p[0].field[0].ascend,6);assert.equal(s.state.p[0].used,false);
 const done=apply(n,1,{kind:'concede'});assert.equal(done.state.done,'Player 1 wins (concession)');
 assert.throws(()=>apply(done,0,{kind:'pass'}),/MATCH_FINISHED/);
});
test('attack resolution uses preserved target reference and matches direct legacy operations',()=>{
 let s=make();s.state.turn=2;s.state.phase='battle';
 const unit=(id)=>({id,pos:'attack',ascend:0,loss:0,eq:[],attacked:false,changed:false,born:0,first:true});
 s.state.p[0].field=[unit('S01')];s.state.p[1].field=[unit('S02')];seedFields(s);
 const expected=structuredClone(s.state);g.declare(expected,0,0);g.pass(expected,1);g.pass(expected,0);
 const v=playerView(s,0);
 s=apply(s,0,{kind:'attack',unitId:v.players[0].field[0].handle,targetId:v.players[1].field[0].handle});
 assert.equal(s.state.pending.target,s.state.p[1].field[0]);
 s=apply(s,1,{kind:'pass'});s=apply(s,0,{kind:'pass'});
 assert.deepEqual(s.state,expected);
});

test('field identity survives turn, position, and response transitions',()=>{
 let s=setup();const c=playerView(s,0).players[0].hand.find(x=>g.db[x.cardId].type==='Strain');
 s=apply(s,0,{kind:'deploy',cardId:c.handle,position:'attack',ascend:false});
 const h=playerView(s,0).players[0].field[0].handle;
 assert.equal(playerView(s,1).players[0].field[0].handle,h);
 s=apply(s,1,{kind:'pass'});s=apply(s,0,{kind:'pass'});
 s=apply(s,0,{kind:'position',unitId:h,position:'defense'});
 assert.equal(playerView(s,0).players[0].field[0].handle,h);
 s=apply(s,0,{kind:'advance'});s=apply(s,0,{kind:'advance'});
 assert.equal(playerView(s,1).players[0].field[0].handle,h);
});
test('duplicate strain copies have distinct identities; replacement retires only the old handle',()=>{
 let s=setup();
 const u=()=>({id:'S01',pos:'attack',ascend:0,loss:0,eq:[],attacked:false,changed:false,born:0,first:true});
 s.state.p[0].field=[u(),u(),u()];seedFields(s);
 const p=playerView(s,0).players[0],hs=p.field.map(x=>x.handle);
 assert.equal(new Set(hs).size,3);
 const c=p.hand.find(x=>g.db[x.cardId].type==='Strain'&&g.db[x.cardId].effect!=='prism');
 s=apply(s,0,{kind:'deploy',cardId:c.handle,position:'attack',ascend:false,replaceId:hs[0]});
 const after=playerView(s,0).players[0].field.map(x=>x.handle);
 assert.deepEqual(after.slice(0,2),hs.slice(1));
 assert.ok(!hs.includes(after[2]));assert.ok(!after.includes(hs[0]));
 s=apply(s,1,{kind:'pass'});s=apply(s,0,{kind:'pass'});
 assert.throws(()=>apply(s,0,{kind:'position',unitId:hs[0],position:'defense'}),/ILLEGAL_ACTION/);
});
test('replacement does not retarget a selected Prismatic Barrier ally',()=>{
 let s=setup();
 const u=()=>({id:'S01',pos:'attack',ascend:0,loss:0,eq:[],attacked:false,changed:false,born:0,first:true,freezeUntil:10});
 s.state.p[0].field=[u(),u(),u()];seedFields(s);
 s.state.p[0].hand=[g.cards.find(c=>c.effect==='prism').id];
 const p=playerView(s,0).players[0];
 const a={kind:'deploy',cardId:p.hand[0].handle,position:'attack',ascend:false,replaceId:p.field[0].handle};
 assert.throws(()=>apply(s,0,{...a,targetId:p.field[0].handle}),/ILLEGAL_ACTION/);
 s=apply(s,0,{...a,targetId:p.field[2].handle});s=apply(s,1,{kind:'pass'});s=apply(s,0,{kind:'pass'});
 assert.equal(s.state.p[0].field[0].freezeUntil,10);
 assert.equal(s.state.p[0].field[1].freezeUntil,undefined);
});
