const assert=require('node:assert/strict'),g=require('./engine'),m=require('./master.json');
const u=(id,pos='attack')=>({id,pos,ascend:0,loss:0,eq:[],attacked:false,changed:false,born:-1,first:true});
const finish=s=>{let n=0;while(s.pending){assert.ok(++n<30,'response loop');g.pass(s,s.pending.priority)}};
const setup=(a,b)=>{const s=g.make();s.turn=2;s.phase='battle';s.p[0].field=a?[a]:[];s.p[1].field=b?[b]:[];return s};
const fight=s=>{g.declare(s,0,s.p[1].field.length?0:-1);finish(s)};
const deploy=(id,configure=()=>{})=>{const s=g.make();s.phase='deploy';s.p[0].hand=[id];configure(s);g.deploy(s,0);finish(s);return s};
assert.equal(m.strains.length,140);assert.equal(m.strains.filter(c=>c.engine_id).length,137);for(const c of m.strains.filter(c=>c.engine_id)){const r=g.db[c.engine_id];assert.equal(r.collectorId,c.collector_id);assert.equal(r.atk,c.atk);assert.equal(r.def,c.defense);assert.equal(r.text,c.engine_effect_text)}
assert.ok(g.validate(g.starter));assert.ok(g.validate(g.starterTwo));assert.equal(new Set([...g.starter,...g.starterTwo].filter(id=>g.db[id].type==='Strain')).size,20);
let s=deploy('S11',s=>s.p[1].field=[u('S01','defense')]);assert.equal(g.stat(s,s.p[1].field[0],'def'),1400);s.turn++;assert.equal(g.stat(s,s.p[1].field[0],'def'),1800);
s=setup(u('S01'),u('S12','defense'));fight(s);assert.equal(s.p[1].field.length,0); // venom reduces DEF to 1400, web reduces ATK to 1800
s=setup(u('S06'),u('S12','defense'));fight(s);assert.equal(s.p[1].field.length,0);assert.equal(s.p[0].field.length,0); // web creates tie
s=deploy('S21');assert.equal(s.p[0].hand.length,1);assert.equal(s.p[0].deck.length,22);
s=setup(u('S09'),u('S13'));fight(s);assert.equal(s.p[1].lp,10000-Math.max(0,g.db.S09.atk-g.db.S13.atk-400));
s=deploy('S16',s=>{const ally=u('S01');ally.freezeUntil=2;ally.lockUntil=2;ally.loss=1000;s.p[0].field=[ally]});assert.equal(s.p[0].field[0].freezeUntil,undefined);assert.equal(s.p[0].field[0].lockUntil,2);assert.equal(s.p[0].field[0].loss,1000);
s=setup(u('S22'));s.p[0].field.push(u('S04'));fight(s);assert.equal(s.p[1].lp,7400);
s=setup(u('S22'));s.p[0].field.push(u('S04','hidden'));fight(s);assert.equal(s.p[1].lp,7800);
s=setup(u('S06'),u('S23','defense'));fight(s);assert.equal(s.p[0].field.length,0);
s=deploy('S24',s=>s.p[0].lp=9500);assert.equal(s.p[0].lp,10000);
s=setup(u('S01'),u('S25','defense'));fight(s);assert.equal(s.p[0].field.length,1);assert.equal(s.p[1].field.length,0); // venom reduces DEF to 1600; illusion reduces attack to 2000
s=setup(u('S26'),u('S01'));fight(s);assert.equal(s.p[1].lp,10000-(g.db.S26.atk+400-g.db.S01.atk));
s=setup(u('S26'),u('S01','defense'));fight(s);assert.equal(s.p[1].lp,10000);
// Complete seeded games using the same public API as the UI. No direct state mutation.
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function total(s){return s.p.reduce((n,p)=>n+p.deck.length+p.hand.length+p.discard.length+p.banished.length+p.set.length+(p.pressure?1:0)+p.field.reduce((a,c)=>a+1+c.eq.length,0),0)+(s.environment?1:0)+(s.pending?.stack.length||0)}
assert.ok(g.validate(g.starterExpansion));
assert.equal(g.starterExpansion.filter(id=>Number(g.db[id].collectorId)>=21&&Number(g.db[id].collectorId)<=32).length,12);
const typeResults=Object.fromEntries(m.environment_types.map(t=>[t.id,{wins:0,losses:0,draws:0}]));let matches=0,turns=0,wins={}, expansionWins=0, expansionLosses=0, expansionDraws=0;
for(let seed=1;seed<=398;seed++){
 const r=rng(seed),typeMatch=seed>300,expansion=seed>100&&!typeMatch,seat=seed%2;const k=seed-301,types=m.environment_types.map(t=>t.id),a=types[Math.floor(k/2/7)],b=types[Math.floor(k/2)%7];const pair=Math.floor(k/2);const decks=typeMatch?(seat?[g.typeDeck(a,pair),g.typeDeck(b,pair+1)]:[g.typeDeck(b,pair+1),g.typeDeck(a,pair)]):expansion?(seat?[g.starter,g.starterExpansion]:[g.starterExpansion,g.starter]):undefined;const s=g.make(decks,r,[!expansion&&!typeMatch,!expansion&&!typeMatch]);let steps=0;
 while(!s.done){assert.ok(++steps<1000,'match failed to terminate');assert.equal(total(s),60,'card conservation');const p=s.p[s.active],q=s.p[1-s.active];if(s.pending){finish(s);continue;}
 if(s.phase==='start'){g.start(s);continue;}
 if(s.phase==='equipment'){
   const env=p.hand.findIndex(id=>g.db[id].type==='Environment');if(env>=0&&!p.envUsed&&r()<.8)g.environment(s,s.active,env);
   for(const id of ['E01','E02','E03','E04','E05','E06','E07']){let i=p.hand.indexOf(id);if(i>=0){try{g.equip(s,i,0)}catch(e){assert.match(e.message,/Choose|No persistent|Identical/);}}}
   g.advance(s);continue;
 }
 if(s.phase==='deploy'){
  let i=p.hand.findIndex(id=>g.db[id].type==='Strain');if(i>=0&&!s.deployed){const pos=r()<.2?'hidden':r()<.2?'defense':'attack';g.deploy(s,i,pos,p.eligible&&!p.used&&pos!=='hidden'&&r()<.2?1+Math.floor(r()*6):0,0,0);finish(s);}if(!s.done)g.advance(s);continue;
 }
 if(s.phase==='battle'){
  if(s.turn!==0)for(let i=p.field.length-1;i>=0&&!s.done;i--){const a=p.field[i];if(!a||a.pos!=='attack'||a.attacked||a.lockUntil>=s.turn)continue;g.declare(s,i,q.field.length?0:-1);finish(s);}if(!s.done)g.advance(s);
 }
 }
 assert.equal(total(s),60);assert.ok(s.p.every(p=>p.lp>=0&&p.lp<=10000&&p.field.length<=3));matches++;turns+=s.turn;wins[s.done]=(wins[s.done]||0)+1;if(typeMatch&&a!==b){const seatTypes=seat?[a,b]:[b,a];if(s.done==='Draw')for(const t of seatTypes)typeResults[t].draws++;else{const w=s.done.startsWith('Player 1')?0:1;typeResults[seatTypes[w]].wins++;typeResults[seatTypes[1-w]].losses++;}}if(expansion){if(s.done.startsWith(`Player ${seat+1} wins`))expansionWins++;else if(s.done==='Draw')expansionDraws++;else expansionLosses++;}
}
console.log(m.strains.filter(c=>c.engine_id).length+' roster mappings, 13 ability scenarios and '+matches+' complete seeded matches passed; '+turns+' total turns; '+JSON.stringify(wins));
assert.equal(expansionWins+expansionLosses+expansionDraws,200);console.log('Expansion vs founding, seat alternated, Ascension disabled: '+JSON.stringify({expansionWins,expansionLosses,expansionDraws}));

assert.ok(Object.values(typeResults).every(x=>x.wins+x.losses+x.draws===24));console.log('Type deck match results (24 non-mirror games per type, simple bot): '+JSON.stringify(typeResults));
