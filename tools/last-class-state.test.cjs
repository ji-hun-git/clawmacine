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
  S.vote(r,'p3',1000); assert.equal(r.phase,'countdown'); assert.equal(r.departedAt,9000);
  S.tick(r,8999); assert.equal(r.phase,'countdown'); S.tick(r,9000); assert.equal(r.phase,'flight');
  S.tick(r,28000); assert.equal(r.phase,'credits'); // No lunar landing phase.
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
  assert.throws(()=>S.join(r,token(40),'Student 40','p40'),/full/);
  assert.deepEqual(S.constrain(350,240,350,280),{x:350,y:272});
});
