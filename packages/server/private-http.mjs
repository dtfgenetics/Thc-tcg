// Loopback-only prototype HTTP transport. Trusted host provisions per-match seat credentials.
// No account authentication or public TLS deployment is implied.
import {createServer} from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {createMatchService} from './match-service.mjs';
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
const digest=s=>createHash('sha256').update(s).digest('hex');
const errors={INVALID_COMMAND:400,INVALID_MATCH:400,MATCH_RUNTIME_UNAVAILABLE:409,MATCH_STORAGE_UNAVAILABLE:503,STALE_VERSION:409,MATCH_FINISHED:409,ILLEGAL_ACTION:422,COMMAND_ID_CONFLICT:409,COMMAND_CAPACITY:429,MATCH_NOT_AVAILABLE:404,UNAUTHORIZED_SEAT:403,INVALID_TARGET:422};
function reply(res,status,payload){
 if(res.destroyed||res.writableEnded)return;
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
 res.end(JSON.stringify(payload));
}
export function createPrivateTransport({service=createMatchService(),savedDecks=false,now=Date.now,ttlMs=3600000,maxCredentials=512,maxBody=16384,requestsPerMinute=180}={}){
 for(const n of [ttlMs,maxCredentials,maxBody,requestsPerMinute])if(!Number.isSafeInteger(n)||n<=0)throw Error('INVALID_TRANSPORT_CONFIG');
 const credentials=new Map();
 let reserved=0;
 function prune(){const t=now();for(const [key,c] of credentials)if(c.expires<=t)credentials.delete(key);}
 function reserve(){
  prune();
  if(credentials.size+reserved+2>maxCredentials)throw Error('CREDENTIAL_CAPACITY');
  reserved+=2;
 }
 function grant(matchId,principals){
  const t=now(),expires=t+ttlMs;
  return principals.map((principal,seat)=>{
   const token=randomBytes(32).toString('base64url');
   credentials.set(digest(token),{matchId,principal,expires,window:Math.floor(t/60000),count:0});
   return {seat,token,expires};
  });
 }
 // Trusted host methods only. No HTTP endpoint can provision a seat or rotate grants.
 function provision(input){
  if(savedDecks)return provisionSaved(input);
  reserve();
  try{
   const {matchId,seats,decks,eligible=[false,false]}=input;
   const result=service.create({matchId,seats,decks,eligible});
   return {...result,grants:grant(matchId,seats)};
  }finally{reserved-=2;}
 }
 async function provisionSaved({matchId,releaseId,seats}){
  reserve();
  try{
   if(!Array.isArray(seats)||seats.length!==2)throw Error('INVALID_SEATS');
   const saved=seats.map(x=>({userId:x?.userId,deckId:x?.deckId,revision:x?.revision}));
   const result=await service.create({matchId,releaseId,seats:saved});
   return {...result,grants:grant(matchId,saved.map(x=>x.userId))};
  }finally{reserved-=2;}
 }
 // A restarted process has no old capabilities. Check the persisted seats
 // before issuing fresh grants; never store bearer secrets with match state.
 async function reconnect({matchId,seats}){
  if(!savedDecks)throw Error('RECONNECT_UNAVAILABLE');
  if(!id(matchId)||!Array.isArray(seats)||seats.length!==2||seats.some(x=>typeof x!=='string'||!x||x.length>128)||seats[0]===seats[1])throw Error('INVALID_SEATS');
  const principals=[...seats];
  reserve();
  try{
   for(let i=0;i<2;i++){
    const snapshot=await service.view(matchId,principals[i]);
    if(snapshot?.view?.seat!==i)throw Error('INVALID_SEATS');
   }
   for(const [key,entry] of credentials)if(entry.matchId===matchId)credentials.delete(key);
   return {matchId,grants:grant(matchId,principals)};
  }finally{reserved-=2;}
 }
 function revoke(token){return typeof token==='string'&&credentials.delete(digest(token));}
 function authenticate(req,matchId){
  const h=req.headers.authorization;
  if(typeof h!=='string'||!/^Bearer [A-Za-z0-9_-]{43}$/.test(h))return null;
  const key=digest(h.slice(7)),c=credentials.get(key);
  if(!c)return null;
  const t=now();if(c.expires<=t){credentials.delete(key);return null;}
  if(c.matchId!==matchId)return null;
  const w=Math.floor(t/60000);if(c.window!==w){c.window=w;c.count=0;}
  if(c.count>=requestsPerMinute)return false;
  c.count++;return c;
 }
 async function handle(req,res){
  try{
   // Exact paths only. No query-string credentials, permissive CORS, or browser cookies.
   const m=/^\/v1\/matches\/([A-Za-z0-9_-]{1,80})\/(view|commands)$/.exec(req.url??'');
   if(!m||!id(m[1])){req.resume();return reply(res,404,{error:'NOT_FOUND'});}
   const [,matchId,route]=m,method=route==='view'?'GET':'POST';
   if(req.method!==method){req.resume();res.setHeader('Allow',method);return reply(res,405,{error:'METHOD_NOT_ALLOWED'});}
   if(req.headers.origin!==undefined){req.resume();return reply(res,403,{error:'ORIGIN_NOT_ALLOWED'});}
   const c=authenticate(req,matchId);
   if(c===false){req.resume();return reply(res,429,{error:'RATE_LIMIT'});}
   if(!c){req.resume();return reply(res,401,{error:'UNAUTHORIZED'});}
   if(route==='view'){req.resume();return reply(res,200,await service.view(matchId,c.principal));}
   if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')){req.resume();return reply(res,415,{error:'UNSUPPORTED_MEDIA_TYPE'});}
   if(req.headers['content-length']!==undefined&&Number(req.headers['content-length'])>maxBody){req.resume();return reply(res,413,{error:'BODY_TOO_LARGE'});}
   // Drain an oversized body without retaining additional bytes. Request timeout bounds stalled streams.
   let total=0,chunks=[],tooLarge=false;
   for await(const chunk of req){total+=chunk.length;if(total>maxBody){tooLarge=true;chunks=[];}else if(!tooLarge)chunks.push(chunk);}
   if(tooLarge)return reply(res,413,{error:'BODY_TOO_LARGE'});
   let raw;try{raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return reply(res,400,{error:'INVALID_JSON'});}
   // Recheck expiry/revocation after awaiting the body, before mutating state.
   if(c.expires<=now()||credentials.get(digest(req.headers.authorization.slice(7)))!==c)return reply(res,401,{error:'UNAUTHORIZED'});
   return reply(res,200,await service.dispatch(matchId,c.principal,raw));
  }catch(e){const code=Object.hasOwn(errors,e?.message)?e.message:'INTERNAL_ERROR';reply(res,errors[code]??500,{error:code});}
 }
 const server=createServer({requestTimeout:10000,headersTimeout:5000,keepAliveTimeout:2000,maxHeaderSize:8192},(req,res)=>{void handle(req,res);});
 server.maxRequestsPerSocket=100;
 // Only the host can start the listener, and this API always binds to loopback.
 function listen(port=0){return new Promise((resolve,reject)=>{const onError=e=>reject(e);server.once('error',onError);server.listen(port,'127.0.0.1',()=>{server.off('error',onError);resolve('http://127.0.0.1:'+server.address().port);});});}
 function close(){return new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
 return Object.freeze({provision,reconnect,revoke,listen,close});
}
