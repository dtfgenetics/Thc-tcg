// Prototype AI. Pure scoring of authorized actions; no private session or RNG inputs.
export function choosePracticeAction(view,actions,db,difficulty="standard"){
 if(!["beginner","standard","advanced"].includes(difficulty))throw Error("Invalid difficulty");
 if(view.result)return null;
 const available=actions.filter(a=>a.kind!=="concede");
 if(!available.length)return null;
 const p=view.players[view.seat],o=view.players[1-view.seat];
 const own=h=>p.field.find(x=>x.handle===h),opp=h=>o.field.find(x=>x.handle===h);
 const card=h=>db[[...p.hand,...p.set].find(x=>x.handle===h)?.cardId];
 const val=(u,k)=>u?.[k]??2100;
 const boost=(id,units)=>{const op=db[id]?.operation?.typeBoosts??{};return units.reduce((s,u)=>s+(u.position==="hidden"?0:(db[u.cardId]?.environmentTypes??[]).reduce((n,t)=>n+(op[t]?.atk??0)+(op[t]?.def??0),0)),0);};
 const threat=u=>u?Math.max(val(u,"atk"),val(u,"def")):0;
 function score(a){
  const c=card(a.cardId),u=own(a.unitId),t=opp(a.targetId),e=c?.effect;
  switch(a.kind){
   case "draw":return 1000;
   case "advance":case "pass":return 0;
   case "deploy":{
    const replaced=own(a.replaceId),atk=c.atk,def=c.def;
    let v=60+(atk+def-4000)/100+(difficulty==="beginner"?0:(["dream","renew","freeze","resin","acid"].includes(e)?4:0));
    if(replaced){if(replaced.ascension)return -200;v-=55;v+=(atk+def-val(replaced,"atk")-val(replaced,"def"))/80;}
    if(a.position==="attack")v+=5+(atk-def)/100;
    else if(a.position==="defense")v+=difficulty==="beginner"?-4:Math.max(0,(Math.max(0,...o.field.map(x=>val(x,"atk")))-atk)/100)+(def-atk)/150;
    else v-=18;
    if(a.ascend)v+=difficulty==="beginner"?5:difficulty==="standard"?16:(o.field.some(x=>x.ascension)?22:12);
    return v;
   }
   case "environment":{
    if(view.pending)return -10;
    const old=view.environment?.cardId;
    if(c.id===old)return -30;
    const current=boost(old,p.field)-boost(old,o.field),next=boost(c.id,p.field)-boost(c.id,o.field);
    return (next-current)/80-2;
   }
   case "equip":{
    const target=own(a.targetId);
    if(["heal","e10"].includes(e))return p.lp<=9200?19:-5;
    if(e==="revive")return 35;
    if(e==="cleanse"||e==="e11")return p.pressure||o.pressure?22:-5;
    if(e==="e15")return p.field.length&&p.field.some(x=>val(x,"atk")<(db[x.cardId]?.atk??0)||val(x,"def")<(db[x.cardId]?.def??0))?15:-5;
    if(e==="restore")return 21;
    return target?14+(target.ascension?6:0):-5;
   }
   case "pressure":{
    if(view.pending?.kind==="deploy")return 45;
    const attacker=opp(view.pending?.attacker),target=own(view.pending?.target);
    const risk=attacker?val(attacker,"atk")-(target?val(target,target.position==="attack"?"atk":"def"):0):0;
    if(["godfall","eradicate","p09","p10","p11","extinction"].includes(e))return 35+(attacker?.ascension?15:0);
    if(["barrier","p13"].includes(e))return risk>0?18+risk/200:-5;
    if(c?.operation?.kind==="persistentLoss"||e==="p12")return o.field.length>p.field.length?12:-10;
    return -5;
   }
   case "attack":{
    if(!t)return 50+val(u,"atk")/100;
    const defense=t.position!=="attack",delta=val(u,"atk")-val(t,defense?"def":"atk");
    const bonus=difficulty==="beginner"?0:({venom:defense?400:0,smash:defense?200:0,solar:defense?0:400}[db[u.cardId]?.effect]??0);
    return delta+bonus>0?28+(delta+bonus)/100:delta+bonus===0&&threat(t)>threat(u)?8:-10;
   }
   case "position":{
    if(u.position==="hidden")return 20;
    if(difficulty==="beginner")return -5;
    if(view.phase==="battle"&&a.position==="attack"&&(!o.field.length||o.field.some(t=>val(u,"atk")>val(t,t.position==="attack"?"atk":"def"))))return 8;
    if(view.phase==="battle"&&a.position==="defense"&&o.field.some(t=>val(t,"atk")>val(u,"atk"))&&val(u,"def")>val(u,"atk"))return 4;
    return -5;
   }
   case "setPressure":return -5; // hand reactions already legal; don't spend a turn setting without a benefit.
   default:return -100;
  }
 }
 let best=available[0],bestScore=score(best);
 for(const a of available.slice(1)){const s=score(a);if(s>bestScore){best=a;bestScore=s;}}
 return {...best};
}
