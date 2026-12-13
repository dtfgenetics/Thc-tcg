/* Extend the canonical register without renumbering existing cards. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,n),'utf8'));
const write=(n,v)=>fs.writeFileSync(path.join(__dirname,n),JSON.stringify(v,null,2)+'\n');
const m=read('master.json'),cards=read('cards.json'),slots=read('slots.json');
const proposed=[
 ['tropical','sweet','Candied Oasis'],['tropical','gas','Volcanic Lagoon'],['tropical','frost','Frozen Paradise'],['tropical','earth','Sunken Temple'],['tropical','forest','Emerald Canopy'],
 ['berry','sweet','Sugarberry Hollow'],['berry','gas','Midnight Fumes'],['berry','earth','Amethyst Highlands'],['berry','forest','Moonlit Grove'],
 ['sweet','frost','Crystal Confection'],['sweet','earth','Amber Candy Citadel'],['sweet','forest','Enchanted Sugarwood'],
 ['gas','frost','Glacial Foundry'],['gas','earth','Obsidian Badlands'],['gas','forest','Smoldering Woodland'],['frost','earth','Frostbound Peaks']];
const types=new Map(m.environment_types.map(t=>[t.id,t]));const key=a=>[...a].sort().join('/');
const existing=new Map(m.environment_card_register.map(e=>[key(e.eligible_type_ids),e]));
const created=[];
for(const [i,[a,b,name]] of proposed.entries()){
 const collector_id=`ENV-${String(i+13).padStart(3,'0')}`,engine_id=`N${String(i+21).padStart(2,'0')}`,k=key([a,b]);
 const found=existing.get(k);if(found){assert.equal(found.collector_id,collector_id);assert.equal(found.engine_id,engine_id);continue;}
 assert.ok(types.has(a)&&types.has(b)&&a!==b);assert.ok(!m.environment_card_register.some(x=>x.collector_id===collector_id||x.engine_id===engine_id));assert.ok(!cards.some(c=>c.id===engine_id));const slot=slots.find(s=>s.id===engine_id);assert.equal(slot?.status,'reserved');
 const eligible_type_ids=[a,b],type_bonuses=Object.fromEntries(eligible_type_ids.map(t=>[t,{atk:100,def:100}]));
 const effect_text=`Each matching ${types.get(a).name} or ${types.get(b).name} type grants +100 ATK and +100 DEF.`;
 const entry={collector_id,engine_id,name,category:'environment',subtype:'duo',eligible_type_ids,boost_atk:100,boost_def:100,emblems:eligible_type_ids.map(t=>types.get(t).emblem_asset),effect_text,artwork_brief:`One coherent fantasy landscape combining ${types.get(a).emblem} with ${types.get(b).emblem}. No embedded text or symbols; exact approved emblems composited centrally.`,artwork_status:'pending',balance_status:'provisional',legacy_engine_id:null,type_bonuses};
 m.environment_card_register.push(entry);existing.set(k,entry);cards.push({id:engine_id,name,type:'Environment',status:'prototype',effect:'canonicalEnvironment',text:effect_text,collectorId:collector_id,operation:{kind:'modifier',typeBoosts:type_bonuses},environmentTypes:eligible_type_ids});slot.status='prototype';created.push(collector_id);
}
assert.equal(m.environment_card_register.length,28);assert.equal(existing.size,28);
for(const a of types.keys())for(const b of types.keys())if(a!==b)assert.ok(existing.has(key([a,b])));
if(process.argv.includes('--check'))assert.equal(created.length,0,'Run expansion first');else if(created.length){m.version='1.6-alpha-environment-complete';m.migration_notes.push('All 21 unordered Duo Environment combinations; ENV-001–012 unchanged; ENV-013–028 provisional names, effects and artwork briefs.');write('master.json',m);write('cards.json',cards);write('slots.json',slots);}
console.log(`${created.length} new Duo cards; 7 single + 21 Duo Environment cards.`);
