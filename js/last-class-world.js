// Original rabbit sprites and animation, over a dedicated illustrated RPG map.
// Draw the entire world at its logical resolution, then present it at an INTEGER
// device-pixel scale. Camera positions are snapped too: no soft, fractional pixels.
window.LastClassWorld = function (canvas) {
  const W=720,H=440,ctx=canvas.getContext('2d');
  const scene=document.createElement('canvas');scene.width=W;scene.height=H;
  const c=scene.getContext('2d'), background=new Image(),terrain=document.createElement('canvas');terrain.width=W;terrain.height=H;
  background.onload=()=>{const g=terrain.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(background,0,0,W,H);g.globalCompositeOperation='destination-in';const mask=g.createLinearGradient(0,0,0,160);mask.addColorStop(0,'#0000');mask.addColorStop(.35,'#0000');mask.addColorStop(1,'#000');g.fillStyle=mask;g.fillRect(0,0,W,H);};
  background.src='assets/last-class/moonlit-classroom.png';
  let seed=90421;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const rect=(g,color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h);};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const display=new Map(),atlases=new Map();
  let room=null,me=null,pixelScale=2,ox=0,oy=0,dpr=1,previous=performance.now();
  const sprite=LastClassBunnies.sprite,lookOf=LastClassBunnies.look;
  const stars=Array.from({length:58},()=>({x:random()*W,y:random()*88,phase:random()*7}));
  const flies=Array.from({length:25},()=>({x:80+random()*500,y:214+random()*157,phase:random()*7}));
  const waves=Array.from({length:50},()=>({x:650+random()*70,y:180+random()*250,w:2+Math.floor(random()*7),phase:random()*7}));
  const leaves=Array.from({length:12},()=>({x:random()*W,y:160+random()*260,phase:random()*7}));
  function resize(){
    dpr=devicePixelRatio||1;canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
    pixelScale=innerWidth<760?Math.max(1,Math.floor(2*dpr)):Math.max(1,Math.floor(Math.min(canvas.width/640,canvas.height/400)));
  }
  resize();addEventListener('resize',resize);
  function glow(x,y,r,color){const light=c.createRadialGradient(x,y,1,x,y,r);light.addColorStop(0,color);light.addColorStop(1,'#e8d69e00');c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);}
  function paperRabbit(x,y,look=0){
    rect(c,'#354c5366',x-4,y+1,9,2);rect(c,'#b0c5c2',x-4,y-3,8,5);rect(c,'#e8e3cb',x-3,y-5,6,6);
    rect(c,'#f6edd5',x-3,y-11,2,7);rect(c,'#d0d9cd',x+1,y-9,2,5);rect(c,['#b78383','#bba674','#80aaa4','#8c9fbb'][look%4],x,y-1,1,2);rect(c,'#344a58',x+2,y-4,1,1);
  }
  function board(t){
    // Weathered frame, feet, chalk dust and little metal corner brackets.
    rect(c,'#071a2380',279,254,152,10);rect(c,'#3a362e',283,239,6,27);rect(c,'#3a362e',416,239,6,27);
    rect(c,'#897455',277,198,151,55);rect(c,'#c1ac7c',278,198,149,2);rect(c,'#554f3d',278,201,149,51);
    rect(c,'#203c37',282,203,141,46);rect(c,'#2a433a',283,204,139,1);rect(c,'#122c2a',282,247,141,2);
    for(let i=0;i<12;i++){rect(c,'#5c593f',280+i*12,200,6,1);rect(c,'#a38c60',280+i*12,251,8,1);}
    for(const x of [278,424]){rect(c,'#8b9485',x,199,3,3);rect(c,'#d0c19a',x,199,1,1);rect(c,'#8b9485',x,249,3,3);}
    rect(c,'#b29b6b',275,252,156,3);rect(c,'#756a51',275,255,156,2);rect(c,'#dfdfc4',395,250,9,2);rect(c,'#c49d8c',407,250,4,2);rect(c,'#586b5d',287,249,10,3);
    c.font='5px "Gowun Dodum",sans-serif';c.textAlign='left';c.fillStyle='#dbe1c4';c.fillText('From this class',289,213);c.fillText('I describe Games as',289,233);
    const written=(room?.players||[]).filter(p=>p.draftFrom||p.from),p=written[Math.floor(t/7)%written.length];
    c.fillStyle='#afc3a9';c.fillText(p?(p.name+': '+(p.draftFrom||p.from)).slice(0,40):'A little of what we take with us…',289,222);
    c.fillText(p?(p.draftGames||p.games||'…').slice(0,40):'Walk closer, and leave your words',289,242);
    rect(c,'#1c2e2d',264,198,2,45);rect(c,'#81785b',262,196,6,3);rect(c,'#e9d398',263,192,4,5);
    glow(265,196,34,'#efce8c28');
    if(room&&['gathering','voting'].includes(room.phase)){
      const near=room.players.find(p=>p.id===me);if(near&&near.x>=275&&near.x<=432&&near.y>=268&&near.y<=318){
        c.font='6px "Gowun Dodum",sans-serif';c.textAlign='center';rect(c,'#122a32e8',324,184,56,10);c.fillStyle='#e6dab2';c.fillText('[ E ] Chalkboard',352,191);c.textAlign='left';
      }
    }
    glow(352,279,15,'#ead3a321');paperRabbit(352,279);
  }
  function avatar(p,x,y,t,walking){
    const look=lookOf(p),pose=reduced?0:walking?1+Math.floor(t*7)%2:((t+look*.47)%7>6.7?3:(t+look*.47)%9>8.5?2:0);
    rect(c,'#0c252d55',x-7,y,14,3);rect(c,'#0c252d33',x-9,y+1,18,1);
    if(p.id===me){rect(c,'#c0c79b99',x-8,y+3,16,1);rect(c,'#c0c79b99',x-9,y+1,1,2);rect(c,'#c0c79b99',x+8,y+1,1,2);}
    const breath=!walking&&!reduced&&Math.sin(t*1.5+look)>.85?1:0;c.drawImage(sprite(look,p.facing,pose),x-11,y-31-breath);
    const name=p.name.length>12?p.name.slice(0,11)+'…':p.name;
    c.font='6px "Gowun Dodum",sans-serif';c.textAlign='center';const width=Math.ceil(c.measureText(name).width)+6;
    rect(c,p.id===me?'#152e39ec':'#0b2028aa',x-Math.floor(width/2),y-42,width,9);
    c.fillStyle=p.id===me?'#f0ddb0':'#d1dfd4';c.fillText(name,x,y-35);c.textAlign='left';
    if(p.voted){paperRabbit(x+10,y-6);}
    else if(p.writing){const chalk=Math.floor(t*5)%2;rect(c,'#d5dcc4',x+9,y-10-chalk,1,5);rect(c,'#b9c6b4',x+6,y-9,3,2);rect(c,'#d6d7b5',x+8,y-28,1,2);rect(c,'#d6d7b5',x+10,y-30,1,2);rect(c,'#d6d7b5',x+12,y-28,1,2);}
  }
  function rocket(x,y,t,power,flight){
    if(power){
      glow(x,y+43,50,'#ffc77e40');
      for(let i=0;i<18;i++){const age=(t*.6+i/18)%1,s=5+age*18,xx=x+Math.sin(i*13)*age*42,yy=y+37+age*75;c.globalAlpha=(1-age)*.45;rect(c,i%2?'#c5c2ad':'#8eabb0',xx-s/2,yy,s,s*.6);}
      c.globalAlpha=1;const flame=24+Math.floor(Math.sin(t*30)*6);
      rect(c,'#b6715c',x-8,y+27,17,flame);rect(c,'#e7a771',x-6,y+28,13,flame+8);rect(c,'#f3d69a',x-4,y+28,9,flame+5);rect(c,'#fff1cb',x-2,y+28,5,flame-3);
    }
    rect(c,'#29404c',x-11,y-26,22,57);rect(c,'#8caaa8',x-9,y-31,18,57);rect(c,'#d5dac6',x-7,y-35,13,62);rect(c,'#f2ecd1',x-4,y-39,7,8);rect(c,'#f2ecd1',x-1,y-42,2,4);
    rect(c,'#688b91',x+6,y-29,3,53);rect(c,'#b6c4b5',x-7,y-30,2,50);rect(c,'#b78373',x-15,y+17,5,16);rect(c,'#8d6462',x+10,y+17,5,16);rect(c,'#d6a18a',x-13,y+15,3,5);
    rect(c,'#637a7d',x-7,y+5,14,3);rect(c,'#dfce9b',x-6,y+6,12,1);rect(c,'#486876',x-6,y-22,12,15);rect(c,'#273f57',x-4,y-20,8,11);rect(c,'#9bbebf',x-3,y-19,6,6);rect(c,'#e2e6c9',x-2,y-19,3,2);
    for(const yy of [-28,1,13]){rect(c,'#f1e4c3',x-6,y+yy,1,1);rect(c,'#6b8585',x+5,y+yy,1,1);}rect(c,'#3b545a',x-5,y+27,10,4);
    if(power&&flight<2)glow(x,y+30,70,'#e9c48b33');
  }
  function paint(now){
    const dt=Math.min(.05,(now-previous)/1000);previous=now;const t=reduced?0:now/1000;
    const time=Date.now()+(room?.offset||0),flight=room?.departedAt?Math.max(0,(time-room.departedAt)/1000):0;
    const flightSpan=(room?.launch?.flightMs||27000)/1000,flightProgress=flight/flightSpan;
    const inFlight=room?.phase==='flight',cinematic=['countdown','flight','credits'].includes(room?.phase),rise=inFlight?Math.min(520,Math.pow(Math.max(0,flightProgress*27-1),1.6)*5):0;
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.imageSmoothingEnabled=false;c.fillStyle='#0b152a';c.fillRect(0,0,W,H);
    if(rise<450){
      c.save();c.translate(0,Math.floor(rise*.8));c.globalAlpha=Math.max(0,1-rise/440);
      if(background.complete&&background.naturalWidth)c.drawImage(inFlight?terrain:background,0,0,W,H);
      else{rect(c,'#142d3b',0,0,W,H);rect(c,'#354f47',80,205,500,170);}
      for(let cloud=0;cloud<3;cloud++){c.globalAlpha=.07;const xx=((cloud*257+t*.6)%(W+120))-60;for(let j=0;j<7;j++)rect(c,'#a1b1bb',xx+j*11,36+cloud*23+Math.sin(j)*3,18,3);}c.globalAlpha=1;
      for(const s of stars){c.globalAlpha=Math.max(0,Math.sin(t*.5+s.phase))*.5;rect(c,'#e1e7d0',s.x,s.y,1,1);}c.globalAlpha=1;
      // Sweep in front of the distant sky, while the stone tower stays in place.
      const sweep=Math.sin(t*.13);c.save();c.globalAlpha=.07+.03*Math.abs(sweep);c.fillStyle='#f8dc9b';c.beginPath();c.moveTo(578,78);c.lineTo(578+sweep*350,55);c.lineTo(578+sweep*350,105);c.closePath();c.fill();c.restore();
      glow(578,78,28,'#efc88d23');glow(57,208,42,'#f1bc662b');
      for(const w of waves){c.globalAlpha=(Math.sin(t*.7+w.phase)+1)*.13;rect(c,'#afc9cc',w.x+Math.sin(t*.3+w.phase)*2,w.y,w.w,1);}c.globalAlpha=1;
      board(t);
      const memories=(room?.players||[]).filter(p=>p.from&&p.games);
      for(let i=0;i<memories.length;i++){const phase=Math.max(0,(time-(room?.launch?.startedAt||time))/1000),collect=cinematic?Math.min(1,phase/5):0;const px=289+(i%11)*12,py=288+Math.floor(i/11)*9;const age=Math.max(0,(time-(memories[i].submittedAt||0))/1000),pop=reduced?0:age<1.2?Math.sin(age*Math.PI/1.2)*9:0;const mx=Math.round(px+(352-px)*collect),my=Math.round(py+(275-py)*collect-pop);if(age<1.2)glow(mx,my,16,'#ebd6a333');paperRabbit(mx,my,memories[i].look);}

      for(const f of flies){c.globalAlpha=Math.max(0,Math.sin(t*.6+f.phase))*.65;const x=f.x+Math.sin(t*.25+f.phase)*6,y=f.y+Math.cos(t*.45+f.phase)*4;rect(c,'#d2dba4',x,y,1,1);}c.globalAlpha=1;
      for(const l of leaves){const x=(l.x+t*3)%W,y=l.y+Math.sin(t*.3+l.phase)*4;c.globalAlpha=.5;rect(c,'#8a9d76',x,y,2,1);}c.globalAlpha=1;
      const players=[...(room?.players||[]),...(room?.teacher?[room.teacher]:[])],visible=players.filter(p=>p.online).sort((a,b)=>a.y-b.y);
      for(const p of visible){
        let d=display.get(p.id);if(!d){d={x:p.x,y:p.y,oldX:p.x,oldY:p.y,arrived:now};display.set(p.id,d);}
        const target=cinematic?{x:290+(players.indexOf(p)%8)*18,y:315+Math.floor(players.indexOf(p)/8)*12}:p;
        const blend=1-Math.exp(-14*dt);d.x+=(target.x-d.x)*blend;d.y+=(target.y-d.y)*blend;
        c.save();c.globalAlpha=reduced?1:Math.min(1,(now-d.arrived)/900);avatar(p,Math.round(d.x),Math.round(d.y),t,Math.hypot(d.x-d.oldX,d.y-d.oldY)>.03);c.restore();d.oldX=d.x;d.oldY=d.y;
      }
      // A drifting veil rather than a flat black night filter.
      const shade=c.createRadialGradient(350,260,120,350,260,470);shade.addColorStop(0,'#07142600');shade.addColorStop(1,'#06112650');c.fillStyle=shade;c.fillRect(0,0,W,H);c.restore();
    }
    if(inFlight){
      for(let i=0;i<90;i++){const x=(i*137)%W,y=((i*79)+flight*(12+i%11))%H;c.globalAlpha=.2+(i%5)*.12;rect(c,'#c6d5d0',x,y,1,flight>6?3:1);}c.globalAlpha=1;
    }
    if(cinematic&&room?.phase!=='credits'){
      const y=inFlight?Math.max(125,280-flightProgress*185):280;rocket(352,y,t,inFlight||time>room.departedAt-((room?.launch?.flightMs||27000)*5/27),flight);
      const count=room.players.filter(p=>p.from&&p.games).length;
      for(let i=0;i<count;i++){const angle=t*.5+i*2.399,r=inFlight?25+Math.sin(i)*8:45+Math.sin(t+i)*4;paperRabbit(Math.round(352+Math.cos(angle)*r),Math.round(y+Math.sin(angle)*r*.5-i*.5));}
    }
    const local=room?.players.find(p=>p.id===me),mobile=innerWidth<760;
    const viewW=canvas.width,viewH=canvas.height;
    if(mobile&&local&&!cinematic){ox=Math.round(viewW*.5-local.x*pixelScale);oy=Math.round(viewH*.45-local.y*pixelScale);}
    else{ox=Math.round((viewW-W*pixelScale)/2);oy=Math.round((viewH-H*pixelScale)/2-(room&&!cinematic&&!document.body.classList.contains('projector')?46*dpr:0));if(!cinematic)oy=Math.max(-24*pixelScale,oy);}
    ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.fillStyle='#080f1c';ctx.fillRect(0,0,viewW,viewH);ctx.drawImage(scene,ox,oy,W*pixelScale,H*pixelScale);
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
  return {
    update(state,id){room=state;me=id;},
    point(event){return{x:(event.clientX*dpr-ox)/pixelScale,y:(event.clientY*dpr-oy)/pixelScale};},
    portrait:LastClassBunnies.portrait,
    // Read-only geometry for checking pixel rendering and pointer mapping.
    viewport(){return{pixelScale,ox,oy,dpr,width:W,height:H};}
  };
};
