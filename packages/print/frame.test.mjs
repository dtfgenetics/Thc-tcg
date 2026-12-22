import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildFrame} from './frame.mjs';
const kinds=['strain','environment','equipment','pressure','back'];
for(const kind of kinds)test(kind+' frame geometry and committed SVG match',()=>{const svg=buildFrame(kind);assert.match(svg,/viewBox="0 0 1500 2100"/);assert.match(svg,/width="2.5in" height="3.5in"/);assert.equal(svg,readFileSync(new URL('./templates/'+kind+'.svg',import.meta.url),'utf8'));assert.ok(!svg.includes('<image'));});
test('unknown family fails',()=>assert.throws(()=>buildFrame('unknown')));
test('fronts contain no invented card data or emblems',()=>{for(const k of kinds.slice(0,4)){assert.ok(!buildFrame(k).includes('<text'));}});
