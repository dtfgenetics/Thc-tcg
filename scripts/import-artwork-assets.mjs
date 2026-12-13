// Import verified art without modifying the frozen emblem source or overwriting other editions.
import {readFileSync,lstatSync,mkdirSync,writeFileSync,existsSync,realpathSync} from 'node:fs';
import {resolve,relative,sep,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateArtwork} from '../packages/catalog/artwork.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const read=p=>readFileSync(resolve(root,p));
const json=p=>JSON.parse(read(p));
const manifest=json('catalog/artwork-editions.json'),cards=json('vendor/genesis-1.6/cards.json'),roster=json('docs/genetic-wars/genesis-140-proposal.json');
if(!process.argv[2])throw Error('Usage: node scripts/import-artwork-assets.mjs /path/to/unpacked-asset-pack');
const source=realpathSync(process.argv[2]);
const safeRead=(base,path)=>{const target=resolve(base,path),actual=realpathSync(target),rel=relative(base,actual),stat=lstatSync(target);if(rel==='..'||rel.startsWith('..'+sep)||!stat.isFile()||stat.size>10*1024*1024)throw Error('Unsafe asset: '+path);return readFileSync(target);};
const vendor=realpathSync(resolve(root,'vendor/genesis-1.6'));
const buffers=new Map();
const counts=validateArtwork(manifest,cards,roster,path=>{const data=safeRead(path.startsWith('assets/environment/')?vendor:source,path);buffers.set(path,data);return data;});
// Preflight all destination collisions before any write. Identical files are idempotent.
for(const e of [...manifest.artwork,...(manifest.supportArtwork??[])]){const target=resolve(root,e.path);if(existsSync(target)&&!safeRead(root,e.path).equals(buffers.get(e.path)))throw Error('Conflicting existing asset: '+e.path);}
let imported=0;for(const e of [...manifest.artwork,...(manifest.supportArtwork??[])]){const target=resolve(root,e.path);if(existsSync(target))continue;mkdirSync(dirname(target),{recursive:true});writeFileSync(target,buffers.get(e.path),{flag:'wx'});imported++;}
console.log(JSON.stringify({imported,verified:counts,scope:'Review artwork only; inspect git diff before committing'},null,2));
