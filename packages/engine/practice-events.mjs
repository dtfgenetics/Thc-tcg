// Presentation-only transition records. Inputs MUST be authorized seat views, never raw state or private commands. Not a canonical audit log.
export function derivePracticeEvents(before,after){
 if(before.matchId!==after.matchId||before.seat!==after.seat||after.version!==before.version+1)throw Error("Invalid projected event transition");
 const events=[],emit=(kind,data={})=>events.push({version:after.version,kind,...data});
 for(const seat of [0,1]){
  const a=before.players[seat],b=after.players[seat],old=new Map(a.field.map(x=>[x.handle,x])),next=new Map(b.field.map(x=>[x.handle,x]));
  if(a.lp!==b.lp)emit('lp',{seat,delta:b.lp-a.lp,lp:b.lp});
  if(a.handCount!==b.handCount)emit('hand_count',{seat,count:b.handCount});
  for(const u of a.field)if(!next.has(u.handle))emit('leave',{seat,handle:u.handle,...(u.cardId?{cardId:u.cardId}:{})});
  for(const u of b.field){
   const prior=old.get(u.handle),identity=u.cardId?{cardId:u.cardId}:{};
   if(!prior)emit('enter',{seat,handle:u.handle,position:u.position,...identity});
   else if(prior.position!==u.position)emit('position',{seat,handle:u.handle,position:u.position,...identity});
   if(u.cardId&&u.ascension>0&&(!prior||prior.ascension!==u.ascension))emit('ascension',{seat,handle:u.handle,cardId:u.cardId,die:u.ascension});
   if(prior?.cardId&&u.cardId&&(prior.atk!==u.atk||prior.def!==u.def))emit('stats',{seat,handle:u.handle,cardId:u.cardId,atk:u.atk,def:u.def,deltaATK:u.atk-prior.atk,deltaDEF:u.def-prior.def});
   if(u.cardId&&JSON.stringify(prior?.equipment??[])!==JSON.stringify(u.equipment??[]))emit('equipment',{seat,handle:u.handle,cardId:u.cardId,equipment:[...u.equipment??[]]});
  }
  if(a.pressure!==b.pressure)emit('pressure',{seat,cardId:b.pressure??null});
 }
 if(before.environment?.cardId!==after.environment?.cardId||before.environment?.owner!==after.environment?.owner)emit('environment',{cardId:after.environment?.cardId??null});
 if(!before.pending&&after.pending)emit('reaction_open',{window:after.pending.kind});
 if(before.pending&&!after.pending)emit('reaction_close',{window:before.pending.kind});
 if(before.pending&&after.pending&&before.pending.stack.length!==after.pending.stack.length)emit('stack',{count:after.pending.stack.length});
 if(before.turn!==after.turn||before.phase!==after.phase)emit('phase',{turn:after.turn,phase:after.phase,seat:after.active});
 if(!before.result&&after.result)emit('result',{result:after.result});
 return events;
}
