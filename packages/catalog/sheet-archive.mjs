// Archival proof gallery only. These printed editions never become executable card definitions.
import {createHash} from 'node:crypto';
const digest=b=>createHash('sha256').update(b).digest('hex');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function validateSheetArchive(archive,cardCatalog,readAsset){
 if(archive?.version!==1||!Array.isArray(archive.sheets)||!Array.isArray(archive.editions))throw Error('Invalid sheet archive');
 const sources=new Map(),ids=new Set(),slots=new Set();
 for(const s of archive.sheets){if(!/^100002[0-9]{4}\.jpg$/.test(s.file)||s.path!=='assets/source-sheets/'+s.file||sources.has(s.file)||!Number.isSafeInteger(s.width)||!Number.isSafeInteger(s.height)||s.width<=0||s.height<=0||! /^[a-f0-9]{64}$/.test(s.sha256))throw Error('Invalid sheet source');if(readAsset&&digest(readAsset(s.path))!==s.sha256)throw Error('Sheet checksum mismatch: '+s.file);sources.set(s.file,s);}
 for(const e of archive.editions){const s=sources.get(e.sheet);if(!s||!Number.isSafeInteger(e.slot)||e.slot<1||e.slot>9||e.editionId!=='sheet-'+e.sheet.slice(6,-4)+'-'+String(e.slot).padStart(2,'0')||ids.has(e.editionId)||slots.has(e.sheet+':'+e.slot)||! /^\d{3}$/.test(e.printedId)||! /^[a-f0-9]{64}$/.test(e.cropSha256)||!['review_only','expansion_intake'].includes(e.status))throw Error('Invalid archived edition');const b=e.cropBox;if(!Array.isArray(b)||b.length!==4||!b.every(Number.isSafeInteger)||b[0]<0||b[1]<0||b[2]>s.width||b[3]>s.height||b[2]<=b[0]||b[3]<=b[1])throw Error('Invalid crop box');if(e.candidateGameplayId!==null){const c=cardCatalog.find(c=>c.id===e.candidateGameplayId&&c.type==='Strain'&&c.collectorId===e.candidateCollectorId);if(!c||c.atk!==e.runtimeAtk||c.def!==e.runtimeDef||e.status!=='review_only')throw Error('Invalid candidate mapping');}else if(e.candidateCollectorId!==null||e.status!=='expansion_intake')throw Error('Unresolved candidate');ids.add(e.editionId);slots.add(e.sheet+':'+e.slot);}
 if([...sources.values()].some(s=>archive.editions.filter(e=>e.sheet===s.file).length!==9))throw Error('Missing sheet slots');
 return {sheets:sources.size,editions:ids.size};
}
export function buildSheetGallery(html,archive,cards){
 validateSheetArchive(archive,cards);
 const content=archive.sheets.map(s=>'<details class="gw-sheet"><summary>'+esc(s.file)+' · 9 archived card editions</summary><p><a href="'+esc(s.path)+'" target="_blank" rel="noopener">Original sheet</a></p><div class="gw-gallery">'+archive.editions.filter(e=>e.sheet===s.file).sort((a,b)=>a.slot-b.slot).map(e=>{const [x,y,x1,y1]=e.cropBox;return '<article class="gw-sheet-edition"><svg role="img" aria-label="'+esc(e.name)+' historical card proof" viewBox="'+[x,y,x1-x,y1-y].join(' ')+'" xmlns="http://www.w3.org/2000/svg"><image href="'+esc(s.path)+'" width="'+s.width+'" height="'+s.height+'"/></svg><strong>'+esc(e.name)+'</strong><p>Printed '+esc(e.printedId)+' · '+esc(e.printedGeneration)+'</p><p>'+ (e.candidateGameplayId?'Candidate '+esc(e.candidateCollectorId)+' · review only':'Expansion intake · not playable')+'</p></article>';}).join('')+'</div></details>').join('');
 const anchor='<div id="board"></div>';
 if(html.split(anchor).length!==2)throw Error('Sheet gallery anchor changed');
 return html.replace(anchor,()=>'<details class="panel"><summary>Original card sheets — archival review</summary><p>Historical proofs; displayed stats and numbers are not gameplay data.</p>'+content+'</details>'+anchor).replace('</style>','.gw-sheet-edition svg{width:100%;height:auto;display:block}.gw-sheet-edition p{font-size:.8rem;margin:.3rem 0}.gw-sheet-edition{min-width:0;overflow-wrap:anywhere}.gw-sheet{margin:.5rem 0}</style>');
}
