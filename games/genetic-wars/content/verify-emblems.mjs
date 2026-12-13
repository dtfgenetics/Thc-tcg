import { createHash } from 'node:crypto';
import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, relative, isAbsolute, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const typesBySlot=['tropical','berry','sweet','gas','frost','earth','forest'];
const maxAssetSize=10*1024*1024;

export function verifyEmblemSet(types,read){
 if(!Array.isArray(types)||types.length!==typesBySlot.length)throw Error('Expected exactly seven approved emblems');
 const slots=new Set();
 for(const t of types){
  const index=typesBySlot.indexOf(t?.type);
  if(index<0||t.id!=='TYPE-0'+(index+1)||slots.has(t.id))throw Error('Invalid or repeated emblem slot');
  if(t.asset!=='assets/environment/'+t.type+'.png')throw Error('Unexpected emblem path: '+t.id);
  if(typeof t.sha256!=='string'||!/^[0-9a-f]{64}$/.test(t.sha256))throw Error('Invalid approved digest: '+t.id);
  slots.add(t.id);
 }
 return types.map(t=>{
  const bytes=read(t.asset);
  if(!Buffer.isBuffer(bytes)||!bytes.length)throw Error('Missing emblem: '+t.id);
  if(bytes.length>maxAssetSize)throw Error('Oversize emblem: '+t.id);
  const sha256=createHash('sha256').update(bytes).digest('hex');
  if(sha256!==t.sha256)throw Error('Emblem digest mismatch: '+t.id);
  return {id:t.id,asset:t.asset,sha256};
 });
}

export function verifyEmblemDirectory(types,root,bundle=false){
 const byPath=new Map(types.map(t=>[t.asset,t]));
 const base=realpathSync(root);
 return verifyEmblemSet(types,path=>{
  const t=byPath.get(path);
  // The pinned Genesis 1.6 bundle uses assets/environment/<type>.png.
  // Older handoff kits used assets/emblems/TYPE-XX-name.png; retain
  // that fallback only in bundle mode, never replace a bad canonical file.
  let target=resolve(base,path);
  let stat;try{stat=lstatSync(target);}catch(e){
   if(e.code!=='ENOENT')throw e;
   if(!bundle)return undefined;
   target=resolve(base,'assets/emblems/'+t.id.toLowerCase()+'-'+t.type+'.png');
   try{stat=lstatSync(target);}catch(e2){if(e2.code==='ENOENT')return undefined;throw e2;}
  }
  const inside=relative(base,realpathSync(target));
  if(!stat.isFile()||stat.size<1||stat.size>maxAssetSize||inside==='..'||inside.startsWith('../')||inside.startsWith('..\\')||isAbsolute(inside))throw Error('Invalid emblem file: '+t.id);
  return readFileSync(target);
 });
}
function run(root,bundle){
 const roster=JSON.parse(readFileSync(new URL('../../../docs/genetic-wars/card-roster.json',import.meta.url),'utf8'));
 return verifyEmblemDirectory(roster.types,root,bundle);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.length>2||(args.length===2&&args[0]!=='--bundle')||(args.length===1&&args[0]==='--bundle')){
  console.error('Usage: node games/genetic-wars/content/verify-emblems.mjs [game-root | --bundle bundle-root]');
  process.exitCode=2;
 }else{
  try{const result=run(args.at(-1)||resolve(dirname(fileURLToPath(import.meta.url)),'..'),args[0]==='--bundle');
   for(const row of result)console.log(row.id+' '+row.sha256+' '+row.asset);
   console.log('All seven approved emblem files match exactly.');
  }catch(error){console.error(error.message);process.exitCode=1;}
 }
}
