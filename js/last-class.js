(() => {
  'use strict';
  const $ = id => document.getElementById(id), Model = LastClassState;
  const world = LastClassWorld($('world')), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search), bgm = $('bgm'), endingMusic = $('endingMusic'); bgm.volume = .55; endingMusic.volume = .55;
  const uid = () => crypto.randomUUID();
  const read = key => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } };
  const store = (key, value) => { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {} };
  let token = read('lc-token'); if (!token) { token = uid(); store('lc-token', token); }
  let peer, hostConnection, room, me = null, isHost = false, connecting = false, connected = false, retryTimer, noticeTimer, connectionTimer;
  let renderedRevision = -1, currentPhase = '', lastBeat = -1, audioContext, audioUrl, motionDirty = false, lastMove = 0;
  let pointerTarget = null, heldDirection = null, walkingToBoard = false, lastFrame = performance.now(), creditPosition = 0, creditsPaused = reduced;
  let activeAudio = bgm, musicEnabled = false, fadeToken = 0, draftTimer;
  const connections = new Map(), keys = new Set();
  let savedHost = read('lc-host');
  if (savedHost?.code && params.get('host') === savedHost.code) $('createRoom').textContent = 'Resume class room';
  $('roomCode').value = (params.get('room') || '').toUpperCase();
  $('studentName').value = read('lc-name') || '';
  const code = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 31]).join('');
  function notice(text, sticky = false) {
    $('notice').textContent = text; $('notice').classList.add('show'); clearTimeout(noticeTimer);
    if (!sticky) noticeTimer = setTimeout(() => $('notice').classList.remove('show'), 6500);
  }
  function setConnection(ok, text) { connected = ok; $('connectionState').textContent = text; $('connectionState').style.color = ok ? '#a9c7ac' : '#e2bc93'; }
  function peerOptions() {
    // Optional self-hosted signaling / TURN configuration. Room links never contain credentials.
    return { debug: 0, ...(window.LAST_CLASS_PEER_OPTIONS || {}) };
  }
  function initPeer(hostId) {
    if (peer) peer.destroy();
    if (typeof Peer === 'undefined') throw new Error('The connection library could not load. Reload this page');
    peer = new Peer(hostId || undefined, peerOptions());
    peer.on('disconnected', () => {
      setConnection(false, 'Reconnecting');
      if (!peer.destroyed) setTimeout(() => { if (peer.disconnected) peer.reconnect(); }, 1500);
    });
    peer.on('error', error => {
      if (error.type === 'peer-unavailable') {
        notice('The teacher’s room is not available. Check the code and keep their tab open');
        if (!room) endConnecting(); else scheduleReconnect();
      } else if (error.type === 'unavailable-id') {
        notice('This room is already open in another teacher tab. Use that tab or open a new room'); endConnecting();
      } else {
        notice('Could not connect. Check your connection; a different network may be needed if WebRTC is blocked');
        setConnection(false, 'Connection interrupted'); if (connecting) endConnecting();
      }
    });
  }
  function endConnecting() {
    clearTimeout(connectionTimer);
    connecting = false; $('joinButton').disabled = false; $('createRoom').disabled = false;
    $('joinButton').textContent = 'Enter the clearing →';
  }
  function beginConnecting() {
    connecting = true; $('joinButton').disabled = true; $('createRoom').disabled = true;
    $('joinButton').textContent = 'Finding the clearing…';
    clearTimeout(connectionTimer);
    connectionTimer=setTimeout(() => { if (connecting) { endConnecting(); notice('Connection is taking too long. Check the room code, then try again'); peer?.destroy(); } }, 22000);
  }
  function send(connection, data) { if (connection?.open) { try { connection.send(data); } catch {} } }
  function broadcast(data) { for (const connection of connections.values()) send(connection, data); }
  function publish() {
    if (!isHost || !room) return;
    store('lc-host', room); const state = Model.snapshot(room);
    broadcast({ type: 'state', state }); render();
  }
  function enter() {
    endConnecting(); $('entry').hidden = true; $('roomPanel').hidden = false;
    $('hostControls').hidden = !isHost; $('teacherActions').hidden = !isHost; $('studentActions').hidden = isHost;
    $('walkHint').hidden = isHost; $('mobilePad').hidden = isHost; $('roomPanel').classList.toggle('student-panel', !isHost);
    $('sceneTitle').classList.add('joined'); $('sceneTitle').style.opacity = '.55';
    if (!isHost) setTimeout(() => { $('sceneTitle').style.opacity = '0'; }, 5000);
    setConnection(true, isHost ? 'Room open' : 'Live'); $('notice').classList.remove('show');
    render(); $('world').focus();
  }
  function accept(connection) {
    let playerId = null, lastPacket = 0, packetCount = 0, packetSecond = 0;
    connection.lastSeen=Date.now();
    const timeout = setTimeout(() => { if (!playerId) connection.close(); }, 12000);
    connection.on('data', message => {
      if (!message || typeof message !== 'object' || JSON.stringify(message).length > 3000) return;
      connection.lastSeen=Date.now();
      const second = Math.floor(Date.now() / 1000); if (second !== packetSecond) { packetSecond = second; packetCount = 0; }
      if (++packetCount > 35) return;
      try {
        if (message.type === 'hello') {
          if (playerId) return;
          const p = Model.join(room, message.token, message.name, uid()); playerId = p.id;
          const previous = connections.get(playerId); connections.set(playerId, connection); previous?.close();
          send(connection, { type: 'welcome', id: p.id, state: Model.snapshot(room) }); publish();
        } else if (playerId) {
          if (message.type === 'move') {
            const now = Date.now(); if (now - lastPacket < 65) return; lastPacket = now;
            motionDirty = Model.move(room, playerId, message.x, message.y, message.facing, now) || motionDirty;
          } else if (message.type === 'draft') {
            if(Model.draft(room, playerId, message.from, message.games)) publish();
          } else if (message.type === 'memory') {
            Model.submit(room, playerId, message.from, message.games);
            if (message.vote === true) Model.vote(room, playerId);
            send(connection, { type: 'saved' }); publish();
          } else if (message.type === 'vote') { Model.vote(room, playerId); publish(); }
          else if (message.type === 'ping') send(connection, { type: 'pong', sent: message.sent, now: Date.now() });
        }
      } catch (error) { send(connection, { type: 'error', message: error.message }); }
    });
    const close = () => {
      clearTimeout(timeout);
      if (playerId && connections.get(playerId) === connection) { connections.delete(playerId); Model.disconnect(room, playerId); publish(); }
    };
    connection.on('close', close); connection.on('error', close);
  }
  $('createRoom').addEventListener('click', () => {
    if (connecting) return;
    isHost = true;
    const resume = savedHost && params.get('host') === savedHost.code;
    room = resume ? savedHost : Model.create(code());
    if (resume) { Model.reopen(room); room.players.forEach(p => { p.online = false; }); }
    beginConnecting(); initPeer('last-class-' + room.code);
    peer.on('connection', accept);
    peer.on('open', () => {
      history.replaceState(null, '', '?host=' + room.code); $('shareCode').textContent = room.code;
      enter(); publish(); playMusic();
    });
  });
  function connectToHost() {
    if (!peer || peer.destroyed || !peer.open || hostConnection?.open) return;
    hostConnection?.close();
    const connection = peer.connect('last-class-' + $('roomCode').value.trim().toUpperCase(), { reliable: true, serialization: 'json' });
    hostConnection = connection;
    connection.on('open', () => send(connection, { type: 'hello', token, name: $('studentName').value.trim() }));
    connection.on('data', message => {
      if (connection !== hostConnection || !message) return;
      if (message.type === 'welcome') {
        me = message.id; receive(message.state); enter();
        history.replaceState(null, '', '?room=' + room.code); send(connection, { type: 'ping', sent: Date.now() });
      } else if (message.type === 'state') receive(message.state);
      else if(message.type==='removed'){
        room=null;me=null;renderedRevision=-1;clearTimeout(retryTimer);connection.close();
        $('entry').hidden=false;$('roomPanel').hidden=true;$('walkHint').hidden=true;$('mobilePad').hidden=true;world.update(null,null);
        notice('Your teacher removed you from the room. You can join again when the clearing is open');
      } else if (message.type === 'positions' && room) {
        for (const pos of message.positions) { const p = room.players.find(p => p.id === pos.id); if (p && p.id !== me) Object.assign(p, pos); }
      } else if (message.type === 'saved') {
        $('saveMemory').disabled = false; $('memoryDialog').close(); notice('Your memory is aboard');
      } else if (message.type === 'error') {
        $('saveMemory').disabled = false; notice(message.message);
        if (!room) { connection.close(); endConnecting(); }
      } else if (message.type === 'pong') { if (room) room.offset = message.now - (Date.now() + message.sent) / 2; }
    });
    connection.on('close', () => { if (connection === hostConnection) { setConnection(false, 'Reconnecting to teacher'); scheduleReconnect(); } });
    connection.on('error', () => { if (connection === hostConnection) { setConnection(false, 'Connection interrupted'); scheduleReconnect(); } });
  }
  function scheduleReconnect() { clearTimeout(retryTimer); if (!isHost && room) retryTimer = setTimeout(connectToHost, 2500); }
  $('joinForm').addEventListener('submit', event => {
    event.preventDefault(); if (connecting) return;
    isHost = false; room = null; me = null; store('lc-name', $('studentName').value.trim());
    beginConnecting(); initPeer(); peer.on('open', connectToHost);
  });
  function receive(state) {
    if (!state || !Array.isArray(state.players)) return;
    const local = room?.players.find(p => p.id === me), offset = room?.offset ?? state.now - Date.now();
    room = { ...state, offset }; const incoming = room.players.find(p => p.id === me);
    if (local && incoming && ['gathering','voting'].includes(room.phase)) { incoming.x = local.x; incoming.y = local.y; }
    setConnection(true, 'Live'); render();
  }
  function render() {
    if (!room) return;
    document.body.dataset.phase = room.phase;
    const player = room.players.find(p => p.id === me);
    $('playerCount').textContent = room.players.filter(p => p.online).length;
    $('memoryCount').textContent = room.players.filter(p => p.from && p.games).length + ' memories';
    if (renderedRevision !== room.revision) {
      renderedRevision = room.revision;
      $('playerList').replaceChildren(...room.players.map(p => {
        const li = document.createElement('li'); if (!p.online) li.className = 'offline';
        const dot = document.createElement('span'); dot.className = 'dot'; dot.setAttribute('aria-hidden', 'true');
        const name = document.createElement('span'); name.className = 'name'; name.textContent = p.name;
        const mark = document.createElement('span'); mark.className = 'mark'; mark.textContent = !p.online ? 'offline' : p.voted ? '✓ aboard' : p.from && p.games ? 'memory saved' : 'wandering';
        li.append(dot, name, mark);
        if (isHost && ['gathering', 'voting'].includes(room.phase)) {
          const remove = document.createElement('button'); remove.className = 'remove'; remove.textContent = '×'; remove.setAttribute('aria-label', 'Remove ' + p.name);
          remove.addEventListener('click', () => {
            if (!confirm('Remove ' + p.name + ' from this room? Their memory will be removed. The final vote will reopen.')) return;
            const c = connections.get(p.id); connections.delete(p.id); send(c, { type: 'removed' }); setTimeout(()=>c?.close(),200);
            Model.remove(room, p.id); publish();
          }); li.append(remove);
        }
        return li;
      }));
      renderBoard();
    }
    $('openVote').hidden = room.phase !== 'gathering'; $('openVote').disabled = !room.players.some(p => p.online);
    $('reopenRoom').hidden = room.phase === 'gathering';
    const ballots = room.voters || [], voted = ballots.filter(id => room.players.find(p => p.id === id)?.voted).length;
    $('voteStatus').textContent = room.phase === 'gathering' ? (isHost ? 'Open the final vote when everyone is here' : player?.from ? 'Your memory is safe here · waiting for the final vote' : 'Find a memory you want to take with you') :
      room.phase === 'voting' ? `${voted} / ${ballots.length} ready for the moon` + (player?.voted ? ' · your vote is in' : isHost ? ' · waiting for everyone' : ' · leave your memory and vote') : '';
    $('writeMemory').textContent = player?.voted ? 'Your memories are aboard ✓' : room.phase === 'voting' ? 'Write & vote for the moon →' : player?.from ? 'Edit your chalkboard words ✧' : 'Write on the chalkboard ✧';
    $('writeMemory').disabled = !connected || !!player?.voted || !['gathering', 'voting'].includes(room.phase);
    $('rabbitInteract').disabled = $('writeMemory').disabled;
    if (room.phase !== currentPhase) transition(room.phase);
    if ($('memoryDialog').open) $('saveMemory').textContent = room.phase === 'voting' ? 'Save & vote for the moon →' : 'Leave this memory →';
    world.update(room, me);
  }
  function transition(phase) {
    currentPhase = phase; lastBeat = -1;
    const cinema = ['countdown', 'flight'].includes(phase);
    $('cinema').hidden = !cinema; $('cancelLaunch').hidden = !isHost;
    $('credits').hidden = phase !== 'credits';
    if (cinema || phase === 'credits') { $('memoryDialog').close(); keys.clear(); heldDirection = pointerTarget = null; }
    if (phase === 'gathering') { $('sceneTitle').style.opacity = isHost ? '.55' : '0'; switchMusic(bgm); }
    if (phase === 'countdown') { $('sceneTitle').style.opacity = '0'; $('cinemaEyebrow').textContent = 'EVERYONE SAID YES'; }
    if (phase === 'flight') { launchSound(); $('cinemaEyebrow').textContent = 'THE THINGS WE CARRY'; $('cinemaLine').textContent = 'Let’s take them with us'; $('cinemaSub').textContent = 'Every name. Every memory. Together.'; }
    if (phase === 'credits') { buildCredits(); switchMusic(endingMusic); $('returnRoom').hidden = !isHost; }
  }
  function renderBoard() {
    const written = room.players.filter(p=>p.draftFrom||p.draftGames||p.from||p.games);
    $('boardWall').replaceChildren(...written.map(p=>{
      const note=document.createElement('article'),name=document.createElement('h4');name.textContent=p.name+(p.voted?' · aboard':p.from?'':' · writing…');note.append(name);
      for(const [label,value] of [['From this class',p.draftFrom||p.from],['I describe Games as',p.draftGames||p.games]]){
        const prompt=document.createElement('small'),text=document.createElement('p');prompt.textContent=label;text.textContent=value||'…';note.append(prompt,text);
      }return note;
    }));
    if(!written.length){const p=document.createElement('p');p.textContent='The chalkboard is waiting for our first words';$('boardWall').append(p);}
  }
  function memoryDialog(readOnly = false) {
    const p = room?.players.find(p => p.id === me);
    if (!room || !['gathering', 'voting'].includes(room.phase)) return;
    readOnly = readOnly || isHost || !p || p.voted || !connected;
    $('myWriting').hidden=readOnly; $('boardWallTitle').hidden=readOnly; $('memoryTitle').textContent=readOnly?'Written here, together':'Before we go, one last thing';renderBoard();
    const draft = read('lc-draft-' + room.code);
    $('fromClass').value = draft?.from ?? p?.draftFrom ?? p?.from ?? ''; $('describeGames').value = draft?.games ?? p?.draftGames ?? p?.games ?? '';
    $('saveMemory').textContent = room.phase === 'voting' ? 'Save & vote for the moon →' : 'Leave this memory →';
    $('saveMemory').disabled = false; $('memoryDialog').showModal(); keys.clear(); pointerTarget = null;
  }
  $('writeMemory').addEventListener('click', ()=>memoryDialog()); $('rabbitInteract').addEventListener('click', ()=>walkToBoard());
  $('readBoard').addEventListener('click', ()=>memoryDialog(true));
  $('closeMemory').addEventListener('click', () => $('memoryDialog').close());
  $('memoryDialog').addEventListener('close', () => $('world').focus());
  for (const id of ['fromClass', 'describeGames']) $(id).addEventListener('input', () => {
    const draft={from:$('fromClass').value,games:$('describeGames').value};store('lc-draft-' + room.code,draft);
    clearTimeout(draftTimer);draftTimer=setTimeout(()=>{if(connected)send(hostConnection,{type:'draft',...draft});},450);
  });
  $('memoryForm').addEventListener('submit', event => {
    event.preventDefault(); if (!connected) return notice('Reconnect to your teacher before saving');
    $('saveMemory').disabled = true; clearTimeout(draftTimer);
    send(hostConnection, { type: 'memory', from: $('fromClass').value, games: $('describeGames').value, vote: room.phase === 'voting' });
    setTimeout(() => { $('saveMemory').disabled = false; }, 5000);
  });
  $('openVote').addEventListener('click', () => { try { Model.openVote(room); publish(); } catch (e) { notice(e.message); } });
  function reopen() { if (isHost && confirm('Return to the clearing? Memories stay, and everyone votes again before departure.')) { Model.reopen(room); publish(); } }
  $('reopenRoom').addEventListener('click', reopen); $('cancelLaunch').addEventListener('click', reopen); $('returnRoom').addEventListener('click', reopen);
  $('copyLink').addEventListener('click', async () => {
    const url = new URL(location.href); url.search = '?room=' + room.code; url.hash = '';
    try { await navigator.clipboard.writeText(url.href); notice('Student link copied · room ' + room.code); }
    catch { notice(url.href, true); }
  });
  function exportMemories() {
    if (!room) return;
    const text = 'LAST CLASS · ' + room.code + '\n\n' + room.players.filter(p => p.from && p.games).map(p => `${p.name}\nFrom this class: ${p.from}\nI describe Games as: ${p.games}`).join('\n\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'last-class-memories.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('exportMemories').addEventListener('click', exportMemories); $('saveEnding').addEventListener('click', exportMemories);
  function buildCredits() {
    $('memoryTrack').replaceChildren(...room.players.filter(p => p.from && p.games).map((p, i) => {
      const article = document.createElement('article'); article.className = 'memory-card';
      const number = document.createElement('span'); number.className = 'memory-number'; number.textContent = 'MEMORY ' + String(i + 1).padStart(2, '0');
      const name = document.createElement('h3'); name.textContent = p.name; article.append(number, name);
      for (const [prompt, value] of [['From this class', p.from], ['I describe Games as', p.games]]) {
        const label = document.createElement('p'); label.className = 'prompt'; label.textContent = prompt;
        const quote = document.createElement('blockquote'); quote.textContent = value; if(p.from.length+p.games.length>350)quote.style.fontSize='14px'; article.append(label, quote);
      }
      return article;
    }));
    $('memoryFilm').scrollLeft = 0; creditPosition = 0; creditsPaused = reduced; updatePause();
  }
  function updatePause() { $('pauseCredits').textContent = creditsPaused ? 'Play memories' : 'Pause memories'; $('pauseCredits').setAttribute('aria-pressed', String(creditsPaused)); }
  $('pauseCredits').addEventListener('click', () => {
    const film=$('memoryFilm');
    if(creditsPaused&&film.scrollLeft>=film.scrollWidth-film.clientWidth-2)film.scrollLeft=0;
    creditsPaused = !creditsPaused; creditPosition = film.scrollLeft; updatePause();
  });
  $('memoryFilm').addEventListener('pointerdown', () => { creditsPaused = true; updatePause(); });
  $('memoryFilm').addEventListener('wheel', event => { creditsPaused = true; updatePause(); if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) { $('memoryFilm').scrollLeft += event.deltaY; event.preventDefault(); } }, { passive: false });
  $('memoryFilm').addEventListener('keydown', event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { creditsPaused = true; updatePause(); } });

  // One local audio source per device. The teacher's projector is the default speaker.
  async function playMusic() {
    try { activeAudio.volume=+$('musicVolume').value; await activeAudio.play(); musicEnabled=true; $('musicToggle').textContent = '♫ Music on'; $('musicToggle').setAttribute('aria-pressed', 'true'); }
    catch { notice('Tap “Music off” to enable the main theme'); }
  }
  $('musicToggle').addEventListener('click', () => {
    if (!musicEnabled) playMusic(); else { musicEnabled=false;fadeToken++;bgm.pause();endingMusic.pause();$('musicToggle').textContent = '♫ Music off'; $('musicToggle').setAttribute('aria-pressed', 'false'); }
  });
  function switchMusic(next){
    if(activeAudio===next)return;const previous=activeAudio;activeAudio=next;next.currentTime=0;
    const volume=+$('musicVolume').value, start=performance.now(), mine=++fadeToken;
    if(!musicEnabled){previous.pause();next.volume=volume;return;}
    next.volume=0;next.play().catch(()=>notice('Tap Music to start the ending song'));
    const fade=now=>{if(mine!==fadeToken)return;const k=Math.min(1,(now-start)/3500);previous.volume=volume*(1-k);next.volume=volume*k;if(k<1)requestAnimationFrame(fade);else previous.pause();};requestAnimationFrame(fade);
  }
  bgm.addEventListener('error', () => notice('The music could not load. Choose your audio file under “Music for the projector”'));
  endingMusic.addEventListener('error',()=>notice('The ending song could not load. Check the connection and try again'));
  $('songFile').addEventListener('change', () => {
    const file = $('songFile').files[0]; if (!file) return;
    if (audioUrl) URL.revokeObjectURL(audioUrl); audioUrl = URL.createObjectURL(file); bgm.src = audioUrl; if(activeAudio===bgm)playMusic();
  });
  $('musicVolume').addEventListener('input', () => { activeAudio.volume = +$('musicVolume').value; });
  function unlockSound() { if (!audioContext) { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) audioContext = new Ctx(); } audioContext?.resume().catch(() => {}); }
  addEventListener('pointerdown', unlockSound, { once: true });
  function tone(frequency, duration, volume = .06) {
    if (!audioContext || !musicEnabled) return;
    const osc = audioContext.createOscillator(), gain = audioContext.createGain(), now = audioContext.currentTime;
    osc.type = 'sine'; osc.frequency.value = frequency; gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(volume, now + .02); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    osc.connect(gain).connect(audioContext.destination); osc.start(); osc.stop(now + duration);
  }
  function launchSound() {
    if (!audioContext || !musicEnabled) return;
    const length = 11, sampleRate = audioContext.sampleRate, buffer = audioContext.createBuffer(1, length * sampleRate, sampleRate), data = buffer.getChannelData(0);
    let previous = 0; for (let i = 0; i < data.length; i++) { previous = (previous + (Math.random() * 2 - 1) * .06) / 1.06; data[i] = previous * 3; }
    const source = audioContext.createBufferSource(), filter = audioContext.createBiquadFilter(), gain = audioContext.createGain(), now = audioContext.currentTime;
    source.buffer = buffer; filter.type = 'lowpass'; filter.frequency.setValueAtTime(130, now); filter.frequency.exponentialRampToValueAtTime(1400, now + 4); filter.frequency.exponentialRampToValueAtTime(120, now + 11);
    gain.gain.setValueAtTime(.001, now); gain.gain.exponentialRampToValueAtTime(.24, now + 2); gain.gain.exponentialRampToValueAtTime(.001, now + 11);
    source.connect(filter).connect(gain).connect(audioContext.destination); source.start(); tone(65, 5, .08);
  }
  $('fullscreen').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); });

  function textInput(event) { return event.target.closest('input, textarea, button, dialog, details, .memory-film'); }
  addEventListener('keydown', event => {
    if (textInput(event) || !room || isHost) return;
    if (event.key.toLowerCase() === 'e') { event.preventDefault(); walkToBoard(); return; }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(event.key.toLowerCase())) { keys.add(event.key.toLowerCase()); pointerTarget = null; event.preventDefault(); }
  });
  addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  addEventListener('blur', () => { keys.clear(); heldDirection = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); heldDirection = pointerTarget = null; } });
  function walkToBoard(){if(isHost||!room)return;const p=room.players.find(p=>p.id===me);if(!p)return;if(Math.hypot(p.x-352,p.y-275)<48)memoryDialog();else{pointerTarget={x:352,y:275};walkingToBoard=true;keys.clear();}}
  $('world').addEventListener('pointerdown', event => {
    if (!room || !['gathering','voting'].includes(room.phase))return;
    const point=world.point(event);
    if(point.x>=277&&point.x<=428&&point.y>=198&&point.y<=258){if(isHost)memoryDialog(true);else walkToBoard();}
    else if(!isHost){pointerTarget=point;walkingToBoard=false;}
  });
  for (const button of $('mobilePad').querySelectorAll('button')) {
    button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(event.pointerId); heldDirection = button.dataset.direction; pointerTarget = null; });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, () => { heldDirection = null; });
  }
  function movement(dt, now) {
    const p = room?.players.find(p => p.id === me);
    if (!p || isHost || !connected || $('memoryDialog').open || !['gathering', 'voting'].includes(room.phase)) return;
    let dx = (keys.has('d') || keys.has('arrowright') || heldDirection === 'right' ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') || heldDirection === 'left' ? 1 : 0);
    let dy = (keys.has('s') || keys.has('arrowdown') || heldDirection === 'down' ? 1 : 0) - (keys.has('w') || keys.has('arrowup') || heldDirection === 'up' ? 1 : 0);
    if (!dx && !dy && pointerTarget) { dx = pointerTarget.x - p.x; dy = pointerTarget.y - p.y; if (Math.hypot(dx, dy) < 3) { pointerTarget = null; if(walkingToBoard){walkingToBoard=false;memoryDialog();} return; } }
    const length = Math.hypot(dx, dy); if (!length) return;
    Object.assign(p,Model.constrain(p.x+dx/length*dt*65,p.y+dy/length*dt*65,p.x,p.y));
    p.facing = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up';
    if (now - lastMove > 100) { lastMove = now; send(hostConnection, { type: 'move', x: p.x, y: p.y, facing: p.facing }); }
  }
  function frame(now) {
    const dt = Math.min(.05, (now - lastFrame) / 1000); lastFrame = now; movement(dt, now);
    if (room) {
      const time = Date.now() + (room.offset || 0);
      if (isHost) { const phase = room.phase; Model.tick(room); if (phase !== room.phase) publish(); }
      else if (room.departedAt) { const phase = room.phase; Model.tick(room, time); if (phase !== room.phase) render(); }
      if (room.phase === 'countdown') {
        const beat = Math.max(1, Math.ceil((room.departedAt - time) / 1000));
        if (lastBeat !== beat) { lastBeat = beat; $('cinemaLine').textContent = beat > 3 ? 'Our memories are coming with us' : String(beat); $('cinemaSub').textContent = beat > 3 ? 'Let’s go to the moon, together' : 'One last journey'; if (beat <= 3) tone(beat === 1 ? 660 : 440, .65); }
      }
      if (room.phase === 'flight') {
        const elapsed = (time - room.departedAt) / 1000;
        if(elapsed>=13)switchMusic(endingMusic);
        $('cinemaLine').textContent = elapsed < 7 ? 'Let’s take them with us' : elapsed < 13 ? 'Some things never really end' : '';
        $('cinemaEyebrow').textContent = elapsed < 13 ? 'THE THINGS WE CARRY' : '';
        $('cinemaSub').textContent = elapsed < 7 ? 'Every name. Every memory. Together.' : '';
      }
      if (room.phase === 'credits' && !creditsPaused && !document.hidden) {
        const film = $('memoryFilm'); const speed = innerWidth < 760 ? 15 : 20;
        creditPosition += dt * speed; film.scrollLeft = creditPosition;
        if (film.scrollLeft >= film.scrollWidth - film.clientWidth - 1) { creditsPaused = true; updatePause(); }
      }
      world.update(room, me);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setInterval(() => {
    if (isHost && room) {
      if (motionDirty) { motionDirty = false; broadcast({ type: 'positions', positions: room.players.map(({ id, x, y, facing }) => ({ id, x, y, facing })) }); }
    }
  }, 100);
  setInterval(() => {
    if (isHost && room) {
      let changed=false;
      for(const [id,c] of connections){
        if(Date.now()-c.lastSeen>18000){connections.delete(id);Model.disconnect(room,id);c.close();changed=true;}
      }
      if(changed)publish();else broadcast({ type: 'state', state: Model.snapshot(room) });
    }
    else if (hostConnection?.open) send(hostConnection, { type: 'ping', sent: Date.now() });
    else if (room && peer?.open) connectToHost();
  }, 3000);
})();
