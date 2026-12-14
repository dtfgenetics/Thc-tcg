// Web-only starter selection for the opt-in local prototype. No ownership or authority claims.
export function createStarterSelection(engine,deckData,validate){
 if(deckData?.status!=="local_playtest_only"||!Array.isArray(deckData.decks))throw Error("Expected local starter deck registry");
 validate(engine,deckData.decks);
 const copies=deckData.decks.map(d=>({...d,cardIds:[...d.cardIds]}));
 const lookup=new Map(copies.map(d=>[d.id,d]));
 const get=id=>{const d=lookup.get(id);if(!d)throw Error("Unknown starter deck");return d;};
 const ids=[copies[0].id,copies[1].id];
 const seatCheck=n=>{if(n!==0&&n!==1)throw Error("Choose player 1 or 2");};
 function select(seat,id){seatCheck(seat);get(id);ids[seat]=id;return describe(seat);}
 function describe(seat){seatCheck(seat);const d=get(ids[seat]),counts=new Map();for(const id of d.cardIds)counts.set(id,(counts.get(id)??0)+1);
 return {id:d.id,name:d.name,type:d.type,playstyle:d.playstyle,total:d.cardIds.length,cards:[...counts].map(([id,quantity])=>{const c=engine.db[id];return {id,quantity,name:c.name,generation:c.generation??"",category:c.type,atk:c.atk??null,def:c.def??null,effect:c.text??""};})};}
 function matchDecks(){const pair=ids.map(id=>[...get(id).cardIds]);for(const deck of pair)engine.validate(deck);return pair;}
 return {options:()=>copies.map(({id,name,type,playstyle})=>({id,name,type,playstyle})),select,describe,matchDecks};
}

export function mountStarterSelection(engine,deckData,validator,modelFactory,doc,startMatch){
 const model=modelFactory(engine,deckData,validator);
 const by=id=>{const e=doc.getElementById(id);if(!e)throw Error("Missing starter UI: "+id);return e;};
 const message=by("gwStarterMessage"),mode=by("matchMode");
 function render(seat){const d=model.describe(seat),n=seat+1;
 by("gwStarterName"+n).textContent=d.name;
 by("gwStarterStyle"+n).textContent=d.playstyle+" · "+d.total+" cards";
 const image=by("gwStarterEmblem"+n);image.src="assets/environment/"+d.type+".png";image.alt=d.type+" environment";
 const list=by("gwStarterList"+n);list.replaceChildren(...d.cards.map(c=>{const el=doc.createElement("li");el.textContent=c.quantity+" × "+c.name+(c.generation?" · "+c.generation:"")+" — "+c.category+(c.category==="Strain"?" · "+c.atk+" ATK / "+c.def+" DEF":"");el.title=c.effect;return el;}));}
 for(let seat=0;seat<2;seat++){const n=seat+1,select=by("gwStarterSelect"+n);select.replaceChildren(...model.options().map(d=>{const e=doc.createElement("option");e.value=d.id;e.textContent=d.name+" — "+d.type;return e;}));select.value=model.describe(seat).id;select.addEventListener("change",()=>{try{model.select(seat,select.value);render(seat);message.textContent="";}catch(e){select.value=model.describe(seat).id;message.textContent=e.message;}});render(seat);}
 by("gwStarterBegin").addEventListener("click",()=>{const previous=mode.value;try{model.matchDecks();mode.value="starter-decks";message.textContent="";startMatch();}catch(e){mode.value=previous;message.textContent=e.message;}});
 return {matchDecks:()=>model.matchDecks(),describe:seat=>model.describe(seat)};
}

export function buildStarterSelectionPreview(html,deckData,validator){
 const replace=(a,b)=>{if(html.split(a).length!==2)throw Error("Starter UI anchor changed: "+a.slice(0,80));html=html.replace(a,()=>b);};
 const safe=JSON.stringify(deckData).replace(/</g,"\\u003c");
 const seatPanel=n=>`<section class="gw-starter-seat"><label for="gwStarterSelect${n}">Player ${n} starter deck</label><select id="gwStarterSelect${n}"></select><div class="gw-starter-heading"><img id="gwStarterEmblem${n}" width="72" height="72" alt=""><div><h3 id="gwStarterName${n}"></h3><p id="gwStarterStyle${n}"></p></div></div><details><summary>View all 30 cards</summary><ul id="gwStarterList${n}"></ul></details></section>`;
 const panel=`<details class="panel gw-starter-panel" open><summary>Choose Genesis starter decks</summary><p>Seven fixed prototype decks for local two-player testing. Select either deck for either player. This does not grant ownership, unlock competitive cards or create an online match.</p><div class="gw-starter-grid">${seatPanel(1)}${seatPanel(2)}</div><button id="gwStarterBegin" type="button">Start selected match</button><p id="gwStarterMessage" role="status" aria-live="polite"></p></details>`;
 replace('<details class="panel gw-deck-editor"',panel+'<details class="panel gw-deck-editor"');
 replace('<option value="custom-decks">Custom playtest decks</option>','<option value="starter-decks">Genesis starter decks</option><option value="custom-decks">Custom playtest decks</option>');
 const css='.gw-starter-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.gw-starter-seat{border:1px solid #8f7850;border-radius:10px;padding:12px;min-width:0}.gw-starter-seat label{display:block;font-weight:600}.gw-starter-seat select{width:100%;max-width:100%;margin:8px 0;box-sizing:border-box}.gw-starter-heading{display:flex;align-items:center;gap:12px}.gw-starter-heading img{object-fit:contain;flex:0 0 72px}.gw-starter-heading h3{margin:0;color:#eac77b}.gw-starter-heading p{margin:5px 0}.gw-starter-seat ul{padding-left:20px;max-height:240px;overflow:auto;overflow-wrap:anywhere}.gw-starter-seat li{padding:4px 0}.gw-starter-panel summary{cursor:pointer}.gw-starter-panel button{min-height:44px}.gw-starter-panel select:focus-visible,.gw-starter-panel summary:focus-visible{outline:3px solid gold;outline-offset:2px}@media(max-width:650px){.gw-starter-grid{grid-template-columns:1fr}}';
 replace('</style>',css+'</style>');
 const init='<script>\nlet s,show=false,selected=-1;';
 replace(init,'<script>const GW_STARTER_SELECTION=('+mountStarterSelection.toString()+')(GW,'+safe+','+validator.toString()+','+createStarterSelection.toString()+',document,()=>newGame());</script>'+init);
 replace("const decks=mode==='custom-decks'?","const decks=mode==='starter-decks'?GW_STARTER_SELECTION.matchDecks():mode==='custom-decks'?");
 return html;
}
