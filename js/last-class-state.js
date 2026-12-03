// Authoritative, serializable classroom model. No browser timers or transport here.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LastClassState=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const clean=(s,max)=>typeof s==='string'?s.trim().replace(/[\u0000-\u0008\u000b-\u001f]/g,'').slice(0,max):'';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:(lo+hi)/2));
  const durations={countdown:17000,flight:27000};
  const touch=r=>r.revision++;
  function constrain(x,y,oldX=x,oldY=y){
    x=clamp(x,105,535);y=clamp(y,215,371);
    if(x>270&&x<435&&y<272){if(oldY>=272)y=272;else if(oldX<=270)x=270;else if(oldX>=435)x=435;else y=272;}
    return{x,y};
  }
  function create(code){return{version:2,code,phase:'gathering',capacity:80,cinematicMs:44000,players:[],voters:[],departedAt:null,launch:null,credits:null,revision:0,teacher:{id:'teacher',name:'Teacher',look:36863,x:490,y:291,facing:'down',online:true}};}
  function normalize(r){
    if(!r||!/^[A-Z0-9]{8}$/.test(r.code)||!Array.isArray(r.players)||r.players.length>200)throw new Error('This is not a classroom backup');
    if(!['gathering','voting','countdown','flight','credits'].includes(r.phase))throw new Error('Invalid classroom phase');
    r.capacity=Math.round(clamp(r.capacity||80,Math.max(1,r.players.length),200));r.cinematicMs=clamp(r.cinematicMs||44000,20000,90000);
    r.teacher=r.teacher||create(r.code).teacher;r.credits=r.credits||null;r.launch=r.launch||null;r.revision=Number.isFinite(r.revision)?r.revision:0;
    if(!r.version&&['countdown','flight'].includes(r.phase)&&Number.isFinite(r.departedAt)&&!r.launch)r.launch={kind:'recovered-v1',startedAt:r.departedAt-8000,flightMs:19000,endAt:r.departedAt+19000};
    if(r.phase==='credits'&&!r.credits)r.credits={time:0,at:Date.now(),speed:1,paused:true};
    r.version=2;
    if(!Array.isArray(r.voters))throw new Error('Backup is missing the vote record');
    const ids=new Set(),tokens=new Set();
    r.players.forEach((p,i)=>{if(typeof p.id!=='string'||p.id==='teacher'||!/^[a-zA-Z0-9-]{12,100}$/.test(p.token||'')||ids.has(p.id)||tokens.has(p.token))throw new Error('Backup has invalid student identities');ids.add(p.id);tokens.add(p.token);p.name=clean(p.name,32);p.from=clean(p.from,280);p.games=clean(p.games,280);p.draftFrom=clean(p.draftFrom,280);p.draftGames=clean(p.draftGames,280);p.look=Number.isInteger(p.look)?p.look:(i*7919+17)%36863;p.writing=false;Object.assign(p,constrain(p.x,p.y));});
    if(['countdown','flight'].includes(r.phase)&&(!Number.isFinite(r.departedAt)||!Number.isFinite(r.launch?.endAt)))throw new Error('Backup is missing the cinematic timeline');
    return r;
  }
  function nextLook(r){const used=new Set(r.players.map(p=>p.look));for(let i=0;i<36863;i++){const look=(i*7919+17)%36863;if(!used.has(look))return look;}throw new Error('No rabbit appearances available');}
  function join(r,token,name,id){
    name=clean(name,32);if(!name||!/^[a-zA-Z0-9-]{12,100}$/.test(token||''))throw new Error('Please enter your name');
    let p=r.players.find(p=>p.token===token);if(p){p.online=true;touch(r);return p;}
    if(r.phase!=='gathering')throw new Error('The final vote has started. Ask your teacher to reopen the room');
    if(r.players.length>=(r.capacity||80))throw new Error('This room is full ('+(r.capacity||80)+' students). Ask your teacher to increase capacity');
    const i=r.players.length;
    const x=i<40?135+(i%8)*52:122+((i-40)%16)*26,y=i<40?273+Math.floor(i/8)*24:279+(Math.floor((i-40)/16)%8)*12;
    p={id,token,name,look:nextLook(r),x,y,facing:'down',from:'',games:'',draftFrom:'',draftGames:'',voted:false,writing:false,online:true,moveAt:0};
    r.players.push(p);touch(r);return p;
  }
  function move(r,id,x,y,facing,now=Date.now()){
    const p=id==='teacher'?r.teacher:r.players.find(p=>p.id===id);
    if(!p||!p.online||!['gathering','voting'].includes(r.phase))return false;
    const pos=constrain(x,y,p.x,p.y),allowance=Math.min(48,Math.max(5,(now-(p.moveAt||0))*.13)),dx=pos.x-p.x,dy=pos.y-p.y,dist=Math.hypot(dx,dy);
    p.x+=dist>allowance?dx/dist*allowance:dx;p.y+=dist>allowance?dy/dist*allowance:dy;
    p.facing=['up','down','left','right'].includes(facing)?facing:'down';p.moveAt=now;return true;
  }
  function submit(r,id,from,games){
    const p=r.players.find(p=>p.id===id);if(!p||!['gathering','voting'].includes(r.phase)||p.voted)throw new Error('This memory is already aboard');
    from=clean(from,280);games=clean(games,280);if(!from||!games)throw new Error('Please complete both sentences');
    p.from=from;p.games=games;p.draftFrom='';p.draftGames='';p.submittedAt=Date.now();p.writing=false;touch(r);return p;
  }
  function draft(r,id,from,games){const p=r.players.find(p=>p.id===id);if(!p||p.voted||!['gathering','voting'].includes(r.phase))return false;p.draftFrom=clean(from,280);p.draftGames=clean(games,280);touch(r);return true;}
  function writing(r,id,value){const p=r.players.find(p=>p.id===id);if(!p||p.voted||!['gathering','voting'].includes(r.phase))return false;p.writing=value===true;touch(r);return true;}
  function openVote(r){if(r.phase!=='gathering')return false;const online=r.players.filter(p=>p.online);if(!online.length)throw new Error('Wait for at least one student to join');r.voters=online.map(p=>p.id);r.players.forEach(p=>p.voted=false);r.phase='voting';touch(r);return true;}
  function launch(r,kind='teacher',now=Date.now(),immediate=false){
    tick(r,now);
    if(r.phase==='flight'||(r.phase==='countdown'&&!immediate))return false;
    const total=clamp(r.cinematicMs||44000,20000,90000),countdown=immediate?0:Math.round(total*17/44),flight=Math.round(total*27/44);
    r.launch={kind,startedAt:now,flightMs:flight,endAt:now+countdown+flight,missing:r.players.filter(p=>!p.from||!p.games).length};r.departedAt=now+countdown;r.phase=immediate?'flight':'countdown';r.credits=null;touch(r);return true;
  }
  function vote(r,id,now=Date.now()){
    const p=r.players.find(p=>p.id===id);if(r.phase!=='voting'||!r.voters.includes(id)||!p?.from||!p?.games)throw new Error('Leave both memories before voting');
    if(p.voted)return false;p.voted=true;touch(r);
    if(r.voters.length&&r.voters.every(id=>r.players.find(p=>p.id===id)?.voted))launch(r,r.excluded?.length?'adjusted-vote':'unanimous',now);return true;
  }
  function startCredits(r,at){r.phase='credits';r.credits={time:0,at,speed:1,paused:false};touch(r);}
  function tick(r,now=Date.now()){
    if(r.phase==='countdown'&&now>=r.departedAt){r.phase='flight';touch(r);}
    const end=r.launch?.endAt??r.departedAt+durations.flight;
    if(r.phase==='flight'&&now>=end)startCredits(r,end);
  }
  function skip(r,now=Date.now()){if(!['countdown','flight'].includes(r.phase))return false;startCredits(r,now);return true;}
  function creditsTime(r,now=Date.now()){const v=r.credits;return v?Math.max(0,v.time+(v.paused?0:(now-v.at)/1000*v.speed)):0;}
  function memorySeconds(p){return Math.max(11,Math.ceil((Array.from(p.from||'').length+Array.from(p.games||'').length)/12))+8;}
  function creditsControl(r,action,now=Date.now()){
    if(r.phase!=='credits')return false;r.credits=r.credits||{time:0,at:now,speed:1,paused:false};const v=r.credits;
    v.time=creditsTime(r,now);v.at=now;
    if(Number.isFinite(action.speed))v.speed=clamp(action.speed,.25,3);
    if(typeof action.paused==='boolean')v.paused=action.paused;
    if(Number.isFinite(action.time))v.time=Math.max(0,action.time);
    touch(r);return true;
  }
  function configure(r,capacity,cinematicMs){r.capacity=Math.round(clamp(capacity,Math.max(1,r.players.length),200));r.cinematicMs=Math.round(clamp(cinematicMs,20000,90000));touch(r);}
  function disconnect(r,id){const p=r.players.find(p=>p.id===id);if(p){p.online=false;p.writing=false;touch(r);}}
  function exclude(r,id){if(r.phase!=='voting'||!r.voters.includes(id))return false;r.voters=r.voters.filter(v=>v!==id);r.excluded=[...(r.excluded||[]),id];touch(r);return true;}
  function reopen(r){r.phase='gathering';r.voters=[];r.excluded=[];r.departedAt=null;r.launch=null;r.credits=null;r.players.forEach(p=>{p.voted=false;p.writing=false;});touch(r);}
  function remove(r,id){if(!['gathering','voting'].includes(r.phase))throw new Error('Reopen the room before removing a student');r.players=r.players.filter(p=>p.id!==id);r.voters=r.voters.filter(v=>v!==id);if(r.phase==='voting')reopen(r);else touch(r);}
  function snapshot(r,now=Date.now()){const teacher=r.teacher?{...r.teacher}:undefined;if(teacher)delete teacher.moveAt;return{...r,teacher,now,players:r.players.map(({token,moveAt,...p})=>({...p}))};}
  return{create,normalize,join,move,constrain,submit,draft,writing,openVote,vote,launch,tick,skip,creditsTime,creditsControl,memorySeconds,configure,disconnect,exclude,reopen,remove,snapshot,durations};
});
