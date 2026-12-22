// Loopback-only prototype HTTP transport. Trusted host provisions per-match seat credentials.
// No account authentication or public TLS deployment is implied.
import {createServer} from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {createMatchService} from './match-service.mjs';
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
const digest=s=>createHash('sha256').update(s).digest('hex');
const errors={INVALID_COMMAND:400,INVALID_MATCH:400,STALE_VERSION:409,MATCH_FINISHED:409,ILLEGAL_ACTION:422,COMMAND_ID_CONFLICT:409,COMMAND_CAPACITY:429,MATCH_NOT_AVAILABLE:404,UNAUTHORIZED_SEAT:403,INVALID_TARGET:422};
function reply(res,status,payload){
 if(res.destroyed||res.writableEnded)return;
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
 res.end(JSON.stringify(payload));
}
export function createPrivateTransport({service=createMatchService(),now=Date.now,ttlMs=3600000,maxCredentials=512,maxBody=16384,requestsPerMinute=180}={}){
 for(const n of [ttlMs,maxCredentials,maxBody,requestsPerMinute])if(!Number.isSafeInteger(n)||n<=0)throw Error('INVALID_TRANSPORT_CONFIG');
 const credentials=new Map();
 function prune(){const t=now();for(const [key,c] of credentials)if(c.expires<=t)credentials.delete(key);}
 // Provisioning is deliberately host-only. No HTTP endpoint accepts seat or eligibility assignments.
 function provision({matchId,seats,decks,eligible=[false,false]}){
  prune();if(credentials.size+2>maxCredentials)throw Error('CREDENTIAL_CAPACITY');
  const result=service.create({matchId,seats,decks,eligible});
  const expires=now()+ttlMs;
  const grants=seats.map((principal,seat)=>{const token=randomBytes(32).toString('base64url');credentials.set(digest(token),{matchId,principal,expires,window:Math.floor(now()/60000),count:0});return {seat,token,expires};});
  return {...result,grants};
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
   if(route==='view'){req.resume();return reply(res,200,service.view(matchId,c.principal));}
   if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')){req.resume();return reply(res,415,{error:'UNSUPPORTED_MEDIA_TYPE'});}
   if(req.headers['content-length']!==undefined&&Number(req.headers['content-length'])>maxBody){req.resume();return reply(res,413,{error:'BODY_TOO_LARGE'});}
   // Drain an oversized body without retaining additional bytes. Request timeout bounds stalled streams.
   let total=0,chunks=[],tooLarge=false;
   for await(const chunk of req){total+=chunk.length;if(total>maxBody){tooLarge=true;chunks=[];}else if(!tooLarge)chunks.push(chunk);}
   if(tooLarge)return reply(res,413,{error:'BODY_TOO_LARGE'});
   let raw;try{raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return reply(res,400,{error:'INVALID_JSON'});}
   // Recheck expiry/revocation after awaiting the body, before mutating state.
   if(c.expires<=now()||credentials.get(digest(req.headers.authorization.slice(7)))!==c)return reply(res,401,{error:'UNAUTHORIZED'});
   return reply(res,200,service.dispatch(matchId,c.principal,raw));
  }catch(e){const code=Object.hasOwn(errors,e?.message)?e.message:'INTERNAL_ERROR';reply(res,errors[code]??500,{error:code});}
 }
 const server=createServer({requestTimeout:10000,headersTimeout:5000,keepAliveTimeout:2000,maxHeaderSize:8192},(req,res)=>{void handle(req,res);});
 server.maxRequestsPerSocket=100;
 // Only the host can start the listener, and this API always binds to loopback.
 function listen(port=0){return new Promise((resolve,reject)=>{const onError=e=>reject(e);server.once('error',onError);server.listen(port,'127.0.0.1',()=>{server.off('error',onError);resolve('http://127.0.0.1:'+server.address().port);});});}
 function close(){return new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
 return Object.freeze({provision,revoke,listen,close});
}
