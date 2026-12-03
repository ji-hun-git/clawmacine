import test from 'node:test';
import assert from 'node:assert/strict';
import{DatabaseSync}from'node:sqlite';
import{readFileSync}from'node:fs';
import worker from'./worker.mjs';

function setup(){
  const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
  class Statement{constructor(sql,args=[]){this.sql=sql;this.args=args;}bind(...args){return new Statement(this.sql,args);}async first(){return db.prepare(this.sql).get(...this.args)||null;}async all(){return{results:db.prepare(this.sql).all(...this.args)};}async run(){return db.prepare(this.sql).run(...this.args);}}
  const env={DB:{prepare:sql=>new Statement(sql),async batch(statements){db.exec('BEGIN');try{const result=statements.map(s=>db.prepare(s.sql).run(...s.args));db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}}};
  const hostKey=crypto.randomUUID(),boot=crypto.randomUUID(),code='ABCDEFGH';
  const post=async(action,body,origin='https://ji-hun-git.github.io')=>{const waits=[];const response=await worker.fetch(new Request('https://relay.test/v1/rooms/'+code+'/'+action,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)}),env,{waitUntil:p=>waits.push(p)});await Promise.all(waits);return{status:response.status,body:await response.json(),headers:response.headers};};
  const host=async()=>post('host',{key:hostKey,boot});
  const student=()=>({id:crypto.randomUUID(),key:crypto.randomUUID()});
  const poll=(session,extra={})=>post('poll',{...session,cursor:0,messages:[],...extra});
  const teacher={id:'host',key:hostKey,boot};
  return{db,post,host,student,poll,teacher,code};
}
test('a room code cannot claim teacher ownership or read a different student mailbox',async()=>{
  const r=setup();assert.equal((await r.host()).status,200);
  assert.equal((await r.post('host',{key:crypto.randomUUID(),boot:crypto.randomUUID()})).status,409);
  assert.equal((await r.poll({...r.teacher,key:crypto.randomUUID()})).status,401);
  const student=r.student();assert.equal((await r.post('join',student)).status,200);
  assert.equal((await r.poll({...student,key:crypto.randomUUID()})).status,401);
  assert.equal((await r.poll(student)).status,200);r.db.close();
});
test('replayed requests deduplicate messages and private replies stay in their mailbox',async()=>{
  const r=setup();await r.host();const a=r.student(),b=r.student();await r.post('join',a);await r.post('join',b);
  const packet={mid:crypto.randomUUID(),data:{type:'memory',from:'함께 만든 기억',games:'A shared world'}};
  await r.poll(a,{messages:[packet]});await r.poll(a,{messages:[packet]});
  const received=await r.poll(r.teacher);assert.equal(received.body.events.filter(e=>e.data.type==='memory').length,1);
  await r.poll(r.teacher,{messages:[{mid:crypto.randomUUID(),target:a.id,data:{type:'saved'}},{mid:crypto.randomUUID(),target:'*',data:{type:'state',state:{players:[]}}}]});
  assert.equal((await r.poll(a)).body.events.filter(e=>e.data.type==='saved').length,1);
  assert.equal((await r.poll(b)).body.events.filter(e=>e.data.type==='saved').length,0);
  assert.equal((await r.poll(b)).body.events.filter(e=>e.data.type==='state').length,1);r.db.close();
});
test('join cursor does not skip an early welcome and retries do not duplicate a join',async()=>{
  const r=setup();await r.host();const s=r.student();const joined=await r.post('join',s);await r.post('join',s);
  assert.equal((await r.poll(r.teacher)).body.events.filter(e=>e.data.relay==='join').length,1);
  await r.poll(r.teacher,{messages:[{mid:crypto.randomUUID(),target:s.id,data:{type:'welcome',id:'student'}}]});
  assert.equal((await r.post('join',s)).body.cursor,joined.body.cursor,'retry after a lost response must retain the original join cursor');
  assert.equal((await r.poll(s,{cursor:joined.body.cursor})).body.events[0].data.type,'welcome');r.db.close();
});
test('teacher resume invalidates the old generation and notifies connected students',async()=>{
  const r=setup();await r.host();const s=r.student();await r.post('join',s);const nextBoot=crypto.randomUUID();
  const resumed=await r.post('host',{key:r.teacher.key,boot:nextBoot});assert.deepEqual(resumed.body.sessions,[s.id]);
  assert.equal((await r.poll(r.teacher)).status,409);assert.equal((await r.poll(s)).body.boot,nextBoot);r.db.close();
});
test('expired messages are not delivered and unavailable teachers have a distinct response',async()=>{
  const r=setup();await r.host();const s=r.student();await r.post('join',s);
  await r.poll(s,{messages:[{mid:crypto.randomUUID(),data:{type:'move',x:120,y:280}}]});
  r.db.prepare('UPDATE events SET created=?').run(Date.now()-61000);
  assert.equal((await r.poll(r.teacher)).body.events.length,0);
  r.db.prepare('UPDATE rooms SET seen=?').run(Date.now()-31000);
  assert.equal((await r.poll(s)).status,503);r.db.close();
});
test('CORS allows the game origin and rejects unrelated browser sites',async()=>{
  const r=setup();const result=await r.host();assert.equal(result.headers.get('Access-Control-Allow-Origin'),'https://ji-hun-git.github.io');
  assert.equal((await r.post('host',{key:r.teacher.key,boot:r.teacher.boot},'https://unrelated.test')).status,403);r.db.close();
});
