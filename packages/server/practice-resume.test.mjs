import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const client = readFileSync(new URL('../../apps/web/practice/arena.mjs',import.meta.url),'utf8');
const ACTIVE = {view:{seat:0,turn:4,phase:'battle',matchId:'test-match',version:13,result:null,players:[{lp:8450,handCount:0,deckCount:12,setCount:0,hand:[],field:[],set:[],discard:[],banished:[]},{lp:5000,handCount:1,deckCount:10,setCount:0,field:[],discard:[],banished:[]}]},actions:[{kind:'advance'}]};
function node(){
 const n={textContent:'',hidden:true,disabled:true,value:'',children:[],events:{},append(...xs){this.children.push(...xs);},replaceChildren(...xs){this.children=xs;},addEventListener(k,f){this.events[k]=f;},querySelector(){return this.submit??=node();}};
 return n;
}
async function load({hash='',storage=new Map(),denyStorage=false,active=ACTIVE,rejected=false,onAction,onStart,cardCatalog={}}={}){
 const nodes=new Map(), requests=[],payloads=[];
 const get=id=>{if(!nodes.has(id)){const n=create();if(id==='setup')n.submit=create();nodes.set(id,n);}return nodes.get(id);};
 let focus=null;
 const create=()=>{const element=node();element.focus=()=>{focus=element;};element.setAttribute=(key,value)=>{element[key]=value;};return element;};
 const location={hash,pathname:'/'};
 const ctx={location,history:{replaceState(){location.hash='';}},get sessionStorage(){
   if(denyStorage)throw Error('disabled');
   return {getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 },document:{get activeElement(){return focus;},getElementById:get,createElement:create},fetch:async(path,opts)=>{
   requests.push([path,opts.headers.Authorization,opts.method]);if(opts.body)payloads.push(JSON.parse(opts.body));
   if(path==='/api/action'&&onAction)return {ok:true,json:onAction};
   if(path==='/api/start'&&onStart)return {ok:true,json:onStart};
   const noMatch=path==='/api/state'&&!active;
   return {ok:!rejected&&!noMatch,json:async()=>rejected?{error:'UNAUTHORIZED'}:noMatch?{error:'NO_MATCH'}:path==='/api/catalog'?{cards:cardCatalog,decks:[{name:'Tropical',type:'tropical'}]}:active};
 }};
 await runInNewContext(client,ctx);
 return {get,location,requests,payloads,getFocus:()=>focus};
}
test('reload restores server snapshot with a tab-scoped capability and never starts a new duel',async()=>{
 const storage=new Map(), token='a'.repeat(64);
 const fresh=await load({hash:'#'+token,storage});
 assert.equal(fresh.location.hash,'');
 const reload=await load({storage});
 assert.deepEqual(reload.requests,[['/api/catalog','Bearer '+token,'GET'],['/api/state','Bearer '+token,'GET']]);
 assert.equal(reload.get('arena').hidden,false);
 assert.equal(reload.get('turn').textContent,'Turn 5 · battle');
 assert.match(reload.get('ownInfo').textContent,/8450 LP/);
 assert.equal(reload.get('actions').children[0].textContent,'End turn');
});
test('fresh setup, stale capability and disabled storage have distinct outcomes',async()=>{
 const storage=new Map(), token='b'.repeat(64);
 const setup=await load({hash:'#'+token,storage,active:null});
 assert.equal(setup.get('arena').hidden,true);
 assert.equal(setup.get('setup').querySelector().disabled,false);
 const expired=await load({storage,rejected:true});
 assert.equal(expired.get('setup').querySelector().disabled,true);
 assert.match(expired.get('message').textContent,/launch URL/);
 assert.equal(storage.size,0);
 const blocked=await load({hash:'#'+token,denyStorage:true});
 assert.equal(blocked.get('arena').hidden,false);
 assert.equal(blocked.location.hash,'');
 const isolated=await load();
 assert.deepEqual(isolated.requests,[]);
 assert.equal(isolated.get('setup').querySelector().disabled,true);
});

test('a move keeps the action focused while pending and hands focus to a legal action or the result',async()=>{
 let finish;
 const queued=new Promise(resolve=>{finish=resolve;});
 const initial={...ACTIVE,actions:[{kind:'draw'}]};
 const c=await load({hash:'#'+'a'.repeat(64),active:initial,onAction:()=>queued});
 const panel=c.get('actions'), draw=panel.children[0];
 draw.focus();
 const pending=draw.events.click();
 draw.events.click();
 assert.equal(panel.children[0],draw);
 assert.equal(panel['aria-busy'],'true');
 assert.equal(c.getFocus(),draw);
 assert.equal(c.requests.filter(([url])=>url==='/api/action').length,1);
 finish({...ACTIVE,actions:[{kind:'concede'},{kind:'advance'}],botActions:0});
 await pending;
 assert.equal(c.getFocus().textContent,'End turn');
 assert.equal(panel['aria-busy'],'false');

 const terminal=await load({hash:'#'+'c'.repeat(64),active:initial,onAction:async()=>({...ACTIVE,view:{...ACTIVE.view,result:'Victory'},actions:[],botActions:0})});
 const action=terminal.get('actions').children[0];
 action.focus();
 await action.events.click();
 assert.equal(terminal.getFocus(),terminal.get('result'));
 assert.equal(terminal.get('result').textContent,'Victory');
});

test('card-specific action filter is reversible, only authorized payloads shown',async()=>{
 const active={...ACTIVE,view:{...ACTIVE.view,players:[{...ACTIVE.view.players[0],hand:[{handle:'h1',cardId:'S01'},{handle:'h2',cardId:'S02'}],handCount:2},ACTIVE.view.players[1]]},actions:[{kind:'deploy',cardId:'h1',position:'attack',ascend:false},{kind:'deploy',cardId:'h2',position:'defense',ascend:false},{kind:'advance'}]};
 const c=await load({hash:'#'+'a'.repeat(64),active});
 assert.equal(c.get('actions').children.length,3);
 c.get('hand').children[0].events.click();
 assert.equal(c.get('actions').children.length,1);
 assert.match(c.get('actions').children[0].textContent,/Deploy/);
 c.get('clearSelection').events.click();
 assert.equal(c.get('actions').children.length,3);
 c.get('actionFilters').children.find(x=>x.textContent==='Deploy').events.click();
 assert.equal(c.get('actions').children.length,2);
});
test('public net changes reported and filtering cleared after command',async()=>{
 const active={...ACTIVE,view:{...ACTIVE.view,players:[{...ACTIVE.view.players[0],field:[{handle:'u1',cardId:'S01',position:'attack',atk:2400,def:1800}],lp:8450},ACTIVE.view.players[1]]},actions:[{kind:'attack',unitId:'u1'},{kind:'advance'}]};
 const next={...active,view:{...active.view,version:14,players:[active.view.players[0],{...active.view.players[1],lp:2600}]},actions:[{kind:'advance'}],botActions:0};
 const c=await load({hash:'#'+'b'.repeat(64),active,onAction:async()=>next});
 c.get('ownField').children[0].events.click();
 assert.equal(c.get('actions').children.length,1);
 await c.get('actions').children[0].events.click();
 assert.equal(c.get('selectionLabel').textContent,'All available actions');
 assert.equal(c.get('combatSummary').children[0].textContent,'Opponent lost 2400 LP');
 assert.equal(c.get('enemyLP').value,2600);
});

test('reaction queue is LIFO, concealed identities remain concealed and pass is independent of filters',async()=>{
 const active={...ACTIVE,view:{...ACTIVE.view,pending:{kind:'attack',priority:0,passes:0,attacker:'u1',target:'u2',stack:[{kind:'trap',owner:0,cardId:'P01'},{kind:'environment',owner:1,cardId:'N03'}]},players:[{...ACTIVE.view.players[0],field:[{handle:'u2',position:'attack',cardId:'S01',atk:2400,def:1800,attacked:true}],hand:[{handle:'h1',cardId:'S01'}]}, {...ACTIVE.view.players[1],field:[{handle:'u1',position:'hidden'}]}]},actions:[{kind:'pass'},{kind:'environment',cardId:'h1'}]};
 const cardCatalog={S01:{name:'Visible strain',types:['tropical'],category:'Strain',artwork:'/card-art/S01.webp'},P01:{name:'Spider Mites'},N03:{name:'Tropical Paradise'}};
 const c=await load({hash:'#'+'a'.repeat(64),active,cardCatalog,onAction:async()=>({...ACTIVE,view:{...ACTIVE.view,version:14},botActions:0})});
 assert.equal(c.get('reactionPanel').hidden,false);
 assert.match(c.get('reactionStack').children[0].textContent,/Next to resolve.*Tropical Paradise/);
 assert.match(c.get('reactionContext').textContent,/Concealed card/);
 assert.ok(!c.get('enemyField').children[0].children.some(x=>x.src));
 assert.equal(c.get('ownField').children[0].children[0].src,'/card-art/S01.webp');
 c.get('hand').children[0].events.click();
 assert.equal(c.get('actions').children.length,1);
 assert.equal(c.get('passPriority').disabled,false);
 c.get('passPriority').focus();
 await c.get('passPriority').events.click();
 assert.equal(c.requests.filter(([url])=>url==='/api/action').length,1);
 assert.equal(c.getFocus().textContent,'End turn');
});

test('chronicle and die face use only the server-projected result',async()=>{
 const active={...ACTIVE,events:[{version:12,kind:'ascension',seat:0,handle:'u1',cardId:'S01',die:5},{version:13,kind:'lp',seat:1,delta:-300,lp:5000}]};
 const c=await load({hash:'#'+'a'.repeat(64),active,cardCatalog:{S01:{name:'Visible strain',types:[]}}});
 assert.equal(c.get('ascensionMoment').hidden,false);
 assert.equal(c.get('dieFace').textContent,'⚄');
 assert.match(c.get('dieDetail').textContent,/Server result: 5/);
 assert.match(c.get('battleChronicle').children[0].textContent,/Opponent lost 300 LP/);
});

test('optional coach uses a legal action, never auto-plays and retains server progress on reload',async()=>{
 const active={...ACTIVE,view:{...ACTIVE.view,phase:'start'},actions:[{kind:'concede'},{kind:'draw'}],training:{completed:['deploy'],ascensionEnabled:false}};
 const c=await load({hash:'#'+'d'.repeat(64),active,onAction:async()=>({...ACTIVE,view:{...ACTIVE.view,version:14},training:{completed:['deploy','draw'],ascensionEnabled:false},botActions:0})});
 assert.match(c.get('trainingCount').textContent,/1 \/ 10/);
 assert.match(c.get('trainingMove').textContent,/Draw card/);
 assert.equal(c.requests.filter(([u])=>u==='/api/action').length,0);
 c.get('guideToggle').events.click();assert.equal(c.get('guideBody').hidden,true);
 c.get('guideToggle').events.click();assert.equal(c.get('guideBody').hidden,false);
 c.get('trainingMove').focus();
 await c.get('trainingMove').events.click();
 assert.equal(c.requests.filter(([u])=>u==='/api/action').length,1);
 assert.equal(c.getFocus(),c.get('trainingMove'));
 assert.match(c.get('trainingCount').textContent,/2 \/ 10/);
});
test('coach never suggests conceding and does not invent a move',async()=>{
 const active={...ACTIVE,actions:[{kind:'concede'}],training:{completed:[],ascensionEnabled:true}};
 const c=await load({hash:'#'+'e'.repeat(64),active});
 assert.equal(c.get('trainingMove').hidden,true);
 assert.equal(c.get('trainingObjectives').children.length,11);
 assert.equal(c.requests.filter(([u])=>u==='/api/action').length,0);
});

test('attack planner highlights only legal targets, keeps hidden stats private, and confirms exact action once',async()=>{
 const attack={kind:'attack',unitId:'u1',targetId:'u2'};
 const active={...ACTIVE,view:{...ACTIVE.view,players:[{...ACTIVE.view.players[0],field:[{handle:'u1',position:'attack',cardId:'S01',atk:3400,def:2800,ascension:1,equipment:[]}]},{...ACTIVE.view.players[1],field:[{handle:'u2',position:'hidden'},{handle:'u3',position:'defense',cardId:'S02',atk:1800,def:2200}]}]},actions:[attack,{kind:'advance'}]};
 const next={...ACTIVE,view:{...ACTIVE.view,version:14,players:[ACTIVE.view.players[0],{...ACTIVE.view.players[1],lp:3200}]},botActions:0};
 const c=await load({hash:'#'+'a'.repeat(64),active,cardCatalog:{S01:{name:'Attacker',types:[],category:'Strain',atk:2400,def:1800},S02:{name:'Other strain',types:[],category:'Strain',atk:1800,def:2200}},onAction:async()=>next});
 assert.equal(c.get('attackPlanner').hidden,true);
 assert.equal(c.get('ownField').children[0]['data-god'],'true');
 c.get('ownField').children[0].events.click();
 assert.equal(c.get('attackPlanner').hidden,false);
 assert.equal(c.get('enemyField').children[0]['data-legal-target'],'true');
 assert.equal(c.get('enemyField').children[1]['data-legal-target'],undefined);
 assert.equal(c.get('confirmAttack').disabled,true);
 c.get('enemyField').children[0].events.click();
 assert.equal(c.get('enemyField').children[0]['data-chosen-target'],'true');
 assert.match(c.get('attackComparison').children[1].textContent,/stats unavailable/);
 assert.equal(c.payloads.length,0);
 c.get('confirmAttack').focus();
 await c.get('confirmAttack').events.click();
 assert.deepEqual(c.payloads,[{matchId:'test-match',expectedVersion:13,action:attack}]);
 assert.equal(c.getFocus().textContent,'End turn');
 assert.equal(c.get('attackPlanner').hidden,true);
 assert.equal(c.get('enemyDelta').textContent,'−1800 LP · last exchange');
 assert.equal(c.get('enemyDelta')['data-change'],'loss');
 await c.get('confirmAttack').events.click();
 assert.equal(c.payloads.length,1);
});
test('direct attack must be explicitly staged and cancel clears the plan',async()=>{
 const active={...ACTIVE,view:{...ACTIVE.view,players:[{...ACTIVE.view.players[0],field:[{handle:'u1',position:'attack',cardId:'S01',atk:2400,def:1800}]},ACTIVE.view.players[1]]},actions:[{kind:'attack',unitId:'u1'},{kind:'advance'}]};
 const c=await load({hash:'#'+'b'.repeat(64),active,cardCatalog:{S01:{name:'Attacker',types:[],category:'Strain'}}});
 c.get('ownField').children[0].events.click();assert.equal(c.get('attackTargets').children[0].textContent,'Direct attack');
 c.get('attackTargets').children[0].events.click();assert.equal(c.get('confirmAttack').disabled,false);
 c.get('cancelAttack').events.click();assert.equal(c.get('attackPlanner').hidden,true);assert.equal(c.get('confirmAttack').disabled,true);
 assert.equal(c.payloads.length,0);
});

test('the finished-duel shortcut returns to settings without starting or changing another match',async()=>{
 const finished={...ACTIVE,view:{...ACTIVE.view,result:'Victory'},actions:[]};
 const next={...ACTIVE,view:{...ACTIVE.view,matchId:'next-match',phase:'start',turn:0,version:0},actions:[{kind:'draw'}]};
 const c=await load({hash:'#'+'a'.repeat(64),active:finished,onStart:async()=>next});
 const shortcut=c.get('nextDuel'), form=c.get('setup'), start=form.querySelector();
 assert.equal(shortcut.hidden,false);
 shortcut.focus(); shortcut.events.click();
 assert.equal(c.getFocus(),c.get('human'));
 assert.equal(c.get('result').textContent,'Victory');
 assert.equal(c.requests.filter(([url])=>url==='/api/start').length,0);
 start.focus();
 await form.events.submit({preventDefault(){}});
 assert.equal(c.getFocus(),c.get('turn'));
 assert.equal(shortcut.hidden,true);
 assert.equal(c.get('result').textContent,'');
 assert.equal(c.requests.filter(([url])=>url==='/api/start').length,1);
 shortcut.events.click();
 assert.equal(c.getFocus(),c.get('turn'));
});

test('starting another match does not steal focus from someone editing settings during the response',async()=>{
 let complete;
 const waiting=new Promise(resolve=>{complete=resolve;});
 const finished={...ACTIVE,view:{...ACTIVE.view,result:'Victory'},actions:[]};
 const c=await load({hash:'#'+'b'.repeat(64),active:finished,onStart:()=>waiting});
 const form=c.get('setup');form.querySelector().focus();
 const request=form.events.submit({preventDefault(){}});
 c.get('difficulty').focus();
 complete(ACTIVE);
 await request;
 assert.equal(c.getFocus(),c.get('difficulty'));
 assert.equal(c.get('nextDuel').hidden,true);
});

test('a contextual move reaching the result does not leave focus on a hidden coach button',async()=>{
 const initial={...ACTIVE,actions:[{kind:'advance'}]};
 const terminal={...ACTIVE,view:{...ACTIVE.view,result:'Victory'},actions:[],botActions:0};
 const c=await load({hash:'#'+'e'.repeat(64),active:initial,onAction:async()=>terminal});
 const button=c.get('trainingMove');button.focus();
 await button.events.click();
 assert.equal(button.hidden,true);
 assert.equal(c.getFocus(),c.get('result'));
});

test('a contextual move never steals focus after the player moves to a different control',async()=>{
 let finish;
 const waiting=new Promise(resolve=>{finish=resolve;});
 const c=await load({hash:'#'+'e'.repeat(64),active:ACTIVE,onAction:()=>waiting});
 c.get('trainingMove').focus();
 const pending=c.get('trainingMove').events.click();
 c.get('guideToggle').focus();
 finish({...ACTIVE,view:{...ACTIVE.view,version:14},botActions:0});
 await pending;
 assert.equal(c.getFocus(),c.get('guideToggle'));
});
