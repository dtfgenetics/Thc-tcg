// Local practice transport only; never bind publicly or grant ownership.
import {createServer} from 'node:http';
import {randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildReviewArtwork} from './practice-artwork.mjs';
import {engine} from '../engine/integrated-runtime.mjs';
import {createPracticeSession} from '../engine/practice-session.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const decks=JSON.parse(read('catalog/starter-decks.json')).decks;
const types=new Set(['tropical','berry','sweet','gas','frost','earth','forest']);
const files=new Map([['/',['text/html; charset=utf-8',read('apps/web/practice/index.html')]],['/arena.css',['text/css; charset=utf-8',read('apps/web/practice/arena.css')]],['/arena.mjs',['text/javascript; charset=utf-8',read('apps/web/practice/arena.mjs')]],...[...types].map(t=>['/emblems/'+t+'.png',['image/png',read('vendor/genesis-1.6/assets/environment/'+t+'.png')]])]);
const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
const json=p=>JSON.parse(read(p));
function localArt(path){
 const file=resolve(root,path);
 try{
  const actual=realpathSync(file),rel=relative(root,actual),stat=lstatSync(file);
  if(rel==='..'||rel.startsWith('..'+sep)||!stat.isFile()||stat.size>10*1024*1024)throw Error('REVIEW_ART_PATH');
  return readFileSync(actual);
 }catch(e){if(e.code==='ENOENT')return null;throw e;}
}
const reviewArt=buildReviewArtwork({manifest:json('catalog/artwork-editions.json'),baseCards:json('vendor/genesis-1.6/cards.json'),roster:json('docs/genetic-wars/genesis-140-proposal.json'),approval:json('catalog/approved-playtest-cards.json'),runtimeCards:engine.cards,readAsset:localArt});
for(const a of reviewArt.values())files.set(a.url,['image/webp',a.bytes]);
const catalog={artCoverage:{verifiedReview:reviewArt.size,scope:'local_review_only'},decks:decks.map(({type,name,playstyle})=>({type,name,playstyle})),cards:Object.fromEntries(engine.cards.map(c=>[c.id,{name:c.name,generation:c.generation??'',category:c.type,types:c.environmentTypes??[],atk:c.atk??null,def:c.def??null,effect:c.text??'',artwork:reviewArt.get(c.id)?.url??null}]))};
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
function send(res,status,x,mime='application/json; charset=utf-8'){res.writeHead(status,{...headers,'Content-Type':mime});res.end(mime.startsWith('application/json')?JSON.stringify(x):x);}
async function body(req){if(req.headers['content-type']!=='application/json')throw Error('BAD_BODY');let n=0;const parts=[];for await(const c of req){n+=c.length;if(n>8192)throw Error('BODY_LIMIT');parts.push(c);}return JSON.parse(Buffer.concat(parts).toString('utf8'));}
export async function startPracticeWeb({port=0,rng=randomInt}={}){
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('Invalid port');
 const token=randomBytes(32).toString('hex');let match=null,origin,working=false;
 const server=createServer(async(req,res)=>{
  try{
   if(req.headers.host!==new URL(origin).host||(req.headers.origin&&req.headers.origin!==origin)||req.headers['sec-fetch-site']==='cross-site'){send(res,403,{error:'FORBIDDEN_ORIGIN'});return;}
   const path=req.url;
   if(req.method==='GET'&&files.has(path)){const [mime,bytes]=files.get(path);send(res,200,bytes,mime);return;}
   if(!['/api/catalog','/api/state','/api/start','/api/action'].includes(path)){send(res,404,{error:'NOT_FOUND'});return;}
   const supplied=req.headers.authorization??'',expected='Bearer '+token;
   if(typeof supplied!=='string'||Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected))){send(res,401,{error:'UNAUTHORIZED'});return;}
   if(req.method==='GET'&&path==='/api/catalog'){send(res,200,catalog);return;}
   if(req.method==='GET'&&path==='/api/state'){if(!match){send(res,409,{error:'NO_MATCH'});return;}send(res,200,match.snapshot());return;}
   if(req.method!=='POST'||!['/api/start','/api/action'].includes(path)){send(res,405,{error:'METHOD_NOT_ALLOWED'});return;}
   if(working){send(res,409,{error:'BUSY'});return;}working=true;
   try{
    const b=await body(req);
    if(path==='/api/start'){
     if(!exact(b,['human','opponent','difficulty','ascension'])||!types.has(b.human)||!types.has(b.opponent)||!['beginner','standard','advanced'].includes(b.difficulty)||typeof b.ascension!=='boolean'){send(res,400,{error:'INVALID_SETTINGS'});return;}
     const pick=t=>decks.find(d=>d.type===t).cardIds;
     match=createPracticeSession({matchId:'local_'+randomBytes(12).toString('hex'),decks:[pick(b.human),pick(b.opponent)],difficulty:b.difficulty,eligible:[b.ascension,b.ascension],rng});send(res,200,match.snapshot());return;
    }
    if(!match){send(res,409,{error:'NO_MATCH'});return;}
    if(!exact(b,['matchId','expectedVersion','action'])||!Number.isSafeInteger(b.expectedVersion)||b.expectedVersion<0){send(res,400,{error:'INVALID_COMMAND'});return;}
    if(b.matchId!==match.snapshot().view.matchId){send(res,409,{error:'STALE_MATCH'});return;}
    try{send(res,200,match.play({expectedVersion:b.expectedVersion,action:b.action}));}catch(e){send(res,e.message==='STALE_VERSION'?409:400,{error:e.message==='STALE_VERSION'?'STALE_VERSION':'ILLEGAL_ACTION'});}
   }finally{working=false;}
  }catch(e){if(!res.headersSent)send(res,e.message==='BODY_LIMIT'?413:400,{error:e.message==='BODY_LIMIT'?'BODY_LIMIT':'BAD_REQUEST'});else res.end();}
 });
 server.requestTimeout=10000;server.headersTimeout=5000;server.maxHeadersCount=40;
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});origin='http://127.0.0.1:'+server.address().port;
 return {origin,launchUrl:origin+'/#'+token,close:()=>new Promise((ok,fail)=>server.close(e=>e?fail(e):ok()))};
}
