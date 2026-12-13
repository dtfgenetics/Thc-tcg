// Transport shape validation only; authorization and legality belong to the server.
export function parseCommand(raw){
 const invalid=()=>{throw new Error("INVALID_COMMAND")};
 const exact=(o,required,optional=[])=>o!==null&&typeof o==="object"&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype&&required.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>required.includes(k)||optional.includes(k));
 const id=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
 if(!exact(raw,["protocol","matchId","commandId","expectedVersion","action"])||raw.protocol!==1||!id(raw.matchId)||!id(raw.commandId)||!Number.isSafeInteger(raw.expectedVersion)||raw.expectedVersion<0)invalid();
 const a=raw.action;
 if(!a||typeof a.kind!=="string")invalid();
 const specs={
 draw:[[],[]],advance:[[],[]],pass:[[],[]],concede:[[],[]],
 deploy:[["cardId","position","ascend"],["replaceId","targetId"]],
 equip:[["cardId"],["targetId"]],
 environment:[["cardId"],[]],setPressure:[["cardId"],[]],
 pressure:[["cardId"],["targetId"]],
 position:[["unitId","position"],["targetId"]],
 attack:[["unitId"],["targetId"]]
 };
 if(!Object.hasOwn(specs,a.kind))invalid();
 const [required,optional]=specs[a.kind];
 if(!exact(a,["kind",...required],optional))invalid();
 for(const k of ["cardId","unitId","replaceId","targetId"])if(Object.hasOwn(a,k)&&!id(a[k]))invalid();
 if(Object.hasOwn(a,"position")&&!(a.kind==="deploy"?["attack","defense","hidden"]:["attack","defense"]).includes(a.position))invalid();
 if(a.kind==="deploy"&&(typeof a.ascend!=="boolean"||(a.ascend&&a.position==="hidden")))invalid();
 return {protocol:1,matchId:raw.matchId,commandId:raw.commandId,expectedVersion:raw.expectedVersion,action:{...a}};
}
