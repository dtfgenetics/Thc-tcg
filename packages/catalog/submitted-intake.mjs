// Issue #7: submitted artwork inventory, deliberately separate from the playable catalog.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const root=new URL('../../catalog/',import.meta.url);
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const rows=s=>s.trimEnd().split('\n').map(r=>r.split('\t'));
const category=id=>id.startsWith('MAG-')?'magic':id.startsWith('TRP-')?'trap':id.startsWith('ENV-')?'environment':'strain';
/** Parses pinned source and slot tables; no playable cards or IDs are allocated. */
export function readSubmittedIntake(sourceText=readFileSync(new URL('submitted-sources.tsv',root),'utf8'),groupText=readFileSync(new URL('submitted-groups.tsv',root),'utf8')){
 const labels=new Map(),used=new Set(),files=new Set(),sources=[],cards=[];
 for(const [ids,raw] of rows(groupText)){
  const group=raw.split('|').map(s=>[s.slice(0,s.indexOf(':')),s.slice(s.indexOf(':')+1)]);
  for(const id of ids.split(',')){assert(!labels.has(id),'duplicate group '+id);labels.set(id,group);}
 }
 for(const [file,sha256,ws,hs,kind,layout] of rows(sourceText)){
  assert(/^100002\d{4}\.(jpg|png)$/.test(file)&&!files.has(file),'invalid source '+file);files.add(file);
  const width=Number(ws),height=Number(hs),key=file.slice(6,10);
  assert(/^[0-9a-f]{64}$/.test(sha256)&&Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0,'invalid metadata '+file);
  const source={file,sha256,width,height,kind,path:'originals/'+file};sources.push(source);
  let rects;
  if(kind==='sheet'){
   const [xs,ys]=layout.split(';').map(a=>a.split(',').map(x=>x.split('-').map(Number)));
   assert(xs.length===3&&ys.length===3,'invalid grid '+file);
   rects=ys.flatMap(([y,b])=>xs.map(([x,r])=>[x,y,r,b]));
  }else if(kind==='single'||kind==='pair')rects=layout.split(';').map(x=>x.split(',').map(Number));
  else{assert(['reference','emblem'].includes(kind)&&layout==='-'&&!labels.has(key),'invalid reference '+file);continue;}
  const entries=labels.get(key);assert(entries&&entries.length===rects.length&&rects.length===({sheet:9,single:1,pair:2})[kind],'missing slots '+file);used.add(key);
  rects.forEach((crop,i)=>{
   const [x,y,r,b]=crop;assert(crop.length===4&&crop.every(Number.isInteger)&&x>=0&&y>=0&&r>x&&b>y&&r<=width&&b<=height,'invalid crop '+file);
   const [printed,name]=entries[i];assert(name&&/^(MAG-\d{3}|TRP-\d{3}|ENV-\d{3}|\d{3}|\?)$/.test(printed),'invalid printed label');
   const intakeId=key+'-'+String(i+1).padStart(2,'0');
   cards.push({intakeId,sourceFile:file,sourceSha256:sha256,slot:i+1,printedId:printed==='?'?null:printed,name,category:category(printed),crop,path:'cards/'+intakeId+'.png',status:'review_only',deckLegal:false});
  });
 }
 assert(used.size===labels.size,'unused group');
 return {sources,cards};
}
const normalize=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
/** Returns possible roster matches by exact normalized name, never printed ID;
 * multiple generations remain ambiguous and every artwork edition stays held.
 */
export function suggestRosterLinks(intake,register){
 const rows=[...register.strains,...register.environments];
 return intake.cards.map(c=>{
  const candidates=['strain','environment'].includes(c.category)?rows.filter(r=>normalize(r.name)===normalize(c.name)).map(r=>({collectorId:r.collector_id,gameplayId:r.engine_id??null,generation:r.generation??null})):[];
  return {...c,candidates,linkStatus:candidates.length===1?'candidate_review':candidates.length?'ambiguous':'unmapped'};
 });
}
/** Verifies exact original bytes and all extracted preview hashes/slot metadata.
 * Fails if anything is missing. Does not qualify artwork or assert playability.
 */
export function verifyIntakePackage(dir,intake=readSubmittedIntake()){
 const index=JSON.parse(readFileSync(join(dir,'gallery.json'),'utf8'));
 assert(index.sources.length===intake.sources.length&&index.cards.length===intake.cards.length,'package count mismatch');
 const actualSources=new Map(index.sources.map(s=>[s.file,s])),actualCards=new Map(index.cards.map(c=>[c.intakeId,c]));
 const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
 for(const s of intake.sources){
  const a=actualSources.get(s.file);assert(a&&Object.keys(s).every(k=>a[k]===s[k]),'source metadata mismatch '+s.file);
  assert(sha(join(dir,s.path))===s.sha256,'source bytes mismatch '+s.file);
 }
 for(const c of intake.cards){
  const a=actualCards.get(c.intakeId);assert(a&&Object.keys(c).every(k=>JSON.stringify(a[k])===JSON.stringify(c[k])),'card metadata mismatch '+c.intakeId);
  assert(/^[0-9a-f]{64}$/.test(a.sha256)&&sha(join(dir,c.path))===a.sha256,'preview bytes mismatch '+c.intakeId);
 }
 return {sources:intake.sources.length,cards:intake.cards.length};
}
