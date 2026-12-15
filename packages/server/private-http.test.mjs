import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateTransport} from './private-http.mjs';
import {engine as g} from '../engine/integrated-runtime.mjs';
import {createMatchService} from './match-service.mjs';
const cmd=(v,action,commandId='c'+v,matchId='m')=>({protocol:1,matchId,commandId,expectedVersion:v,action});
async function setup(t,opts={}){
 const transport=createPrivateTransport({service:createMatchService({rng:min=>min}),...opts});
 const {grants}=transport.provision({matchId:'m',seats:['a','b'],decks:[g.starter,g.starterTwo]});
 const base=await transport.listen();t.after(()=>transport.close());
 const request=async(seat,path='view',body,extra={},match='m')=>{const response=await fetch(base+'/v1/matches/'+match+'/'+path,{method:path==='commands'?'POST':'GET',headers:{...(seat===null?{}:{Authorization:'Bearer '+grants[seat].token}),...(body===undefined?{}:{'Content-Type':'application/json'}),...extra},...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})});return {status:response.status,headers:response.headers,data:await response.json()};};
 return {transport,grants,request,base};
}
test('two HTTP clients see only authorized hands; tokens are match-scoped and revocable',async t=>{
 const {transport,grants,request}=await setup(t);
 const a=await request(0),b=await request(1);
 assert.equal(a.status,200);assert.equal(b.status,200);
 assert.equal(a.data.view.seat,0);assert.equal(b.data.view.seat,1);
 assert.equal(a.data.view.players[1].hand,undefined);assert.equal(b.data.view.players[0].hand,undefined);
 assert.equal(a.headers.get('cache-control'),'no-store');
 assert.equal((await request(null)).status,401);
 assert.equal((await request(0,'view',undefined,{},'other')).status,401);
 transport.revoke(grants[1].token);assert.equal((await request(1)).status,401);
});
test('version, authorization, idempotency and malformed payloads over actual HTTP',async t=>{
 const {request}=await setup(t);
 assert.equal((await request(1,'commands',cmd(0,{kind:'draw'}))).status,422);
 const a=await request(0,'commands',cmd(0,{kind:'draw'}));assert.equal(a.status,200);assert.equal(a.data.view.version,1);
 assert.equal((await request(0,'commands',cmd(0,{kind:'draw'}))).data.replayed,true);
 assert.equal((await request(0,'commands',cmd(0,{kind:'advance'},'other'))).status,409);
 assert.equal((await request(0,'commands',cmd(1,{kind:'advance'},'c0'))).status,409);
 assert.equal((await request(0,'commands','{')).status,400);
 assert.equal((await request(0,'commands',{...cmd(1,{kind:'advance'}),seat:1})).status,400);
 assert.equal((await request(0)).data.view.version,1);
});
test('expiry, rate limits, content type, request size and origin rejection',async t=>{
 let time=60000;const {request}=await setup(t,{now:()=>time,ttlMs:120000,maxBody:300,requestsPerMinute:3});
 assert.equal((await request(0,'view',undefined,{Origin:'https://example.com'})).status,403);
 assert.equal((await request(0,'commands','x'.repeat(301))).status,413);
 assert.equal((await request(0,'commands','{}',{'Content-Type':'text/plain'})).status,415);
 assert.equal((await request(0)).status,200);assert.equal((await request(0)).status,429);
 time+=60000;assert.equal((await request(0)).status,200);
 time+=60000;assert.equal((await request(0)).status,401);
});
test('two clients complete a duel using HTTP legal actions without shared private state',async t=>{
 const {request}=await setup(t,{requestsPerMinute:1500});
 let snapshot=(await request(0)).data;
 for(let n=0;n<600&&!snapshot.view.result;n++){
  const seat=snapshot.view.pending?.priority??snapshot.view.active;
  snapshot=(await request(seat)).data;
  const actions=snapshot.actions;
  const action=actions.find(x=>x.kind==='pass')??actions.find(x=>x.kind==='draw')??actions.find(x=>x.kind==='deploy'&&x.position==='attack'&&!x.replaceId)??actions.find(x=>x.kind==='attack')??actions.find(x=>x.kind==='advance');
  assert.ok(action);const r=await request(seat,'commands',cmd(snapshot.view.version,action,'duel'+n));assert.equal(r.status,200);snapshot=r.data;assert.equal(snapshot.view.players[1-seat].hand,undefined);
 }
 assert.ok(snapshot.view.result);assert.equal((await request(0)).data.view.result,(await request(1)).data.view.result);
});

test('saved-deck transport awaits provisioning, serializes views and reconnects a committed pair',async t=>{
 let release;
 const pending=new Promise(resolve=>{release=resolve;});
 const seats=[{userId:'a',deckId:'left',revision:1},{userId:'b',deckId:'right',revision:2}];
 const input={matchId:'saved',releaseId:'playtest',seats};
 let version=0;
 const service={
  async create(spec){assert.deepEqual(spec,input);await pending;return {matchId:'saved',version};},
  async view(matchId,user){assert.equal(matchId,'saved');assert.ok(['a','b'].includes(user));return {view:{seat:user==='a'?0:1,version}};},
  async dispatch(matchId,user,body){assert.equal(matchId,'saved');assert.equal(user,'a');assert.equal(body.expectedVersion,version);return {view:{seat:0,version:++version}};}
 };
 const transport=createPrivateTransport({service,savedDecks:true,maxCredentials:2});
 const provision=transport.provision(input);
 assert.equal(typeof provision.then,'function');
 await assert.rejects(transport.provision(input),/CREDENTIAL_CAPACITY/);
 release();
 const {grants}=await provision;
 const base=await transport.listen();t.after(()=>transport.close());
 const request=async(origin,token,body)=>{const opts={headers:{Authorization:'Bearer '+token}};if(body){opts.method='POST';opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(body);}const r=await fetch(origin+'/v1/matches/saved/'+(body?'commands':'view'),opts);return [r.status,await r.json()];};
 assert.deepEqual(await request(base,grants[0].token),[200,{view:{seat:0,version:0}}]);
 assert.deepEqual(await request(base,grants[0].token,cmd(0,{kind:'draw'},'first','saved')),[200,{view:{seat:0,version:1}}]);
 const restarted=createPrivateTransport({service,savedDecks:true});
 const origin=await restarted.listen();t.after(()=>restarted.close());
 assert.equal((await request(origin,grants[0].token))[0],401);
 await assert.rejects(restarted.reconnect({matchId:'saved',seats:['b','a']}),/INVALID_SEATS/);
 const {grants:replacement}=await restarted.reconnect({matchId:'saved',seats:['a','b']});
 assert.deepEqual(await request(origin,replacement[0].token),[200,{view:{seat:0,version:1}}]);
 assert.deepEqual(await request(origin,replacement[1].token),[200,{view:{seat:1,version:1}}]);
});
