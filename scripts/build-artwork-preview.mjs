// Build a local artwork-enabled hot-seat preview from the unmodified imported runtime.
import {readFileSync,lstatSync,mkdirSync,writeFileSync,copyFileSync,renameSync,rmSync,existsSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {validateArtwork,artworkMetadata,buildArtworkPreview} from '../packages/catalog/artwork.mjs';
import {approvedPlaytestOverlay,buildApprovedPreview} from '../packages/catalog/approved-playtest.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const read=p=>readFileSync(resolve(root,p));
const parse=p=>JSON.parse(read(p));
const manifest=parse('catalog/artwork-editions.json'),roster=parse('docs/genetic-wars/genesis-140-proposal.json');
const cards=parse('vendor/genesis-1.6-runtime/cards.json');
const blob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
if(blob(read('docs/genetic-wars/genesis-140-proposal.json'))!==manifest.sourceRosterBlob||blob(read('vendor/genesis-1.6-runtime/cards.json'))!==manifest.sourceRuntimeBlob)throw Error('Source changed: reconcile before building');
if(!process.argv[2])throw Error('Usage: node scripts/build-artwork-preview.mjs /path/to/unpacked-asset-pack');
const pack=realpathSync(process.argv[2]),out=resolve(root,'dist/artwork-preview'),temp=out+'.tmp';
if(existsSync(out)||existsSync(temp))throw Error('Output exists; move it aside before rebuilding');
const readAsset=path=>{const file=resolve(pack,path),rel=relative(pack,realpathSync(file));const stat=lstatSync(file);if(rel==='..'||rel.startsWith('..'+sep)||!stat.isFile()||stat.size>10*1024*1024)throw Error('Unsafe asset path: '+path);return readFileSync(file);};
const counts=validateArtwork(manifest,cards,roster,readAsset);
const data=artworkMetadata(manifest,cards,roster);
const approval=parse('catalog/approved-playtest-cards.json');
const overlay=approvedPlaytestOverlay(approval,data,cards);
const html=buildApprovedPreview(buildArtworkPreview(read('vendor/genesis-1.6-runtime/index.html').toString('utf8'),overlay.data),overlay);
try{mkdirSync(temp,{recursive:true});for(const e of [...manifest.artwork,...manifest.emblems]){const file=resolve(temp,e.path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,readAsset(e.path));}writeFileSync(resolve(temp,'index.html'),html);renameSync(temp,out);}catch(e){rmSync(temp,{recursive:true,force:true});throw e;}
console.log(JSON.stringify({counts:{...counts,playableArtwork:counts.playableArtwork+overlay.added.length,previewArtwork:counts.previewArtwork-overlay.added.length},output:out,mode:'local prototype; no release approval'},null,2));
