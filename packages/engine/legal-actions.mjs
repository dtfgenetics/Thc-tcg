// M1 / #5. Prototype legal-action projection for one authenticated seat.
// Candidate targets come only from that seat's allowlisted view. The adapter
// is the single legality oracle. Probe on a clone, with no real RNG or side effects.
import {engine as g} from './integrated-runtime.mjs';
import {playerView,applyPrototypeCommand} from './prototype-boundary.mjs';
const positions=['attack','defense','hidden'];
function targets(card,own,opponent){
 const effect=g.db[card]?.effect;
 const units=effect==='prism'?own:['resin','freeze','acid'].includes(effect)?opponent:[];
 return units.length?units.map(u=>({targetId:u.handle})):[{}];
}
/** Returns legal protocol-v1 action payloads at session.version, not commands.
 * Read-only; callers must revalidate at execution time with trusted RNG.
 * No guarantee of future legality after another action or a rule revision.
 */
export function legalActions(session,seat){
 const v=playerView(session,seat);
 if(v.result)return [];
 const p=v.players[seat],o=v.players[1-seat],candidates=[{kind:'concede'}];
 const add=(kind,fields={})=>candidates.push({kind,...fields});
 const handOf=type=>p.hand.filter(c=>g.db[c.cardId]?.type===type);
 const environments=()=>{for(const c of handOf('Environment'))add('environment',{cardId:c.handle});};
 if(v.pending){
  if(v.pending.priority===seat){
   add('pass');environments();
   if(seat!==v.active)for(const c of [...handOf('Pressure'),...p.set])add('pressure',{cardId:c.handle});
  }
 }else{
  if(v.phase!=='start')environments();
  if(v.active===seat){
   if(v.phase==='start')add('draw');
   else{
    add('advance');
    for(const u of p.field)for(const position of positions.slice(0,2)){
     if(u.position===position)continue;
     for(const t of u.position==='hidden'?targets(u.cardId,p.field,o.field):[{}])
      add('position',{unitId:u.handle,position,...t});
    }
    if(['equipment','deploy'].includes(v.phase))
     for(const c of handOf('Pressure'))add('setPressure',{cardId:c.handle});
    if(v.phase==='equipment')for(const c of handOf('Equipment')){
     const e=g.db[c.cardId].effect;
     const ts=e==='revive'?p.discard:['armor','blade','bond','restore','e08','e09','e12','e13','e14'].includes(e)?p.field:e==='e11'?[p,o].filter(x=>x.pressureHandle).map(x=>({handle:x.pressureHandle})):null;
     if(ts)for(const t of ts)add('equip',{cardId:c.handle,targetId:t.handle});
     else add('equip',{cardId:c.handle});
    }
    if(v.phase==='deploy'){
     const replacements=p.field.length===g.rules.maxActiveStrains?p.field.map(u=>({replaceId:u.handle})):[{}];
     for(const c of handOf('Strain'))for(const position of positions)
      for(const replacement of replacements)
       for(const t of position==='hidden'?[{}]:targets(c.cardId,p.field,o.field))
        for(const ascend of position!=='hidden'&&p.eligible&&!p.ascensionUsed?[false,true]:[false])
         add('deploy',{cardId:c.handle,position,ascend,...replacement,...t});
    }
    if(v.phase==='battle')for(const u of p.field){
     if(o.field.length)for(const t of o.field)add('attack',{unitId:u.handle,targetId:t.handle});
     else add('attack',{unitId:u.handle});
    }
   }
  }
 }
 // The fixed probe dice result is not used for execution; legacy deployment
 // legality is independent of which valid die result the server supplies.
 return candidates.filter(action=>{
  try{
   applyPrototypeCommand(session,seat,{protocol:1,matchId:v.matchId,commandId:'probe',expectedVersion:v.version,action},{rng:min=>min});
   return true;
  }catch{return false;}
 });
}
