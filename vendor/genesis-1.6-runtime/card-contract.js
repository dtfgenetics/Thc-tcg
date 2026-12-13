/* Shared renderer contract: one catalog, no generated substitute emblems. */
(function(root){'use strict';
const master=typeof module!=='undefined'?require('./master.json'):root.GW_MASTER;
const types=new Map(master.environment_types.map(t=>[t.id,t]));
const envs=new Map(master.environment_card_register.map(c=>[c.engine_id,c]));
const strains=new Map(master.strains.filter(c=>c.engine_id).map(c=>[c.engine_id,c]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function resolveTypes(ids){if(!Array.isArray(ids)||ids.length<1||ids.length>2||new Set(ids).size!==ids.length||ids.some(t=>!types.has(t)))throw Error('Expected 1–2 distinct approved Environment types');return ids.map(t=>types.get(t));}
function emblemHTML(ids,placement){return `<span class="gw-emblems gw-${esc(placement)}">${resolveTypes(ids).map(t=>`<img src="${esc(t.emblem_asset)}" alt="${esc(t.name)}" title="${esc(t.name)}" draggable="false">`).join('')}</span>`;}
function cardInfo(c){const e=envs.get(c.id),s=strains.get(c.id);return {ids:e?.eligible_type_ids??c.environmentTypes??[],collector:e?.collector_id??s?.collector_id??c.id,kind:c.type,breeder:s?.breeder??null};}
function displayEmblems(c,placement='inline'){const info=cardInfo(c);return info.ids.length?emblemHTML(info.ids,placement):'';}
function prototypeCard(c){const i=cardInfo(c);const isEnv=c.type==='Environment',isStrain=c.type==='Strain';const badge=displayEmblems(c,isEnv?'center':'corner');return `<article class="gw-card ${isEnv?'gw-environment':''}">${isStrain?badge:''}<header>THC</header><h3>${esc(c.name)}${isStrain&&c.generation?` · ${esc(c.generation)}`:''}</h3><div class="gw-category">${isEnv&&i.ids.length===2?'DUO ENVIRONMENT':isStrain&&i.ids.length===2?'CHIMERA STRAIN':esc(c.type.toUpperCase())}</div><div class="gw-art">${isEnv?badge:''}${!isEnv?'Prototype artwork pending':''}</div>${isStrain?`<div>${esc(c.lineage||'Lineage unverified')}</div><div class="gw-stats"><span>${esc(c.atk)} ATK</span><span>${esc(c.def)} DEF</span></div>`:''}<div class="gw-effect">${esc(c.text)}</div><footer>${isStrain&&i.breeder?`<b>${esc(i.breeder)}</b>`:''}<span>GENETIC WARS TCG</span><small>${esc(i.collector)} · PROTOTYPE</small></footer></article>`;}
const api={resolveTypes,cardInfo,displayEmblems,emblemHTML,prototypeCard};if(typeof module!=='undefined')module.exports=api;else root.GW_CARD=api;
})(globalThis);
