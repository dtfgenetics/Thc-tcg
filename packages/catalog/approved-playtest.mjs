// Owner-approved local playtest overlay. Never modifies the frozen Genesis source or release catalog.
// #7: a collector number is not a gameplay ID; S143 is already Jack Frost.
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const types=new Set(['tropical','berry','sweet','gas','frost','earth','forest']);
const own=(o,k)=>Object.hasOwn(o,k);
function replaceOnce(s,anchor,replacement){if(s.split(anchor).length!==2)throw Error('Approved playtest UI anchor changed');return s.replace(anchor,()=>replacement);}
const safeJSON=value=>JSON.stringify(value).replace(/</g,'\\u003c');
/** Join explicitly accepted proof records to the existing effect engine. Fail closed on a mismatched edition. */
export function approvedPlaytestOverlay(approval,data,baseCards){
 if(approval.version!==1||!Array.isArray(approval.cards)||!Array.isArray(approval.held)||!Array.isArray(baseCards))throw Error('Invalid approval register');
 const ids=new Set(baseCards.map(c=>c.id)),numbers=new Set(baseCards.filter(c=>c.type==='Strain'&&c.collectorId).map(c=>c.collectorId));
 const held=new Set(approval.held.map(c=>c.collectorId));
 const lookup={...data.lookup},metadata={...data.metadata},added=[];
 for(const a of approval.cards){
  if(typeof a.gameplayId!=='string'||!/^S[0-9]+$/.test(a.gameplayId)||typeof a.collectorId!=='string'||!/^[0-9]{3}$/.test(a.collectorId)||ids.has(a.gameplayId)||numbers.has(a.collectorId)||held.has(a.collectorId)||own(lookup,a.gameplayId))throw Error('Duplicate or held card identity');
  const p=data.expansions.find(x=>x.collectorId===a.collectorId);
  if(!p||p.status!=='owner_accepted_artwork_proof_not_runtime_approved'||a.approval!=='owner_accepted_artwork_proof'||a.releaseStatus!=='prototype'||typeof a.evidence!=='string'||!a.evidence.trim())throw Error('Missing owner approval');
  for(const k of ['name','generation','character','breeder','lineage','types','atk','def','ability','text'])if(!eq(a[k],p[k]))throw Error('Approval/proof mismatch: '+k);
  if(!Number.isSafeInteger(a.atk)||!Number.isSafeInteger(a.def)||a.atk<0||a.def<0||!Array.isArray(a.types)||a.types.length<1||a.types.length>2||new Set(a.types).size!==a.types.length||a.types.some(t=>!types.has(t)))throw Error('Invalid approved card values');
  if(p.path!=='assets/artwork/'+a.collectorId+'.webp')throw Error('Invalid approved artwork path');
  // Reuse a known compatible effect; do not create a second combat engine or permit unimplemented effects.
  if(a.effect!=='illusion'||a.text!=='Guard — Reduce the attacker’s ATK by 400 for this battle.'||!baseCards.some(c=>c.type==='Strain'&&c.status==='prototype'&&c.effect===a.effect&&c.text===a.text))throw Error('Unqualified approved effect');
  const c={id:a.gameplayId,collectorId:a.collectorId,type:'Strain',name:a.name,generation:a.generation??'',character:a.character,atk:a.atk,def:a.def,abilityName:a.ability,text:a.text,effect:a.effect,environmentTypes:[...a.types],lineage:a.lineage,families:[],affinities:[],familyStatus:'unverified',terpeneEvidence:null,status:'prototype',revision:1,rarity:null,artwork:p.path};
  ids.add(c.id);numbers.add(c.collectorId);added.push(c);lookup[c.id]={collectorId:c.collectorId,path:p.path};metadata[c.id]={collectorId:c.collectorId,breeder:a.breeder,lineage:a.lineage};
 }
 const promoted=new Set(added.map(c=>c.collectorId));
 return {added,data:{...data,lookup,metadata,expansions:data.expansions.filter(x=>!promoted.has(x.collectorId))}};
}
/** Produce a legal local 30-card starter variant containing every approved addition. */
export function approvedStarter(engine,added){
 if(!Array.isArray(added)||added.length<1||added.length>15)throw Error('Invalid approved starter additions');
 const deck=[...engine.starter];
 for(const [i,c] of added.entries()){
  if(engine.db[c.id]?.collectorId!==c.collectorId||engine.db[c.id].type!=='Strain'||deck.includes(c.id))throw Error('Invalid approved starter identity');
  const index=deck.findIndex((id,j)=>j>=15-added.length+i&&engine.db[id]?.type==='Strain'&&!added.some(a=>a.id===id));
  if(index<0)throw Error('Missing replacement strain');deck[index]=c.id;
 }
 engine.validate(deck);return deck;
}
/** Insert only validated additions before the existing engine initialization in the derived local HTML. */
export function buildApprovedPreview(html,overlay){
 if(!overlay.added.length)return html;
 const anchor=";\n(function(root){\n'use strict';\nconst rules=";
 html=replaceOnce(html,anchor,";\nglobalThis.GW_CATALOG.push(..."+safeJSON(overlay.added)+");\n(function(root){\n'use strict';\nconst rules=");
 const marker='<option value="founding">Founding decks</option>';
 html=replaceOnce(html,marker,marker+'<option value="approved">Approved artwork playtest</option>');
 const init='<script>\nlet s,show=false,selected=-1;';
 const deckScript='<script>const GW_APPROVED_DECK=('+approvedStarter.toString()+')(GW,'+safeJSON(overlay.added)+');</script>';
 html=replaceOnce(html,init,deckScript+init);
 const decks="const decks=mode==='types'?";
 html=replaceOnce(html,decks,"const decks=mode==='approved'?[GW_APPROVED_DECK,GW.starterTwo]:mode==='types'?");
 return html;
}
