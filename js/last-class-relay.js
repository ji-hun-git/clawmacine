/* Peer-shaped HTTPS transport: no WebRTC, UDP, ICE or third-party browser login. */
(() => {
  'use strict';
  class Events {
    constructor(){this.handlers=new Map();}
    on(name,fn){if(!this.handlers.has(name))this.handlers.set(name,[]);this.handlers.get(name).push(fn);return this;}
    emit(name,...args){for(const fn of this.handlers.get(name)||[])fn(...args);}
  }
  const uid=()=>crypto.randomUUID();
  class Connection extends Events {
    constructor(owner,id){super();this.owner=owner;this.id=id;this.open=true;}
    send(data){if(this.open)this.owner.queue(this.id,data);}
    close(){if(!this.open)return;this.owner.queue(this.id,{relay:'close'});this.finish();}
    finish(){if(!this.open)return;this.open=false;this.emit('close');}
  }
  class RelayPeer extends Events {
    constructor(hostId,options={}){
      super();this.url=options.relayUrl.replace(/\/$/,'');this.host=!!hostId;
      this.code=hostId?.replace('last-class-','');this.key=options.hostKey||uid();this.boot=uid();this.id=this.host?'host':uid();
      this.open=false;this.destroyed=false;this.disconnected=false;this.pending=[];this.links=new Map();this.closed=new Set();this.cursor=0;this.failures=0;this.lastSuccess=Date.now();
      queueMicrotask(()=>this.start());
    }
    async request(action,body){
      const controller=new AbortController();this.controller=controller;const timer=setTimeout(()=>controller.abort(),10000);
      try{
        const response=await fetch(this.url+'/v1/rooms/'+this.code+'/'+action,{method:'POST',mode:'cors',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:this.key,...body}),signal:controller.signal,cache:'no-store'});
        const data=await response.json().catch(()=>({error:'The classroom relay returned an invalid response'}));
        if(!response.ok)throw Object.assign(new Error(data.error||'The classroom relay is unavailable'),{status:response.status});
        return data;
      }finally{clearTimeout(timer);if(this.controller===controller)this.controller=null;}
    }
    async start(){
      if(this.destroyed)return;
      if(!this.host){this.open=true;this.emit('open',this.id);return;}
      try{
        const result=await this.request('host',{boot:this.boot});if(this.destroyed)return;
        this.cursor=result.cursor;this.open=true;this.lastSuccess=Date.now();this.emit('open',this.id);
        for(const id of result.sessions)this.link(id);
        this.poll();
      }catch(error){this.problem(error);if(!this.destroyed&&!this.fatal(error))this.timer=setTimeout(()=>this.start(),1500);}
    }
    link(id){
      if(this.closed.has(id))return null;
      if(!this.links.has(id)){const connection=new Connection(this,id);this.links.set(id,connection);connection.on('close',()=>{this.links.delete(id);this.closed.add(id);});this.emit('connection',connection);}
      return this.links.get(id);
    }
    connect(hostId){
      this.code=hostId.replace('last-class-','');
      // Each reconnect gets a fresh mailbox; the private game token restores the same student.
      this.id=uid();this.key=uid();this.cursor=0;this.pending=[];this.boot=null;
      const connection=new Connection(this,'host');connection.open=false;this.connection=connection;
      queueMicrotask(()=>this.join(connection));return connection;
    }
    async join(connection){
      if(this.destroyed||this.connection!==connection)return;
      try{
        const result=await this.request('join',{id:this.id});if(this.destroyed||this.connection!==connection)return;
        this.cursor=result.cursor;this.boot=result.boot;this.lastSuccess=Date.now();connection.open=true;connection.emit('open');this.poll();
      }catch(error){this.problem(error);if(!this.destroyed&&!this.fatal(error))this.timer=setTimeout(()=>this.join(connection),1500);}
    }
    queue(target,data){
      if(this.destroyed)return;
      if(target==='*'&&data.type==='state')this.pending=this.pending.filter(message=>message.target!=='*'||!['state','positions'].includes(message.data.type));
      // Motion and snapshots can replace only consecutive unsent packets, preserving command ordering.
      const last=this.pending.at(-1);
      if(last?.target===target&&last.data.type===data.type&&['move','positions','state'].includes(data.type))last.data=data;
      else this.pending.push({mid:uid(),target,data});
    }
    broadcast(data){this.queue('*',data);}
    async poll(){
      if(this.destroyed||this.polling||(!this.host&&!this.connection?.open))return;
      this.polling=true;const started=Date.now(),session=this.id,batch=[];let bytes=0;
      // Recovery welcomes contain a full class snapshot. Bound UTF-8 bytes as well as packet count.
      while(this.pending.length&&batch.length<30){const size=new TextEncoder().encode(JSON.stringify(this.pending[0])).length;if(batch.length&&bytes+size>1500000)break;bytes+=size;batch.push(this.pending.shift());}
      try{
        const result=await this.request('poll',{id:this.id,boot:this.boot,cursor:this.cursor,messages:batch});
        if(this.destroyed||session!==this.id)return;
        this.lastSuccess=Date.now();this.failures=0;
        if(this.disconnected){this.disconnected=false;this.emit('reconnected');}
        if(!this.host&&this.boot!==result.boot){this.boot=result.boot;this.connection.emit('open');}
        for(const event of result.events){
          if(this.host){const connection=this.link(event.sender);if(!connection)continue;if(event.data.relay==='close')connection.finish();else if(event.data.relay!=='join')connection.emit('data',event.data);}
          else if(event.data.relay==='close'){this.connection.finish();}
          else this.connection.emit('data',event.data);
        }
        this.cursor=result.cursor;
      }catch(error){
        // Retry exact IDs after an uncertain response; the server deduplicates committed messages.
        if(session!==this.id)return;
        this.pending.unshift(...batch);this.failures++;
        if(!this.destroyed){if(!this.disconnected){this.disconnected=true;this.emit('disconnected');}if(this.fatal(error)){this.problem(error);if(this.host)this.destroy();else this.connection?.finish();}else if(this.failures===4)this.emit('error',Object.assign(new Error('The HTTPS relay is unreachable. Check whether this network allows '+new URL(this.url).hostname),{type:'relay-network'}));}
      }finally{
        this.polling=false;
        if(!this.destroyed&&(this.host||this.connection?.open))this.timer=setTimeout(()=>this.poll(),Math.max(this.failures?Math.min(3000,500*this.failures):150,200-(Date.now()-started)));
      }
    }
    fatal(error){return [400,401,404,409,410,413,429].includes(error.status);}
    problem(error){if(this.destroyed)return;error.type=error.status===404?'peer-unavailable':error.status===409?'unavailable-id':'relay-network';this.emit('error',error);}
    reconnect(){if(!this.destroyed&&!this.polling){clearTimeout(this.timer);this.poll();}}
    destroy(){this.destroyed=true;this.open=false;clearTimeout(this.timer);this.controller?.abort();for(const connection of this.links.values())connection.finish();this.connection?.finish();}
  }
  window.LastClassRelay={Peer:RelayPeer};
})();
