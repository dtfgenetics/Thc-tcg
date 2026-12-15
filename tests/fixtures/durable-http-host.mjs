// Disposable integration-test host. Credentials are passed over parent IPC, not logs.
import pg from 'pg';
import {createPrivateTransport} from '../../packages/server/private-http.mjs';
import {createDurableMatchService} from '../../packages/server/durable-match-service.mjs';

if(!process.send||!process.env.GW_TEST_DATABASE_URL)throw Error('isolated test IPC and database required');
const pool=new pg.Pool({connectionString:process.env.GW_TEST_DATABASE_URL,max:3});
const transport=createPrivateTransport({service:createDurableMatchService({pool,rng:min=>min}),savedDecks:true,requestsPerMinute:2000});
process.on('message',async ({op,input})=>{
 try{
  if(op==='stop'){await transport.close();await pool.end();process.disconnect();return;}
  const result=op==='start'?await transport.listen():op==='provision'?await transport.provision(input):op==='reconnect'?await transport.reconnect(input):null;
  process.send({result});
 }catch(e){process.send({error:e.message});}
});
