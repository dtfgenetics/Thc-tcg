// Exact on-disk asset qualification. A metadata-only checkout is permitted, but partial imports fail.
import {readFileSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateArtwork} from '../packages/catalog/artwork.mjs';
const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const load=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const manifest=load('catalog/artwork-editions.json'),cards=load('vendor/genesis-1.6/cards.json'),roster=load('docs/genetic-wars/genesis-140-proposal.json');
const entries=[...manifest.artwork,...(manifest.supportArtwork??[])];
const present=entries.filter(e=>existsSync(resolve(root,e.path))).length;
const requireAll=process.argv.includes('--require-complete')||present>0;
if(requireAll&&present!==entries.length)throw Error('Incomplete artwork import: '+present+'/'+entries.length);
if(requireAll)validateArtwork(manifest,cards,roster,path=>{const base=path.startsWith('assets/environment/')?realpathSync(resolve(root,'vendor/genesis-1.6')):root;const file=resolve(base,path),actual=realpathSync(file),rel=relative(base,actual),stat=lstatSync(file);if(rel==='..'||rel.startsWith('..'+sep)||!stat.isFile()||stat.size>10*1024*1024)throw Error('Unsafe asset: '+path);return readFileSync(file);});
else validateArtwork(manifest,cards,roster);
console.log(JSON.stringify({expected:entries.length,present,complete:requireAll&&present===entries.length,scope:requireAll?'Verified review-art bytes and original emblems':'Metadata-only; art not imported'},null,2));
