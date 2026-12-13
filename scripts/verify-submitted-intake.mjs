import {verifyIntakePackage,readSubmittedIntake,suggestRosterLinks} from '../packages/catalog/submitted-intake.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const dir=process.argv[2];if(!dir)throw Error('Usage: node scripts/verify-submitted-intake.mjs <extracted package asset directory> [mapping-output.json]');
console.log(verifyIntakePackage(dir));
if(process.argv[3]){
 const roster=JSON.parse(readFileSync(new URL('../docs/genetic-wars/genesis-1.6-runtime-register.json',import.meta.url),'utf8'));
 writeFileSync(process.argv[3],JSON.stringify(suggestRosterLinks(readSubmittedIntake(),roster),null,2)+'\n',{flag:'wx'});
}
