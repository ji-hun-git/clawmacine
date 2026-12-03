const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../js/last-class-state.js');
const token = n => 'student-token-' + n;
function classRoom() {
  const r = S.create('ABCD2345');
  for (let i=1;i<=3;i++) { S.join(r, token(i), 'Student ' + i, 'p' + i); S.submit(r, 'p' + i, 'A memory ' + i, 'A possibility ' + i); }
  return r;
}
test('unanimity is frozen when the teacher opens the vote, with one vote per student', () => {
  const r=classRoom(); S.openVote(r); S.vote(r,'p1',1000); S.vote(r,'p1',1000); S.vote(r,'p2',1000);
  assert.equal(r.phase,'voting'); assert.equal(r.voters.length,3);
  S.vote(r,'p3',1000); assert.equal(r.phase,'countdown'); assert.equal(r.departedAt,18000);
  S.tick(r,17999); assert.equal(r.phase,'countdown'); S.tick(r,18000); assert.equal(r.phase,'flight');
  S.tick(r,45000); assert.equal(r.phase,'credits'); // No lunar landing phase.
});
test('a disconnected student does not silently disappear from the ballot', () => {
  const r=classRoom(); S.openVote(r); S.vote(r,'p1'); S.vote(r,'p2'); S.disconnect(r,'p3');
  assert.equal(r.phase,'voting'); assert.equal(r.voters.length,3);
  S.join(r,token(3),'changed name','new-id'); assert.equal(r.players.length,3); assert.equal(r.players[2].id,'p3');
  S.vote(r,'p3'); assert.equal(r.phase,'countdown');
});
test('removing a student reopens the room instead of bypassing unanimity', () => {
  const r=classRoom(); S.openVote(r); S.vote(r,'p1'); S.vote(r,'p2'); S.remove(r,'p3');
  assert.equal(r.phase,'gathering'); assert.deepEqual(r.voters,[]); assert.ok(r.players.every(p=>!p.voted));
});
test('late joins wait until the teacher reopens; reconnects keep memories', () => {
  const r=classRoom(); S.openVote(r);
  assert.throws(()=>S.join(r,token(4),'Student 4','p4'),/final vote/);
  S.reopen(r); S.join(r,token(4),'Student 4','p4'); assert.equal(r.players.length,4);
  assert.equal(r.players[0].from,'A memory 1');
});
test('memory validation, movement limits and private rejoin tokens', () => {
  const r=classRoom(); assert.throws(()=>S.submit(r,'p1','   ','games'),/both/);
  S.submit(r,'p1','a'.repeat(400),'b'.repeat(400)); assert.equal(r.players[0].from.length,280);
  const p=r.players[0], before=p.x; S.move(r,'p1',100000,NaN,'wrong',1000);
  assert.ok(p.x-before<=48); assert.ok(Number.isFinite(p.y)); assert.equal(p.facing,'down');
  assert.equal(S.snapshot(r).players[0].token,undefined);
  assert.throws(()=>S.openVote(S.create('EMPTY123')),/at least/);
});
test('a submitted and voted memory is fixed until the teacher reopens', () => {
  const r=classRoom(); S.openVote(r); S.vote(r,'p1');
  assert.throws(()=>S.submit(r,'p1','changed','changed'),/already aboard/);
  S.reopen(r); S.submit(r,'p1','changed','changed'); assert.equal(r.players[0].from,'changed');
});
test('chalkboard drafts are shared separately from committed ending memories', () => {
  const r=S.create('DRAFT234');S.join(r,token(1),'Student 1','p1');
  S.draft(r,'p1','Typing on the board…','');
  assert.equal(S.snapshot(r).players[0].draftFrom,'Typing on the board…');
  assert.equal(r.players[0].from,'');
  S.openVote(r);assert.throws(()=>S.vote(r,'p1'),/both memories/);
  S.submit(r,'p1','My finished memory','My definition');S.vote(r,'p1',1000);
  assert.equal(S.draft(r,'p1','changed','changed'),false);
  assert.equal(r.players[0].from,'My finished memory');
});
test('all 40 spawn points stay inside the fenced area and the room is bounded', () => {
  const r=S.create('FULL1234');for(let i=0;i<40;i++)S.join(r,token(i),'Student '+i,'p'+i);
  assert.ok(r.players.every(p=>p.x>=105&&p.x<=535&&p.y>=215&&p.y<=371));
  S.configure(r,40,44000);assert.throws(()=>S.join(r,token(40),'Student 40','p40'),/full/);
  assert.deepEqual(S.constrain(350,240,350,280),{x:350,y:272});
});
test('all 40 rabbits have distinct appearances that persist on reconnect and removal', () => {
  const r=S.create('BUNNY123');for(let i=0;i<40;i++)S.join(r,token(i),'Rabbit '+i,'p'+i);
  assert.equal(new Set(r.players.map(p=>p.look)).size,40);
  const original=r.players[15].look;S.disconnect(r,'p15');S.join(r,token(15),'Rabbit 15','new-id');
  assert.equal(r.players[15].look,original);
  S.remove(r,'p3');S.join(r,token(40),'New rabbit','p40');
  assert.equal(new Set(r.players.map(p=>p.look)).size,40);
  assert.equal(r.players.find(p=>p.id==='p15').look,original);
});
test('variable capacity supports 80 unique rabbits and bounds every spawn',()=>{
 const r=S.create('BIGCLASS');for(let i=0;i<80;i++)S.join(r,token(i),'Same name','p'+i);
 assert.equal(new Set(r.players.map(p=>p.look)).size,80);assert.ok(r.players.every(p=>p.x>=105&&p.x<=535&&p.y>=215&&p.y<=371));
 assert.throws(()=>S.join(r,token(80),'81','p80'),/full/);S.configure(r,120,20000);S.join(r,token(80),'81','p80');assert.equal(r.players.length,81);
});
test('teacher launch is idempotent and never fabricates student consent',()=>{
 const r=classRoom();S.openVote(r);S.vote(r,'p1',1000);S.launch(r,'teacher',2000,true);
 assert.equal(r.phase,'flight');assert.equal(r.launch.kind,'teacher');assert.deepEqual(r.players.map(p=>p.voted),[true,false,false]);
 const before=JSON.stringify(r.launch);assert.equal(S.launch(r,'teacher',3000),false);assert.equal(JSON.stringify(r.launch),before);
 S.skip(r,4000);assert.equal(r.phase,'credits');assert.deepEqual(r.players.map(p=>p.voted),[true,false,false]);
});
test('recovering a serialized classroom preserves phase, timeline, identities and memories',()=>{
 const r=classRoom();S.launch(r,'teacher',1000);const copy=S.normalize(JSON.parse(JSON.stringify(r)));
 assert.equal(copy.phase,'countdown');assert.equal(copy.departedAt,r.departedAt);assert.equal(copy.players[0].token,r.players[0].token);
 S.tick(copy,r.launch.endAt+5000);assert.equal(copy.phase,'credits');assert.equal(S.creditsTime(copy,r.launch.endAt+5000),5);
 assert.equal(copy.players[0].from,'A memory 1');assert.throws(()=>S.normalize({...copy,phase:'broken'}),/Invalid/);
});
test('ending speed and pause preserve progress; long memories receive longer time',()=>{
 const r=classRoom();S.launch(r,'teacher',1000,true);S.skip(r,2000);S.creditsControl(r,{speed:3},4000);
 assert.equal(S.creditsTime(r,5000),5);S.creditsControl(r,{paused:true},5000);assert.equal(S.creditsTime(r,10000),5);
 S.creditsControl(r,{time:0,speed:.25,paused:false},10000);assert.equal(S.creditsTime(r,14000),1);
 assert.ok(S.memorySeconds({from:'a'.repeat(280),games:'b'.repeat(280)})>40);
});
test('excluding an offline voter keeps their writing and never silently starts a launch',()=>{
 const r=classRoom();S.openVote(r);S.vote(r,'p1');S.vote(r,'p2');S.disconnect(r,'p3');S.exclude(r,'p3');
 assert.equal(r.phase,'voting');assert.equal(r.players[2].from,'A memory 3');assert.equal(r.players[2].voted,false);assert.deepEqual(r.excluded,['p3']);
});
test('a v1 flight backup migrates without resetting its original launch time',()=>{
 const r=classRoom();delete r.version;r.phase='flight';r.departedAt=1000;r.launch=null;
 const copy=S.normalize(JSON.parse(JSON.stringify(r)));assert.equal(copy.launch.endAt,20000);assert.equal(copy.departedAt,1000);
 S.tick(copy,20000);assert.equal(copy.phase,'credits');assert.equal(copy.players[0].from,'A memory 1');
});
test('the teacher can launch an empty or unfinished class without any votes',()=>{
 const empty=S.create('EMPTY123');assert.equal(S.launch(empty,'teacher',1000,true),true);assert.equal(empty.phase,'flight');assert.deepEqual(empty.voters,[]);
 const r=S.create('EARLY123');S.join(r,token(1),'Still writing','p1');S.draft(r,'p1','An unfinished thought','');
 S.launch(r,'teacher',1000,true);assert.equal(r.launch.missing,1);assert.equal(r.players[0].voted,false);assert.equal(r.players[0].draftFrom,'An unfinished thought');
});
test('the teacher can bypass a running countdown without restarting an existing flight',()=>{
 const r=classRoom();S.openVote(r);S.vote(r,'p1',1000);S.vote(r,'p2',1000);S.vote(r,'p3',1000);
 assert.equal(r.phase,'countdown');assert.equal(S.launch(r,'teacher',2000,true),true);assert.equal(r.phase,'flight');assert.equal(r.departedAt,2000);
 assert.equal(r.launch.kind,'teacher');assert.ok(r.players.every(p=>p.voted));
 const end=r.launch.endAt;assert.equal(S.launch(r,'teacher',3000,true),false);assert.equal(r.launch.endAt,end);
});
test('the teacher can relaunch from credits while keeping every saved memory',()=>{
 const r=classRoom();S.launch(r,'teacher',1000,true);S.skip(r,2000);
 const memories=r.players.map(p=>[p.id,p.look,p.from,p.games,p.voted]);assert.equal(S.launch(r,'teacher',3000,true),true);
 assert.equal(r.phase,'flight');assert.deepEqual(r.players.map(p=>[p.id,p.look,p.from,p.games,p.voted]),memories);
});
test('a late countdown command cannot restart flight after its scheduled departure',()=>{
 const r=classRoom();S.launch(r,'teacher',1000);const departedAt=r.departedAt,endAt=r.launch.endAt;
 assert.equal(S.launch(r,'teacher',departedAt+500,true),false);assert.equal(r.phase,'flight');assert.equal(r.departedAt,departedAt);assert.equal(r.launch.endAt,endAt);
});
