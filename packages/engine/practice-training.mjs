// Accepted human practice actions only; no reward or release authority.
export function recordTrainingProgress(previous,action,after){
 const next=new Set(previous);
 if(['draw','deploy','attack','equip','environment','position','setPressure','pressure','pass'].includes(action.kind))next.add(action.kind);
 // The command must already have been accepted by the authoritative adapter.
 // Ascension is an optional milestone, independent of ordinary deployment.
 if(action.kind==='deploy'&&action.ascend===true)next.add('ascension');
 if(after.result&&action.kind!=='concede'&&!/concession/i.test(after.result))next.add('finish');
 return [...next];
}
