// Private local practice controller. No transport, account or ownership authority.
import {engine as g} from './integrated-runtime.mjs';
import {createPrototypeMatch,applyPrototypeCommand,playerView} from './prototype-boundary.mjs';
import {legalActions} from './legal-actions.mjs';
import {choosePracticeAction} from './practice-policy.mjs';
import {derivePracticeEvents} from './practice-events.mjs';
import {recordTrainingProgress} from './practice-training.mjs';
export function createPracticeSession({matchId,decks,humanSeat=0,difficulty="standard",eligible=[false,false],rng,maxBotActions=256}){
 if(![0,1].includes(humanSeat)||!["beginner","standard","advanced"].includes(difficulty)||!Number.isSafeInteger(maxBotActions)||maxBotActions<1||maxBotActions>1024)throw Error("Invalid practice settings");
 let session=createPrototypeMatch({matchId,decks,eligible,rng});
 const botSeat=1-humanSeat;
 let events=[],training=[];const eventLimit=512;
 const actor=()=>session.state.pending?.priority??session.state.active;
 const apply=(seat,action)=>{const before=playerView(session,humanSeat);const next=applyPrototypeCommand(session,seat,{protocol:1,matchId,commandId:"practice_"+session.version,expectedVersion:session.version,action},{rng});const projected=derivePracticeEvents(before,playerView(next,humanSeat));session=next;events.push(...projected);if(events.length>eventLimit)events=events.slice(-eventLimit);};
 function pump(){let count=0;while(!session.state.done&&actor()===botSeat){if(count>=maxBotActions)throw Error("Practice bot action limit");const a=choosePracticeAction(playerView(session,botSeat),legalActions(session,botSeat),g.db,difficulty);if(!a)throw Error("No legal practice bot action");apply(botSeat,a);count++;}return count;}
 function snapshot(){const view=playerView(session,humanSeat);return {view,actions:view.result?[]:actor()===humanSeat?legalActions(session,humanSeat):[],difficulty,humanSeat,events:structuredClone(events.slice(-80)),training:{completed:[...training],ascensionEnabled:eligible[humanSeat]}};}
 function play({expectedVersion,action}){if(expectedVersion!==session.version)throw Error("STALE_VERSION");if(session.state.done||actor()!==humanSeat)throw Error("Practice turn unavailable");apply(humanSeat,action);training=recordTrainingProgress(training,action,playerView(session,humanSeat));const botActions=pump();if(session.state.done&&action.kind!=='concede')training=recordTrainingProgress(training,{kind:'match_end'},playerView(session,humanSeat));return {...snapshot(),botActions};}
 const initialBotActions=pump();
 return {snapshot,play,initialBotActions};
}
