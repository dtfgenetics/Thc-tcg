const assert=require('node:assert/strict'),g=require('./engine'),m=require('./master.json');
const types=m.environment_types.map(t=>t.id);let tests=0;
const unit=(id,pos='attack')=>({id,pos,ascend:0,loss:0,eq:[],freezeUntil:-1});
const card=g.db.S01,original=card.environmentTypes;
try {for(const e of m.environment_card_register){for(const group of [...types.map(t=>[t]),...types.flatMap((t,i)=>types.slice(i+1).map(u=>[t,u]))]){card.environmentTypes=group;const s=g.make();s.environment={id:e.engine_id,owner:0};for(const pos of ['attack','hidden']){const a=unit('S01',pos),b=unit('S01',pos);s.p[0].field=[a];s.p[1].field=[b];for(const k of ['atk','def']){const bonus=pos==='hidden'?0:group.reduce((v,t)=>v+(e.type_bonuses[t]?.[k]||0),0);assert.equal(g.stat(s,a,k),card[k]+bonus);assert.equal(g.stat(s,b,k),card[k]+bonus);}tests++;}}}
card.environmentTypes=['tropical','berry','tropical'];const s=g.make();s.environment={id:m.environment_card_register[7].engine_id,owner:0};assert.equal(g.stat(s,unit('S01'),'atk'),card.atk+200);tests++;
card.environmentTypes=['tropical','berry'];s.phase='battle';s.p[0].hand=['N03'];g.environment(s,0,0);assert.equal(g.stat(s,unit('S01'),'atk'),card.atk+300);assert.equal(g.stat(s,unit('S01'),'def'),card.def+100);assert.equal(s.p[0].discard.length,1);tests++;
} finally{card.environmentTypes=original;}
console.log(`${tests} canonical Environment scenarios passed (both players, revealed/hidden, 7 singles and 21 duals).`);
