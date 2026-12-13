// Combined opt-in artwork/effect playtest; no changes to frozen vendor files.
import {effectCatalog,extendEngineSource,effectIds} from '../engine/registered-effects.mjs';
import {artworkMetadata,buildArtworkPreview} from './artwork.mjs';
import {approvedPlaytestOverlay,buildApprovedPreview} from './approved-playtest.mjs';
const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Frozen UI anchor changed: '+a.slice(0,75));return s.replace(a,()=>b);};
export function integratedDecks(GW){
 const first=GW.starter.slice(0,15);if(GW.db.S209?.collectorId!=='143')throw Error('Missing approved Cootie Pie identity');
 first[14]='S209';
 const support=['E08','E09','E10','E11','E12','E13','E14','E15','P09','P10','P11','P12','P13'];
 const decks=[[...first,'N03','N10',...support],[...GW.starterTwo.slice(0,15),'N14','N15',...support]];
 decks.forEach(d=>GW.validate(d));return decks;
}
export function integratedPreview({html,engine,cards,roster,manifest,approval}){
 const overlay=approvedPlaytestOverlay(approval,artworkMetadata(manifest,cards,roster),cards);
 const runtime=effectCatalog(cards);
 const start=html.indexOf('globalThis.GW_CATALOG='),end=html.indexOf(';\nglobalThis.GW_MASTER=',start);
 if(start<0||end<0)throw Error('Frozen catalog anchor changed');
 html=html.slice(0,start)+'globalThis.GW_CATALOG='+JSON.stringify(runtime).replace(/</g,'\\u003c')+'\n'+html.slice(end);
 html=buildApprovedPreview(buildArtworkPreview(html,overlay.data),overlay);
 html=replace(html,engine.trim(),extendEngineSource(engine.trim()));
 const anchor='<script>\nlet s,show=false,selected=-1;';
 html=replace(html,anchor,'<script>const GW_INTEGRATED_DECKS=('+integratedDecks.toString()+')(GW);</script>'+anchor);
 html=replace(html,'<option value="founding">Founding decks</option>','<option value="integrated">Artwork + registered effects playtest</option><option value="founding">Founding decks</option>');
 html=replace(html,"const decks=mode==='approved'?","const decks=mode==='integrated'?GW_INTEGRATED_DECKS:mode==='approved'?");
 html=replace(html,"$(c.effect==='revive'?'reviveTarget':'target').value","$(c.effect==='revive'?'reviveTarget':c.id==='E11'?'pressureOwner':'target').value");
 html=replace(html,'<label>Target / replace slot','<label>Pressure owner <select id="pressureOwner"><option value="0">Player 1</option><option value="1">Player 2</option></select></label><label>Target / replace slot');
 return {html,added:overlay.added.length,registeredEffects:effectIds.length};
}
