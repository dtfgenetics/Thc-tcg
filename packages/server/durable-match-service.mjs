// Durable local playtest service. Server-only. The caller must bind authenticated principals
// and authorize both players' match creation; this module does NOT authenticate HTTP requests.
import {randomInt,createHash} from 'node:crypto';
import {engine} from '../engine/integrated-runtime.mjs';
import {parseCommand} from '../protocol/commands.mjs';
import {createPrototypeMatch,applyPrototypeCommand,playerView} from '../engine/prototype-boundary.mjs';
import {legalActions} from '../engine/legal-actions.mjs';
import {encodePrivateState,decodePrivateState,stateCodec,runtimeFingerprint} from './state-codec.mjs';
import {recordRandomInputs} from './random-journal.mjs';
import {withTransaction} from './database.mjs';
const fail=(ok,code)=>{if(!ok)throw Error(code);};
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
const principal=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
const snapshot=(s,seat)=>({view:playerView(s,seat),actions:legalActions(s,seat)});
function restore(row,matchId){
 const version=Number(row.version);
 fail(Number.isSafeInteger(version)&&version>=0&&row.release_state==='playtest'&&row.runtime_fingerprint===runtimeFingerprint,'MATCH_RUNTIME_UNAVAILABLE');
 const s=decodePrivateState(row.private_state,{matchId,version,codec:row.state_codec});
 fail(row.status===(s.state.done?'finished':'active'),'MATCH_STATE_MISMATCH');
 return s;
}
const safeErrors=new Set(['INVALID_MATCH','INVALID_SEATS','INVALID_DECK','DECK_UNAVAILABLE','STALE_REVISION','MATCH_NOT_AVAILABLE','MATCH_RUNTIME_UNAVAILABLE','MATCH_STATE_MISMATCH','INVALID_COMMAND','STALE_VERSION','MATCH_FINISHED','ILLEGAL_ACTION','COMMAND_ID_CONFLICT','COMMAND_CAPACITY','MATCH_ALREADY_EXISTS']);
const safe=async f=>{try{return await f();}catch(e){throw Error(safeErrors.has(e.message)?e.message:'MATCH_STORAGE_UNAVAILABLE');}};
export function createDurableMatchService({pool,rng=randomInt,maxCommands=4096}={}){
 fail(pool&&typeof pool.connect==='function'&&typeof rng==='function'&&Number.isSafeInteger(maxCommands)&&maxCommands>0,'INVALID_SERVICE_CONFIG');
 async function authorized(db,matchId,userId,lock){
  fail(id(matchId)&&principal(userId),'MATCH_NOT_AVAILABLE');
  const r=await db.query('SELECT m.*,s.seat,r.state AS release_state,r.runtime_fingerprint FROM gw.matches m JOIN gw.match_seats s ON s.match_id=m.match_id JOIN gw.catalog_releases r ON r.release_id=m.release_id WHERE m.match_id=$1 AND s.user_id=$2'+(lock?' FOR UPDATE OF m':''),[matchId,userId]);
  fail(r.rowCount===1,'MATCH_NOT_AVAILABLE');return r.rows[0];
 }
 /** Trusted host creation after both players consent. Read immutable deck snapshot from owned saved decks.
  * No Ascension eligibility until owner approves a digital eligibility rule. */
 async function create({matchId,releaseId,seats}){
  return safe(()=>withTransaction(pool,async db=>{
   fail(id(matchId)&&id(releaseId),'INVALID_MATCH');
   fail(Array.isArray(seats)&&seats.length===2&&seats.every(x=>x&&principal(x.userId)&&id(x.deckId)&&Number.isSafeInteger(x.revision)&&x.revision>0)&&seats[0].userId!==seats[1].userId,'INVALID_SEATS');
   const release=await db.query("SELECT runtime_fingerprint FROM gw.catalog_releases WHERE release_id=$1 AND state='playtest'",[releaseId]);
   fail(release.rowCount===1&&release.rows[0].runtime_fingerprint===runtimeFingerprint,'MATCH_RUNTIME_UNAVAILABLE');
   // Lock profile rows in consistent order; saves/grants use the same profile lock.
   for(const userId of seats.map(x=>x.userId).sort()){
    const p=await db.query('SELECT user_id FROM gw.profiles WHERE user_id=$1 FOR UPDATE',[userId]);fail(p.rowCount===1,'INVALID_SEATS');
   }
   const existing=await db.query('SELECT match_id FROM gw.matches WHERE match_id=$1',[matchId]);fail(!existing.rowCount,'MATCH_ALREADY_EXISTS');
   const snapshots=[],decks=[];
   for(const x of seats){
    const d=await db.query('SELECT revision FROM gw.decks WHERE deck_id=$1 AND owner_id=$2 AND release_id=$3 FOR UPDATE',[x.deckId,x.userId,releaseId]);
    fail(d.rowCount===1,'DECK_UNAVAILABLE');fail(d.rows[0].revision===x.revision,'STALE_REVISION');
    const e=await db.query('SELECT e.edition_id,e.quantity,r.gameplay_id,c.category,c.devastation,c.effect_version FROM gw.deck_entries e JOIN gw.release_editions r ON r.release_id=e.release_id AND r.edition_id=e.edition_id JOIN gw.release_cards c ON c.release_id=r.release_id AND c.gameplay_id=r.gameplay_id WHERE e.deck_id=$1 ORDER BY e.edition_id',[x.deckId]);
    const entries=e.rows.map(({edition_id,quantity})=>({edition_id,quantity}));
    await db.query('SELECT gw.validate_deck($1,$2,$3::jsonb,true)',[x.userId,releaseId,JSON.stringify(entries)]);
    const cards=[];
    for(const row of e.rows){
     const c=engine.db[row.gameplay_id];
     fail(c&&['prototype','released'].includes(c.status)&&c.type===row.category&&Boolean(c.devastation)===row.devastation&&row.effect_version===runtimeFingerprint,'INVALID_DECK');
     for(let i=0;i<row.quantity;i++)cards.push(row.gameplay_id);
    }
    snapshots.push(e.rows.map(({edition_id,quantity,gameplay_id})=>({edition_id,quantity,gameplay_id})));decks.push(cards);
   }
   const rec=recordRandomInputs(rng);let s;try{s=createPrototypeMatch({matchId,decks,eligible:[false,false],rng:rec.rng});}catch{throw Error('INVALID_DECK');}
   const insert=await db.query("INSERT INTO gw.matches(match_id,release_id,version,status,state_codec,private_state) VALUES($1,$2,0,'active',$3,$4) ON CONFLICT(match_id) DO NOTHING",[matchId,releaseId,stateCodec,encodePrivateState(s)]);fail(insert.rowCount===1,'MATCH_ALREADY_EXISTS');
   for(let seat=0;seat<2;seat++)await db.query('INSERT INTO gw.match_seats(match_id,seat,user_id,deck_snapshot) VALUES($1,$2,$3,$4::jsonb)',[matchId,seat,seats[seat].userId,JSON.stringify(snapshots[seat])]);
   await db.query('INSERT INTO gw.match_initialization(match_id,random_inputs) VALUES($1,$2::jsonb)',[matchId,JSON.stringify(rec.entries())]);
   return {matchId,version:0};
  }));
 }
 async function view(matchId,userId){
  return safe(()=>withTransaction(pool,async db=>{const row=await authorized(db,matchId,userId,false);return snapshot(restore(row,matchId),row.seat);}));
 }
 async function dispatch(matchId,userId,raw){
  return safe(()=>withTransaction(pool,async db=>{
   const row=await authorized(db,matchId,userId,true),s=restore(row,matchId),cmd=parseCommand(raw);
   fail(cmd.matchId===matchId,'INVALID_MATCH');
   const digest=hash(cmd),old=await db.query('SELECT payload_hash,outcome FROM gw.match_commands WHERE match_id=$1 AND user_id=$2 AND command_id=$3',[matchId,userId,cmd.commandId]);
   if(old.rowCount){const prev=old.rows[0];fail(prev.payload_hash===digest,'COMMAND_ID_CONFLICT');return {commandId:cmd.commandId,acceptedVersion:prev.outcome.acceptedVersion,replayed:true,...snapshot(s,row.seat)};}
   fail(s.version<maxCommands,'COMMAND_CAPACITY');
   const rec=recordRandomInputs(rng),next=applyPrototypeCommand(s,row.seat,cmd,{rng:rec.rng});
   const response={commandId:cmd.commandId,acceptedVersion:next.version,replayed:false,...snapshot(next,row.seat)};
   const updated=await db.query('UPDATE gw.matches SET version=$2,status=$3,private_state=$4 WHERE match_id=$1 AND version=$5',[matchId,next.version,next.state.done?'finished':'active',encodePrivateState(next),s.version]);
   fail(updated.rowCount===1,'STALE_VERSION');
   await db.query('INSERT INTO gw.match_commands(match_id,user_id,command_id,payload_hash,outcome) VALUES($1,$2,$3,$4,$5::jsonb)',[matchId,userId,cmd.commandId,digest,JSON.stringify({acceptedVersion:next.version})]);
   await db.query('INSERT INTO gw.match_events(match_id,version,private_event) VALUES($1,$2,$3::jsonb)',[matchId,next.version,JSON.stringify({seat:row.seat,command:cmd,randomInputs:rec.entries()})]);
   await db.query('INSERT INTO gw.match_outbox(match_id,version) VALUES($1,$2)',[matchId,next.version]);
   return response;
  }));
 }
 return Object.freeze({create,view,dispatch});
}
