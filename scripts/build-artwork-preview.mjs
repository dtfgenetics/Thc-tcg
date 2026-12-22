// Build a local artwork-enabled hot-seat preview from the unmodified imported runtime.
import {readFileSync,lstatSync,mkdirSync,writeFileSync,renameSync,rmSync,existsSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateArtwork} from '../packages/catalog/artwork.mjs';
import {validateSheetArchive,buildSheetGallery} from '../packages/catalog/sheet-archive.mjs';
import {buildDeckEditorPreview} from '../packages/catalog/deck-editor.mjs';
import {integratedPreview} from '../packages/catalog/integrated-preview.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const read=p=>readFileSync(resolve(root,p));
const parse=p=>JSON.parse(read(p));
const manifest=parse('catalog/artwork-editions.json'),roster=parse('docs/genetic-wars/genesis-140-proposal.json');
const cards=parse('vendor/genesis-1.6/cards.json');
const blob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
if(blob(read('docs/genetic-wars/genesis-140-proposal.json'))!==manifest.sourceRosterBlob||blob(read('vendor/genesis-1.6/cards.json'))!==manifest.sourceRuntimeBlob)throw Error('Source changed: reconcile before building');
if(!process.argv[2])throw Error('Usage: node scripts/build-artwork-preview.mjs /path/to/unpacked-asset-pack');
const pack=realpathSync(process.argv[2]),out=resolve(root,'dist/artwork-preview'),temp=out+'.tmp';
if(existsSync(out)||existsSync(temp))throw Error('Output exists; move it aside before rebuilding');
const readAsset=path=>{const base=path.startsWith('assets/environment/')?realpathSync(resolve(root,'vendor/genesis-1.6')):pack;const file=resolve(base,path),rel=relative(base,realpathSync(file));const stat=lstatSync(file);if(rel==='..'||rel.startsWith('..'+sep)||!stat.isFile()||stat.size>10*1024*1024)throw Error('Unsafe asset path: '+path);return readFileSync(file);};
const counts=validateArtwork(manifest,cards,roster,readAsset);
const approval=parse('catalog/approved-playtest-cards.json');
const result=integratedPreview({html:read('vendor/genesis-1.6/index.html').toString('utf8'),engine:read('vendor/genesis-1.6/engine.js').toString('utf8'),cards,roster,manifest,approval});
const sheetArchive=parse('catalog/sheet-intake-20261213.json');
validateSheetArchive(sheetArchive,cards,read);
const html=buildSheetGallery(buildDeckEditorPreview(result.html),sheetArchive,cards);
try{mkdirSync(temp,{recursive:true});for(const e of [...manifest.artwork,...(manifest.supportArtwork??[]),...manifest.emblems]){const file=resolve(temp,e.path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,readAsset(e.path));}for(const s of sheetArchive.sheets){const file=resolve(temp,s.path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,read(s.path));}writeFileSync(resolve(temp,'index.html'),html);renameSync(temp,out);}catch(e){rmSync(temp,{recursive:true,force:true});throw e;}
console.log(JSON.stringify({counts:{...counts,playableArtwork:counts.playableArtwork+result.added,previewArtwork:counts.previewArtwork-result.added},registeredEffects:result.registeredEffects,output:out,mode:'local prototype; no release approval'},null,2));
