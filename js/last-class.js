(() => {
  'use strict';
  const $ = id => document.getElementById(id), Model = LastClassState, t=LastClassI18N.t;
  const world = LastClassWorld($('world')), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search), bgm = $('bgm'), endingMusic = $('endingMusic'); bgm.volume = .55; endingMusic.volume = .55;
  const uid = () => crypto.randomUUID();
  const read = key => { try { return JSON.parse(sessionStorage.getItem(key)||localStorage.getItem(key)); } catch { return null; } };
  const store = (key, value) => { try { const text=JSON.stringify(value);sessionStorage.setItem(key,text);localStorage.setItem(key,text); } catch { setTimeout(()=>notice('Storage is unavailable. Download a classroom backup before closing this tab',true),0); } };
  let token = read('lc-token'); if (!token) { token = uid(); store('lc-token', token); }
  let peer, hostConnection, room, me = null, isHost = false, connecting = false, connected = false, retryTimer, noticeTimer, connectionTimer;
  let renderedRevision = -1, currentPhase = '', lastBeat = -1, audioContext, audioUrl, motionDirty = false, lastMove = 0;
  let pointerTarget = null, heldDirection = null, walkingToBoard = false, lastFrame = performance.now(), creditPosition = 0, creditsPaused = reduced,creditsReducedPause=reduced;
  let activeAudio = bgm, musicEnabled = false, fadeToken = 0, draftTimer,effectsBus,ambience;
  const isProjector=params.has('projector'), effects=new Set();let lastStep=0,lastChalk=0;
  let creditsStamp='';
  const connections = new Map(), keys = new Set();
  $('musicToggle').textContent=t('♫ Music off');
  let savedHost = read('lc-host-'+params.get('host'))||read('lc-host');
  if (savedHost?.code && params.get('host') === savedHost.code) $('createRoom').textContent = 'Resume class room';
  $('roomCode').value = (params.get('room') || params.get('projector') || '').toUpperCase();
  if(params.get('room')){document.querySelector('label[for="roomCode"]').hidden=true;$('roomCode').hidden=true;}
  $('studentName').value = read('lc-name') || '';
  const code = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 31]).join('');
  function notice(text, sticky = false) {
    $('notice').textContent = t(text); $('notice').classList.add('show'); clearTimeout(noticeTimer);
    if (!sticky) noticeTimer = setTimeout(() => $('notice').classList.remove('show'), 6500);
  }
  function setConnection(ok, text) { connected = ok; $('connectionState').textContent = t(text); $('connectionState').style.color = ok ? '#a9c7ac' : '#e2bc93'; }
  let storyText='', storyTimer;
  function journal(open){
    $('roomPanel').classList.toggle('open',open);
    $('journalToggle').setAttribute('aria-expanded',String(open));
    if(open)$('closeJournal').focus();else $('world').focus();
  }
  $('journalToggle').addEventListener('click',()=>journal(!$('roomPanel').classList.contains('open')));
  $('closeJournal').addEventListener('click',()=>journal(false));
  $('primaryAction').addEventListener('click',()=>{if(isHost)journal(true);else if(room?.players.find(p=>p.id===me)?.voted)memoryDialog(true);else walkToBoard();});
  $('secondaryAction').addEventListener('click',()=>memoryDialog(true));
  function story(player){
    $('storySpeaker').textContent=isHost?t('THE KEEPER OF THIS CLASS'):player?.name||t('THE LAST CLASS');
    const englishLine=isHost?(room.phase==='voting'?'We will leave when every voice is ready\nLet everyone finish in their own time':'One last lesson, under the same sky\nInvite everyone into the clearing'):
      player?.voted?'Your words are safe with us\nStay a little longer, until everyone is ready':
      room.phase==='voting'?'Shall we take these memories to the moon?\nLeave your words on the board, then say yes':
      player?.from?'A little of this class is on the board now\nYou can wander, or read what the others left':
      'The chalkboard is waiting beneath the lamp\nWhat will you take with you from this class?';
    const line=t(englishLine);
    if(line!==storyText){
      storyText=line;clearInterval(storyTimer);let n=0;$('storyLine').textContent=reduced?line:'';
      $('storyLine').setAttribute('aria-label',line);
      if(!reduced)storyTimer=setInterval(()=>{n+=2;$('storyLine').textContent=line.slice(0,n);if(n>=line.length)clearInterval(storyTimer);},22);
    }
    const online=room.players.filter(p=>p.online).length,memories=room.players.filter(p=>p.from&&p.games).length;
    $('storyProgress').textContent=(isHost?'Room '+room.code+'  /  ':'')+online+' together  /  '+memories+' memories'+(room.phase==='voting'?'  /  '+room.voters.filter(id=>room.players.find(p=>p.id===id)?.voted).length+' of '+room.voters.length+' ready':'');
    $('primaryAction').textContent=isHost?'Open class journal':player?.voted?'Read our chalkboard':room.phase==='voting'?'Chalkboard & final vote':'Walk to the chalkboard';
    $('primaryAction').textContent=t($('primaryAction').textContent);
    world.portrait($('portrait'),player);
  }
  function peerOptions() {
    // Optional self-hosted signaling / TURN configuration. Room links never contain credentials.
    return { debug: 0, ...(window.LAST_CLASS_PEER_OPTIONS || {}) };
  }
  function initPeer(hostId) {
    if (peer) peer.destroy();
    const relayUrl=window.LAST_CLASS_RELAY_URL;
    const Transport=relayUrl?window.LastClassRelay?.Peer:window.Peer;
    if (!Transport) throw new Error('The connection library could not load. Reload this page');
    let hostKey;
    if(relayUrl&&hostId){const key='lc-relay-key-'+hostId;hostKey=read(key)||uid();store(key,hostKey);}
    peer = new Transport(hostId || undefined, {...peerOptions(),relayUrl,hostKey});
    peer.on('disconnected', () => {
      setConnection(false, 'Reconnecting');
      if (!peer.destroyed) setTimeout(() => { if (peer.disconnected) peer.reconnect(); }, 1500);
    });
    peer.on('reconnected',()=>setConnection(true,isHost?'Room open':'Live'));
    peer.on('error', error => {
      if (error.type === 'peer-unavailable') {
        notice('The teacher’s room is not available. Check the code and keep their tab open');
        if (!room) endConnecting(); else scheduleReconnect();
      } else if (error.type === 'unavailable-id') {
        notice('This room is already open in another teacher tab. Use that tab or open a new room'); endConnecting();
      } else if(error.type==='relay-network'){
        notice(error.message,true);setConnection(false,'Connection interrupted');if(connecting)endConnecting();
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
    connectionTimer=setTimeout(() => { if (connecting) { endConnecting(); notice(window.LAST_CLASS_RELAY_URL?'The classroom relay could not be reached. Keep the teacher’s tab open, check the room code, and allow '+new URL(window.LAST_CLASS_RELAY_URL).hostname+' on this network':'Direct connection timed out. This network may require a TURN relay; contact your teacher',true); peer?.destroy(); } }, 22000);
  }
  function send(connection, data) { if (connection?.open) { try { connection.send(data); } catch {} } }
  function broadcast(data) { if(peer?.broadcast)peer.broadcast(data);else for (const connection of connections.values()) send(connection, data); }
  function publish() {
    if (!isHost || !room) return;
    store('lc-host', room);store('lc-host-'+room.code,room); const state = Model.snapshot(room);
    broadcast({ type: 'state', state }); render();
  }
  function enter() {
    endConnecting(); $('entry').hidden = true; $('roomPanel').hidden = false;
    $('storyBox').hidden=isProjector;$('journalToggle').hidden=isProjector;journal(false);
    $('hostControls').hidden = !isHost; $('teacherActions').hidden = !isHost; $('studentActions').hidden = isHost;
    $('walkHint').hidden = isHost||isProjector; $('mobilePad').hidden = (isHost&&!$('teacherWalk').checked)||isProjector; $('roomPanel').classList.toggle('student-panel', !isHost);
    $('roomCapacity').value=room.capacity||80;$('cinematicSeconds').value=(room.cinematicMs||44000)/1000;
    $('sceneTitle').classList.add('joined'); $('sceneTitle').style.opacity = '.55';
    if (!isHost) setTimeout(() => { $('sceneTitle').style.opacity = '0'; }, 5000);
    setConnection(true, isHost ? 'Room open' : 'Live'); $('notice').classList.remove('show');
    render(); $('world').focus();
    document.body.classList.add('arriving');setTimeout(()=>document.body.classList.remove('arriving'),1200);
  }
  function accept(connection) {
    let playerId = null, watcher=false,watchId=null,lastPacket = 0, packetCount = 0, packetSecond = 0;
    connection.lastSeen=Date.now();
    const timeout = setTimeout(() => { if (!playerId&&!watcher) connection.close(); }, 12000);
    connection.on('data', message => {
      if (!message || typeof message !== 'object' || JSON.stringify(message).length > 3000) return;
      connection.lastSeen=Date.now();
      const second = Math.floor(Date.now() / 1000); if (second !== packetSecond) { packetSecond = second; packetCount = 0; }
      if (++packetCount > 35) return;
      try {
        if(message.type==='watch'){
          if(playerId||watcher)return;watcher=true;watchId='watch-'+uid();connections.set(watchId,connection);
          send(connection,{type:'welcome',id:null,role:'projector',state:Model.snapshot(room)});
        }else if(message.type==='ping'&&(playerId||watcher)){send(connection,{type:'pong',sent:message.sent,now:Date.now()});}
        else if (message.type === 'hello') {
          if (playerId||watcher) return;
          const p = Model.join(room, message.token, message.name, uid()); playerId = p.id;
          const previous = connections.get(playerId); connections.set(playerId, connection); previous?.close();
          send(connection, { type: 'welcome', id: p.id, state: Model.snapshot(room) }); publish();
        } else if (playerId) {
          if (message.type === 'move') {
            const now = Date.now(); if (now - lastPacket < 65) return; lastPacket = now;
            motionDirty = Model.move(room, playerId, message.x, message.y, message.facing, now) || motionDirty;
          } else if (message.type === 'draft') {
            if(Model.draft(room, playerId, message.from, message.games)) publish();
          } else if(message.type==='writing'){
            if(Model.writing(room,playerId,message.value)){if(message.value===true)tone(1300,.05,.009);publish();}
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
      if(watchId)connections.delete(watchId);
      if (playerId && connections.get(playerId) === connection) { connections.delete(playerId); Model.disconnect(room, playerId); publish(); }
    };
    connection.on('close', close); connection.on('error', close);
  }
  $('createRoom').addEventListener('click', () => {
    if (connecting) return;
    isHost = true;
    const resume = savedHost && params.get('host') === savedHost.code;
    try{room=resume?Model.normalize(savedHost):Model.create(code());}catch(e){notice(e.message);return;}
    if (resume) { room.players.forEach(p => { p.online = false;p.writing=false; });Model.tick(room); }
    beginConnecting(); initPeer('last-class-' + room.code);
    peer.on('connection', accept);
    peer.on('open', () => {
      history.replaceState(null, '', '?host=' + room.code); $('shareCode').textContent = room.code;
      me='teacher';enter(); publish(); playMusic();
    });
  });
  function connectToHost() {
    if (!peer || peer.destroyed || !peer.open || hostConnection?.open) return;
    hostConnection?.close();
    const connection = peer.connect('last-class-' + $('roomCode').value.trim().toUpperCase(), { reliable: true, serialization: 'json' });
    hostConnection = connection;
    connection.on('open', () => send(connection, isProjector?{type:'watch'}:{ type: 'hello', token, name: $('studentName').value.trim() }));
    connection.on('data', message => {
      if (connection !== hostConnection || !message) return;
      if (message.type === 'welcome') {
        me = message.id; receive(message.state); enter();
        history.replaceState(null, '', (isProjector?'?projector=':'?room=') + room.code); send(connection, { type: 'ping', sent: Date.now() });
      } else if (message.type === 'state') receive(message.state);
      else if(message.type==='removed'){
        room=null;me=null;renderedRevision=-1;clearTimeout(retryTimer);connection.close();
        $('entry').hidden=false;$('roomPanel').hidden=true;$('walkHint').hidden=true;$('mobilePad').hidden=true;$('storyBox').hidden=true;$('journalToggle').hidden=true;$('sceneTitle').classList.remove('joined');$('sceneTitle').style.opacity='1';document.body.removeAttribute('data-phase');world.update(null,null);
        notice('Your teacher removed you from the room. You can join again when the clearing is open');
      } else if (message.type === 'positions' && room) {
        if(message.teacher)room.teacher=message.teacher;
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
  function scheduleReconnect() { clearTimeout(retryTimer); if (!isHost && (room||isProjector)) retryTimer = setTimeout(connectToHost, 2500); }
  $('joinForm').addEventListener('submit', event => {
    event.preventDefault(); if (connecting) return;
    isHost = false; room = null; me = null; store('lc-name', $('studentName').value.trim());
    beginConnecting(); initPeer(); peer.on('open', connectToHost);
  });
  if(isProjector){document.body.classList.add('projector');$('entry').hidden=true;beginConnecting();initPeer();peer.on('open',connectToHost);}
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
    const player = isHost?room.teacher:room.players.find(p => p.id === me);
    $('playerCount').textContent = room.players.filter(p => p.online).length;
    $('memoryCount').textContent = room.players.filter(p => p.from && p.games).length + ' memories';
    if (renderedRevision !== room.revision) {
      renderedRevision = room.revision;
      $('playerList').replaceChildren(...room.players.map(p => {
        const li = document.createElement('li'); if (!p.online) li.className = 'offline';
        const dot = document.createElement('span'); dot.className = 'dot'; dot.setAttribute('aria-hidden', 'true');
        const name = document.createElement('span'); name.className = 'name'; name.textContent = p.name;
        const mark = document.createElement('span'); mark.className = 'mark'; mark.textContent = t(!p.online ? 'offline' : p.voted ? '✓ aboard' : p.from && p.games ? 'memory saved' : 'wandering');
        li.append(dot, name, mark);
        if (isHost && ['gathering', 'voting'].includes(room.phase)) {
          if(!p.online&&room.phase==='voting'&&room.voters.includes(p.id)){
            const exclude=document.createElement('button');exclude.className='exclude';exclude.textContent='− vote';exclude.setAttribute('aria-label','Exclude '+p.name+' from this vote, keep their memory');
            exclude.addEventListener('click',()=>{if(confirm('Exclude '+p.name+' from the vote? Their writing stays. No consent will be recorded.')){Model.exclude(room,p.id);publish();}});li.append(exclude);
          }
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
    $('writeMemory').textContent = t(player?.voted ? 'Your memories are aboard ✓' : room.phase === 'voting' ? 'Write & vote for the moon →' : player?.from ? 'Edit your chalkboard words ✧' : 'Write on the chalkboard ✧');
    $('writeMemory').disabled = !connected || !!player?.voted || !['gathering', 'voting'].includes(room.phase);
    $('rabbitInteract').disabled = $('writeMemory').disabled;
    for(const id of ['launchNow','startCountdown'])$(id).disabled=!['gathering','voting'].includes(room.phase);
    $('teacherLaunch').hidden=!isHost;
    $('teacherLaunch').disabled=room.phase==='flight';
    $('teacherLaunch').textContent=t(room.phase==='flight'?'Rocket in flight':room.phase==='credits'?'Launch rocket again':'Launch rocket now');
    $('previewEnding').disabled=['countdown','flight'].includes(room.phase);
    story(player);
    if (room.phase !== currentPhase) transition(room.phase);
    if(room.phase==='credits'){
      for(const id of ['previousMemory','nextMemory','creditsSpeedLabel','replayCredits'])$(id).hidden=!isHost;
      $('creditsSpeed').value=room.credits?.speed||1;$('creditsSpeedValue').textContent=(room.credits?.speed||1)+'×';
      const total=Math.ceil(endingMemories().reduce((n,p)=>n+Model.memorySeconds(p),0)/(room.credits?.speed||1));$('endingEstimate').textContent='≈ '+Math.floor(total/60)+'m '+total%60+'s';
      if(isHost){creditsPaused=creditsReducedPause||room.credits?.paused||false;updatePause();}
      $('pauseCredits').disabled=!isHost&&!!room.credits?.paused;updatePause();
      const stamp=JSON.stringify(room.credits);if(stamp!==creditsStamp){creditsStamp=stamp;positionFilm(Date.now()+(room.offset||0));}
    }
    if ($('memoryDialog').open) $('saveMemory').textContent = t(room.phase === 'voting' ? 'Save & vote for the moon →' : 'Leave this memory →');
    world.update(room, me);
  }
  function transition(phase) {
    currentPhase = phase; lastBeat = -1;
    const cinema = ['countdown', 'flight'].includes(phase);
    $('cinema').hidden = !cinema; $('cancelLaunch').hidden = !isHost;$('skipCinematic').hidden=!isHost;
    $('credits').hidden = phase !== 'credits';
    if (cinema || phase === 'credits') { $('notice').classList.remove('show');clearTimeout(noticeTimer);$('memoryDialog').close();journal(false); keys.clear(); heldDirection = pointerTarget = null; }
    if (phase === 'gathering'||phase==='voting') { stopEffects();startAmbience();$('sceneTitle').style.opacity = isHost ? '.55' : '0'; switchMusic(bgm); }
    if (phase === 'countdown') { stopEffects();switchMusic(bgm); $('sceneTitle').style.opacity = '0'; $('cinemaEyebrow').textContent = t(room.launch?.kind==='unanimous'?'EVERYONE SAID YES':'ONE LAST JOURNEY'); }
    if (phase === 'flight') { if(activeAudio===endingMusic)switchMusic(bgm);const elapsed=Math.max(0,Date.now()+(room.offset||0)-room.departedAt);$('cinema').style.animationDuration=(room.launch?.flightMs||27000)+'ms';$('cinema').style.animationDelay=-elapsed+'ms';if(elapsed<6000)launchSound(); $('cinemaEyebrow').textContent = t('THE THINGS WE CARRY'); $('cinemaLine').textContent = t('Let’s take them with us'); $('cinemaSub').textContent = t('Every name. Every memory. Together.'); }
    if (phase === 'credits') { stopEffects();buildCredits(); switchMusic(endingMusic); $('returnRoom').hidden = !isHost; }
  }
  function renderBoard() {
    const written = room.players.filter(p=>p.draftFrom||p.draftGames||p.from||p.games);
    $('boardWall').replaceChildren(...written.map(p=>{
      const note=document.createElement('article'),name=document.createElement('h4');name.textContent=p.name+(p.voted?' · aboard':p.from?'':' · writing…');note.append(name);
      for(const [label,value] of [['From this class...',p.draftFrom||p.from],['I describe Games as...',p.draftGames||p.games]]){
        const prompt=document.createElement('small'),text=document.createElement('p');prompt.textContent=label;text.textContent=value||'…';note.append(prompt,text);
      }return note;
    }));
    if(!written.length){const p=document.createElement('p');p.textContent='The chalkboard is waiting for our first words';$('boardWall').append(p);}
  }
  function memoryDialog(readOnly = false) {
    const p = room?.players.find(p => p.id === me);
    if (!room || !['gathering', 'voting'].includes(room.phase)) return;
    readOnly = readOnly || isHost || !p || p.voted || !connected;
    $('myWriting').hidden=readOnly; $('boardWallTitle').hidden=readOnly; $('memoryTitle').textContent=t(readOnly?'Written here, together':'Before we go, one last thing');renderBoard();
    const draft = read('lc-draft-' + room.code);
    $('fromClass').value = draft?.from ?? (p?.draftFrom || p?.from || ''); $('describeGames').value = draft?.games ?? (p?.draftGames || p?.games || '');
    $('shareDraft').checked=!!draft?.share;
    $('saveMemory').textContent = t(room.phase === 'voting' ? 'Save & vote for the moon →' : 'Leave this memory →');
    journal(false);$('saveMemory').disabled = false; $('memoryDialog').showModal(); keys.clear(); pointerTarget = null;
    if(!readOnly)send(hostConnection,{type:'writing',value:true});
  }
  $('writeMemory').addEventListener('click', ()=>walkToBoard()); $('rabbitInteract').addEventListener('click', ()=>walkToBoard());
  $('readBoard').addEventListener('click', ()=>memoryDialog(true));
  $('closeMemory').addEventListener('click', () => $('memoryDialog').close());
  $('memoryDialog').addEventListener('close', () => {if(!isHost&&!isProjector)send(hostConnection,{type:'writing',value:false});$('world').focus();});
  for (const id of ['fromClass', 'describeGames']) $(id).addEventListener('input', () => {
    const draft={from:$('fromClass').value,games:$('describeGames').value,share:$('shareDraft').checked};store('lc-draft-' + room.code,draft);
    const now=performance.now();if(now-lastChalk>180){tone(1200+Math.random()*250,.045,.012);lastChalk=now;}
    clearTimeout(draftTimer);draftTimer=setTimeout(()=>{if(connected)send(hostConnection,{type:'draft',from:draft.share?draft.from:'',games:draft.share?draft.games:''});},450);
  });
  $('shareDraft').addEventListener('change',()=>$('fromClass').dispatchEvent(new Event('input')));
  $('memoryForm').addEventListener('submit', event => {
    event.preventDefault(); if (!connected) return notice('Reconnect to your teacher before saving');
    $('saveMemory').disabled = true; clearTimeout(draftTimer);
    send(hostConnection, { type: 'memory', from: $('fromClass').value, games: $('describeGames').value, vote: room.phase === 'voting' });
    setTimeout(() => { $('saveMemory').disabled = false; }, 5000);
  });
  $('openVote').addEventListener('click', () => { try { Model.openVote(room); publish(); } catch (e) { notice(e.message); } });
  function teacherDeparture(immediate=false,preview=false){
    if(!isHost||!room||room.phase==='flight'||(room.phase==='countdown'&&!immediate))return;
    const missing=room.players.filter(p=>!p.from||!p.games).length;
    if(!preview&&missing&&!confirm(missing+' students have not submitted both reflections. Launch anyway? Submitted memories stay safe. This will not count as student consent.'))return;
    Model.launch(room,preview?(room.players.length?'replay':'preview'):'teacher',Date.now(),immediate);publish();
  }
  $('launchNow').addEventListener('click',()=>teacherDeparture(true));
  $('teacherLaunch').addEventListener('click',()=>teacherDeparture(true));
  $('startCountdown').addEventListener('click',()=>teacherDeparture(false));
  $('previewEnding').addEventListener('click',()=>teacherDeparture(false,true));
  $('skipCinematic').addEventListener('click',()=>{if(isHost){Model.skip(room);stopEffects();publish();}});
  $('saveRoomSettings').addEventListener('click',()=>{if(isHost){Model.configure(room,+$('roomCapacity').value,+$('cinematicSeconds').value*1000);$('roomCapacity').value=room.capacity;$('cinematicSeconds').value=room.cinematicMs/1000;publish();notice('Classroom settings saved');}});
  $('teacherWalk').addEventListener('change',()=>{$('walkHint').hidden=!$('teacherWalk').checked;$('mobilePad').hidden=!$('teacherWalk').checked;journal(false);});
  function projectorURL(){const url=new URL(location.href);url.search='?projector='+room.code;url.hash='';return url.href;}
  $('projectorMode').addEventListener('click',()=>window.open(projectorURL(),'last-class-projector','noopener'));
  $('copyProjector').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(projectorURL());notice('Projector link copied');}catch{notice(projectorURL(),true);}});
  function download(content,type,filename){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  $('backupRoom').addEventListener('click',()=>{if(isHost){const backup={...room};if(window.LAST_CLASS_RELAY_URL)backup.relayRecovery={key:read('lc-relay-key-last-class-'+room.code)};download(JSON.stringify(backup,null,2),'application/json','last-class-'+room.code+'-recovery.json');}});
  $('restoreRoom').addEventListener('change',async()=>{
    const file=$('restoreRoom').files[0];if(!file)return;
    try{if(file.size>2000000)throw new Error('The recovery file is too large');const backup=JSON.parse(await file.text()),recovery=backup.relayRecovery;delete backup.relayRecovery;savedHost=Model.normalize(backup);if(recovery?.key&&/^[a-zA-Z0-9_-]{20,100}$/.test(recovery.key))store('lc-relay-key-last-class-'+savedHost.code,recovery.key);store('lc-host-'+savedHost.code,savedHost);history.replaceState(null,'','?host='+savedHost.code);params.set('host',savedHost.code);$('createRoom').textContent='Recover '+savedHost.code;notice('Backup loaded. Select Recover to open the classroom');}catch(e){notice(e.message);}
  });
  function reopen() { if (isHost && confirm('Return to the clearing? Memories stay, and everyone votes again before departure.')) { Model.reopen(room); publish(); } }
  $('reopenRoom').addEventListener('click', reopen); $('cancelLaunch').addEventListener('click', reopen); $('returnRoom').addEventListener('click', reopen);
  $('copyLink').addEventListener('click', async () => {
    const url = new URL(location.href); url.search = '?room=' + room.code; url.hash = '';
    try { await navigator.clipboard.writeText(url.href); notice('Student link copied · room ' + room.code); }
    catch { notice(url.href, true); }
  });
  function exportMemories() {
    if (!room) return;
    const text = 'LAST CLASS · ' + room.code + '\n\n' + room.players.filter(p => p.from && p.games).map(p => `${p.name}\nFrom this class...\n${p.from}\nI describe Games as...\n${p.games}`).join('\n\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'last-class-memories.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('exportMemories').addEventListener('click', exportMemories); $('saveEnding').addEventListener('click', exportMemories);
  function buildCredits() {
    $('memoryTrack').replaceChildren(...room.players.filter(p => p.from && p.games).map((p, i) => {
      const article = document.createElement('article'); article.className = 'memory-card';
      const number = document.createElement('span'); number.className = 'memory-number'; number.textContent = 'MEMORY ' + String(i + 1).padStart(2, '0');
      const name = document.createElement('h3'); name.textContent = p.name; article.append(number, name);
      const bunny=document.createElement('canvas');bunny.width=44;bunny.height=48;bunny.className='credit-bunny';bunny.setAttribute('aria-label',p.name+'’s rabbit');world.portrait(bunny,p);article.insertBefore(bunny,name);
      for (const [prompt, value] of [['From this class...', p.from], ['I describe Games as...', p.games]]) {
        const label = document.createElement('p'); label.className = 'prompt'; label.textContent = prompt;
        const quote = document.createElement('blockquote'); quote.textContent = value; if(p.from.length+p.games.length>350)quote.style.fontSize='14px'; article.append(label, quote);
      }
      return article;
    }));
    $('memoryFilm').scrollLeft = 0; creditPosition = 0; creditsReducedPause=reduced;creditsPaused = reduced; updatePause();
    if(!$('memoryTrack').children.length){const empty=document.createElement('article');empty.className='memory-card';empty.textContent='The next story is still waiting to be written';$('memoryTrack').append(empty);}
  }
  function updatePause() { $('pauseCredits').textContent = t(!isHost&&room?.credits?.paused?'Teacher paused memories':creditsPaused ? 'Play memories' : 'Pause memories'); $('pauseCredits').setAttribute('aria-pressed', String(creditsPaused||!!room?.credits?.paused)); }
  $('pauseCredits').addEventListener('click', () => {
    if(isHost){if(creditsReducedPause){creditsReducedPause=false;Model.creditsControl(room,{paused:false});}else Model.creditsControl(room,{paused:!room.credits?.paused});publish();return;}
    const film=$('memoryFilm');
    if(creditsPaused&&film.scrollLeft>=film.scrollWidth-film.clientWidth-2)film.scrollLeft=0;
    creditsPaused = !creditsPaused; creditPosition = film.scrollLeft; updatePause();
  });
  const endingMemories=()=>room?.players.filter(p=>p.from&&p.games)||[];
  function positionFilm(time){
    const film=$('memoryFilm'),cards=Array.from($('memoryTrack').children),memories=endingMemories();
    let seconds=Model.creditsTime(room,time),index=0;
    while(index<memories.length&&seconds>=Model.memorySeconds(memories[index]))seconds-=Model.memorySeconds(memories[index++]);
    if(index>=memories.length){film.scrollLeft=film.scrollWidth-film.clientWidth;return;}
    const a=cards[index],b=cards[index+1];if(!a)return;
    const start=Math.max(0,a.offsetLeft-film.clientWidth*.18),end=b?b.offsetLeft-film.clientWidth*.18:film.scrollWidth-film.clientWidth,reading=Model.memorySeconds(memories[index])-8;
    // Let each voice be read in place, then carry it gently out of frame.
    const glide=Math.max(0,Math.min(1,(seconds-reading)/8)),ease=glide*glide*(3-2*glide);
    film.scrollLeft=start+(end-start)*ease;a.scrollTop=Math.max(0,a.scrollHeight-a.clientHeight)*Math.min(1,seconds/reading*1.2);
  }
  function seekMemory(direction){
    if(!isHost)return;const memories=endingMemories(),time=Model.creditsTime(room);let sum=0,index=0;
    while(index<memories.length-1&&sum+Model.memorySeconds(memories[index])<=time){sum+=Model.memorySeconds(memories[index++]);}
    index=Math.max(0,Math.min(memories.length-1,index+direction));const target=memories.slice(0,index).reduce((n,p)=>n+Model.memorySeconds(p),0);
    Model.creditsControl(room,{time:target});publish();
  }
  $('previousMemory').addEventListener('click',()=>seekMemory(-1));$('nextMemory').addEventListener('click',()=>seekMemory(1));
  $('replayCredits').addEventListener('click',()=>{if(isHost){Model.creditsControl(room,{time:0,paused:false});publish();}});
  $('creditsSpeed').addEventListener('input',()=>{if(isHost){Model.creditsControl(room,{speed:+$('creditsSpeed').value});publish();}});
  function pauseReading(){creditsPaused=true;if(isHost){Model.creditsControl(room,{paused:true});publish();}updatePause();}
  $('memoryFilm').addEventListener('pointerdown', pauseReading);
  $('memoryFilm').addEventListener('wheel', event => { pauseReading();const card=event.target.closest('.memory-card');if(card&&card.scrollHeight>card.clientHeight&&!event.shiftKey)return;if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) { $('memoryFilm').scrollLeft += event.deltaY; event.preventDefault(); } }, { passive: false });
  $('memoryFilm').addEventListener('keydown', event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') pauseReading(); });

  // One local audio source per device. The teacher's projector is the default speaker.
  async function playMusic() {
    try { unlockSound();activeAudio.volume=+$('musicVolume').value; await activeAudio.play(); musicEnabled=true;startAmbience(); $('musicToggle').textContent = t('♫ Music on'); $('musicToggle').setAttribute('aria-pressed', 'true'); }
    catch { notice('Tap “Music off” to enable the main theme'); }
  }
  $('musicToggle').addEventListener('click', () => {
    if (!musicEnabled) playMusic(); else { musicEnabled=false;fadeToken++;bgm.pause();endingMusic.pause();stopEffects();$('musicToggle').textContent = t('♫ Music off'); $('musicToggle').setAttribute('aria-pressed', 'false'); }
  });
  for(const id of ['cinemaSound','endingSound'])$(id).addEventListener('click',()=>$('musicToggle').click());
  function switchMusic(next){
    if(activeAudio===next)return;const previous=activeAudio;activeAudio=next;next.currentTime=0;
    const volume=+$('musicVolume').value, start=performance.now(), mine=++fadeToken;
    if(!musicEnabled){previous.pause();next.volume=volume;return;}
    next.volume=0;next.play().catch(()=>notice('Tap Music to start the ending song'));
    const fade=now=>{if(mine!==fadeToken)return;const k=Math.max(0,Math.min(1,(now-start)/3500));previous.volume=+$('musicVolume').value*(1-k);next.volume=+$('musicVolume').value*k;if(k<1)requestAnimationFrame(fade);else previous.pause();};requestAnimationFrame(fade);
  }
  bgm.addEventListener('error', () => notice('The music could not load. Choose your audio file under “Music for the projector”'));
  endingMusic.addEventListener('error',()=>notice('The ending song could not load. Check the connection and try again'));
  $('songFile').addEventListener('change', () => {
    const file = $('songFile').files[0]; if (!file) return;
    if (audioUrl) URL.revokeObjectURL(audioUrl); audioUrl = URL.createObjectURL(file); bgm.src = audioUrl; if(activeAudio===bgm)playMusic();
  });
  $('musicVolume').addEventListener('input', () => { activeAudio.volume = +$('musicVolume').value; });
  function unlockSound() { if (!audioContext) { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx){audioContext = new Ctx();effectsBus=audioContext.createGain();effectsBus.gain.value=+$('effectsVolume').value;effectsBus.connect(audioContext.destination);} } audioContext?.resume().catch(() => {}); }
  addEventListener('pointerdown', unlockSound, { once: true });
  function tone(frequency, duration, volume = .06) {
    if (!audioContext || !musicEnabled || +$('effectsVolume').value===0) return;
    const osc = audioContext.createOscillator(), gain = audioContext.createGain(), now = audioContext.currentTime;
    osc.type = 'sine'; osc.frequency.value = frequency; gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(volume, now + .02); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    osc.connect(gain).connect(effectsBus);effects.add(osc);osc.onended=()=>effects.delete(osc);osc.start(); osc.stop(now + duration);
  }
  function stopEffects(){ambience=null;for(const node of effects){try{node.stop();}catch{}}effects.clear();}
  $('effectsVolume').addEventListener('input',()=>{if(effectsBus)effectsBus.gain.setValueAtTime(+$('effectsVolume').value,audioContext.currentTime);});
  function startAmbience(){
    if(ambience||!audioContext||!musicEnabled||!['gathering','voting'].includes(room?.phase))return;
    const rate=audioContext.sampleRate,buffer=audioContext.createBuffer(1,rate*6,rate),data=buffer.getChannelData(0);let value=0;
    for(let i=0;i<data.length;i++){value=(value+(Math.random()*2-1)*.015)/1.015;data[i]=value*(.65+.35*Math.sin(i/data.length*Math.PI*2));}
    const source=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=480;gain.gain.value=.12;source.connect(filter).connect(gain).connect(effectsBus);ambience=source;effects.add(source);source.onended=()=>{effects.delete(source);if(ambience===source)ambience=null;};source.start();
  }
  function launchSound() {
    if (!audioContext || !musicEnabled || +$('effectsVolume').value===0) return;
    const length = 11, sampleRate = audioContext.sampleRate, buffer = audioContext.createBuffer(1, length * sampleRate, sampleRate), data = buffer.getChannelData(0);
    let previous = 0; for (let i = 0; i < data.length; i++) { previous = (previous + (Math.random() * 2 - 1) * .06) / 1.06; data[i] = previous * 3; }
    const source = audioContext.createBufferSource(), filter = audioContext.createBiquadFilter(), gain = audioContext.createGain(), now = audioContext.currentTime;
    source.buffer = buffer; filter.type = 'lowpass'; filter.frequency.setValueAtTime(130, now); filter.frequency.exponentialRampToValueAtTime(1400, now + 4); filter.frequency.exponentialRampToValueAtTime(120, now + 11);
    gain.gain.setValueAtTime(.001, now); gain.gain.exponentialRampToValueAtTime(.24, now + 2); gain.gain.exponentialRampToValueAtTime(.001, now + 11);
    source.connect(filter).connect(gain).connect(effectsBus);effects.add(source);source.onended=()=>effects.delete(source); source.start(); tone(65, 5, .08);
  }
  $('fullscreen').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); });

  function textInput(event) { return event.target.closest('input, textarea, button, dialog, details, .memory-film'); }
  addEventListener('keydown', event => {
    if(event.key.toLowerCase()==='m'&&!textInput(event)){event.preventDefault();$('musicToggle').click();return;}
    if(event.key==='Escape'&&$('roomPanel').classList.contains('open')){journal(false);return;}
    if (textInput(event) || !room || isProjector || (isHost&&!$('teacherWalk').checked)) return;
    if (event.key.toLowerCase() === 'e') { event.preventDefault(); walkToBoard(); return; }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(event.key.toLowerCase())) { keys.add(event.key.toLowerCase()); pointerTarget = null; event.preventDefault(); }
  });
  addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  addEventListener('blur', () => { keys.clear(); heldDirection = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); heldDirection = pointerTarget = null; } });
  function walkToBoard(){if(!room||isProjector)return;if(isHost&&!$('teacherWalk').checked)return memoryDialog(true);const p=isHost?room.teacher:room.players.find(p=>p.id===me);if(!p)return;journal(false);if(p.x>=275&&p.x<=432&&p.y>=268&&p.y<=318)memoryDialog();else{const slot=isHost?40:room.players.findIndex(v=>v.id===p.id);pointerTarget={x:290+(slot%9)*15,y:275+(Math.floor(slot/9)%4)*10};walkingToBoard=true;keys.clear();}}
  $('world').addEventListener('pointerdown', event => {
    if (!room || !['gathering','voting'].includes(room.phase))return;
    const point=world.point(event);
    if(point.x>=277&&point.x<=428&&point.y>=198&&point.y<=258){if(isHost)memoryDialog(true);else walkToBoard();}
    else if(!isProjector&&(!isHost||$('teacherWalk').checked)){const p=isHost?room.teacher:room.players.find(p=>p.id===me);pointerTarget=Model.constrain(point.x,point.y,p?.x,p?.y);walkingToBoard=false;}
  });
  for (const button of $('mobilePad').querySelectorAll('button')) {
    button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(event.pointerId); heldDirection = button.dataset.direction; pointerTarget = null; });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, () => { heldDirection = null; });
  }
  function movement(dt, now) {
    const p = isHost?room?.teacher:room?.players.find(p => p.id === me);
    if (!p || isProjector || (isHost&&!$('teacherWalk').checked) || !connected || $('memoryDialog').open || !['gathering', 'voting'].includes(room.phase)) return;
    let dx = (keys.has('d') || keys.has('arrowright') || heldDirection === 'right' ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') || heldDirection === 'left' ? 1 : 0);
    let dy = (keys.has('s') || keys.has('arrowdown') || heldDirection === 'down' ? 1 : 0) - (keys.has('w') || keys.has('arrowup') || heldDirection === 'up' ? 1 : 0);
    if (!dx && !dy && pointerTarget) { dx = pointerTarget.x - p.x; dy = pointerTarget.y - p.y; if (Math.hypot(dx, dy) < 3) { pointerTarget = null; if(walkingToBoard){walkingToBoard=false;memoryDialog();} return; } }
    const length = Math.hypot(dx, dy); if (!length) return;
    Object.assign(p,Model.constrain(p.x+dx/length*dt*65,p.y+dy/length*dt*65,p.x,p.y));
    p.facing = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up';
    if(now-lastStep>310){lastStep=now;tone(160+(p.look%3)*30,.07,.012);}
    if (now - lastMove > 100) { lastMove = now;if(isHost)motionDirty=true;else send(hostConnection, { type: 'move', x: p.x, y: p.y, facing: p.facing }); }
  }
  function frame(now) {
    const dt = Math.min(.05, (now - lastFrame) / 1000); lastFrame = now; movement(dt, now);
    if (room) {
      const time = Date.now() + (room.offset || 0);
      if (isHost) { const phase = room.phase; Model.tick(room); if (phase !== room.phase) publish(); }
      else if (room.departedAt) { const phase = room.phase; Model.tick(room, time); if (phase !== room.phase) render(); }
      if (room.phase === 'countdown') {
        const beat = Math.max(1, Math.ceil((room.departedAt - time) / 1000));
        const progress=(time-(room.launch?.startedAt||time))/Math.max(1,room.departedAt-(room.launch?.startedAt||time));
        if (lastBeat !== beat) { lastBeat = beat; $('cinemaLine').textContent = t(beat > 3 ? (progress<.3?'Every little memory':progress<.7?'One last moment, together':'The things we carry') : String(beat)); $('cinemaSub').textContent = t(beat > 3 ? 'Let’s take them with us' : 'One last journey'); if (beat <= 3) tone(beat === 1 ? 660 : 440, .65); }
      }
      if (room.phase === 'flight') {
        const progress=(time-room.departedAt)/(room.launch?.flightMs||27000);
        if(progress>=.78)switchMusic(endingMusic);
        $('cinemaLine').textContent = t(progress < .4 ? 'Let’s take them with us' : progress < .78 ? 'Some things never really end' : '');
        $('cinemaEyebrow').textContent = t(progress < .78 ? 'THE THINGS WE CARRY' : '');
        $('cinemaSub').textContent = t(progress < .4 ? 'Every name. Every memory. Together.' : '');
      }
      if (room.phase === 'credits' && !creditsPaused && !document.hidden) {
        positionFilm(time);
      }
      world.update(room, me);
    }
    requestAnimationFrame(frame);
  }
  addEventListener('lastclasslanguage',()=>{storyText='';renderedRevision=-1;if(room)render();updatePause();$('musicToggle').textContent=t(musicEnabled?'♫ Music on':'♫ Music off');});
  requestAnimationFrame(frame);
  setInterval(() => {
    if (isHost && room) {
      if (motionDirty) { motionDirty = false; broadcast({ type: 'positions',teacher:room.teacher, positions: room.players.map(({ id, x, y, facing }) => ({ id, x, y, facing })) }); }
    }
  }, 100);
  setInterval(() => {
    if (isHost && room) {
      let changed=false;
      const phase=room.phase;Model.tick(room);if(phase!==room.phase)changed=true;
      for(const [id,c] of connections){
        if(Date.now()-c.lastSeen>18000){connections.delete(id);Model.disconnect(room,id);c.close();changed=true;}
      }
      if(changed)publish();else{store('lc-host',room);store('lc-host-'+room.code,room);broadcast({ type: 'state', state: Model.snapshot(room) });}
    }
    else if (hostConnection?.open) send(hostConnection, { type: 'ping', sent: Date.now() });
    else if (room && peer?.open) connectToHost();
  }, 3000);
})();
