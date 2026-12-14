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
let meta=null,s=null,busy=false;
const card=id=>meta?.cards[id],label=id=>card(id)?.name??'Concealed card';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const say=t=>$('message').textContent=t;
async function api(path,body){const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store'});const x=await r.json();if(!r.ok)throw Error(x.error??'Request failed');return x;}
function inspect(id){const c=card(id),p=$('inspect');p.replaceChildren();if(!c){p.textContent='Concealed card — identity unavailable.';return;}p.append(el('strong',c.name+(c.generation?' · '+c.generation:'')),el('p',c.category+(c.types.length?' · '+c.types.join(' / '):'')),el('p',c.atk===null?'':c.atk+' ATK / '+c.def+' DEF'),el('p',c.effect));}
function emblem(t){const i=el('img');i.src='/emblems/'+t+'.png';i.alt=t+' environment';return i;}
function unit(u){const b=el('button',undefined,'unit'+(!u.cardId?' concealed':''));b.type='button';for(const t of card(u.cardId)?.types??[])b.append(emblem(t));b.append(el('strong',label(u.cardId)),el('span',u.position));if(u.atk!==undefined)b.append(el('span',u.atk+' ATK','atk'),el('span',u.def+' DEF','def'));if(u.ascension)b.append(el('span','GOD · die '+u.ascension));if(u.equipment?.length)b.append(el('small','Equipment: '+u.equipment.map(label).join(', ')));b.addEventListener('click',()=>inspect(u.cardId));return b;}
function player(prefix,p){$(prefix+'Info').textContent=p.lp+' LP · '+p.handCount+' hand · '+p.deckCount+' deck · '+p.discard.length+' discarded · '+p.setCount+' set · '+p.banished.length+' banished'+(p.pressure?' · '+label(p.pressure):'');const us=p.field.map(unit);while(us.length<3)us.push(el('div','Empty slot','empty'));$(prefix+'Field').replaceChildren(...us);}
function cards(id,xs){$(id).replaceChildren(...xs.map(x=>{const b=el('button',label(x.cardId));b.type='button';b.addEventListener('click',()=>inspect(x.cardId));return b;}));}
function actionLabel(a,v){const p=v.players[v.seat],o=v.players[1-v.seat],all=[...p.hand,...p.set,...p.discard,...p.field,...o.field];const name=h=>{const x=all.find(x=>x.handle===h);return x?label(x.cardId):p.pressureHandle===h?label(p.pressure):o.pressureHandle===h?label(o.pressure):'selected target';};const words={draw:'Draw card',advance:v.phase==='battle'?'End turn':'Next phase',pass:'Pass priority',deploy:'Deploy',equip:'Activate Magic / Equipment',environment:'Activate Environment',setPressure:'Set Pressure',pressure:'Activate Trap / Pressure',position:'Change position',attack:'Attack',concede:'Concede'};return [words[a.kind]??a.kind,a.cardId&&name(a.cardId),a.unitId&&name(a.unitId),a.targetId&&'target '+name(a.targetId),a.replaceId&&'replace '+name(a.replaceId),a.position,a.ascend&&'Ascension'].filter(Boolean).join(' · ');}
let actionButtons=new Map();
function render(){if(!s)return;const v=s.view,p=v.players[v.seat],o=v.players[1-v.seat];$('arena').hidden=false;$('turn').textContent='Turn '+(v.turn+1)+' · '+v.phase;$('result').textContent=v.result??'';player('enemy',o);player('own',p);const c=card(v.environment?.cardId);$('environment').textContent=c?.name??'None';$('envEffect').textContent=c?.effect??'';$('envIcons').replaceChildren(...(c?.types??[]).map(emblem));cards('hand',p.hand);cards('set',p.set);cards('discard',p.discard);$('priority').textContent=v.result?'Match completed':v.pending?'Response window · '+(v.pending.priority===v.seat?'your priority':'opponent priority'):'Choose an available action';renderActions(v);}
function renderActions(v){
 const panel=$('actions');
 // Use the current focus, not the button originally clicked; the player may
 // have tabbed elsewhere while the server resolved the move.
 const previous=actionButtons.get(document.activeElement);
 actionButtons=new Map(s.actions.map(action=>{
  const button=el('button',actionLabel(action,v));
  button.type='button';button.disabled=busy;
  button.addEventListener('click',()=>play(action));
  return [button,{key:JSON.stringify(action),kind:action.kind}];
 }));
 panel.setAttribute('aria-busy',String(busy));
 panel.replaceChildren(...actionButtons.keys());
 if(previous){
  const entries=[...actionButtons];
  const replacement=entries.find(([,a])=>a.key===previous.key)??entries.find(([,a])=>a.kind!=='concede');
  (replacement?.[0]??$(v.result?'result':'priority')).focus();
 }
}
async function play(action){if(busy)return;if(action.kind==='concede'&&!confirm('Concede this match?'))return;
 busy=true;
 // Keep the focused button mounted while waiting. The busy guard prevents
 // repeated submissions even though native focus stays on the control.
 $('actions').setAttribute('aria-busy','true');
 for(const b of actionButtons.keys())b.setAttribute('aria-disabled','true');
 try{s=await api('/api/action',{matchId:s.view.matchId,expectedVersion:s.view.version,action});say('Opponent actions: '+s.botActions);}catch(e){say(e.message);try{s=await api('/api/state');}catch{}}finally{busy=false;render();}}
async function init(){
 const start=$('setup').querySelector('button');
 const launchHint='Open the launch URL printed by the local server.';
 try{
  if(!token)throw Error(launchHint);
  meta=await api('/api/catalog');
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
$('setup').addEventListener('submit',async ev=>{ev.preventDefault();if(busy)return;if(s&&!s.view.result&&!confirm('Replace the current match?'))return;busy=true;const b=$('setup').querySelector('button');b.disabled=true;render();try{s=await api('/api/start',{human:$('human').value,opponent:$('opponent').value,difficulty:$('difficulty').value,ascension:$('ascension').value==='on'});$('inspect').textContent='Select a revealed card to inspect its rules.';say('Match ready.');}catch(e){say(e.message);}finally{busy=false;b.disabled=false;render();}});init();
