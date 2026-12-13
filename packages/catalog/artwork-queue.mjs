// Report missing review-art mappings from the current integrated catalog, not a fixed count.
import {effectCatalog,effectIds} from '../engine/registered-effects.mjs';
import {artworkMetadata} from './artwork.mjs';
import {approvedPlaytestOverlay} from './approved-playtest.mjs';
export function artworkQueue({cards,roster,manifest,approval,sharedAssets=[]}){
 const overlay=approvedPlaytestOverlay(approval,artworkMetadata(manifest,cards,roster),cards);
 const runtime=[...effectCatalog(cards),...overlay.added].filter(c=>['prototype','released'].includes(c.status));
 const canonical=runtime.filter(c=>c.type!=='Environment'||/^ENV-[0-9]{3}$/.test(c.collectorId??''));
 const has=c=>Object.hasOwn(overlay.data.lookup,c.id);
 const queue=canonical.filter(c=>!has(c)).map(c=>({gameplayId:c.id,...(c.collectorId?{collectorId:c.collectorId}:{}),name:c.name,...(c.type==='Strain'?{generation:c.generation}:{}),category:c.type,mechanic:c.text,artwork:c.type==='Environment'?'canonical_emblems_available_landscape_not_mapped':'not_mapped',priority:effectIds.includes(c.id)?1:c.type==='Environment'?3:c.type==='Strain'?4:2})).sort((a,b)=>a.priority-b.priority||a.gameplayId.localeCompare(b.gameplayId));
 const missing=kind=>queue.filter(c=>c.category===kind).length;
 return {version:1,source:'Integrated prototype: existing catalog plus registered effects and accepted Cootie Pie',scope:'Missing game artwork mappings, not proof that artwork has never been created',counts:{mappedRuntimeStrains:canonical.filter(c=>c.type==='Strain'&&has(c)).length,heldPreviewArt:overlay.data.expansions.length,missingStrainMappings:missing('Strain'),missingEquipmentMappings:missing('Equipment'),missingPressureMappings:missing('Pressure'),environmentLandscapeMappings:missing('Environment'),originalEmblems:manifest.emblems.length},sharedAssets,queue};
}
