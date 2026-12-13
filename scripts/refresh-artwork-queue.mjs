// Recompute the artwork queue from source-controlled metadata. No binary or approval mutation.
import {readFileSync,writeFileSync} from 'node:fs';
import {artworkQueue} from '../packages/catalog/artwork-queue.mjs';
const root=new URL('../',import.meta.url),read=p=>JSON.parse(readFileSync(new URL(p,root),'utf8'));
const path='catalog/missing-artwork-queue.json';
const report=artworkQueue({cards:read('vendor/genesis-1.6/cards.json'),roster:read('docs/genetic-wars/genesis-140-proposal.json'),manifest:read('catalog/artwork-editions.json'),approval:read('catalog/approved-playtest-cards.json'),sharedAssets:read(path).sharedAssets});
if(process.argv.includes('--write'))writeFileSync(new URL(path,root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({counts:report.counts,missingTotal:report.queue.length,updated:process.argv.includes('--write')},null,2));
