// HTTPS mailbox relay. The teacher remains authoritative; the relay never executes game commands.
const ORIGINS=new Set(['https://ji-hun-git.github.io','http://127.0.0.1:8765','http://localhost:8765']);
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(n=>n.toString(16).padStart(2,'0')).join('');
const valid=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{20,100}$/.test(value);
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
async function route(request,env,ctx){
  const url=new URL(request.url);
  if(request.method==='GET'&&url.pathname==='/')return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Last Class Relay</title><body style="background:#101728;color:#edf1ef;font:18px system-ui;max-width:650px;margin:12vh auto;padding:24px"><h1>Last Class Classroom Relay</h1><p>This service connects classrooms over HTTPS, including students on different networks</p><p><a style="color:#b8cfef" href="https://ji-hun-git.github.io/clawmacine/last-class.html">Open Last Class</a></p><p>Classroom messages are temporary and expire after 60 seconds. Inactive rooms are removed after 24 hours. Keep the teacher’s game tab open</p></body></html>',{headers:{'Content-Type':'text/html;charset=utf-8'}});
  if(url.pathname==='/health')return json({ok:!!env.DB,transport:'https-poll',version:1});
  const match=url.pathname.match(/^\/v1\/rooms\/([A-Z2-9]{8})\/(host|join|poll)$/);
  if(request.method!=='POST'||!match)return json({error:'Not found'},404);
  if(!env.DB)fail(503,'Relay database is not available');
  if(Number(request.headers.get('Content-Length'))>2500000)fail(413,'Request is too large');
  const raw=await request.text();if(raw.length>2500000)fail(413,'Request is too large');
  let b;try{b=JSON.parse(raw);}catch{fail(400,'Invalid JSON');}
  const [,code,action]=match,db=env.DB,now=Date.now();
  if(!b||!valid(b.key))fail(401,'Invalid session key');
  const hash=await digest(b.key);
  if(action==='host'){
    if(!valid(b.boot))fail(400,'Invalid host session');
    await db.prepare('INSERT OR IGNORE INTO rooms(code,secret,boot,seen,cleaned) VALUES(?,?,?,?,?)').bind(code,hash,b.boot,now,now).run();
    const r=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first();
    if(r.secret!==hash)fail(409,'This classroom is already open in another teacher tab');
    await db.prepare('UPDATE rooms SET boot=?,seen=? WHERE code=?').bind(b.boot,now,code).run();
    const sessions=await db.prepare('SELECT id FROM sessions WHERE room=? AND seen>? AND closed=0').bind(code,now-30000).all();
    const cursor=await db.prepare('SELECT COALESCE(MAX(seq),0) AS cursor FROM events WHERE room=? AND target=?').bind(code,'host').first();
    return json({cursor:cursor.cursor,boot:b.boot,sessions:sessions.results.map(s=>s.id)});
  }
  const r=await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first();
  if(!r)fail(404,'The teacher’s room is not available. Check the code and keep their tab open');
  if(action==='join'){
    if(now-r.seen>30000)fail(503,'Waiting for the teacher to reconnect');
    if(!valid(b.id))fail(400,'Invalid session');
    const old=await db.prepare('SELECT secret,closed,cursor FROM sessions WHERE room=? AND id=?').bind(code,b.id).first();
    if(old&&(old.secret!==hash||old.closed))fail(401,'Session is closed');
    const cursor=await db.prepare('SELECT COALESCE(MAX(seq),0) AS cursor FROM events WHERE room=?').bind(code).first();
    if(!old){
      const count=await db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE room=? AND seen>? AND closed=0').bind(code,now-30000).first();
      if(count.n>=230)fail(429,'This relay room is full');
      await db.batch([
        db.prepare('INSERT INTO sessions(room,id,secret,seen,cursor) VALUES(?,?,?,?,?)').bind(code,b.id,hash,now,cursor.cursor),
        db.prepare('INSERT INTO events(room,sender,target,mid,payload,created) VALUES(?,?,?,?,?,?)').bind(code,b.id,'host','join-'+b.id,JSON.stringify({relay:'join'}),now)
      ]);
    }
    return json({boot:r.boot,cursor:old?.cursor??cursor.cursor});
  }
  const host=b.id==='host';
  if(host){if(r.secret!==hash)fail(401,'Invalid teacher key');if(r.boot!==b.boot)fail(409,'The teacher room was resumed in another tab');}
  else{
    const s=await db.prepare('SELECT secret,closed FROM sessions WHERE room=? AND id=?').bind(code,b.id||'').first();
    if(!s||s.secret!==hash)fail(401,'Invalid student session');
    if(s.closed)fail(410,'Session is closed');
    if(now-r.seen>30000)fail(503,'Waiting for the teacher to reconnect');
  }
  if(!Array.isArray(b.messages)||b.messages.length>30)fail(400,'Too many messages');
  const statements=[];
  for(const message of b.messages){
    if(!message||!valid(message.mid)||!message.data||typeof message.data!=='object')fail(400,'Invalid message');
    const payload=JSON.stringify(message.data),target=host?message.target:'host';
    if(payload.length>(host?1000000:3000))fail(413,'Message is too large');
    if(host&&target!=='*'&&!valid(target))fail(400,'Invalid destination');
    statements.push(db.prepare('INSERT OR IGNORE INTO events(room,sender,target,mid,payload,created) VALUES(?,?,?,?,?,?)').bind(code,b.id,target,message.mid,payload,now));
  }
  statements.push(host?db.prepare('UPDATE rooms SET seen=? WHERE code=?').bind(now,code):db.prepare('UPDATE sessions SET seen=? WHERE room=? AND id=?').bind(now,code,b.id));
  await db.batch(statements);
  const cursor=Number.isSafeInteger(b.cursor)&&b.cursor>=0?b.cursor:0;
  const rows=host?await db.prepare('SELECT seq,sender,payload FROM events WHERE room=? AND target=? AND seq>? AND created>? ORDER BY seq LIMIT 600').bind(code,'host',cursor,now-60000).all():await db.prepare("SELECT seq,sender,payload FROM events WHERE room=? AND sender='host' AND (target=? OR target='*') AND seq>? AND created>? ORDER BY seq LIMIT 600").bind(code,b.id,cursor,now-60000).all();
  if(now-r.cleaned>60000)ctx.waitUntil(db.batch([
    db.prepare('DELETE FROM events WHERE room=? AND created<?').bind(code,now-60000),
    db.prepare('DELETE FROM sessions WHERE room=? AND seen<?').bind(code,now-120000),
    db.prepare('UPDATE rooms SET cleaned=? WHERE code=?').bind(now,code),
    db.prepare('DELETE FROM rooms WHERE seen<?').bind(now-86400000)
  ]));
  return json({boot:r.boot,events:rows.results.map(e=>({seq:e.seq,sender:e.sender,data:JSON.parse(e.payload)})),cursor:rows.results.at(-1)?.seq??cursor});
}
export default{async fetch(request,env,ctx){
  const origin=request.headers.get('Origin');if(origin&&!ORIGINS.has(origin))return json({error:'Origin is not allowed'},403);
  const headers={'Access-Control-Allow-Origin':origin||'https://ji-hun-git.github.io','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin','Cache-Control':'no-store'};
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  let response;try{response=await route(request,env,ctx);}catch(e){response=json({error:e.status?e.message:'The classroom relay is temporarily unavailable'},e.status||503);}
  const result=new Response(response.body,response);for(const [key,value]of Object.entries(headers))result.headers.set(key,value);return result;
}};
