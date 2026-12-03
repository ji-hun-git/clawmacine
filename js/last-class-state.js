// The teacher is authoritative. Guests can only change their own position, memory, and ballot.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LastClassState = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const clean = (s, max) => typeof s === 'string' ? s.trim().replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, max) : '';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : (lo + hi) / 2));
  const durations = { countdown: 8000, flight: 19000 };
  function constrain(x,y,oldX=x,oldY=y){
    x=clamp(x,105,535);y=clamp(y,215,371);
    // Feet stay in front of the physical chalkboard instead of walking through it.
    if(x>270&&x<435&&y<272){if(oldY>=272)y=272;else if(oldX<=270)x=270;else if(oldX>=435)x=435;else y=272;}
    return {x,y};
  }
  function create(code) { return { code, phase: 'gathering', players: [], voters: [], departedAt: null, revision: 0 }; }
  function touch(room) { room.revision++; }
  function join(room, token, name, id) {
    name = clean(name, 32);
    if (!name || !/^[a-zA-Z0-9-]{12,100}$/.test(token || '')) throw new Error('Please enter your name');
    let p = room.players.find(p => p.token === token);
    if (p) { p.online = true; touch(room); return p; }
    if (room.phase !== 'gathering') throw new Error('The final vote has started. Ask your teacher to reopen the room');
    if (room.players.length >= 40) throw new Error('This room is full (40 students)');
    p = { id, token, name, x: 135 + (room.players.length % 8) * 52, y: 273 + Math.floor(room.players.length / 8) * 24,
      facing: 'down', from: '', games: '', draftFrom: '', draftGames: '', voted: false, online: true, moveAt: 0 };
    room.players.push(p); touch(room); return p;
  }
  function move(room, id, x, y, facing, now = Date.now()) {
    const p = room.players.find(p => p.id === id);
    if (!p || !p.online || !['gathering', 'voting'].includes(room.phase)) return false;
    const position=constrain(x,y,p.x,p.y),nx=position.x,ny=position.y;
    const allowance = Math.min(48, Math.max(5, (now - p.moveAt) * .13));
    const dx = nx - p.x, dy = ny - p.y, distance = Math.hypot(dx, dy);
    p.x += distance > allowance ? dx / distance * allowance : dx;
    p.y += distance > allowance ? dy / distance * allowance : dy;
    p.facing = ['up', 'down', 'left', 'right'].includes(facing) ? facing : 'down'; p.moveAt = now;
    return true;
  }
  function submit(room, id, from, games) {
    const p = room.players.find(p => p.id === id);
    if (!p || !['gathering', 'voting'].includes(room.phase) || p.voted) throw new Error('This memory is already aboard');
    from = clean(from, 280); games = clean(games, 280);
    if (!from || !games) throw new Error('Please complete both sentences');
    p.from = from; p.games = games; p.draftFrom = from; p.draftGames = games; touch(room); return p;
  }
  function draft(room, id, from, games) {
    const p = room.players.find(p => p.id === id);
    if (!p || p.voted || !['gathering', 'voting'].includes(room.phase)) return false;
    p.draftFrom = clean(from, 280); p.draftGames = clean(games, 280); touch(room); return true;
  }
  function openVote(room) {
    if (room.phase !== 'gathering') return false;
    const online = room.players.filter(p => p.online);
    if (!online.length) throw new Error('Wait for at least one student to join');
    room.voters = online.map(p => p.id); room.players.forEach(p => { p.voted = false; });
    room.phase = 'voting'; touch(room); return true;
  }
  function vote(room, id, now = Date.now()) {
    const p = room.players.find(p => p.id === id);
    if (room.phase !== 'voting' || !room.voters.includes(id) || !p?.from || !p?.games) throw new Error('Leave both memories before voting');
    p.voted = true; touch(room); check(room, now);
  }
  function check(room, now = Date.now()) {
    if (room.phase === 'voting' && room.voters.length && room.voters.every(id => room.players.find(p => p.id === id)?.voted)) {
      room.phase = 'countdown'; room.departedAt = now + durations.countdown; touch(room);
    }
  }
  function tick(room, now = Date.now()) {
    if (room.phase === 'countdown' && now >= room.departedAt) { room.phase = 'flight'; touch(room); }
    if (room.phase === 'flight' && now >= room.departedAt + durations.flight) { room.phase = 'credits'; touch(room); }
  }
  function disconnect(room, id) {
    const p = room.players.find(p => p.id === id);
    if (p) { p.online = false; touch(room); }
    // A lost connection never silently shrinks the unanimous ballot.
  }
  function reopen(room) {
    room.phase = 'gathering'; room.voters = []; room.departedAt = null;
    room.players.forEach(p => { p.voted = false; }); touch(room);
  }
  function remove(room, id) {
    if (!['gathering', 'voting'].includes(room.phase)) throw new Error('Reopen the room before removing a student');
    room.players = room.players.filter(p => p.id !== id); room.voters = room.voters.filter(v => v !== id);
    // Removing someone requires another teacher action before departure, never triggers a launch.
    if (room.phase === 'voting') reopen(room); else touch(room);
  }
  function snapshot(room, now = Date.now()) {
    return { ...room, now, players: room.players.map(({ token, moveAt, ...p }) => ({ ...p })) };
  }
  return { create, join, move, constrain, submit, draft, openVote, vote, tick, disconnect, reopen, remove, snapshot, durations };
});
