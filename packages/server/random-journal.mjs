// Server-only random input journal. Persist the accepted command and its journal atomically.
// The caller owns secure RNG and transaction lifetime; never return the journal in a player view.
const bounds=(min,max)=>Number.isSafeInteger(min)&&Number.isSafeInteger(max)&&min<max;
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<max;
const limit=256;
/** Record actual bounded integer samples, including initial shuffle and Ascension. */
export function recordRandomInputs(source){
 if(typeof source!=='function')throw Error('INVALID_RANDOM_SOURCE');
 const entries=[];
 return {rng(min,max){if(!bounds(min,max)||entries.length>=limit)throw Error('INVALID_RANDOM_REQUEST');const value=source(min,max);if(!valid(value,min,max))throw Error('INVALID_RANDOM_RESULT');entries.push({min,max,value});return value;},entries:()=>entries.map(x=>({...x}))};
}
/** Reproduce accepted random calls exactly; reject changed call order, bounds and unused entries. */
export function replayRandomInputs(entries){
 if(!Array.isArray(entries)||entries.length>limit||entries.some(x=>!x||Object.keys(x).length!==3||!bounds(x.min,x.max)||!valid(x.value,x.min,x.max)))throw Error('INVALID_RANDOM_JOURNAL');
 const tape=entries.map(x=>({...x}));let index=0;
 return {rng(min,max){const r=tape[index];if(!r||r.min!==min||r.max!==max)throw Error('RANDOM_REPLAY_MISMATCH');index++;return r.value;},finish(){if(index!==tape.length)throw Error('RANDOM_REPLAY_UNUSED');}};
}
