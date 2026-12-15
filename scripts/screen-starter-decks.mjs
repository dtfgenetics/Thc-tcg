import {readFileSync} from 'node:fs';
import {engine} from '../packages/engine/integrated-runtime.mjs';
import {validateStarterDecks,runStarterScreen} from '../packages/catalog/starter-deck-screen.mjs';
const d=JSON.parse(readFileSync(new URL('../catalog/starter-decks.json',import.meta.url)));validateStarterDecks(engine,d.decks);console.log(JSON.stringify(runStarterScreen(engine,d.decks,4),null,2));
