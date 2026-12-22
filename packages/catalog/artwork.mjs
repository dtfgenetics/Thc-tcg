// Read-only presentation bridge. The frozen engine remains authoritative for mechanics.
import {createHash} from 'node:crypto';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const sha=/^[a-f0-9]{64}$/;
const types=['tropical','berry','sweet','gas','frost','earth','forest'];
const validCollector=id=>typeof id==='string'&&/^[0-9]{3}$/.test(id);
/** Validate stable identity and asset paths before building a local prototype. Throws on mismatches. */
export function validateArtwork(manifest,cards,roster,readAsset){
 if(!Array.isArray(cards)||!Array.isArray(manifest.artwork)||!Array.isArray(manifest.emblems)||!Array.isArray(manifest.expansionProofs))throw Error('Invalid artwork inputs');
 if(manifest.sourceRoster!==roster.version)throw Error('Roster version changed: reconcile artwork');
 const engine=new Map(), collectors=new Map(), seen=new Set(), preview=new Set();
 for(const c of cards){if(!c.id||engine.has(c.id))throw Error('Duplicate runtime ID');engine.set(c.id,c);if(c.type==='Strain'&&c.collectorId){if(collectors.has(c.collectorId))throw Error('Duplicate strain collector ID');collectors.set(c.collectorId,c);}}
 for(const p of manifest.expansionProofs){if(!validCollector(p.collectorId)||collectors.has(p.collectorId)||preview.has(p.collectorId)||!p.status.includes('preview')&&!p.status.includes('not_runtime_approved'))throw Error('Expansion is not isolated');if(!Array.isArray(p.types)||p.types.length<1||p.types.length>2||new Set(p.types).size!==p.types.length||p.types.some(t=>!types.includes(t)))throw Error('Invalid expansion type');preview.add(p.collectorId);}
 const checkBytes=e=>{if(!sha.test(e.sha256))throw Error('Invalid digest');if(readAsset){const b=readAsset(e.path);if(!Buffer.isBuffer(b)||!b.length||b.length>10*1024*1024||digest(b)!==e.sha256)throw Error('Asset checksum mismatch: '+e.path);}};
 for(const e of manifest.artwork){if(!validCollector(e.collectorId)||seen.has(e.collectorId)||e.path!=='assets/artwork/'+e.collectorId+'.webp'||e.status!=='review_only')throw Error('Invalid artwork identity');seen.add(e.collectorId);const c=collectors.get(e.collectorId);if(c?c.id!==e.gameplayId:e.gameplayId!==null||!preview.has(e.collectorId))throw Error('Artwork mapped to wrong gameplay identity: '+e.collectorId);checkBytes(e);}
 for(const p of preview)if(!seen.has(p))throw Error('Missing preview artwork');
 const support=manifest.supportArtwork??[];
 if(!Array.isArray(support))throw Error('Invalid support artwork array');
 const supportIds=new Set();
 for(const e of support){
  const c=engine.get(e.gameplayId);
  if(!c||!['Equipment','Pressure','Environment'].includes(c.type)||c.type!==e.category||supportIds.has(e.gameplayId)||!/^[ENP][0-9]+$/.test(e.gameplayId)||e.path!=='assets/artwork/support/'+e.gameplayId+'.webp'||e.status!=='review_only')throw Error('Invalid support artwork identity');
  if(e.collectorId!==(c.collectorId??null)||(c.type==='Environment'&&!/^ENV-[0-9]{3}$/.test(c.collectorId??'')))throw Error('Support collector identity mismatch');
  supportIds.add(e.gameplayId);checkBytes(e);
 }
 const emblems=new Set();for(const e of manifest.emblems){const t=roster.types.find(t=>t.type===e.type);if(!t||!types.includes(e.type)||emblems.has(e.type)||e.path!=='assets/environment/'+e.type+'.png'||e.sha256!==t.sha256)throw Error('Unapproved emblem');emblems.add(e.type);checkBytes(e);}
 if(emblems.size!==7)throw Error('Exactly seven original emblems required');
 return {playableArtwork:manifest.artwork.filter(e=>e.gameplayId!==null).length,previewArtwork:preview.size,emblems:emblems.size,supportArtwork:supportIds.size};
}
/** Never take combat values or rules text from an image. */
export function artworkMetadata(manifest,cards,roster){
 validateArtwork(manifest,cards,roster);
 const lookup=Object.fromEntries(manifest.artwork.filter(e=>e.gameplayId!==null).map(e=>[e.gameplayId,{collectorId:e.collectorId,path:e.path}]));
 for(const e of manifest.supportArtwork??[])lookup[e.gameplayId]={category:e.category,collectorId:e.collectorId,path:e.path};
 const entries=new Map(roster.strains.map(s=>[s.collector_id,s]));
 const metadata=Object.fromEntries(cards.filter(c=>c.type==='Strain'&&c.collectorId).map(c=>{const s=entries.get(c.collectorId);return [c.id,{collectorId:c.collectorId,breeder:s?.breeder??null,lineage:s?.pedigree??null}]}));
 return {lookup,metadata,expansions:manifest.expansionProofs.map(p=>({...p,path:manifest.artwork.find(e=>e.collectorId===p.collectorId).path}))};
}
/** Pure presentation helper; hidden fields are not rendered by this bridge. */
export function browserBridge(data,cardContract){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const image=(c,visible=true)=>{if(!visible||!c)return '';const e=data.lookup[c.id];if(!e||(e.category??'Strain')!==c.type||e.collectorId!==(c.collectorId??null))return '';return '<img class="gw-existing-art" src="'+esc(e.path)+'" alt="'+esc(c.name)+' artwork" loading="lazy" draggable="false">';};
 const original=cardContract.prototypeCard;
 const card=c=>{if(c.type!=='Strain'){const art=image(c);if(!art)return original(c);const env=c.type==='Environment';const category=env&&c.environmentTypes?.length===2?'DUO ENVIRONMENT':esc(c.type.toUpperCase());return '<article class="gw-card '+(env?'gw-environment':'')+'"><header>THC</header><h3>'+esc(c.name)+'</h3><div class="gw-category">'+category+'</div>'+(env?cardContract.displayEmblems(c,'center'):'')+'<div class="gw-art">'+art+'</div><div class="gw-effect">'+esc(c.text)+'</div><footer><span>GENETIC WARS TCG</span><small>'+esc(c.collectorId??c.id)+' · PROTOTYPE</small></footer></article>';} const m=data.metadata[c.id];const verified=m?.collectorId===c.collectorId?m:null;return '<article class="gw-card">'+cardContract.displayEmblems(c,'corner')+'<header>THC</header><h3>'+esc(c.name)+(c.generation?' · '+esc(c.generation):'')+'</h3><div class="gw-category">'+(c.environmentTypes?.length===2?'CHIMERA STRAIN':'STRAIN')+'</div><div class="gw-art">'+(image(c)||'Prototype artwork pending')+'</div><div>'+esc(verified?.lineage??'Lineage unverified')+'</div><div class="gw-stats"><span>'+esc(c.atk)+' ATK</span><span>'+esc(c.def)+' DEF</span></div><div class="gw-effect">'+(c.abilityName?'<strong>'+esc(c.abilityName)+'</strong><br>':'')+esc(c.text)+'</div><footer>'+(verified?.breeder?'<b>'+esc(verified.breeder)+'</b>':'')+'<span>GENETIC WARS TCG</span><small>'+esc(c.collectorId??c.id)+' · PROTOTYPE</small></footer></article>';};
 const expansions=()=>data.expansions.map(p=>'<article class="gw-card">'+cardContract.emblemHTML(p.types,'corner')+'<header>THC</header><h3>'+esc(p.name)+(p.generation?' · '+esc(p.generation):'')+'</h3><div class="gw-category">'+esc(p.character)+'</div><div class="gw-art"><img class="gw-existing-art" src="'+esc(p.path)+'" alt="'+esc(p.name)+' artwork"></div><div>'+esc(p.lineage??p.ancestry?.join(' · ')??'Lineage unverified')+'</div><div class="gw-stats"><span>'+esc(p.atk)+' ATK</span><span>'+esc(p.def)+' DEF</span></div><div class="gw-effect"><strong>'+esc(p.ability)+'</strong><br>'+esc(p.text)+'</div><footer><b>'+esc(p.breeder)+'</b><span>GENETIC WARS TCG</span><small>'+esc(p.collectorId)+' · HELD PREVIEW</small>'+(p.typeStatus?'<small>'+esc(p.typeStatus)+'</small>':'')+'</footer></article>').join('');
 return {image,card,expansions};
}
const replaceOnce=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Frozen UI anchor changed: '+a.slice(0,80));return s.replace(a,()=>b);};
/** Patch only a derived HTML build; never change vendor or game logic. */
export function buildArtworkPreview(html,data){
 const json=JSON.stringify(data).replace(/</g,'\\u003c');
 const init='<script>const GW_ART=('+browserBridge.toString()+')('+json+',GW_CARD);GW_CARD.prototypeCard=GW_ART.card;</script>';
 html=replaceOnce(html,'<script>\nlet s,show=false,selected=-1;',init+'<script>\nlet s,show=false,selected=-1;');
 html=replaceOnce(html,"hidden?'Concealed strain':GW_CARD.displayEmblems(GW.db[c.id])+GW.db[c.id].name","hidden?'Concealed strain':GW_ART.image(GW.db[c.id])+GW_CARD.displayEmblems(GW.db[c.id])+GW.db[c.id].name");
 html=replaceOnce(html,'<button onclick="handPlay(${i})"><b>','<button onclick="handPlay(${i})">${GW_ART.image(GW.db[id])}<b>');
 html=replaceOnce(html,"GW_CARD.displayEmblems(GW.db[s.environment.id])+GW.db[s.environment.id].name","GW_ART.image(GW.db[s.environment.id])+GW_CARD.displayEmblems(GW.db[s.environment.id])+GW.db[s.environment.id].name");
 html=replaceOnce(html,'<div id="msg" role="status"></div>','<details class="panel"><summary>Equipment and Pressure card gallery (prototype)</summary><div class="gw-gallery" id="supportGallery"></div></details><details class="panel"><summary>Alwaysweet expansion · held previews (not in decks)</summary><div class="gw-gallery" id="expansionArtwork"></div></details><div id="msg" role="status"></div>');
 html=replaceOnce(html,'newGame();</script></html>',"document.getElementById('supportGallery').innerHTML=GW.cards.filter(c=>c.type==='Equipment'||c.type==='Pressure').map(GW_CARD.prototypeCard).join('');document.getElementById('expansionArtwork').innerHTML=GW_ART.expansions();newGame();</script></html>");
 html=replaceOnce(html,'</style>','.gw-existing-art{display:block;width:100%;height:auto;max-height:100%;object-fit:contain;border-radius:4px}.gw-card .gw-art{overflow:hidden}.gw-card .gw-art img{height:100%;width:100%;object-fit:cover}.unit .gw-existing-art,.hand .gw-existing-art{max-width:180px;margin:0 auto 6px}.gw-effect strong{color:#f8d77e}/* Strain cards only: keep exact PNGs, stack primary in front, reserve header space. */.gw-card .gw-corner{gap:0;isolation:isolate;z-index:1}.gw-card .gw-corner img{position:relative;flex:none}.gw-card .gw-corner img:first-child{z-index:2}.gw-card .gw-corner img+img{margin-left:-5px;z-index:1}.gw-card .gw-corner+header{padding-left:33px}.gw-card .gw-corner:has(img+img)+header{padding-left:55px}@media print{.gw-card .gw-corner img+img{margin-left:-.07in}.gw-card .gw-corner+header{padding-left:.48in}.gw-card .gw-corner:has(img+img)+header{padding-left:.86in}}</style>');
 return html;
}
