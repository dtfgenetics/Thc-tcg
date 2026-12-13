// Trusted-host in-memory match service. Authentication and durable storage belong to the transport host.
// No raw engine state, opponent hand, RNG, or exception details leave the service.
import {randomInt,createHash} from 'node:crypto';
import {parseCommand} from '../protocol/commands.mjs';
import {createPrototypeMatch,playerView,applyPrototypeCommand} from '../engine/prototype-boundary.mjs';
import {legalActions} from '../engine/legal-actions.mjs';
const fail=(ok,code)=>{if(!ok)throw Error(code);};
const validId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
const validPrincipal=s=>typeof s==='string'&&s.length>0&&s.length<=256;
const allowedErrors=new Set(['INVALID_COMMAND','INVALID_MATCH','STALE_VERSION','MATCH_FINISHED','ILLEGAL_ACTION','UNAUTHORIZED_SEAT','INVALID_TARGET','INVALID_DECK','INVALID_ELIGIBILITY','INVALID_SERVER_RNG']);
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const fingerprint=cmd=>createHash('sha256').update(JSON.stringify(canonical(cmd))).digest('hex');
export function createMatchService({rng=randomInt,maxMatches=256,maxCommandsPerMatch=4096}={}){
 fail(typeof rng==='function'&&Number.isSafeInteger(maxMatches)&&maxMatches>0&&Number.isSafeInteger(maxCommandsPerMatch)&&maxCommandsPerMatch>0,'INVALID_SERVICE_CONFIG');
 const matches=new Map();
 function authorized(matchId,principal){
  const entry=matches.get(matchId),seat=entry?.seats.indexOf(principal)??-1;
  fail(validPrincipal(principal)&&entry&&seat>=0,'MATCH_NOT_AVAILABLE');
  return {entry,seat};
 }
 function snapshot(session,seat){return {view:playerView(session,seat),actions:legalActions(session,seat)};}
 /** Trusted host only: decks and eligibility come from server validation, never an untrusted client. */
 function create({matchId,seats,decks,eligible=[false,false]}){
  fail(validId(matchId)&&!matches.has(matchId),'INVALID_MATCH');
  fail(Array.isArray(seats)&&seats.length===2&&seats.every(validPrincipal)&&seats[0]!==seats[1],'INVALID_SEATS');
  fail(matches.size<maxMatches,'MATCH_CAPACITY');
  let session;try{session=createPrototypeMatch({matchId,decks,eligible,rng});}catch(e){throw Error(allowedErrors.has(e.message)?e.message:'INVALID_DECK');}
  matches.set(matchId,{session,seats:[...seats],ledger:[new Map(),new Map()]});
  return {matchId,version:0};
 }
 /** The caller supplies an authenticated principal; a seat number in a request never authorizes a command. */
 function view(matchId,principal){const {entry,seat}=authorized(matchId,principal);return snapshot(entry.session,seat);}
 function dispatch(matchId,principal,raw){
  const {entry,seat}=authorized(matchId,principal);
  const cmd=parseCommand(raw);
  fail(cmd.matchId===matchId,'INVALID_MATCH');
  const ledger=entry.ledger[seat],hash=fingerprint(cmd),previous=ledger.get(cmd.commandId);
  if(previous){
   fail(previous.hash===hash,'COMMAND_ID_CONFLICT');
   return {commandId:cmd.commandId,acceptedVersion:previous.version,replayed:true,...snapshot(entry.session,seat)};
  }
  fail(entry.ledger[0].size+entry.ledger[1].size<maxCommandsPerMatch,'COMMAND_CAPACITY');
  let next;try{next=applyPrototypeCommand(entry.session,seat,cmd,{rng});}catch(e){throw Error(allowedErrors.has(e.message)?e.message:'ILLEGAL_ACTION');}
  // Synchronous, single-process transaction: no awaits between version check and commit.
  // Build detached response before committing state, so projection failure does not publish a partial change.
  const response={commandId:cmd.commandId,acceptedVersion:next.version,replayed:false,...snapshot(next,seat)};
  entry.session=next;ledger.set(cmd.commandId,{hash,version:next.version});
  return response;
 }
 return Object.freeze({create,view,dispatch});
}
