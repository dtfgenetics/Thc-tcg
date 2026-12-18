// Issue #7: source transcription and reconciliation only. Tags are requirements,
// not executable handlers. No source label is a gameplay ID.
import {readFileSync} from 'node:fs';
import {readSubmittedIntake} from './submitted-intake.mjs';
const norm=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const fail=(ok,msg)=>{if(!ok)throw Error(msg);};
const key=c=>c.category+'|'+c.printedId+'|'+norm(c.name);
const unresolved={
 '4509-01':['Define Hybrid/Chimera eligibility, fusion costs and deployment limits.'],
 '4509-02':['Define recipient/controller scope and ATK duration.'],
 '4509-04':['Define backrow zones and legal targets.'],
 '4509-05':['Define recipient and duration of +200 DEF after return to hand.'],
 '4509-09':['Direct attacks normally require no defending strains; define legal redirection.'],
 '4510-02':['No Level 4 classification in current rules.'],
 '4510-07':['Persistent duration and activation timing; printed Trigger label retained in original.'],
 '4511-05':['Specify buff and damage-trigger duration.'],
 '4511-07':['Specify bounce target and ownership.'],
 '4516-03':['Define stat swap and +200 ATK ordering/duration.'],
 '4516-06':['Specify cancellation when attacker is forced into Defense.'],
 '4517-01':['Define copied Environment scope and Chimera stacking.'],
 '4517-05':['Define if one dual-type strain qualifies as both.'],
 '4519-05':['High-Level and different attributes require explicit rule definitions.'],
 '4519-06':['Clarify whether Frost condition applies to both cancellation and phase ending.']
};
/** Transcribes one representative per source concept, preserving all variant
 * appearances separately. Similar labels do not assert identical printed text.
 */
export function readSupportConcepts(intake=readSubmittedIntake(),source=readFileSync(new URL('../../catalog/submitted-support-effects.tsv',import.meta.url),'utf8')){
 const cards=intake.cards.filter(c=>['magic','trap'].includes(c.category));
 const bySlot=new Map(cards.map(c=>[c.intakeId,c])),seen=new Set();
 const result=source.trimEnd().split('\n').map(line=>{
  const [slot,tags,printedEffect,...extra]=line.split('\t'),c=bySlot.get(slot);
  fail(c&&!seen.has(key(c))&&printedEffect?.trim()&&!extra.length,'invalid effect row '+slot);
  seen.add(key(c));const requires=tags.split(',');
  fail(requires.every(t=>/^[a-z][a-z_]*$/.test(t))&&new Set(requires).size===requires.length,'invalid effect tags '+slot);
  return {conceptId:'submitted-'+slot,name:c.name,printedId:c.printedId,category:c.category,representative:slot,printedEffect,requires,reviewNotes:unresolved[slot]??[],appearanceIds:cards.filter(a=>key(a)===key(c)).map(a=>a.intakeId),status:'review_only',deckLegal:false};
 });
 fail(cards.every(c=>seen.has(key(c))),'missing support concept');
 return result;
}
/** Reports conflicting printed IDs across source collections. Never merges
 * different names or automatically aliases a concept to an engine record.
 */
export function supportConflicts(concepts,other=[]){
 const all=[...concepts.map(c=>({...c,source:'submitted-sheets'})),...other];
 const ids=new Map(),names=new Map();
 for(const c of all){
  if(/^((MAG|TRP)-\d{3})$/.test(c.printedId??'')){
   const a=ids.get(c.printedId)??[];a.push(c);ids.set(c.printedId,a);
  }
  const k=c.category+'|'+norm(c.name),a=names.get(k)??[];a.push(c);names.set(k,a);
 }
 return {
  printedIdConflicts:[...ids].filter(([,a])=>new Set(a.map(c=>norm(c.name))).size>1).map(([printedId,records])=>({printedId,records})),
  nameConflicts:[...names].filter(([,a])=>new Set(a.map(c=>c.printedId)).size>1||new Set(a.map(c=>c.source)).size>1).map(([nameKey,records])=>({nameKey,records}))
 };
}
