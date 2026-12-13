import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPrototypeMatch,applyPrototypeCommand,playerView} from './prototype-boundary.mjs';
import {legalActions} from './legal-actions.mjs';
const require=createRequire(import.meta.url),g=require('../../vendor/genesis-1.6/engine.js');
const make=()=>createPrototypeMatch({matchId:'actions',decks:[g.starter,g.starterTwo],rng:min=>min});
const play=(s,seat,action)=>applyPrototypeCommand(s,seat,{protocol:1,matchId:s.matchId,commandId:'a'+s.version,expectedVersion:s.version,action},{rng:min=>min});
const kinds=(s,seat)=>legalActions(s,seat).map(a=>a.kind);
test('opening actions, non-active seat and invalid viewer',()=>{
 const s=make();assert.deepEqual(kinds(s,0),['concede','draw']);
 assert.deepEqual(kinds(s,1),['concede']);
 assert.throws(()=>legalActions(s,2),/UNAUTHORIZED_SEAT/);
});
test('all projected actions execute on independent clones and probing does not mutate',()=>{
 let s=play(make(),0,{kind:'draw'});s=play(s,0,{kind:'advance'});
 const before=structuredClone(s),actions=legalActions(s,0);
 assert.ok(actions.some(a=>a.kind==='deploy'&&a.position==='hidden'));
 assert.ok(actions.some(a=>a.kind==='deploy'&&a.position==='attack'));
 assert.ok(!actions.some(a=>a.ascend));
 for(const a of actions)assert.equal(play(s,0,a).version,s.version+1);
 assert.deepEqual(s,before);
});
test('response priority, current handles and no hidden opponent identity leak',()=>{
 let s=play(make(),0,{kind:'draw'});s=play(s,0,{kind:'advance'});
 const a=legalActions(s,0).find(a=>a.kind==='deploy'&&a.position==='hidden');
 s=play(s,0,a);assert.deepEqual(kinds(s,0),['concede']);
 assert.ok(kinds(s,1).includes('pass'));
 assert.equal(playerView(s,1).players[0].field[0].cardId,undefined);
 s=play(s,1,{kind:'pass'});s=play(s,0,{kind:'pass'});
 assert.throws(()=>play(s,0,a),/ILLEGAL_ACTION/);
});
test('legal projection is unchanged by replacing unrevealed enemy hand/deck identities',()=>{
 let s=play(make(),0,{kind:'draw'});s=play(s,0,{kind:'advance'});
 const other=structuredClone(s);other.state.p[1].hand.reverse();other.state.p[1].deck.reverse();
 assert.deepEqual(legalActions(s,0),legalActions(other,0));
});
test('deterministic policy completes a full two-seat duel using only legal actions',()=>{
 let s=make();const first=structuredClone(s);
 const run=(start)=>{
  let m=start;
  for(let i=0;i<600&&!m.state.done;i++){
   const seat=m.state.pending?.priority??m.state.active;
   const actions=legalActions(m,seat);
   const a=actions.find(x=>x.kind==='pass')??actions.find(x=>x.kind==='draw')??
    actions.find(x=>x.kind==='deploy'&&x.position==='attack'&&!x.replaceId)??actions.find(x=>x.kind==='attack')??actions.find(x=>x.kind==='advance');
   assert.ok(a,'must have a non-concede action');m=play(m,seat,a);
  }
  assert.ok(m.state.done,'duel must terminate');return m;
 };
 const end=run(s);assert.deepEqual(end,run(first));
 assert.equal(s.version,0);assert.deepEqual(legalActions(end,0),[]);
});
