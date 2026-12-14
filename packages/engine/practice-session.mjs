// Private local practice controller. No transport, account or ownership authority.
import {engine as g} from './integrated-runtime.mjs';
import {createPrototypeMatch,applyPrototypeCommand,playerView} from './prototype-boundary.mjs';
import {legalActions} from './legal-actions.mjs';
import {choosePracticeAction} from './practice-policy.mjs';
export function createPracticeSession({matchId,decks,humanSeat=0,difficulty="standard",eligible=[false,false],rng,maxBotActions=256}){
 if(![0,1].includes(humanSeat)||!["beginner","standard","advanced"].includes(difficulty)||!Number.isSafeInteger(maxBotActions)||maxBotActions<1||maxBotActions>1024)throw Error("Invalid practice settings");
 let session=createPrototypeMatch({matchId,decks,eligible,rng});
 const botSeat=1-humanSeat;
 const actor=()=>session.state.pending?.priority??session.state.active;
 const apply=(seat,action)=>{session=applyPrototypeCommand(session,seat,{protocol:1,matchId,commandId:"practice_"+session.version,expectedVersion:session.version,action},{rng});};
 function pump(){let count=0;while(!session.state.done&&actor()===botSeat){if(count>=maxBotActions)throw Error("Practice bot action limit");const a=choosePracticeAction(playerView(session,botSeat),legalActions(session,botSeat),g.db,difficulty);if(!a)throw Error("No legal practice bot action");apply(botSeat,a);count++;}return count;}
 function snapshot(){const view=playerView(session,humanSeat);return {view,actions:view.result?[]:actor()===humanSeat?legalActions(session,humanSeat):[],difficulty,humanSeat};}
 function play({expectedVersion,action}){if(expectedVersion!==session.version)throw Error("STALE_VERSION");if(session.state.done||actor()!==humanSeat)throw Error("Practice turn unavailable");apply(humanSeat,action);const botActions=pump();return {...snapshot(),botActions};}
 const initialBotActions=pump();
 return {snapshot,play,initialBotActions};
}
