// Opt-in local prototype extension. Frozen source unchanged. Exact anchors fail closed.
const expected=Object.freeze({
  "E08": "Prevent one attached strain’s destruction, then discard this Equipment.",
  "E09": "Attached strain gains 400 DEF if another revealed ally shares a family.",
  "E10": "Heal 800 LP.",
  "E11": "Remove a chosen active persistent Pressure.",
  "E12": "Prevent the next banishment of attached strain, then discard this Equipment.",
  "E13": "Attached Citrus-affinity strain gains 600 ATK.",
  "E14": "Attached Forest-affinity strain gains 600 DEF.",
  "E15": "Restore up to 1000 accumulated stat loss from each revealed allied strain.",
  "P09": "When an ascended opposing strain attacks, reduce its Ascension bonus by 2000 for that combat.",
  "P10": "When opponent deploys a third strain, banish all their active strains.",
  "P11": "When an opposing strain attacks, banish that strain.",
  "P12": "Persistent: at end of every turn, banish strains with zero DEF.",
  "P13": "When an opposing strain attacks, cancel that attack."
});
export const effectIds=Object.freeze(Object.keys(expected));
export function effectCatalog(cards){
 const counts=new Map();for(const c of cards)counts.set(c.id,(counts.get(c.id)||0)+1);
 for(const id of effectIds){const c=cards.find(c=>c.id===id);if(counts.get(id)!==1||c?.status!=='draft'||c.text!==expected[id]||c.effect!=='draft_'+id.toLowerCase()||c.type!==(id[0]==='E'?'Equipment':'Pressure'))throw Error('Effect source changed: '+id);}
 return cards.map(c=>effectIds.includes(c.id)?{...c,status:'prototype',revision:c.revision+1,effect:c.id.toLowerCase(),...(c.id==='P12'?{operation:{kind:'persistentBanishZeroDef'}}:{})}:c);
}
export function extendEngineSource(source){
 const patch=(a,b)=>{if(source.split(a).length!==2)throw Error('Engine source anchor changed: '+a.slice(0,80));source=source.replace(a,()=>b);};
 patch("if(!c)return;p.field.splice(index,1);","if(!c)return false;if(banish&&consumeAttachment(p,c,'E12'))return false;p.field.splice(index,1);");
 patch("p.discard.push(...c.eq);}","p.discard.push(...c.eq);return true;}\nfunction consumeAttachment(p,c,id){const i=c.eq.indexOf(id);if(i<0)return false;c.eq.splice(i,1);p.discard.push(id);return true;}");
 patch("if(p.field.length===rules.maxActiveStrains)remove(s,s.active,replace);","const third=p.field.length===rules.maxActiveStrains-1;if(p.field.length===rules.maxActiveStrains)remove(s,s.active,replace);");
 patch("s.pending={kind:'deploy',a:unit,abilityTarget,","s.pending={kind:'deploy',a:unit,abilityTarget,third,");
 patch("if(k==='atk'&&c.eq.includes('E05'))","if(k==='atk'&&c.eq.includes('E13')&&db[c.id].affinities.includes('citrus'))v+=600;if(k==='def'&&c.eq.includes('E14')&&db[c.id].environmentTypes?.includes('forest'))v+=600;if(k==='def'&&c.eq.includes('E09')){const owner=s.p.find(p=>p.field.includes(c));if(owner?.field.some(x=>x!==c&&x.pos!=='hidden'&&db[x.id].families.some(f=>db[c.id].families.includes(f))))v+=400;}if(k==='atk'&&c.eq.includes('E05'))");
 patch("function equip(s,i,target=0){","function equip(s,i,target=0){if(['E08','E09','E10','E11','E12','E13','E14','E15'].includes(s.p[s.active].hand[i]))return equipExtension(s,i,target);");
 patch("function environment(s,who,i){",`function equipExtension(s,i,target){
 fail(!s.done&&s.phase==='equipment'&&!s.pending,'Equipment phase only');
 const p=s.p[s.active],id=p.hand[i],c=p.field[target];
 const attached=['E08','E09','E12','E13','E14'].includes(id);
 if(attached){fail(c&&c.pos!=='hidden','Choose revealed strain');fail(!c.eq.includes(id),'Identical equipment cannot stack');
 if(id==='E13')fail(db[c.id].affinities.includes('citrus'),'Requires Citrus affinity');
 if(id==='E14')fail(db[c.id].environmentTypes?.includes('forest'),'Requires Forest type (provisional interpretation)');}
 if(id==='E11')fail(Number.isInteger(target)&&target>=0&&target<2&&s.p[target].pressure,'Choose player with active persistent Pressure');
 take(p,i,'Equipment');
 if(attached){c.eq.push(id);return;}
 if(id==='E10')p.lp=Math.min(rules.maxLP,p.lp+800);
 if(id==='E11'){const victim=s.p[target];victim.discard.push(victim.pressure);victim.pressure=null;}
 if(id==='E15')for(const ally of p.field)if(ally.pos!=='hidden'){const a=Math.max(0,loss(ally,'atk')-1000),d=Math.max(0,loss(ally,'def')-1000);ally.atkLoss=a;ally.defLoss=d;ally.loss=Math.max(a,d);}
 p.discard.push(id);
}
function environment(s,who,i){`);
 patch("else fail(s.pending.kind==='attack','Requires attack trigger');","else if(e==='p10')fail(s.pending.kind==='deploy'&&s.pending.third,'Requires third strain deployment');else fail(s.pending.kind==='attack','Requires attack trigger');");
 patch("if(e==='godfall')fail(s.pending.a.ascend>0,'Requires ascended attacker');","if(e==='godfall'||e==='p09')fail(s.pending.a.ascend>0,'Requires ascended attacker');");
 patch("if(db[id].operation?.kind==='persistentLoss')fail(","if(['persistentLoss','persistentBanishZeroDef'].includes(db[id].operation?.kind))fail(");
 patch("if(db[r.id].operation?.kind==='persistentLoss'){","if(['persistentLoss','persistentBanishZeroDef'].includes(db[r.id].operation?.kind)){");
 patch("if(e==='barrier')s.pending.cancel=true;","if(e==='barrier'||e==='p13')s.pending.cancel=true;if(e==='p09')s.pending.ascensionSuppression=(s.pending.ascensionSuppression||0)+2000;if(e==='p10'){const f=s.p[s.active].field;for(let j=f.length-1;j>=0;j--)remove(s,s.active,j,true);}if(e==='p11'){const j=s.p[s.active].field.indexOf(s.pending.a);if(j>=0)remove(s,s.active,j,true);}");
 patch("const {a,target,cancel,first,kind,abilityTarget}=s.pending;","const {a,target,cancel,first,kind,abilityTarget,ascensionSuppression=0}=s.pending;");
 patch("let atk=stat(s,a,'atk')+bonus;a.first=false;","const suppressed=()=>Math.min(ascensionSuppression,Math.max(0,a.ascend*rules.ascensionMultiplier-(s.environment?db[s.environment.id].operation?.ascensionReduction||0:0)));let atk=Math.max(0,stat(s,a,'atk')+bonus-suppressed());a.first=false;");
 patch("atk=stat(s,a,'atk')+bonus;}","atk=Math.max(0,stat(s,a,'atk')+bonus-suppressed());}");
 patch("if(killD){remove(s,o,dp.field.indexOf(target));","if(killA&&consumeAttachment(ap,a,'E08'))killA=false;if(killD&&consumeAttachment(dp,target,'E08'))killD=false;\nif(killD){remove(s,o,dp.field.indexOf(target));");
 patch("}}s.turn++;s.active=1-s.active;","}}if(s.p.some(p=>db[p.pressure]?.operation?.kind==='persistentBanishZeroDef'))for(let w=0;w<2;w++)for(let j=s.p[w].field.length-1;j>=0;j--)if(stat(s,s.p[w].field[j],'def')===0)remove(s,w,j,true);s.turn++;s.active=1-s.active;");
 return source;
}
