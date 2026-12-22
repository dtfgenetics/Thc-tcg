// Trusted server-side runtime: same registered effects and approved-card overlay as the local game.
// Only checked-in source is compiled; never accept JavaScript or card definitions from a client.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {effectCatalog,extendEngineSource} from './registered-effects.mjs';
import {artworkMetadata} from '../catalog/artwork.mjs';
import {approvedPlaytestOverlay} from '../catalog/approved-playtest.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const manifest=json('catalog/artwork-editions.json');
const source=read('vendor/genesis-1.6/engine.js');
const cardsBytes=read('vendor/genesis-1.6/cards.json');
const rosterBytes=read('docs/genetic-wars/genesis-140-proposal.json');
if(blob(source)!=='ef200a779a412f9362140a209d9417d169006e62'||blob(cardsBytes)!==manifest.sourceRuntimeBlob||blob(rosterBytes)!==manifest.sourceRosterBlob)throw Error('Integrated runtime source mismatch');
const cards=JSON.parse(cardsBytes),roster=JSON.parse(rosterBytes),rules=json('vendor/genesis-1.6/rules.json');
const overlay=approvedPlaytestOverlay(json('catalog/approved-playtest-cards.json'),artworkMetadata(manifest,cards,roster),cards);
const derived=[...effectCatalog(cards),...overlay.added];
const module={exports:{}};
const load=p=>{if(p==='./rules.json')return rules;if(p==='./cards.json')return derived;throw Error('Unexpected runtime dependency');};
new Function('module','require',extendEngineSource(source.toString('utf8')))(module,load);
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;};
export const engine=freeze(module.exports);
