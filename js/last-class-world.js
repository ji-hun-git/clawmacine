// Original pixel artwork: a small RPG clearing, a lighthouse, and the paper memories we carry.
window.LastClassWorld = function (canvas) {
  const ctx = canvas.getContext('2d'), W = 720, H = 440;
  const layer = document.createElement('canvas'); layer.width = W; layer.height = H;
  const g = layer.getContext('2d');
  let seed = 90421;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
  function pine(c, x, y, size = 1) {
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(size, size);
    rect(c, '#111b24', -3, -3, 6, 16); rect(c, '#2c2b27', -2, 0, 3, 11);
    const colors = ['#102c32', '#15393b', '#1b4240', '#244c47'];
    for (let j = 0; j < 5; j++) {
      const width = 12 + j * 6, yy = -48 + j * 9;
      rect(c, '#0b232c', -width / 2 - 2, yy + 2, width + 4, 7);
      rect(c, colors[(j + 1) % 4], -width / 2, yy, width, 5);
      rect(c, '#2f554b', -width / 2, yy, Math.max(3, width / 3), 2);
      rect(c, '#102e34', width / 4, yy + 3, width / 4, 4);
    }
    rect(c, '#34574e', -2, -54, 4, 9); c.restore();
  }
  function stone(c, x, y, w = 12) {
    rect(c, '#202e36', x, y + 2, w, 5); rect(c, '#46545a', x + 1, y, w - 2, 5);
    rect(c, '#63716f', x + 2, y, w - 4, 1);
  }
  function rabbit(c, x, y, glow = false) {
    if (glow) { const a = c.createRadialGradient(x, y, 1, x, y, 18); a.addColorStop(0, '#f3d5a155'); a.addColorStop(1, '#f3d5a100'); c.fillStyle = a; c.fillRect(x-18,y-18,36,36); }
    rect(c, '#d6d9c9', x - 4, y - 2, 9, 5); rect(c, '#f0edd8', x - 2, y - 5, 5, 5);
    rect(c, '#f6efd9', x - 3, y - 12, 2, 8); rect(c, '#dfe1cd', x + 1, y - 10, 2, 6);
    rect(c, '#8dabb3', x, y - 2, 1, 4); rect(c, '#304752', x + 2, y - 4, 1, 1);
  }
  // Sky and the water have a horizon; the playable island below is a top-down RPG tile map.
  g.fillStyle = '#111d34'; g.fillRect(0,0,W,H);
  for (let i=0;i<250;i++) { const x=random()*W,y=random()*180;rect(g, ['#667888','#354c66','#9ba6a3'][i%3], x,y,1,1); }
  // Layered hills beyond the lake.
  for (let x=0;x<W;x+=4) {
    const y=113+Math.sin(x*.017)*14+Math.sin(x*.043)*9;
    rect(g,'#182c41',x,y,4,H-y);
    rect(g,'#223c49',x,y+25+Math.sin(x*.025)*8,4,H);
  }
  rect(g,'#203d4d',0,157,W,H);
  for(let i=0;i<1800;i++){const x=random()*W,y=157+random()*283;rect(g,['#274856','#2a4c58','#1c394b'][i%3],x,y,3+Math.floor(random()*12),1);}
  // The island's stepped shoreline.
  for(let y=169;y<440;y+=4){const edge=565+Math.sin(y*.029)*26+Math.cos(y*.073)*8;
    rect(g,'#172a32',29,y,edge-29,4);rect(g,'#35483e',37,y,edge-47,4);rect(g,'#405143',43,y,edge-58,4);
    rect(g,'#6a7460',edge-13,y,7,2);rect(g,'#a3a386',edge-5,y+2,3,1);
  }
  // Grass tiles, speckled by hand-sized pixel clusters.
  for(let i=0;i<11000;i++){const x=46+random()*497,y=179+random()*261;rect(g,['#3b4c3f','#455440','#4c5b46','#2e433b','#536047'][i%5],x,y,1+Math.floor(random()*3),1);}
  // A square enclosure, rather than an enormous level: everyone is visible together.
  rect(g,'#243c37',94,203,451,180);rect(g,'#536148',99,208,441,170);
  for(let i=0;i<6500;i++){const x=101+random()*436,y=211+random()*164;rect(g,['#455b43','#506447','#5b6c4c','#3e5540'][i%4],x,y,2,1);}
  // Path from the clearing to the lighthouse.
  for(let y=175;y<255;y+=9){const x=445+(255-y)*.85;stone(g,x,y,20);stone(g,x+21,y+3,15);}
  for(let x=93;x<545;x+=13){stone(g,x,201,12);stone(g,x,379,12);}
  for(let y=212;y<379;y+=10){stone(g,92,y,8);if(y<225||y>257)stone(g,540,y,8);}
  // Low timber fence above the clearing.
  rect(g,'#1f332f',109,193,322,4);rect(g,'#7c7153',109,191,322,2);
  for(let x=110;x<434;x+=22){rect(g,'#333d32',x,185,4,15);rect(g,'#9b8862',x,185,3,2);}
  // Weathered bench, a single lamp, and the memory on a little plinth.
  rect(g,'#29372f',180,234,44,9);rect(g,'#897452',179,225,46,5);rect(g,'#5e523e',180,232,44,4);
  rect(g,'#28352f',182,236,3,8);rect(g,'#28352f',219,236,3,8);
  // A freestanding classroom chalkboard, brought outside for the last memory.
  rect(g,'#26332f',285,201,5,62);rect(g,'#26332f',415,201,5,62);
  rect(g,'#947951',277,198,151,55);rect(g,'#c0a276',279,198,147,2);
  rect(g,'#243b35',281,202,143,47);rect(g,'#33483e',282,203,140,1);
  rect(g,'#b3a17a',275,251,156,4);rect(g,'#d9d9bf',400,249,9,2);
  rect(g,'#172a30',245,210,3,31);rect(g,'#a99e71',242,209,9,3);rect(g,'#dcc78d',244,204,5,5);
  rect(g,'#30433a',339,280,26,8);rect(g,'#9b9b79',341,277,22,6);rect(g,'#c3b48b',342,277,20,2);
  // Lighthouse. The small windows glow, not the entire building.
  for(let y=116;y<188;y++){const width=19+Math.floor((y-116)/14)*2;rect(g,'#bac0b0',535-width/2,y,width,1);rect(g,'#8e9e99',535+width/4,y,width/4,1);}
  rect(g,'#4b626a',522,180,26,12);rect(g,'#1b3140',529,174,9,18);
  rect(g,'#d6d6b7',520,111,30,5);rect(g,'#333d4c',521,95,28,17);
  rect(g,'#ffe3a1',525,98,20,10);rect(g,'#53606a',532,96,3,17);rect(g,'#53606a',541,96,2,17);
  rect(g,'#a26c61',520,91,30,5);rect(g,'#b6826d',524,87,22,4);rect(g,'#c7aa89',531,83,8,4);
  rect(g,'#253e4c',532,136,5,9);rect(g,'#ddc496',533,137,3,6);
  // Trees at different heights; we keep the middle of the box empty for the class.
  for(let row=0;row<3;row++)for(let i=0;i<13;i++)pine(g,52+i*35+(row%2)*12,174+row*13,.8+random()*.24);
  for(let i=0;i<9;i++)pine(g,43+(i%2)*23,220+i*26,1+random()*.15);
  for(let i=0;i<18;i++)pine(g,58+i*30,435+(i%3)*12,1+random()*.22);
  for(let i=0;i<4;i++)pine(g,579+i*10,205+i*17,.8);
  // Fallen leaves and small moonflowers.
  for(let i=0;i<60;i++){const x=120+random()*400,y=220+random()*145;if(i%4===0){rect(g,'#abc3a1',x,y,2,2);rect(g,'#758b67',x,y+2,1,3);}else rect(g,'#778361',x,y,2,1);}
  // Ambient night grade.
  g.fillStyle='#10284630';g.fillRect(0,0,W,H);

  const stars = Array.from({length:140},(_,i)=>({x:random()*W,y:random()*H,r:i%8===0?2:1,s:.4+random(),phase:random()*6.3}));
  const fireflies = Array.from({length:28},()=>({x:100+random()*440,y:195+random()*190,phase:random()*6.3}));
  const display = new Map(); let me = null, room = null, scale=1, ox=0, oy=0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors=['#b08575','#849ba8','#a7a482','#9c8baf','#78a79a','#b9a378','#8590b4','#ae8498'];
  function resize(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);scale=Math.max(innerWidth/W,innerHeight/H);ox=(innerWidth-W*scale)/2;oy=(innerHeight-H*scale)/2;}
  resize();addEventListener('resize',resize);
  function avatar(c,p,x,y,t,walk){
    const color=colors[Array.from(p.id).reduce((n,s)=>n+s.charCodeAt(0),0)%colors.length];
    const step=walk&&!reduced?Math.floor(t*8)%2:0;
    rect(c,'#10232c70',x-6,y+1,13,3);
    rect(c,'#1b2d3b',x-3,y-3,3,5+step);rect(c,'#253a47',x+1,y-3,3,6-step);
    rect(c,color,x-4,y-11,9,9);rect(c,'#d3b696',x-6,y-10,2,5);rect(c,'#d3b696',x+5,y-10,2,5);
    rect(c,'#dbbc99',x-3,y-19,7,8);rect(c,'#d0b08f',x-2,y-12,6,2);
    rect(c,'#2d2a30',x-4,y-21,9,5);rect(c,'#393039',x-4,y-18,2,5);
    if(p.facing==='up'){rect(c,'#2d2a30',x-3,y-18,7,5);}else{rect(c,'#263642',x+(p.facing==='left'?-3:2),y-16,1,1);}
    if(p.voted)rabbit(c,x+9,y-15,false);
    const shortName=p.name.length>13?p.name.slice(0,12)+'…':p.name;
    const name=shortName+(p.id===me?' · you':'');c.font='6px "DM Sans", sans-serif';c.textAlign='center';
    const width=c.measureText(name).width+8;rect(c,p.id===me?'#101d31e8':'#0a1525b8',x-width/2,y-33,width,10);
    c.fillStyle=p.id===me?'#f2d9aa':'#d3e1e7';c.fillText(name,x,y-26);c.textAlign='left';
  }
  function rocket(c,x,y,t,power){
    if(power){const h=24+Math.sin(t*31)*8;rect(c,'#efb878',x-8,y+31,17,h);rect(c,'#f9dab0',x-5,y+30,11,h+7);rect(c,'#fff3d7',x-2,y+30,5,h-2);
      for(let i=0;i<9;i++)rect(c,i%2?'#e9b97a':'#e5d8b0',x+Math.sin(t*9+i)*15,y+42+((t*35+i*9)%90),2,3);}
    rect(c,'#8d9aab',x-9,y-27,19,53);rect(c,'#d3d8d2',x-7,y-32,14,60);
    rect(c,'#efeee0',x-5,y-36,10,5);rect(c,'#f3eedc',x-2,y-40,4,5);
    rect(c,'#667b8b',x-8,y+12,3,17);rect(c,'#667b8b',x+6,y+12,3,17);
    rect(c,'#a17872',x-14,y+16,5,16);rect(c,'#a17872',x+10,y+16,5,16);
    rect(c,'#394d69',x-5,y-17,11,12);rect(c,'#aac9d4',x-3,y-15,7,7);rect(c,'#e5ecdf',x-2,y-15,3,2);
    rect(c,'#a27f73',x-7,y+4,14,3);rect(c,'#263c51',x-5,y+28,11,4);
  }
  function paint(now){
    const t=now/1000, dpr=Math.min(devicePixelRatio||1,2);
    // On a phone the camera follows the student's character, so the tall crop never hides them.
    const local=room?.players.find(p=>p.id===me), mobile=innerWidth<760;
    if(mobile&&room&&['gathering','voting'].includes(room.phase)){
      const camera=local||{x:350,y:275};
      ox=innerWidth*.44-camera.x*scale;oy=innerHeight*.36-camera.y*scale;
    }else{ox=(innerWidth-W*scale)/2;oy=(innerHeight-H*scale)/2;}
    ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*ox,dpr*oy);ctx.imageSmoothingEnabled=false;
    const hostNow=Date.now()+(room?.offset||0), flight=room?.departedAt?Math.max(0,(hostNow-room.departedAt)/1000):0;
    const inFlight=room?.phase==='flight', cinematic=['countdown','flight','credits'].includes(room?.phase);
    const rise=inFlight?Math.min(500,Math.pow(Math.max(0,flight-1),1.6)*10):0;
    ctx.fillStyle='#0b1429';ctx.fillRect(-W,-H,W*3,H*3);
    if(rise<380){ctx.save();ctx.translate(0,rise*.8);ctx.globalAlpha=Math.max(0,1-rise/400);ctx.drawImage(layer,0,0);ctx.restore();}
    // The moon is always the destination, never a landing scene.
    ctx.save();ctx.globalAlpha=.9;
    for(let row=-17;row<=17;row++){const span=Math.floor(Math.sqrt(17*17-row*row));rect(ctx,'#ced9d2',454-span,55+row+rise*.08,span*2+1,1);rect(ctx,'#91a9b0',454+Math.floor(span*.65),55+row+rise*.08,Math.max(1,Math.floor(span*.35)),1);}
    rect(ctx,'#a8bebb',447,44+rise*.08,6,5);rect(ctx,'#b5c5c2',457,56+rise*.08,5,7);ctx.restore();
    for(const s of stars){const yy=inFlight?(s.y+flight*(8+s.s*22))%H:s.y*.38;ctx.globalAlpha=.25+(Math.sin(t*s.s+s.phase)+1)*.22;rect(ctx,'#c9d7d9',s.x,yy,s.r,inFlight&&flight>6?3:s.r);}ctx.globalAlpha=1;
    if(!inFlight&&room?.phase!=='credits'){
      ctx.font='5px "DM Sans",sans-serif';ctx.fillStyle='#d7ddc9';ctx.fillText('FROM THIS CLASS…',288,213);
      const writing=(room?.players||[]).filter(p=>p.draftFrom||p.from);
      ctx.fillStyle='#aebfa7';ctx.fillText('I DESCRIBE GAMES AS…',288,232);
      if(writing.length){const p=writing[Math.floor(t/5)%writing.length];ctx.fillStyle='#e0dfc5';ctx.fillText((p.name+': '+(p.draftFrom||p.from)).slice(0,40),288,222);ctx.fillText((p.draftGames||p.games||'…').slice(0,40),288,241);}
      else{ctx.fillStyle='#8ca795';ctx.fillText('Your words belong here',288,222);ctx.fillText('Press E to write a memory',288,241);}
      // A slow lighthouse beam and lamp glow.
      ctx.globalAlpha=cinematic?.06:.16;ctx.fillStyle='#f5dca0';ctx.beginPath();ctx.moveTo(535,104);ctx.lineTo(720,70+Math.sin(t*.16)*60);ctx.lineTo(720,112+Math.sin(t*.16)*60);ctx.fill();ctx.globalAlpha=1;
      const glow=ctx.createRadialGradient(247,209,1,247,209,55);glow.addColorStop(0,'#ead19d1f');glow.addColorStop(1,'#ead19d00');ctx.fillStyle=glow;ctx.fillRect(192,154,110,110);
      for(const f of fireflies){ctx.globalAlpha=Math.max(0,Math.sin(t*.7+f.phase))*.7;rect(ctx,'#d2d89d',f.x+Math.sin(t*.3+f.phase)*5,f.y+Math.cos(t*.5+f.phase)*4,1,1);}ctx.globalAlpha=1;
      rabbit(ctx,352,275+Math.sin(t*1.3)*.5,true);
      for(const p of [...(room?.players||[])].filter(p=>p.online).sort((a,b)=>a.y-b.y)){
        let d=display.get(p.id);if(!d){d={x:p.x,y:p.y,oldX:p.x,oldY:p.y};display.set(p.id,d);}
        const target=cinematic?{x:310+(room.players.indexOf(p)%8)*10,y:316+Math.floor(room.players.indexOf(p)/8)*12}:p;
        d.x+=(target.x-d.x)*.16;d.y+=(target.y-d.y)*.16;
        const walk=Math.hypot(d.x-d.oldX,d.y-d.oldY)>.03;avatar(ctx,p,Math.round(d.x),Math.round(d.y),t,walk);d.oldX=d.x;d.oldY=d.y;
      }
    }
    if(cinematic&&room?.phase!=='credits'){
      const rocketY=inFlight?Math.max(148,276-flight*6):276;
      ctx.save();if(inFlight&&!reduced)ctx.translate(Math.sin(t*50)*Math.max(0,1-flight*.07),0);
      rocket(ctx,352,rocketY,t,inFlight||hostNow>room.departedAt-2000);ctx.restore();
      const count=room.players.filter(p=>p.from&&p.games).length;
      for(let i=0;i<count;i++){
        const angle=t*.5+i*2.399, radius=inFlight?24+Math.sin(i)*8:40+Math.sin(t+i)*4;
        rabbit(ctx,352+Math.cos(angle)*radius,rocketY+Math.sin(angle)*radius*.5-i*.6,false);
      }
    }
    const vignette=ctx.createRadialGradient(340,245,130,340,245,450);vignette.addColorStop(0,'#07112300');vignette.addColorStop(1,'#0711238a');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
  return { update(state,id){room=state;me=id;}, point(event){return {x:(event.clientX-ox)/scale,y:(event.clientY-oy)/scale};} };
};
