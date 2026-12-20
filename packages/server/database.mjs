// Server-only PostgreSQL transaction helper. Pool must be a trusted pg-compatible pool.
export async function withTransaction(pool,work){
 const client=await pool.connect();
 let begun=false,broken=false;
 try{
  await client.query('BEGIN');begun=true;
  await client.query("SET LOCAL lock_timeout='5s'");
  await client.query("SET LOCAL statement_timeout='15s'");
  const value=await work(client);
  await client.query('COMMIT');begun=false;
  return value;
 }catch(e){
  if(begun){try{await client.query('ROLLBACK');}catch{broken=true;}}
  else broken=true;
  throw e;
 }finally{client.release(broken);}
}
