const $=id=>document.getElementById(id);
// This loopback-only capability survives reload in the current tab, but no card
// or match state is cached. The server remains the source of truth.
const tokenKey='genetic-wars-practice-launch';
const launchToken=location.hash.slice(1);
const isToken=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
let token=isToken(launchToken)?launchToken:null;
try{
 if(launchToken){if(token)sessionStorage.setItem(tokenKey,token);else sessionStorage.removeItem(tokenKey);}
 else{const saved=sessionStorage.getItem(tokenKey);if(isToken(saved))token=saved;}
}catch{/* Restricted browsers can still play from the launch link. */}
if(launchToken)history.replaceState(null,'',location.pathname);
let meta=null,s=null,busy=false,selection=null,filterKind='all',selectionVersion=null,notes=[];
function actionGroups(actions,selection=null,kind="all"){
 const contextual=selection?actions.filter(a=>a.cardId===selection||a.unitId===selection||a.targetId===selection||a.replaceId===selection):actions;
 return {actions:contextual.filter(a=>kind==="all"||a.kind===kind),kinds:[...new Set(contextual.map(a=>a.kind))],total:contextual.length};
}
function battleSummary(before,after){
 if(!before||!after||before.matchId!==after.matchId||after.version<=before.version)return [];
 const notes=[];
 for(const i of [after.seat,1-after.seat]){
  const a=before.players[i],b=after.players[i],name=i===after.seat?"You":"Opponent",d=b.lp-a.lp;
  if(d)notes.push(name+(d>0?" gained ":" lost ")+Math.abs(d)+" LP");
  const old=new Map(a.field.map(u=>[u.handle,u])),next=new Map(b.field.map(u=>[u.handle,u]));
  const arrived=b.field.filter(u=>!old.has(u.handle)).length,left=a.field.filter(u=>!next.has(u.handle)).length;
  if(arrived)notes.push(name+": "+arrived+" strain"+(arrived===1?"":"s")+" entered the field");
  if(left)notes.push(name+": "+left+" strain"+(left===1?"":"s")+" left the field");
  for(const u of b.field){const prior=old.get(u.handle);if(prior&&prior.ascension!==u.ascension&&u.ascension>0)notes.push(name+": Ascension rolled "+u.ascension);}
  // New revealed ascended units are also visible in the authoritative view.
  for(const u of b.field)if(!old.has(u.handle)&&u.ascension>0)notes.push(name+": Ascension rolled "+u.ascension);
 }
 if(before.environment?.cardId!==after.environment?.cardId)notes.push(after.environment?"Active Environment changed":"Active Environment cleared");
 if(after.result)notes.push(after.result);
 return notes;
}
const card=id=>meta?.cards[id],label=id=>card(id)?.name??'Concealed card';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const say=t=>$('message').textContent=t;
async function api(path,body){const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store'});const x=await r.json();if(!r.ok)throw Error(x.error??'Request failed');return x;}
function eventText(e,v){
 const who=e.seat===v.seat?'You':'Opponent',name=e.cardId?label(e.cardId):'Concealed strain';
 switch(e.kind){
  case 'lp':return who+(e.delta>0?' gained ':' lost ')+Math.abs(e.delta)+' LP';
  case 'enter':return who+' deployed or revived '+name+' · '+e.position;
  case 'leave':return who+' lost a field unit: '+name;
  case 'position':return who+' changed '+name+' to '+e.position;
  case 'ascension':return who+' · '+name+' ascended with die '+e.die;
  case 'stats':return name+' now '+e.atk+' ATK / '+e.def+' DEF';
  case 'equipment':return name+' · Equipment: '+(e.equipment.map(label).join(', ')||'None');
  case 'pressure':return who+' · Pressure: '+(e.cardId?label(e.cardId):'Cleared');
  case 'environment':return 'Environment: '+(e.cardId?label(e.cardId):'Cleared');
  case 'reaction_open':return 'Response window opened · '+e.window;
  case 'reaction_close':return 'Response window closed · '+e.window;
  case 'stack':return e.count+' pending responses';
  case 'phase':return 'Turn '+(e.turn+1)+' · '+e.phase;
  case 'result':return e.result;
  default:return null;
 }
}
let shownDie=null,viewedMatch=null,latestDie=null;
function renderChronicle(v){
 if(viewedMatch!==v.matchId){viewedMatch=v.matchId;shownDie=null;latestDie=null;}
 const events=Array.isArray(s.events)?s.events:[];
 $('battleChronicle').replaceChildren(...events.slice(-30).reverse().map(e=>{const text=eventText(e,v);return text?el('li','Move '+e.version+' · '+text):null;}).filter(Boolean));
 const roll=[...events].reverse().find(e=>e.kind==='ascension'&&Number.isInteger(e.die)&&e.die>=1&&e.die<=6);
 if(roll)latestDie=roll;
 const panel=$('ascensionMoment');panel.hidden=!latestDie;
 if(latestDie){const e=latestDie, key=v.matchId+':'+e.version+':'+e.handle;const face=$('dieFace');face.textContent=['⚀','⚁','⚂','⚃','⚄','⚅'][e.die-1];face.setAttribute('aria-label','Die '+e.die);$('dieTitle').textContent=(e.seat===v.seat?'Your':'Opponent')+' Ascension · '+label(e.cardId);$('dieDetail').textContent='Server result: '+e.die+' · +'+e.die*1000+' base Ascension ATK and DEF';if(shownDie!==key){shownDie=key;face.setAttribute('data-roll',String(e.version));}}
}
function reviewImage(id){const c=card(id);if(!c?.artwork||!/^\/card-art\/[SENP][0-9]+\.webp$/.test(c.artwork))return null;const img=el('img',undefined,'review-art');img.src=c.artwork;img.alt=c.name+' review artwork';img.loading='lazy';return img;}
function inspect(id){const c=card(id),p=$('inspect');p.replaceChildren();if(!c){p.textContent='Concealed card — identity unavailable.';return;}const art=reviewImage(id);if(art)p.append(art,el('p','Review artwork · gameplay values below are authoritative.','review-label'));p.append(el('strong',c.name+(c.generation?' · '+c.generation:'')),el('p',c.category+(c.types.length?' · '+c.types.join(' / '):'')),el('p',c.atk===null?'':c.atk+' ATK / '+c.def+' DEF'),el('p',c.effect));}
function emblem(t){const i=el('img');i.src='/emblems/'+t+'.png';i.alt=t+' environment';return i;}
let cardButtons=new Map(),attackChoice=null,exchange=null;
// An attack is staged only from an exact server-listed action, then confirmed.
function availableAttacks(){return s&&!s.view.result&&!s.view.pending?s.actions.filter(a=>a.kind==='attack'&&a.unitId===selection):[];}
function stageAttack(action){if(busy||!availableAttacks().includes(action))return;attackChoice=action;render();}
function selectCard(x){inspect(x.cardId);if(busy)return;const focused=cardButtons.get(x.handle)===document.activeElement;const target=availableAttacks().find(a=>a.targetId===x.handle);if(target){stageAttack(target);}else{selection=selection===x.handle?null:x.handle;attackChoice=null;filterKind='all';render();}if(focused)cardButtons.get(x.handle)?.focus();}
function unit(u){const b=el('button',undefined,'unit'+(!u.cardId?' concealed':''));b.type='button';b.setAttribute('aria-pressed',String(selection===u.handle));if(u.ascension>0&&u.cardId)b.setAttribute('data-god','true');const targeting=availableAttacks();if(targeting.some(a=>a.targetId===u.handle))b.setAttribute('data-legal-target','true');if(attackChoice?.targetId===u.handle)b.setAttribute('data-chosen-target','true');if(s.view.pending?.attacker===u.handle)b.setAttribute('data-pending-attack','true');if(s.view.pending?.target===u.handle)b.setAttribute('data-pending-target','true');const art=reviewImage(u.cardId);if(art){b.className+=' has-art';b.append(art,el('small','Review artwork','review-label'));}const icons=el('span',undefined,'emblems');for(const t of card(u.cardId)?.types??[])icons.append(emblem(t));b.append(icons,el('strong',label(u.cardId)),el('span',u.position));if(u.atk!==undefined){const stats=el('span',undefined,'stats');stats.append(el('span',u.atk+' ATK','atk'),el('span',u.def+' DEF','def'));b.append(stats);}if(u.ascension)b.append(el('span','GOD · die '+u.ascension,'god'));if(u.equipment?.length)b.append(el('small','Equipment: '+u.equipment.map(label).join(', ')));if(u.cardId){const status=el('span',undefined,'status-row');if(u.attacked)status.append(el('span','Attacked','status-pill'));if(u.changed)status.append(el('span','Position changed','status-pill'));b.append(status);}cardButtons.set(u.handle,b);b.addEventListener('click',()=>selectCard(u));return b;}
function renderAttackPlanner(v){
 const options=availableAttacks(),panel=$('attackPlanner'),confirmButton=$('confirmAttack');
 panel.hidden=options.length===0;
 if(!options.includes(attackChoice))attackChoice=null;
 confirmButton.disabled=busy||!attackChoice;
 if(panel.hidden){$('attackTargets').replaceChildren();$('attackComparison').replaceChildren();return;}
 const own=v.players[v.seat],enemy=v.players[1-v.seat],attacker=own.field.find(u=>u.handle===selection);
 $('attackSource').textContent='Attacker: '+label(attacker?.cardId);
 $('attackTargetHint').textContent=attackChoice?'Target selected. Confirm to submit the attack.':'Select a highlighted opposing strain or choose a legal target below.';
 $('attackTargets').replaceChildren(...options.map(a=>{const t=enemy.field.find(u=>u.handle===a.targetId);const b=el('button',a.targetId?(t?.cardId?label(t.cardId):'Concealed strain'):'Direct attack');b.type='button';b.disabled=busy;b.setAttribute('aria-pressed',String(a===attackChoice));b.addEventListener('click',()=>{const focused=document.activeElement===b;stageAttack(a);if(focused){const i=options.indexOf(a);$('attackTargets').children[i]?.focus();}});return b;}));
 const target=enemy.field.find(u=>u.handle===attackChoice?.targetId);
 const comparison=[];
 if(attacker?.cardId&&Number.isFinite(attacker.atk))comparison.push(el('span','Attacker · '+attacker.atk+' ATK','atk'));
 if(attackChoice){if(!attackChoice.targetId)comparison.push(el('span','Direct attack · opposing LP'));else if(!target?.cardId)comparison.push(el('span','Concealed target · stats unavailable'));else if(target.position==='attack'&&Number.isFinite(target.atk))comparison.push(el('span','Target · '+target.atk+' ATK','atk'));else if(Number.isFinite(target.def))comparison.push(el('span','Target · '+target.def+' DEF','def'));}
 $('attackComparison').replaceChildren(...comparison);
}
function renderExchange(v){
 for(const [prefix,seat] of [['own',v.seat],['enemy',1-v.seat]]){
  const node=$ (prefix+'Delta');
  const d=exchange?.matchId===v.matchId&&exchange.version===v.version?exchange.deltas[seat]:0;
  node.hidden=!d;
  if(d){const key=v.matchId+':'+v.version+':'+seat;if(node.exchangeKey!==key){node.exchangeKey=key;node.textContent=(d>0?'+':'−')+Math.abs(d)+' LP · last exchange';node.setAttribute('data-change',d>0?'gain':'loss');}}
  else node.textContent='';
 }
}
function player(prefix,p){$(prefix+'Info').textContent=p.lp+' LP · '+p.handCount+' hand · '+p.deckCount+' deck · '+p.discard.length+' discarded · '+p.setCount+' set · '+p.banished.length+' banished'+(p.pressure?' · '+label(p.pressure):'');const us=p.field.map(unit);while(us.length<3)us.push(el('div','Empty slot','empty'));$(prefix+'Field').replaceChildren(...us);}
function cards(id,xs){$(id).replaceChildren(...xs.map(x=>{const b=el('button',undefined);b.type='button';const art=reviewImage(x.cardId);if(art){b.className='has-art';b.append(art,el('small','Review artwork','review-label'));}b.append(el('span',label(x.cardId)));b.setAttribute('aria-pressed',String(selection===x.handle));cardButtons.set(x.handle,b);b.addEventListener('click',()=>selectCard(x));return b;}));}
function playerStatus(prefix,p){const status=[];status.push(el('span',p.eligible?(p.ascensionUsed?'Ascension spent':'Ascension available'):'Ascension disabled','status-pill'));if(p.pressure)status.push(el('span','Pressure: '+label(p.pressure),'status-pill'));$(prefix+'Status').replaceChildren(...status);}
function showReaction(v){const q=v.pending,panel=$('reactionPanel');panel.hidden=!q||!!v.result;if(panel.hidden){$('reactionStack').replaceChildren();$('passPriority').disabled=true;return;}const name=h=>{const u=v.players.flatMap(p=>p.field).find(x=>x.handle===h);return u?label(u.cardId):'No field target';};$('reactionPriority').textContent=q.priority===v.seat?'Your priority':'Opponent priority';$('reactionContext').textContent=q.kind==='attack'?'Attack: '+name(q.attacker)+' → '+(q.target?name(q.target):'Direct / unavailable target'):'Deployment response window';$('reactionStack').replaceChildren(...[...(q.stack??[])].reverse().map((r,i)=>el('li',(i===0?'Next to resolve · ':'')+(r.owner===v.seat?'You':'Opponent')+' · '+label(r.cardId))));$('passPriority').disabled=busy||!s.actions.some(a=>a.kind==='pass');}
function actionLabel(a,v){const p=v.players[v.seat],o=v.players[1-v.seat],all=[...p.hand,...p.set,...p.discard,...p.field,...o.field];const name=h=>{const x=all.find(x=>x.handle===h);return x?label(x.cardId):p.pressureHandle===h?label(p.pressure):o.pressureHandle===h?label(o.pressure):'selected target';};const words={draw:'Draw card',advance:v.phase==='battle'?'End turn':'Next phase',pass:'Pass priority',deploy:'Deploy',equip:'Activate Magic / Equipment',environment:'Activate Environment',setPressure:'Set Pressure',pressure:'Activate Trap / Pressure',position:'Change position',attack:'Attack',concede:'Concede'};return [words[a.kind]??a.kind,a.cardId&&name(a.cardId),a.unitId&&name(a.unitId),a.targetId&&'target '+name(a.targetId),a.replaceId&&'replace '+name(a.replaceId),a.position,a.ascend&&'Ascension'].filter(Boolean).join(' · ');}

const trainingObjectives=[['draw','Draw a card'],['deploy','Deploy a strain'],['equip','Activate Magic / Equipment'],['environment','Activate an Environment'],['position','Change position'],['setPressure','Set a Pressure card'],['pressure','Activate a Pressure response'],['pass','Pass response priority'],['attack','Declare an attack'],['finish','Complete a duel without concession']];
function trainingSuggestion(v,actions,completed){
 if(v.result)return {action:null,tip:'Duel finished. Review your objectives and start another duel to practice more.'};
 const options=actions.filter(a=>a.kind!=='concede'),first=k=>options.find(a=>a.kind===k),newAction=k=>!completed.includes(k)&&first(k);
 if(v.pending){
  const action=newAction('pressure')??newAction('environment')??first('pass')??options[0]??null;
  return {action,tip:action?.kind==='pressure'?'Try an available Pressure response. The server resolves the stack in last-in, first-out order.':action?.kind==='environment'?'An Environment may be activated in this response window. Its effects apply to matching revealed strains on both sides.':'Pass priority if you do not want to add another response. Two consecutive passes resolve the top response or the pending action.'};
 }
 if(v.phase==='start')return {action:first('draw')??null,tip:'Draw one card to begin your turn. The opening player also draws.'};
 if(v.phase==='equipment'){
  const action=newAction('equip')??newAction('environment')??newAction('setPressure')??first('advance')??options[0]??null;
  return {action,tip:action?.kind==='equip'?'Activate an available Magic / Equipment card and review its effect and target.':action?.kind==='environment'?'Activate an Environment to modify matching revealed strains on both sides.':action?.kind==='setPressure'?'Set a Pressure card now so it can be used during an eligible opponent response window.':'The Magic phase is optional. Advance when you are done activating cards.'};
 }
 if(v.phase==='deploy'){
  const deployments=options.filter(a=>a.kind==='deploy'),normal=deployments.find(a=>!a.ascend&&!a.replaceId&&a.position==='attack')??deployments.find(a=>!a.ascend&&!a.replaceId);
  const ascend=!completed.includes('ascension')&&completed.includes('deploy')?deployments.find(a=>a.ascend&&!a.replaceId):null;
  const action=ascend||normal||newAction('environment')||newAction('setPressure')||newAction('position')||first('advance')||options[0]||null;
  return {action,tip:action?.ascend?'Try optional Ascension: the server rolls once and applies the result until that strain leaves the field.':action?.kind==='deploy'?'Deploy one strain per turn, with at most three active strains. Choose the position and any required target.':action?.kind==='position'?'Try a legal position change; concealed units may reveal when eligible.':'Advance when you are finished. A full field does not require replacing a strain.'};
 }
 if(v.phase==='battle'){
  const action=newAction('position')??first('attack')??first('advance')??options[0]??null;
  return {action,tip:action?.kind==='attack'?'Choose an attack and target. Attack and defense positions resolve differently; reactions can change the result.':action?.kind==='position'?'Practice a permitted position change before attacking.':'End the turn when finished. The first player cannot attack on the opening turn.'};
 }
 return {action:options[0]??null,tip:'Choose an available legal action.'};
}
let guideVisible=true,suggestedAction=null;
function renderTraining(v){
 const completed=s.training?.completed??[],objectives=[...trainingObjectives,...(s.training?.ascensionEnabled?[['ascension','Activate Ascension (optional)']]:[])];
 const count=trainingObjectives.filter(([id])=>completed.includes(id)).length;
 $('trainingCount').textContent=count+' / '+trainingObjectives.length+' core objectives completed in this duel';
 $('trainingMeter').max=trainingObjectives.length;$('trainingMeter').value=count;
 $('trainingObjectives').replaceChildren(...objectives.map(([id,title])=>{const done=completed.includes(id);const item=el('li',(done?'Completed · ':'Not yet · ')+title,done?'objective complete':'objective');return item;}));
 const hint=trainingSuggestion(v,s.actions,completed);suggestedAction=hint.action;
 $('trainingTip').textContent=hint.tip;
 const button=$('trainingMove');button.hidden=!suggestedAction;button.disabled=busy||!suggestedAction;button.textContent=suggestedAction?'Practice move: '+actionLabel(suggestedAction,v):'No practice move available';
 $('guideBody').hidden=!guideVisible;$('guideToggle').textContent=guideVisible?'Hide guide':'Show guide';$('guideToggle').setAttribute('aria-expanded',String(guideVisible));
}

let actionButtons=new Map(),filterButtons=new Map();
function render(){if(!s)return;const v=s.view,p=v.players[v.seat],o=v.players[1-v.seat];const key=v.matchId+':'+v.version;if(selectionVersion!==key){selectionVersion=key;selection=null;attackChoice=null;filterKind='all';}
 cardButtons=new Map();$('arena').hidden=false;$('turn').textContent='Turn '+(v.turn+1)+' · '+v.phase;$('result').textContent=v.result??'';$('nextDuel').hidden=!v.result;$('nextDuel').disabled=busy;player('enemy',o);player('own',p);
 $('enemyLP').value=Math.max(0,o.lp);$('ownLP').value=Math.max(0,p.lp);renderAttackPlanner(v);renderExchange(v);playerStatus('enemy',o);playerStatus('own',p);showReaction(v);$('banished').textContent='You: '+(p.banished.map(label).join(', ')||'None')+' · Opponent: '+(o.banished.map(label).join(', ')||'None');
 const phaseNames={start:'Draw',equipment:'Magic',deploy:'Deploy',battle:'Battle'};$('phases').replaceChildren(...Object.entries(phaseNames).map(([k,name])=>{const e=el('span',name,'phase'+(v.phase===k?' current':''));if(v.phase===k)e.setAttribute('aria-current','step');return e;}));
 $('phaseHint').textContent=v.result?'Duel complete. Start another match when ready.':v.pending?'Resolve the response window before continuing. Pass priority or use a listed reaction.':({start:'Draw to begin the turn.',equipment:'Activate available Equipment, Magic or Environment cards.',deploy:'Deploy a strain or change position using legal actions.',battle:'Select an attacker and a legal target, or end the turn.'}[v.phase]??'Choose a legal action.');
 const c=card(v.environment?.cardId);$('environment').textContent=c?.name??'None';$('envEffect').textContent=c?.effect??'';$('envIcons').replaceChildren(...(c?.types??[]).map(emblem));$('board').setAttribute('data-theme',c?.types[0]??'neutral');
 cards('hand',p.hand);cards('set',p.set);cards('discard',p.discard);
 $('combatSummary').replaceChildren(...(notes.length?notes:['No changes recorded in this view yet.']).map(x=>el('li',x)));renderChronicle(v);renderTraining(v);
 $('priority').textContent=v.result?'Match completed':v.pending?'Response window · '+(v.pending.priority===v.seat?'your priority':'opponent priority'):'Choose an available action';
 const all=[...p.hand,...p.set,...p.discard,...p.field,...o.field],selected=all.find(x=>x.handle===selection);
 $('selectionLabel').textContent=selection?'Actions involving '+label(selected?.cardId):'All available actions';
 $('clearSelection').disabled=!selection&&filterKind==='all';
 renderActions(v);
}
function renderActions(v){
 const panel=$('actions');
 // Use the current focus, not the button originally clicked; the player may
 // have tabbed elsewhere while the server resolved the move.
 const previous=actionButtons.get(document.activeElement);
 const group=actionGroups(s.actions,selection,filterKind);
 $('clearSelection').disabled=!selection&&filterKind==='all';
 const kinds=['all',...group.kinds];
 filterButtons=new Map();$('actionFilters').replaceChildren(...kinds.map(k=>{const b=el('button',k==='all'?'All':k==='setPressure'?'Set trap':k==='advance'?'Next phase / end':k[0].toUpperCase()+k.slice(1));b.type='button';b.setAttribute('aria-pressed',String(k===filterKind));b.disabled=busy;b.addEventListener('click',()=>{if(busy)return;const wasFocused=document.activeElement===b;filterKind=k;renderActions(v);if(wasFocused)filterButtons.get(k)?.focus();});filterButtons.set(k,b);return b;}));
 actionButtons=new Map(group.actions.map(action=>{
  const button=el('button',actionLabel(action,v));
  button.type='button';button.disabled=busy;button.setAttribute('data-kind',action.kind);
  button.addEventListener('click',()=>play(action));
  return [button,{key:JSON.stringify(action),kind:action.kind}];
 }));
 panel.setAttribute('aria-busy',String(busy));
 panel.replaceChildren(...actionButtons.keys());if(!actionButtons.size&&!v.result)panel.append(el('p','No matching actions. Show all actions to continue.','hint'));
 if(previous){
  const entries=[...actionButtons];
  const replacement=entries.find(([,a])=>a.key===previous.key)??entries.find(([,a])=>a.kind!=='concede');
  (replacement?.[0]??$(v.result?'result':'priority')).focus();
 }
}
function restoreContextFocus(control,resolved){
 const v=s.view;
 if(v.result){$('result').focus();return;}
 if(!resolved&&!control.hidden&&!control.disabled){control.focus();return;}
 if(v.pending&&!$('passPriority').disabled){$('passPriority').focus();return;}
 const coach=$('trainingMove');
 if(control===coach&&guideVisible&&!coach.hidden&&!coach.disabled){coach.focus();return;}
 const next=[...actionButtons].find(([,a])=>a.kind!=='concede');
 (next?.[0]??$('priority')).focus();
}
async function play(action){if(busy||!s?.actions.includes(action))return;if(action.kind==='concede'&&!confirm('Concede this match?'))return;
 const active=document.activeElement;
 const contextual=[ $('confirmAttack'),$('passPriority'),$('trainingMove') ].find(b=>b===active);
 let resolved=false;
 busy=true;
 // Keep the focused button mounted while waiting. The busy guard prevents
 // repeated submissions even though native focus stays on the control.
 $('actions').setAttribute('aria-busy','true');
 for(const b of actionButtons.keys())b.setAttribute('aria-disabled','true');$('passPriority').disabled=true;$('trainingMove').disabled=true;$('confirmAttack').disabled=true;for(const b of $('attackTargets').children)b.disabled=true;
 try{const before=s.view;s=await api('/api/action',{matchId:s.view.matchId,expectedVersion:s.view.version,action});resolved=true;exchange={matchId:s.view.matchId,version:s.view.version,deltas:s.view.players.map((p,i)=>p.lp-before.players[i].lp)};const transitions=(s.events??[]).filter(e=>e.version>before.version);notes=transitions.length?transitions.map(e=>eventText(e,s.view)).filter(Boolean).slice(-12):battleSummary(before,s.view);if(!notes.length)notes=['Action resolved; no visible LP or field-count change.'];say('Opponent actions: '+s.botActions);}catch(e){say(e.message);try{s=await api('/api/state');}catch{}}finally{
  // These controls may disappear or lose focus when disabled; do not take
  // focus from someone who moved elsewhere while the server was responding.
  const focus=document.activeElement;
  const restore=contextual&&(focus===contextual||!focus||focus===document.body);
  busy=false;render();
  if(restore)restoreContextFocus(contextual,resolved);
 }}
async function init(){
 const start=$('setup').querySelector('button');
 const launchHint='Open the launch URL printed by the local server.';
 try{
  if(!token)throw Error(launchHint);
  meta=await api('/api/catalog');$('artCoverage').textContent=(meta.artCoverage?.verifiedReview??0)+' hash-verified local review images available; other cards use prototype tiles.';
  for(const id of ['human','opponent'])$(id).replaceChildren(...meta.decks.map(d=>{const e=el('option',d.name+' — '+d.type);e.value=d.type;return e;}));
  $('opponent').selectedIndex=1;
  try{s=await api('/api/state');}catch(e){if(e.message!=='NO_MATCH')throw e;}
  if(s){render();say(s.view.result?'Last practice match restored.':'Practice match resumed.');}
  start.disabled=false;
 }catch(e){
  if(e.message==='UNAUTHORIZED'){
   try{sessionStorage.removeItem(tokenKey);}catch{}
   say(launchHint);
  }else say(e.message);
 }
}
$('guideToggle').addEventListener('click',()=>{if(!s)return;guideVisible=!guideVisible;renderTraining(s.view);});
$('trainingMove').addEventListener('click',()=>{if(busy||!suggestedAction||!s)return;const exact=s.actions.find(a=>a===suggestedAction);if(exact)return play(exact);});
$('passPriority').addEventListener('click',()=>{if(busy)return;const action=s?.actions.find(a=>a.kind==='pass');if(action)return play(action);});
$('confirmAttack').addEventListener('click',()=>{if(!busy&&attackChoice&&availableAttacks().includes(attackChoice))return play(attackChoice);});
$('cancelAttack').addEventListener('click',()=>{if(busy)return;const previous=selection;selection=null;attackChoice=null;filterKind='all';render();cardButtons.get(previous)?.focus();});
$('clearSelection').addEventListener('click',()=>{if(busy)return;selection=null;attackChoice=null;filterKind='all';render();});
$('nextDuel').addEventListener('click',()=>{
 if(busy||!s?.view.result)return;
 // Return to the existing settings; only an explicit form submit starts a duel.
 $('human').focus();
});
$('setup').addEventListener('submit',async ev=>{
 ev.preventDefault();
 if(busy)return;
 if(s&&!s.view.result&&!confirm('Replace the current match?'))return;
 const focused=document.activeElement;
 const button=$('setup').querySelector('button');
 let started=false;
 busy=true;button.disabled=true;render();
 try{
  s=await api('/api/start',{human:$('human').value,opponent:$('opponent').value,difficulty:$('difficulty').value,ascension:$('ascension').value==='on'});
  started=true;
  notes=[];selection=null;attackChoice=null;exchange=null;filterKind='all';
  $('inspect').textContent='Select a revealed card to inspect its rules.';say('Match ready.');
 }catch(e){say(e.message);}
 finally{
  const active=document.activeElement;
  const ownsFocus=active===focused||(focused===button&&active===document.body);
  busy=false;button.disabled=false;render();
  // Enter the new board on success, but do not interrupt a player who moved
  // to another control while the server was preparing the match.
  if(started&&ownsFocus)$('turn').focus();
  else if(!started&&focused===button&&ownsFocus)button.focus();
 }
});
init();
