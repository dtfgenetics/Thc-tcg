// Actual PostgreSQL regression. Disposable isolated DB only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import pg from 'pg';
import {engine} from '../packages/engine/integrated-runtime.mjs';
import {createDurableMatchService} from '../packages/server/durable-match-service.mjs';
import {runtimeFingerprint} from '../packages/server/state-codec.mjs';
import {replayRandomInputs} from '../packages/server/random-journal.mjs';
import {createPrototypeMatch,applyPrototypeCommand,playerView} from '../packages/engine/prototype-boundary.mjs';
import {choosePracticeAction} from '../packages/engine/practice-policy.mjs';
const decks=JSON.parse(readFileSync(new URL('../catalog/starter-decks.json',import.meta.url))).decks.slice(0,2);
const config={connectionString:process.env.GW_TEST_DATABASE_URL,max:4};
const cmd=(v,action,commandId='c'+v)=>({protocol:1,matchId:'durable_fixture',commandId,expectedVersion:v,action});
test('PostgreSQL durable duel: ownership, concurrent duplicate, restart, rollback, exact private replay',async()=>{
 assert.ok(process.env.GW_TEST_DATABASE_URL,'explicit disposable test database required');
 let pool=new pg.Pool(config);
 const seats=[{userId:'durable-a',deckId:'durable-deck-a',revision:1},{userId:'durable-b',deckId:'durable-deck-b',revision:1}];
 const create={matchId:'durable_fixture',releaseId:'durable-release',seats};
 try{
  await pool.query("INSERT INTO gw.profiles(user_id,display_name) VALUES('durable-a','A'),('durable-b','B')");
  await pool.query("INSERT INTO gw.catalog_releases(release_id,rules_hash,catalog_hash,runtime_fingerprint) VALUES('durable-release',$1,$1,$1)",[runtimeFingerprint]);
  for(const cardId of new Set(decks.flatMap(d=>d.cardIds))){
   const c=engine.db[cardId];
   await pool.query('INSERT INTO gw.card_definitions VALUES($1)',[cardId]);
   await pool.query("INSERT INTO gw.release_cards VALUES('durable-release',$1,$2,$3,$4,'{}')",[cardId,c.type,Boolean(c.devastation),runtimeFingerprint]);
   await pool.query("INSERT INTO gw.card_editions VALUES($1,$2,$3,$2)",['fixture-'+cardId,cardId,'f'.repeat(64)]);
   await pool.query("INSERT INTO gw.release_editions VALUES('durable-release',$1,$2)",['fixture-'+cardId,cardId]);
  }
  for(let i=0;i<2;i++){
   const d=decks[i],counts=new Map();for(const id of d.cardIds)counts.set(id,(counts.get(id)??0)+1);
   await pool.query("INSERT INTO gw.starter_templates VALUES('durable-release',$1)",[d.id]);
   for(const [id,n] of counts)await pool.query("INSERT INTO gw.starter_entries VALUES('durable-release',$1,$2,$3)",[d.id,'fixture-'+id,n]);
  }
  await pool.query("UPDATE gw.catalog_releases SET state='playtest',sealed_at=now() WHERE release_id='durable-release'");
  for(let i=0;i<2;i++){
   const x=seats[i],d=decks[i],counts=new Map();for(const id of d.cardIds)counts.set(id,(counts.get(id)??0)+1);
   await pool.query("SELECT gw.grant_starter($1,'durable-release',$2)",[x.userId,d.id]);
   await pool.query("SELECT gw.save_deck($1,$2,'durable-release','Fixture',0,$3::jsonb)",[x.userId,x.deckId,JSON.stringify([...counts].map(([id,quantity])=>({edition_id:'fixture-'+id,quantity})))]);
  }
  let service=createDurableMatchService({pool,rng:min=>min});
  await assert.rejects(service.create({...create,seats:[{...seats[0],revision:2},seats[1]]}),/STALE_REVISION/);
  await assert.rejects(service.create({...create,seats:[{...seats[0],deckId:seats[1].deckId},seats[1]]}),/DECK_UNAVAILABLE/);
  assert.deepEqual(await service.create(create),{matchId:create.matchId,version:0});
  await assert.rejects(service.view(create.matchId,'outsider'),/MATCH_NOT_AVAILABLE/);
  const a=await service.view(create.matchId,seats[0].userId);assert.equal(a.view.players[1].hand,undefined);
  const c=cmd(0,{kind:'draw'},'first');
  const concurrent=await Promise.all([service.dispatch(create.matchId,seats[0].userId,c),service.dispatch(create.matchId,seats[0].userId,c)]);
  assert.equal(concurrent.filter(x=>x.replayed).length,1);
  await assert.rejects(service.dispatch(create.matchId,seats[0].userId,cmd(1,{kind:'advance'},'first')),/COMMAND_ID_CONFLICT/);
  await assert.rejects(service.dispatch(create.matchId,seats[1].userId,cmd(1,{kind:'advance'})),/ILLEGAL_ACTION/);
  const before=await service.view(create.matchId,seats[0].userId);
  await pool.end();pool=new pg.Pool(config);service=createDurableMatchService({pool,rng:min=>min});
  assert.deepEqual(await service.view(create.matchId,seats[0].userId),before);
  // Force a late transaction failure after state and command updates. No partial state may commit.
  await pool.query("CREATE FUNCTION gw.fixture_fail_outbox() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'fixture failure'; END $$");
  await pool.query("CREATE TRIGGER fixture_fail_outbox BEFORE INSERT ON gw.match_outbox FOR EACH ROW EXECUTE FUNCTION gw.fixture_fail_outbox()");
  await assert.rejects(service.dispatch(create.matchId,seats[0].userId,cmd(1,{kind:'advance'})),/MATCH_STORAGE_UNAVAILABLE/);
  assert.deepEqual(await service.view(create.matchId,seats[0].userId),before);
  await pool.query('DROP TRIGGER fixture_fail_outbox ON gw.match_outbox');
  let s=await service.dispatch(create.matchId,seats[0].userId,cmd(1,{kind:'advance'}));
  for(let n=0;!s.view.result;n++){
   assert.ok(n<600);const seat=s.view.pending?.priority??s.view.active;
   const x=seats[seat];s=await service.view(create.matchId,x.userId);
   const action=choosePracticeAction(s.view,s.actions,engine.db,'standard');assert.ok(action);
   s=await service.dispatch(create.matchId,x.userId,cmd(s.view.version,action));
   assert.equal(s.view.players[1-seat].hand,undefined);
  }
  const events=(await pool.query("SELECT private_event FROM gw.match_events WHERE match_id=$1 ORDER BY version",[create.matchId])).rows.map(x=>x.private_event);
  const counts=(await pool.query('SELECT (SELECT count(*) FROM gw.match_commands WHERE match_id=$1)::int AS commands,(SELECT count(*) FROM gw.match_outbox WHERE match_id=$1)::int AS outbox',[create.matchId])).rows[0];
  assert.equal(events.length,s.view.version);assert.equal(counts.commands,events.length);assert.equal(counts.outbox,events.length);
  const initial=(await pool.query('SELECT random_inputs FROM gw.match_initialization WHERE match_id=$1',[create.matchId])).rows[0].random_inputs;
  assert.equal(initial.length,58);
  const stored=(await pool.query('SELECT deck_snapshot FROM gw.match_seats WHERE match_id=$1 ORDER BY seat',[create.matchId])).rows.map(x=>x.deck_snapshot.flatMap(e=>Array(e.quantity).fill(e.gameplay_id)));
  const tape=replayRandomInputs(initial);let replay=createPrototypeMatch({matchId:create.matchId,decks:stored,rng:tape.rng});tape.finish();
  for(const e of events){const journal=replayRandomInputs(e.randomInputs);replay=applyPrototypeCommand(replay,e.seat,e.command,{rng:journal.rng});journal.finish();}
  assert.deepEqual(playerView(replay,s.view.seat),s.view);
  assert.equal((await service.dispatch(create.matchId,seats[0].userId,c)).replayed,true);
 }finally{await pool.end();}
});
