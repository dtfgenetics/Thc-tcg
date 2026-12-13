/* Deterministic first-set combat screening; NOT a win-rate forecast. */
const assert=require('node:assert/strict'),g=require('./engine'),m=require('./master.json');
const fs=require('node:fs');
const roster=m.strains.filter(s=>s.engine_id),envs=[null,...m.environment_card_register.map(e=>e.engine_id)];
const u=(id,pos)=>({id,pos,ascend:0,loss:0,eq:[],attacked:false,changed:false,born:-1,first:true,shieldUsed:false});
function battle(a,b,env,position,attackerFirst=true){
 const s={turn:2,active:0,phase:'battle',pending:null,done:null,p:[{field:[],lp:10000,discard:[],banished:[],hand:[],set:[],trapUsed:0},{field:[],lp:10000,discard:[],banished:[],hand:[],set:[],trapUsed:0}],log:[]};s.environment=env?{id:env,owner:0}:null;
 const x=u(a,'attack'),y=u(b,position);x.first=attackerFirst;s.p[0].field=[x];s.p[1].field=[y];
 g.declare(s,0,0);while(s.pending)g.pass(s,s.pending.priority);
 return {score:Number(s.p[0].field.includes(x))-Number(s.p[1].field.includes(y)),lp:s.p[0].lp-s.p[1].lp};
}
const rows=roster.map(c=>({id:c.collector_id,name:[c.name,c.generation].filter(Boolean).join(' '),type:c.environment_type_ids.join('/'),atk:c.atk,def:c.defense,base:c.atk+c.defense,wins:0,ties:0,losses:0,lpDelta:0,attackPositionWins:0,defensePositionWins:0,cases:0}));
const rowById=new Map(rows.map(x=>[x.id,x]));
for(const a of roster)for(const b of roster)for(const e of envs)for(const pos of ['attack','defense'])for(const first of [true,false]){
 const r=battle(a.engine_id,b.engine_id,e,pos,first),x=rowById.get(a.collector_id);x.cases++;x.lpDelta+=r.lp;
 if(r.score>0){x.wins++;if(pos==='attack')x.attackPositionWins++;else x.defensePositionWins++;}else if(r.score<0)x.losses++;else x.ties++;
}
for(const x of rows){x.attackSuccess=+(100*x.wins/x.cases).toFixed(2);x.meanLpDelta=+(x.lpDelta/x.cases).toFixed(1);x.flag=x.attackSuccess>=85?'high_attack_screen':x.attackSuccess<=20?'low_attack_screen':'review_in_context';}
const coverage=Object.fromEntries(m.environment_types.map(t=>[t.id,roster.filter(c=>c.environment_type_ids.includes(t.id)).length]));
const report={method:'Exhaustive ordered attack comparisons across all registered strains, all 28 canonical Environments and no Environment, both defender positions, first and subsequent attacks. No Ascension, Equipment, prior damage, allied units, deploy/reveal abilities, or future turns. Measures attacker surviving with defender destroyed; ties include both destroyed or both surviving. Not match win rates.',cases:rows.reduce((n,x)=>n+x.cases,0),coverage,rows:rows.sort((a,b)=>b.attackSuccess-a.attackSuccess),ascension:{min:1000,max:6000,mean:3500,combinedMean:7000,baselineEnvironmentTotal:400},warnings:['Attack screening does not value defensive utility, card draw, healing, locks, or full board synergy.','Ascension is a high-variance mechanic: +1000 to +6000 to EACH stat.','New lines broaden coverage; all type assignments remain provisional.']};
assert.equal(report.cases,roster.length*roster.length*envs.length*2*2);for(const x of rows){assert.equal(x.wins+x.ties+x.losses,x.cases);assert.ok(x.base>=3800&&x.base<=4400);}
if(process.argv.includes('--write'))fs.writeFileSync('balance-report.json',JSON.stringify(report,null,2)+'\n');
console.table(report.rows.map(({id,name,base,attackSuccess,meanLpDelta,flag})=>({id,name,base,attackSuccess,meanLpDelta,flag})));console.log(`${report.cases} combat scenarios; coverage ${JSON.stringify(coverage)}`);
