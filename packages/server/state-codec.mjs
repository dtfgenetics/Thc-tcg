// Server-only persistence codec for trusted engine snapshots. Never decode bytes from clients.
// V8 preserves aliases between pending combat objects, field units and stable handles.
import {serialize,deserialize} from 'node:v8';
import {createHash,timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {engine as g} from '../engine/integrated-runtime.mjs';
const files=['vendor/genesis-1.6/engine.js','vendor/genesis-1.6/rules.json','vendor/genesis-1.6/cards.json','packages/engine/integrated-runtime.mjs','packages/engine/registered-effects.mjs','packages/engine/prototype-boundary.mjs','packages/protocol/commands.mjs','packages/catalog/artwork.mjs','packages/catalog/approved-playtest.mjs','catalog/approved-playtest-cards.json','catalog/artwork-editions.json','docs/genetic-wars/genesis-140-proposal.json'];
const fingerprint=createHash('sha256');
for(const path of files){const bytes=readFileSync(new URL('../../'+path,import.meta.url));fingerprint.update(path+'\0'+bytes.length+'\0').update(bytes);}
export const runtimeFingerprint=fingerprint.digest('hex');
export const stateCodec='gw-v8-private-v1';
const magic=Buffer.from('GWSTATE1'),header=8+32+32+4,maxBytes=2*1024*1024;
const digest=b=>createHash('sha256').update(b).digest();
const fail=ok=>{if(!ok)throw Error('INVALID_PRIVATE_STATE');};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const seat=n=>n===0||n===1;
const card=id=>typeof id==='string'&&Object.hasOwn(g.db,id);
const list=xs=>Array.isArray(xs)&&xs.length<=60&&xs.every(card);
const type=(id,t)=>card(id)&&g.db[id].type===t;
const unit=u=>u&&type(u.id,'Strain')&&['attack','defense','hidden'].includes(u.pos)&&nat(u.ascend)&&u.ascend<=g.rules.ascensionDieSides&&list(u.eq)&&u.eq.every(id=>type(id,'Equipment'));
/** Sanity-check trusted snapshots, not a substitute for authenticated storage or engine legality. */
function validate(s){
 fail(s&&typeof s.matchId==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s.matchId)&&nat(s.version)&&nat(s.nextFieldHandle)&&s.nextFieldHandle>=1&&Array.isArray(s.fieldHandles));
 const st=s.state;
 fail(st&&Array.isArray(st.p)&&st.p.length===2&&nat(st.turn)&&seat(st.active)&&['start','equipment','deploy','battle'].includes(st.phase)&&typeof st.deployed==='boolean'&&(st.done===null||typeof st.done==='string')&&Array.isArray(st.log));
 for(const p of st.p){
  // Terminal LP can be negative in legacy resolution; do not alter rules on restore.
  fail(p&&Number.isSafeInteger(p.lp)&&p.lp<=g.rules.maxLP&&typeof p.eligible==='boolean'&&typeof p.used==='boolean'&&typeof p.envUsed==='boolean'&&nat(p.trapUsed)&&p.trapUsed<=g.rules.pressureActivations);
  fail(['deck','hand','discard','banished','set'].every(k=>list(p[k]))&&p.set.length<=g.rules.setPressureSlots&&p.set.every(id=>type(id,'Pressure'))&&(p.pressure===null||type(p.pressure,'Pressure')));
  fail(Array.isArray(p.field)&&p.field.length<=g.rules.maxActiveStrains&&p.field.every(unit));
 }
 const units=st.p.flatMap(p=>p.field);
 fail(new Set(units).size===units.length&&s.fieldHandles.length===units.length);
 const handles=new Set(),mapped=new Set();
 for(const row of s.fieldHandles){
  fail(row&&units.includes(row.unit)&&!mapped.has(row.unit)&&typeof row.handle==='string'&&/^u[1-9][0-9]*$/.test(row.handle));
  const n=Number(row.handle.slice(1));fail(nat(n)&&n<s.nextFieldHandle&&!handles.has(row.handle));handles.add(row.handle);mapped.add(row.unit);
 }
 if(st.environment!==null)fail(st.environment&&type(st.environment.id,'Environment')&&seat(st.environment.owner));
 if(st.pending!==null){
  const q=st.pending;fail(q&&['deploy','attack'].includes(q.kind)&&seat(q.priority)&&nat(q.passes)&&q.passes<=1&&unit(q.a)&&Array.isArray(q.stack)&&q.stack.length<=60);
  // A response may legally remove an attacker/target before the parent resolves.
  // Thus detached pending units are valid; do not forcibly relink by card ID.
  if(q.kind==='attack')fail(q.target===null||unit(q.target));
  for(const r of q.stack)fail(r&&seat(r.owner)&&(r.kind==='environment'?type(r.id,'Environment'):r.kind==='trap'&&type(r.id,'Pressure')));
 }
 return s;
}
/** Encode a private engine session into a bounded bytea payload. SHA-256 detects corruption, not malicious replacement. */
export function encodePrivateState(session){
 validate(session);
 let payload;try{payload=serialize(session);}catch{throw Error('INVALID_PRIVATE_STATE');}
 if(payload.length>maxBytes)throw Error('PRIVATE_STATE_TOO_LARGE');
 const h=Buffer.alloc(header);magic.copy(h,0);Buffer.from(runtimeFingerprint,'hex').copy(h,8);digest(payload).copy(h,40);h.writeUInt32BE(payload.length,72);
 return Buffer.concat([h,payload]);
}
/** Decode only trusted database bytes; bind restored session to the locked row's identity and version. */
export function decodePrivateState(bytes,{matchId,version,codec}={}){
 if(codec!==stateCodec)throw Error('STATE_CODEC_MISMATCH');
 if(!Buffer.isBuffer(bytes)||bytes.length<=header||bytes.length>header+maxBytes||!bytes.subarray(0,8).equals(magic)||bytes.readUInt32BE(72)!==bytes.length-header)throw Error('INVALID_PRIVATE_STATE');
 if(!timingSafeEqual(bytes.subarray(8,40),Buffer.from(runtimeFingerprint,'hex')))throw Error('STATE_RUNTIME_MISMATCH');
 const payload=bytes.subarray(header);
 if(!timingSafeEqual(bytes.subarray(40,72),digest(payload)))throw Error('STATE_CHECKSUM_MISMATCH');
 let s;try{s=deserialize(payload);}catch{throw Error('INVALID_PRIVATE_STATE');}
 validate(s);
 if(s.matchId!==matchId||s.version!==version)throw Error('STATE_IDENTITY_MISMATCH');
 return s;
}
