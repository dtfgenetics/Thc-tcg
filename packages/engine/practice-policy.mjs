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
 // Estimate visible value only. Unknown opposing units get a fixed estimate,
 // never a lookup by private identity. These are policy weights, not rules.
 const weight=u=>u?12+threat(u)/180+(u.ascension?16:0)+(u.equipment?.length??0)*2:0;
 const advanced=difficulty==="advanced", tactical=difficulty!=="beginner";
 const matches=(id,cardId)=>{const op=db[id]?.operation?.typeBoosts??{};return [...new Set(db[cardId]?.environmentTypes??[])].reduce((sum,t)=>sum+(op[t]?.atk??0)+(op[t]?.def??0),0);};
 const potential=id=>Math.max(0,...p.hand.filter(x=>db[x.cardId]?.type==="Strain").map(x=>matches(id,x.cardId)));
 const pendingKinds=new Set((view.pending?.stack??[]).filter(r=>r.owner===view.seat).map(r=>db[r.cardId]?.effect));
 const cancels=pendingKinds.has("barrier")||pendingKinds.has("p13")||pendingKinds.has("p11");
 const visibleShield=u=>u?.equipment?.includes("E08")||db[u?.cardId]?.effect==="bubble";
 const banishWard=u=>u?.equipment?.includes("E12");
 const removalWeight=u=>banishWard(u)?weight(u)*0.15:weight(u);
 const total=(units,fn=weight)=>units.reduce((sum,u)=>sum+fn(u),0);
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
    if(tactical&&a.position!=="hidden"){const env=view.environment?.cardId;v+=matches(env,c.id)/100;const target=opp(a.targetId);if(target&&["resin","freeze","acid"].includes(e))v+=weight(target)/5;}
    if(advanced&&a.position==="attack"&&!a.ascend&&o.field.some(x=>val(x,"atk")>atk+800)&&def>atk)v-=8;
    return v;
   }
   case "environment":{
    if(view.pending)return -10;
    const old=view.environment?.cardId;
    if(c.id===old)return -30;
    const current=boost(old,p.field)-boost(old,o.field),next=boost(c.id,p.field)-boost(c.id,o.field);
    const future=tactical&&p.field.length<3&&["equipment","deploy"].includes(view.phase)?(potential(c.id)-potential(old))*.65:0;
    return (next-current+future)/80-2;
   }
   case "equip":{
    const target=own(a.targetId);
    if(["heal","e10"].includes(e))return p.lp<=9200?19:-5;
    if(e==="revive")return 35;
    if(e==="cleanse"||e==="e11"){
     if(!tactical)return p.pressure||o.pressure?22:-5;
     const pressure=e==="cleanse"?(p.pressure??o.pressure):a.targetId===p.pressureHandle?p.pressure:o.pressure;
     const op=db[pressure]?.operation;
     if(op?.kind==="persistentLoss"||op?.kind==="persistentBanishZeroDef")return total(p.field)>total(o.field)+5?24:-9;
     return -5;
    }
    if(e==="e15")return p.field.length&&p.field.some(x=>val(x,"atk")<(db[x.cardId]?.atk??0)||val(x,"def")<(db[x.cardId]?.def??0))?15:-5;
    if(e==="restore")return 21;
    if(advanced&&target){
     if(e==="e08"||e==="e12")return 10+weight(target)/4;
     if(e==="blade"||e==="e13")return 12+(target.position==="attack"?5:0)+weight(target)/6;
     if(e==="armor"||e==="e14")return 10+(target.position==="defense"?6:0)+weight(target)/6;
    }
    return target?14+(target.ascension?6:0):-5;
   }
   case "pressure":{
    if(!tactical){
     if(view.pending?.kind==="deploy")return 45;
     const attacker=opp(view.pending?.attacker),target=own(view.pending?.target);
     const risk=attacker?val(attacker,"atk")-(target?val(target,target.position==="attack"?"atk":"def"):0):0;
     if(["godfall","eradicate","p09","p10","p11","extinction"].includes(e))return 35+(attacker?.ascension?15:0);
     if(["barrier","p13"].includes(e))return risk>0?18+risk/200:-5;
     return c?.operation?.kind==="persistentLoss"||e==="p12"?o.field.length>p.field.length?12:-10:-5;
    }
    if(view.pending?.kind==="deploy")return e==="p10"?15+total(o.field,removalWeight):e==="eradicate"?40:-5;
    const attacker=opp(view.pending?.attacker),target=own(view.pending?.target);
    const risk=attacker?val(attacker,"atk")-(target?val(target,target.position==="attack"?"atk":"def"):0):0;
    const direct=!view.pending?.target,lethal=direct&&attacker&&val(attacker,"atk")>=p.lp;
    if(e==="extinction"||e==="godfall"){
     if(pendingKinds.has(e))return -20;
     const affected=units=>e==="extinction"?units:units.filter(u=>u.ascension);
     return total(affected(o.field),removalWeight)-total(affected(p.field),removalWeight)-9+(lethal&&!banishWard(attacker)?100:0);
    }
    if(e==="p11")return cancels||banishWard(attacker)?-8:20+weight(attacker)+(lethal?100:0);
    if(e==="p09")return cancels?-8:risk>0?12+Math.min(risk,2000)/140+(lethal?25:0):-8;
    if(["barrier","p13"].includes(e))return cancels?-20:risk>=0?12+risk/160+(lethal?100:0)+(target?weight(target)/4:0):-8;
    if(c?.operation?.kind==="persistentLoss"||e==="p12")return total(o.field)>total(p.field)+12?13:-10;
    return -5;
   }
   case "attack":{
    if(!t)return 50+val(u,"atk")/100+(tactical&&val(u,"atk")>=o.lp?150:0);
    const defense=t.position!=="attack",delta=val(u,"atk")-val(t,defense?"def":"atk");
    const bonus=tactical?({venom:defense?400:0,smash:defense?200:0,solar:defense?0:400}[db[u.cardId]?.effect]??0):0;
    if(!tactical)return delta>0?28+delta/100:delta===0&&threat(t)>threat(u)?8:-10;
    const de=db[t.cardId]?.effect;
    // Assume unrevealed one-use protection might still be available. Never inspect private flags.
    const resistance=(de==="illusion"?400:0)+(defense&&de==="royal"?400:0)+(de==="web"?600:0);
    const margin=delta+bonus-resistance;
    if(!t.cardId)return margin>=(advanced?700:350)?20+margin/140:-10;
    if(margin>0){
     const shield=visibleShield(t),damage=defense?0:Math.max(0,margin-(de==="aurora"?400:0));
     return 22+margin/130+(advanced?weight(t)/4:0)-(shield?13:0)+(!shield&&damage>=o.lp?150:0);
    }
    if(margin===0)return weight(t)>weight(u)+5&&!visibleShield(t)?8:-12;
    return -15;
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
