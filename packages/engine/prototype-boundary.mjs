// M1 / issue #5: server-side trust boundary for the frozen Genesis alpha.
// Field handles persist for a unit's field stay; other zone handles are version-scoped.
// Do not expose the private session object or engine exceptions over transport.
import {engine as g} from './integrated-runtime.mjs';
import {parseCommand} from '../protocol/commands.mjs';
const fail=(ok,code='ILLEGAL_ACTION')=>{if(!ok)throw new Error(code);};
const validSeat=seat=>seat===0||seat===1;
const id=(v,seat,zone,i)=>['v'+v,seat,zone,i].join('_');
// Store identity metadata outside the legacy state. structuredClone preserves
// these shared unit references together with pending combat references.
function syncFieldHandles(session){
 const units=session.state.p.flatMap(p=>p.field);
 session.fieldHandles=session.fieldHandles.filter(row=>units.includes(row.unit));
 for(const unit of units)if(!session.fieldHandles.some(row=>row.unit===unit)){
  fail(Number.isSafeInteger(session.nextFieldHandle)&&session.nextFieldHandle<Number.MAX_SAFE_INTEGER,'IDENTITY_EXHAUSTED');
  session.fieldHandles.push({unit,handle:'u'+session.nextFieldHandle++});
 }
}
function fieldHandle(session,unit){
 const row=session.fieldHandles.find(row=>row.unit===unit);
 fail(row,'INVALID_FIELD_IDENTITY');return row.handle;
}
const index=(s,token,seat,zone,items)=>{
 const i=items.findIndex((item,i)=>(zone==='field'?fieldHandle(s,item):id(s.version,seat,zone,i))===token);
 fail(i>=0,'INVALID_TARGET');return i;
};
function randomInteger(rng,min,max){
 const n=rng(min,max);fail(Number.isInteger(n)&&n>=min&&n<max,'INVALID_SERVER_RNG');return n;
}
/** Creates a private local prototype session. RNG returns integers in [min,max).
 * Caller must supply trusted decks, authenticated seats and a server RNG.
 * Ascension defaults to disabled; no release/inventory approval is implied.
 */
export function createPrototypeMatch({matchId,decks,eligible=[false,false],rng}){
 fail(typeof matchId==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(matchId),'INVALID_MATCH');
 fail(Array.isArray(decks)&&decks.length===2&&decks.every(Array.isArray),'INVALID_DECK');
 fail(Array.isArray(eligible)&&eligible.length===2&&eligible.every(x=>typeof x==='boolean'),'INVALID_ELIGIBILITY');
 fail(typeof rng==='function','INVALID_SERVER_RNG');
 // Legacy shuffle uses floor(rng()*(i+1)); the deck size and call order are fixed.
 let draws=0;
 for(const deck of decks)for(const card of deck)fail(typeof card==='string'&&Object.hasOwn(g.db,card)&&(g.db[card].type!=='Environment'||/^ENV-[0-9]{3}$/.test(g.db[card].collectorId??'')),'INVALID_DECK');
 const state=g.make(decks,()=>{const bound=g.rules.deckSize-(draws++%(g.rules.deckSize-1));return (randomInteger(rng,0,bound)+0.5)/bound;},eligible);
 return {matchId,version:0,state,fieldHandles:[],nextFieldHandle:1};
}
/** Returns a detached, allowlisted seat view. Never sends private state, deck order,
 * RNG, logs, pending ability target or unrevealed enemy card identities.
 */
export function playerView(session,seat){
 fail(validSeat(seat),'UNAUTHORIZED_SEAT');
 const {state:s,version:v,matchId}=session;
 const players=s.p.map((p,w)=>({
  lp:p.lp,deckCount:p.deck.length,handCount:p.hand.length,setCount:p.set.length,
  eligible:p.eligible,ascensionUsed:p.used,
  ...(w===seat?{hand:p.hand.map((card,i)=>({handle:id(v,w,'hand',i),cardId:card})),set:p.set.map((card,i)=>({handle:id(v,w,'set',i),cardId:card}))}:{}),
  field:p.field.map((u,i)=>{
   const publicUnit={handle:fieldHandle(session,u),position:u.pos};
   if(u.pos==='hidden'&&w!==seat)return publicUnit;
   return {...publicUnit,cardId:u.id,atk:g.stat(s,u,'atk'),def:g.stat(s,u,'def'),ascension:u.ascend,equipment:[...u.eq],attacked:u.attacked,changed:u.changed};
  }),
  discard:p.discard.map((card,i)=>({handle:id(v,w,'discard',i),cardId:card})),banished:[...p.banished],pressure:p.pressure,pressureHandle:p.pressure?id(v,w,'pressure',0):null
 }));
 return {matchId,version:v,seat,turn:s.turn,active:s.active,phase:s.phase,result:s.done,players,
  environment:s.environment?{cardId:s.environment.id,owner:s.environment.owner}:null,
  pending:s.pending?{kind:s.pending.kind,priority:s.pending.priority,passes:s.pending.passes,
   attacker:s.pending.kind==='attack'&&s.p[s.active].field.includes(s.pending.a)?fieldHandle(session,s.pending.a):null,
   target:s.pending.kind==='attack'&&s.p[1-s.active].field.includes(s.pending.target)?fieldHandle(session,s.pending.target):null,
   stack:s.pending.stack.map(x=>({kind:x.kind,owner:x.owner,cardId:x.id}))}:null};
}
function abilityTarget(session,seat,cardId,token){
 const e=g.db[cardId]?.effect;const w=e==='prism'?seat:1-seat;
 const needs=['prism','resin','freeze','acid'].includes(e);
 if(!needs){fail(token===undefined,'INVALID_TARGET');return 0;}
 const f=session.state.p[w].field;
 if(token===undefined){fail(!f.length,'TARGET_REQUIRED');return 0;}
 return index(session,token,w,'field',f);
}
/** Applies one validated command to a reference-preserving clone. Returns a new
 * private session; failure leaves the input untouched. Caller must serialize
 * concurrent commands and authenticate the seat outside this module.
 */
export function applyPrototypeCommand(session,seat,raw,{rng}={}){
 fail(validSeat(seat),'UNAUTHORIZED_SEAT');
 const cmd=parseCommand(raw);
 fail(cmd.matchId===session.matchId,'INVALID_MATCH');
 fail(cmd.expectedVersion===session.version,'STALE_VERSION');
 fail(!session.state.done,'MATCH_FINISHED');
 const next=structuredClone(session),s=next.state,a=cmd.action,p=s.p[seat],opp=s.p[1-seat];
 const own=()=>fail(seat===s.active,'NOT_ACTIVE_PLAYER');
 const priority=()=>fail(s.pending&&seat===s.pending.priority,'NOT_PRIORITY_PLAYER');
 const hand=()=>index(next,a.cardId,seat,'hand',p.hand);
 const unit=()=>index(next,a.unitId,seat,'field',p.field);
 // Do not forward raw exception messages: some rules reveal private facts.
 try{
  switch(a.kind){
   case 'concede':s.done='Player '+(2-seat)+' wins (concession)';s.pending=null;break;
   case 'draw':own();g.start(s);break;
   case 'advance':own();g.advance(s);break;
   case 'pass':priority();g.pass(s,seat);break;
   case 'deploy':{
    own();const i=hand(),card=p.hand[i];
    const replace=a.replaceId===undefined?-1:index(next,a.replaceId,seat,'field',p.field);
    fail(replace===-1||p.field.length===g.rules.maxActiveStrains);
    let target=a.position==='hidden'?(fail(a.targetId===undefined,'INVALID_TARGET'),0):abilityTarget(next,seat,card,a.targetId);
    if(a.position!=='hidden'&&g.db[card]?.effect==='prism'&&replace>=0&&a.targetId!==undefined){
     fail(target!==replace,'INVALID_TARGET');
     if(target>replace)target--;
    }
    // Validate eligibility before obtaining a die; no client-controlled results.
    let die=0;if(a.ascend){fail(p.eligible&&!p.used&&typeof rng==='function');g.deploy(structuredClone(s),i,a.position,1,replace,target);die=randomInteger(rng,1,g.rules.ascensionDieSides+1);}
    g.deploy(s,i,a.position,die,replace,target);break;
   }
   case 'equip':{
    own();const i=hand(),e=g.db[p.hand[i]]?.effect;
    const targetZone=e==='revive'?'discard':'field';
    const needs=['armor','blade','bond','restore','revive','e08','e09','e12','e13','e14','e11'].includes(e);
    fail(needs===Object.hasOwn(a,'targetId'),'INVALID_TARGET');
    let j=0;if(e==='e11'){j=[0,1].find(w=>a.targetId===id(next.version,w,'pressure',0)&&s.p[w].pressure);fail(j!==undefined,'INVALID_TARGET');}else if(needs)j=index(next,a.targetId,seat,targetZone,p[targetZone]);
    g.equip(s,i,j);break;
   }
   case 'environment':if(s.pending)priority();g.environment(s,seat,hand());break;
   case 'setPressure':own();g.setTrap(s,hand());break;
   case 'pressure':{
    priority();fail(seat===1-s.active);fail(a.targetId===undefined);
    const i=p.set.findIndex((_,i)=>id(next.version,seat,'set',i)===a.cardId);
    g.trap(s,i>=0?i:hand(),i>=0);break;
   }
   case 'position':{
    own();const i=unit(),u=p.field[i];
    const target=u.pos==='hidden'?abilityTarget(next,seat,u.id,a.targetId):(fail(a.targetId===undefined),0);
    g.position(s,i,a.position,target);break;
   }
   case 'attack':{
    own();const i=unit(),j=a.targetId===undefined?-1:index(next,a.targetId,1-seat,'field',opp.field);
    g.declare(s,i,j);break;
   }
   default:fail(false);
  }
 }catch{throw new Error('ILLEGAL_ACTION');}
 syncFieldHandles(next);next.version++;return next;
}
