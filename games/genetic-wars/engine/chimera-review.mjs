// Review-only Chimera helpers. Draft arithmetic is intentionally separate from released runtime eligibility.
export function typeSets(types){const result=[];function walk(start,chosen){if(chosen.length)result.push(chosen);if(chosen.length===4)return;for(let i=start;i<types.length;i++)walk(i+1,[...chosen,types[i]]);}walk(0,[]);return result;}

export function validateTypeSet(ids,{allowEmpty=false,max=4}={}){
 const canonical=['tropical','berry','sweet','gas','frost','earth','forest'];
 if(!Array.isArray(ids)||ids.length<(allowEmpty?0:1)||ids.length>max||new Set(ids).size!==ids.length||ids.some(t=>!canonical.includes(t)))throw Error('Invalid distinct canonical Environment types');
 return [...ids];
}

export function draftEnvironmentBonus(strain,environment,revealed=true){
 const ids=validateTypeSet(strain.environment_type_ids);
 if(strain.category!=='strain')throw Error('Invalid strain');
 if(!environment)return {atk:0,def:0};
 if(environment.stage!=='catalog_draft_not_engine_enabled'||environment.engine_id||!['triad','quad'].includes(environment.format))throw Error('Expected held Environment draft');
 const types=validateTypeSet(environment.eligible_type_ids);
 if(types.length!==(environment.format==='triad'?3:4))throw Error('Invalid draft format');
 if(Object.keys(environment.type_bonuses??{}).length!==types.length||types.some(t=>environment.type_bonuses[t]?.atk!==100||environment.type_bonuses[t]?.def!==100))throw Error('Invalid draft bonus');
 const matches=revealed?ids.filter(t=>types.includes(t)).length:0;
 return {atk:matches*100,def:matches*100};
}
