// Prototype-only deterministic screening. No mutation of catalog or release status.
export function validateStarterDecks(engine,decks){
 const types=['tropical','berry','sweet','gas','frost','earth','forest'];
 if(decks.length!==7||new Set(decks.map(d=>d.type)).size!==7||new Set(decks.map(d=>d.id)).size!==7)throw Error("Seven distinct archetypes required");
 for(const d of decks){
  if(!types.includes(d.type)||d.status!=='local_playtest_only')throw Error("Invalid deck classification");
  engine.validate(d.cardIds);
  const cs=d.cardIds.map(id=>engine.db[id]);
  for(const [type,count] of Object.entries({Strain:15,Equipment:7,Environment:5,Pressure:3}))if(cs.filter(c=>c.type===type).length!==count)throw Error(d.id+' category '+type);
  if(new Set(cs.filter(c=>c.type==='Strain').map(c=>c.id)).size!==15)throw Error('Distinct strain selection required');
  if(cs.filter(c=>c.type==='Strain'||c.type==='Environment').some(c=>!c.environmentTypes?.includes(d.type)))throw Error('Type mismatch '+d.id);
  if(cs.some(c=>c.type==='Environment'&&!/^ENV-\d{3}$/.test(c.collectorId??'')))throw Error('Legacy environment');
  if(cs.filter(c=>c.devastation).length!==1||!d.cardIds.includes('P05'))throw Error('Shared anti-Ascension safety slot required');
 }
 return true;
}
export function runStarterScreen(g,decks,samples=4){
 const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const total=s=>s.p.reduce((n,p)=>n+p.deck.length+p.hand.length+p.discard.length+p.banished.length+p.set.length+(p.pressure?1:0)+p.field.reduce((a,c)=>a+1+c.eq.length,0),0)+(s.environment?1:0)+(s.pending?.stack.length||0);
 const assert=(x,msg)=>{if(!x)throw Error(msg);};
 function finish(s){let steps=0,used=false;while(s.pending){assert(++steps<30,'response loop');const who=s.pending.priority,p=s.p[who],q=s.pending; if(!used&&who!==s.active&&p.trapUsed<g.rules.pressureActivations&&!q.stack.length){
  const ix=p.hand.findIndex(id=>{const c=g.db[id];if(c.type!=='Pressure')return false;if(q.kind==='deploy')return id==='P05'&&q.a.ascend>0;if(id==='P05')return false;if(['P03','P13'].includes(id))return q.a.ascend>0||!q.target||g.stat(s,q.a,'atk')>=g.stat(s,q.target,q.target.pos==='attack'?'atk':'def');return c.operation?.kind==='persistentLoss'&&!p.pressure&&!s.p.some(x=>x.pressure===id);});
  if(ix>=0){g.trap(s,ix);used=true;continue;}
 }g.pass(s,who);}}
 function equip(s){const p=s.p[s.active];for(const id of [...p.hand]){const c=g.db[id];if(c.type!=='Equipment')continue;let target=-1;
 if(['E01','E02','E05','E08','E12','E13','E14'].includes(id))target=p.field.findIndex(u=>u.pos!=='hidden'&&!u.eq.includes(id)&&(id!=='E13'||g.db[u.id].affinities.includes('citrus'))&&(id!=='E14'||g.db[u.id].environmentTypes?.includes('forest')));
 else if(id==='E04')target=s.p.some(x=>x.pressure)?0:-1;
 else if(id==='E06')target=p.field.findIndex(u=>u.pos!=='hidden'&&(g.loss(u,'atk')||g.loss(u,'def')));
 else if(id==='E07')target=p.field.length<g.rules.maxActiveStrains?p.discard.findIndex(id=>g.db[id].type==='Strain'):-1;
 else if(id==='E10')target=p.lp<=9200?0:-1;
 else if(id==='E15')target=p.field.some(u=>u.pos!=='hidden'&&(g.loss(u,'atk')||g.loss(u,'def')))?0:-1;
 if(target>=0)g.equip(s,p.hand.indexOf(id),target);
 }}
 const modes=[];
 for(const ascension of [false,true]){
 const stats=Object.fromEntries(decks.map(d=>[d.type,{wins:0,losses:0,draws:0,seat1Wins:0,seat2Wins:0}]));
 const pairs=[];let matches=0,turns=0,firstSeatWins=0,secondSeatWins=0,draws=0;
 for(let a=0;a<decks.length;a++)for(let b=0;b<decks.length;b++){
  let wins=0,losses=0,ties=0;
  for(let n=0;n<samples;n++){
   const r=rng(100000+Math.min(a,b)*10000+Math.max(a,b)*1000+n*37);
   const s=g.make([decks[a].cardIds,decks[b].cardIds],r,[ascension,ascension]);let steps=0;
   while(!s.done){assert(++steps<2000,'match timeout');assert(total(s)===60,'card conservation');const p=s.p[s.active],q=s.p[1-s.active];
    if(s.pending){finish(s);continue;}
    if(s.phase==='start'){g.start(s);continue;}
    if(s.phase==='equipment'){const envs=p.hand.map((id,i)=>({id,i,c:g.db[id]})).filter(x=>x.c.type==='Environment');const primary=decks[s.active===0?a:b].type;const best=envs.sort((x,y)=>Number(y.c.environmentTypes.length===1)-Number(x.c.environmentTypes.length===1))[0];if(best&&!p.envUsed&&(!s.environment||!g.db[s.environment.id].environmentTypes?.includes(primary)||g.db[s.environment.id].environmentTypes.length>best.c.environmentTypes.length))g.environment(s,s.active,best.i);
      equip(s);g.advance(s);continue;}
    if(s.phase==='deploy'){const ix=p.hand.findIndex(id=>g.db[id].type==='Strain');if(ix>=0&&!s.deployed){const c=g.db[p.hand[ix]],replace=p.field.reduce((best,u,i)=>g.stat(s,u,'atk')+g.stat(s,u,'def')<g.stat(s,p.field[best],'atk')+g.stat(s,p.field[best],'def')?i:best,0);if(p.field.length<g.rules.maxActiveStrains||(!p.field[replace].ascend&&c.atk+c.def>=g.stat(s,p.field[replace],'atk')+g.stat(s,p.field[replace],'def'))){const die=ascension&&p.eligible&&!p.used?1+Math.floor(r()*6):0;g.deploy(s,ix,'attack',die,replace,0);finish(s);}}if(!s.done)g.advance(s);continue;}
    if(s.phase==='battle'){if(s.turn!==0){for(const unit of [...p.field]){if(s.done)break;const i=p.field.indexOf(unit);if(i<0||unit.attacked||unit.lockUntil>=s.turn)continue;if(unit.pos!=='attack'&&!unit.changed)g.position(s,i,'attack');if(unit.pos!=='attack')continue;const target=q.field.length?q.field.reduce((best,u,j)=>g.stat(s,u,u.pos==='attack'?'atk':'def')<g.stat(s,q.field[best],q.field[best].pos==='attack'?'atk':'def')?j:best,0):-1;if(target>=0&&g.stat(s,unit,'atk')+400<g.stat(s,q.field[target],q.field[target].pos==='attack'?'atk':'def'))continue;g.declare(s,i,target);finish(s);}}if(!s.done)g.advance(s);continue;}
    throw Error('Unknown phase '+s.phase);
   }
   assert(total(s)===60,'terminal card conservation');assert(s.p.every(p=>p.lp>=0&&p.lp<=g.rules.maxLP&&p.field.length<=g.rules.maxActiveStrains),'terminal invariant');matches++;turns+=s.turn;
   const winner=s.done==='Draw'?-1:s.done.startsWith('Player 1')?0:s.done.startsWith('Player 2')?1:-2;assert(winner!==-2,'unknown result');
   if(winner===-1){ties++;draws++;}else if(winner===0){wins++;firstSeatWins++;}else{losses++;secondSeatWins++;}
   if(a!==b){const x=stats[decks[a].type],y=stats[decks[b].type];if(winner===-1){x.draws++;y.draws++;}else if(winner===0){x.wins++;x.seat1Wins++;y.losses++;}else{y.wins++;y.seat2Wins++;x.losses++;}}
  }
  pairs.push({seat1:decks[a].type,seat2:decks[b].type,wins,losses,draws:ties});
 }
 modes.push({ascension,matches,totalTurns:turns,meanTurns:+(turns/matches).toFixed(2),firstSeatWins,secondSeatWins,draws,byType:stats,pairs});
 }
 return {method:'Deterministic heuristic bot, actual integrated rules, ordered pairings including mirror matches, identical seeds for reversed seat pair, no hidden deployment or set traps; not competitive balance proof.',samplesPerOrderedPair:samples,modes};
}
