// Local hot-seat deck editor. Uses authoritative prototype rules; no ownership or multiplayer claims.
export function createDeckEditorModel(engine, initial){
 const rules=engine.rules, selectable=new Map(engine.cards.filter(c=>['prototype','released'].includes(c.status)&&(c.type!=='Environment'||/^ENV-[0-9]{3}$/.test(c.collectorId??''))).map(c=>[c.id,c]));
 const decks=[[],[]];const seat=n=>{if(n!==0&&n!==1)throw Error('Select player 1 or 2');return n;};
 function inspect(ids,complete=false){
  if(!Array.isArray(ids)||ids.length>rules.deckSize)throw Error('Maximum '+rules.deckSize+' cards');
  const counts=new Map();let strains=0,devastation=0;
  for(const id of ids){const c=selectable.get(id);if(!c)throw Error('Card unavailable in this local playtest: '+String(id));const n=(counts.get(id)||0)+1;counts.set(id,n);if(n>(c.devastation?rules.devastationCopies:rules.standardCopies))throw Error('Copy limit: '+c.name);if(c.type==='Strain')strains++;if(c.devastation)devastation++;}
  if(devastation>rules.maxDevastation)throw Error('Devastation limit: '+rules.maxDevastation);
  const valid=ids.length===rules.deckSize&&strains>=rules.minStrains;
  if(complete){if(!valid)throw Error('Deck requires '+rules.deckSize+' cards and at least '+rules.minStrains+' strains');engine.validate(ids);}
  return {count:ids.length,strains,devastation,valid};
 }
 function set(n,ids){n=seat(n);inspect(ids);decks[n]=[...ids];return get(n);}
 function get(n){return [...decks[seat(n)]];}
 function add(n,id){return set(n,[...get(n),id]);}
 function remove(n,index){const ids=get(n);if(!Number.isSafeInteger(index)||index<0||index>=ids.length)throw Error('Select a card to remove');ids.splice(index,1);return set(n,ids);}
 function matchDecks(){const result=[get(0),get(1)];for(const d of result)inspect(d,true);return result;}
 function search(query='',kind='all'){const q=String(query).trim().toLowerCase();return [...selectable.values()].filter(c=>(kind==='all'||kind===c.type)&&(!q||[c.name,c.id,c.collectorId,c.generation,...(c.environmentTypes??[])].some(x=>String(x??'').toLowerCase().includes(q)))).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));}
 if(!Array.isArray(initial)||initial.length!==2)throw Error('Two starting decks required');set(0,initial[0]);set(1,initial[1]);
 return {get,set,add,remove,matchDecks,search,stats:n=>inspect(get(n)),reset:n=>set(n,initial[seat(n)]),card:id=>selectable.get(id)};
}
export function mountDeckEditor(engine,initial,modelFactory,doc){
 const model=modelFactory(engine,initial);
 const by=id=>doc.getElementById(id),panel=by('gwDeckEditor'),seat=by('gwDeckSeat'),query=by('gwDeckQuery'),kind=by('gwDeckKind'),pool=by('gwDeckPool'),list=by('gwDeckList'),status=by('gwDeckStatus'),message=by('gwDeckMessage'),json=by('gwDeckJson'),preview=by('gwDeckPreview');
 const player=()=>Number(seat.value);
 const label=c=>`${c.collectorId??c.id} · ${c.name}${c.generation?' · '+c.generation:''}${c.type==='Strain'?' · '+c.atk+'/'+c.def:''}`;
 function option(value,text){const el=doc.createElement('option');el.value=String(value);el.textContent=text;return el;}
 function showPreview(){const c=model.card(pool.value);preview.textContent=c?`${c.type} · ${c.name} — ${c.text}`:'Select an available card.';}
 function renderPool(){const current=pool.value,entries=model.search(query.value,kind.value);pool.replaceChildren(...entries.map(c=>option(c.id,label(c))));if(entries.some(c=>c.id===current))pool.value=current;showPreview();}
 function renderDeck(){const selected=list.value;const ids=model.get(player());list.replaceChildren(...ids.map((id,i)=>option(i,label(model.card(id)))));if(selected!==''&&Number(selected)<ids.length)list.value=selected;const s=model.stats(player());status.textContent=`${s.count}/${engine.rules.deckSize} cards · ${s.strains}/${engine.rules.minStrains} minimum strains · ${s.devastation}/${engine.rules.maxDevastation} devastation · ${s.valid?'Ready':'Incomplete'}`;}
 function act(fn){try{fn();message.textContent='';renderDeck();}catch(e){message.textContent=e.message;}}
 seat.addEventListener('change',()=>{message.textContent='';renderDeck();});
 query.addEventListener('input',renderPool);kind.addEventListener('change',renderPool);pool.addEventListener('change',showPreview);
 by('gwDeckAdd').addEventListener('click',()=>act(()=>model.add(player(),pool.value)));
 by('gwDeckRemove').addEventListener('click',()=>act(()=>{if(list.value==='')throw Error('Select a card to remove');model.remove(player(),Number(list.value));}));
 by('gwDeckReset').addEventListener('click',()=>act(()=>model.reset(player())));
 by('gwDeckClear').addEventListener('click',()=>act(()=>model.set(player(),[])));
 by('gwDeckExport').addEventListener('click',()=>act(()=>{json.value=JSON.stringify(model.get(player()));}));
 by('gwDeckImport').addEventListener('click',()=>act(()=>{if(json.value.length>20000)throw Error('Deck import too large');model.set(player(),JSON.parse(json.value));}));
 by('gwDeckUse').addEventListener('click',()=>act(()=>{model.matchDecks();by('matchMode').value='custom-decks';panel.open=false;message.textContent='';by('msg').textContent='Custom decks selected. Choose New match to start.';}));
 renderPool();renderDeck();
 return {matchDecks:()=>model.matchDecks()};
}
export function buildDeckEditorPreview(html){
 const replace=(a,b)=>{if(html.split(a).length!==2)throw Error('Deck editor UI anchor changed: '+a.slice(0,80));html=html.replace(a,()=>b);};
 const panel=`<details class="panel gw-deck-editor" id="gwDeckEditor"><summary>Build custom playtest decks</summary><p>Choose cards for both players. Local testing only; deck lists are not private in this editor. Legacy Environments and held cards are excluded.</p><div class="gw-deck-controls"><label>Deck <select id="gwDeckSeat"><option value="0">Player 1</option><option value="1">Player 2</option></select></label><label>Search <input id="gwDeckQuery" type="search" placeholder="Name, ID, type"></label><label>Family <select id="gwDeckKind"><option value="all">All</option><option>Strain</option><option>Environment</option><option>Equipment</option><option>Pressure</option></select></label></div><div class="gw-deck-grid"><div><label for="gwDeckPool">Available cards</label><select id="gwDeckPool" size="7"></select><p id="gwDeckPreview"></p><button type="button" id="gwDeckAdd">Add card</button></div><div><label for="gwDeckList">Selected deck</label><select id="gwDeckList" size="7"></select><p id="gwDeckStatus" aria-live="polite"></p><button type="button" id="gwDeckRemove">Remove card</button><button type="button" id="gwDeckReset">Restore starter</button><button type="button" id="gwDeckClear">Clear deck</button></div></div><label for="gwDeckJson">Deck ID list (JSON)</label><textarea id="gwDeckJson" rows="3" placeholder="Export or paste a deck list"></textarea><button type="button" id="gwDeckExport">Export selected deck</button><button type="button" id="gwDeckImport">Import selected deck</button><button type="button" id="gwDeckUse">Use both decks for next match</button><p id="gwDeckMessage" role="status"></p></details>`;
 replace('<div id="board"></div>',panel+'<div id="board"></div>');
 replace('<option value="founding">Founding decks</option>','<option value="custom-decks">Custom playtest decks</option><option value="founding">Founding decks</option>');
 replace('</style>','.gw-deck-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.gw-deck-controls{display:flex;flex-wrap:wrap;gap:8px}.gw-deck-editor label{display:block}.gw-deck-grid select,.gw-deck-editor textarea{width:100%;box-sizing:border-box;max-width:100%;font:inherit;background:#101622;color:#f4ead6;border:1px solid #8f7850;padding:6px}.gw-deck-editor input{box-sizing:border-box;max-width:100%;font:inherit;padding:8px}.gw-deck-editor p{overflow-wrap:anywhere}@media(max-width:650px){.gw-deck-grid{grid-template-columns:1fr}}</style>');
 const init='<script>\nlet s,show=false,selected=-1;';
 replace(init,'<script>const GW_DECK_EDITOR=('+mountDeckEditor.toString()+')(GW,GW_INTEGRATED_DECKS,'+createDeckEditorModel.toString()+',document);</script>'+init);
 replace("function newGame(){const mode=$('matchMode').value;const decks=mode==='integrated'?","function newGame(){try{const mode=$('matchMode').value;const decks=mode==='custom-decks'?GW_DECK_EDITOR.matchDecks():mode==='integrated'?");
 replace("s=GW.make(decks);show=false;selected=-1;render()}function act","s=GW.make(decks);show=false;selected=-1;render();$('msg').textContent='';}catch(e){$('msg').textContent=e.message;}}function act");
 return html;
}
