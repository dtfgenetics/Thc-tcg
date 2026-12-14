import {startPracticeWeb} from '../packages/server/practice-web.mjs';
const web=await startPracticeWeb({port:process.argv[2]===undefined?0:Number(process.argv[2])});console.log('Open this private local URL in your browser: '+web.launchUrl);console.log('Loopback only. Stop with Ctrl+C.');
