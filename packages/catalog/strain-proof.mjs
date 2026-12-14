// Catalog review rendering only; original image bytes are referenced, never redrawn.
export function emblemMarkup(types,placement="corner"){
 const approved=["tropical","berry","sweet","gas","frost","earth","forest"];
 if(!["corner","center"].includes(placement)||!Array.isArray(types)||types.length<1||types.length>4||new Set(types).size!==types.length||types.some(t=>!approved.includes(t)))throw Error("Expected one to four distinct canonical types and valid placement");
 return `<span class="gw-proof-emblems gw-proof-${placement} gw-proof-count-${types.length}">${types.map(t=>`<img src="../vendor/genesis-1.6/assets/environment/${t}.png" alt="${t[0].toUpperCase()+t.slice(1)}" title="${t[0].toUpperCase()+t.slice(1)}">`).join("")}</span>`;
}
export function attribution(row,source){
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o??{},k);
 const correction=row.attributionReview;
 const credit=own(correction,"credit")?correction.credit:row.evidence?.status==="owner_documented"?row.priorBreederCredit:null;
 const lineage=own(correction,"parents")?correction.parents:row.evidence?.status==="owner_documented"?row.priorLineage:null;
 return {credit:credit??null,lineage:lineage??null,supplier:correction?.source??null,candidateCredit:source?.catalogAssociation??row.priorBreederCredit??null,candidateLineage:source?.candidateLineage??correction?.recordedAncestry??null,hold:correction?.hold??(credit&&lineage?null:"Identity or provenance requires review"),evidenceStatus:row.evidence?.status??"unverified"};
}
export function renderProof(c){
 const esc=x=>String(x??"").replace(/[&<>"']/g,s=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[s]));
 return `<article class="gw-proof"><header>${emblemMarkup(c.types)}<div><small>${esc(c.collectorId)} · ${c.types.length>1?"CHIMERA":"STRAIN"} · REVIEW</small><h2>${esc(c.name)}</h2><p>${esc(c.generation||"Generation unverified")}</p></div></header><section><b>Breeder / edition credit</b><p>${esc(c.attribution.credit||"Unverified")}</p><b>Lineage</b><p>${esc(c.attribution.lineage||"Unverified")}</p>${c.attribution.supplier?`<p>Source: ${esc(c.attribution.supplier)}</p>`:""}${c.attribution.hold?`<p class="hold">${esc(c.attribution.hold)}</p>`:""}<details><summary>Evidence / candidate information</summary><p>${esc(c.attribution.evidenceStatus)}</p><p>${esc(c.attribution.candidateCredit||"No candidate credit")}</p><p>${esc(c.attribution.candidateLineage||"No candidate ancestry")}</p></details></section><footer>GENETIC WARS · NOT A FINAL CARD</footer></article>`;
}
