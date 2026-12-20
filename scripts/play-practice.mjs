// Local terminal practice, no network or private opponent state printed.
import {readFileSync} from 'node:fs';
import {randomInt} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import {engine} from '../packages/engine/integrated-runtime.mjs';
import {createPracticeSession} from '../packages/engine/practice-session.mjs';
const decks=JSON.parse(readFileSync(new URL('../catalog/starter-decks.json',import.meta.url))).decks;
const [human='tropical',opponent='berry',difficulty='standard']=process.argv.slice(2);const find=t=>decks.find(d=>d.type===t);
if(!find(human)||!find(opponent)||!['beginner','standard','advanced'].includes(difficulty))throw Error('Usage: node scripts/play-practice.mjs [tropical|berry|sweet|gas|frost|earth|forest] [opponent type] [beginner|standard|advanced]');
const p=createPracticeSession({matchId:'terminal_practice',decks:[find(human).cardIds,find(opponent).cardIds],difficulty,rng:randomInt});
const rl=createInterface({input:stdin,output:stdout});let s=p.snapshot();const label=id=>engine.db[id]?.name??'Concealed card';
function describe(a,v){const own=v.players[0],opp=v.players[1],all=[...own.hand,...own.set,...own.discard,...own.field,...opp.field];const name=h=>{const x=all.find(x=>x.handle===h);return x?label(x.cardId):h;};return [a.kind,a.cardId&&name(a.cardId),a.unitId&&name(a.unitId),a.targetId&&'target '+name(a.targetId),a.replaceId&&'replace '+name(a.replaceId),a.position,a.ascend&&'Ascension'].filter(Boolean).join(' · ');}
try{console.log('Genetic Wars — local practice (Ascension disabled)');while(!s.view.result){const v=s.view;console.log('\nTurn '+(v.turn+1)+' / '+v.phase+(v.pending?' / response window':''));for(let i=0;i<2;i++){const x=v.players[i];console.log((i?'Opponent':'You')+': '+x.lp+' LP · '+x.handCount+' hand · '+x.deckCount+' deck');for(const u of x.field)console.log('  '+label(u.cardId)+' / '+u.position+(u.atk===undefined?'':' / '+u.atk+' ATK '+u.def+' DEF'));}console.log('Environment: '+(v.environment?label(v.environment.cardId):'none'));console.log('Hand: '+v.players[0].hand.map(x=>label(x.cardId)).join(', '));s.actions.forEach((a,i)=>console.log((i+1)+'. '+describe(a,v)));const raw=(await rl.question('Action number (q to quit): ')).trim();if(raw==='q')break;if(!/^\d+$/.test(raw)||!s.actions[Number(raw)-1]){console.log('Choose a listed action.');continue;}s=p.play({expectedVersion:v.version,action:s.actions[Number(raw)-1]});console.log('Opponent actions: '+s.botActions);}if(s.view.result)console.log(s.view.result);}finally{rl.close();}
