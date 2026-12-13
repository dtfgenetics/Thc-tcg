const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
let ui=read('ui.html');const code=read('engine.js'),card=read('card-contract.js');
const globals=['GW_RULES','GW_CATALOG','GW_MASTER'].map((k,i)=>`globalThis.${k}=${read(['rules.json','cards.json','master.json'][i]).replace(/<\/script/gi,'<\\/script')};`).join('\n');
ui=ui.replace('</style>',read('card-contract.css')+'</style>').replace('<script>/* ENGINE */</script>',`<script>${globals}\n${code}\n${card}</script>`);
fs.writeFileSync(path.join(__dirname,'index.html'),ui);
