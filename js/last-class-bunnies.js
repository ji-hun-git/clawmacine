// Compositional 22x34 sprite atlas: 48 coats × 8 ears × 8 markings × 12 accessories.
// The room assigns collision-free appearance codes. Rendering never chooses randomly.
window.LastClassBunnies=(()=>{
  const cache=new Map(),neutral=['#eee7d0','#c0cbd5','#d7b18b','#bcb0c7','#8d9f94','#d4c5b5','#a5a8b7','#e2ceaa'];
  const hsl=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`;
  function palette(i){return i<8?[neutral[i],hsl(180+i*21,12,55),hsl(190+i*17,15,40)]:[hsl((i*137.5)%360,18+(i%3)*6,72),hsl((i*137.5)%360,17,54),hsl((i*137.5)%360,19,39)];}
  const accents=['#d49591','#d6bc7e','#88bcb0','#94a6cf','#c5a0c4','#b1be83','#d7a078','#c3d1cc'];
  function look(p){return Number.isInteger(p?.look)?p.look:0;}
  function sprite(code,facing='down',frame=0){
    const key=code+':'+facing+':'+frame;if(cache.has(key))return cache.get(key);
    const s=document.createElement('canvas');s.width=22;s.height=34;const g=s.getContext('2d');
    const body=code%48,ears=Math.floor(code/48)%8,mark=Math.floor(code/384)%8,accessory=Math.floor(code/3072)%12;
    const [light,mid,dark]=palette(body),edge='#243947',accent=accents[(body+accessory)%8],back=facing==='up',side=facing==='left'||facing==='right',left=facing==='left';
    const r=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);},hop=frame===1?1:0,twitch=frame===2?1:0;
    g.translate(0,-hop);
    // Different silhouettes, including short, folded and asymmetric ears.
    for(let i=0;i<2;i++){
      const x=6+i*7,height=ears===1?7:ears===2?(i?6:12):ears===3?(i?12:7):ears===4?10:ears===5?14:12;
      const y=16-height+(i===0?twitch:0),fold=(ears===4&&i===0)||(ears===6&&i===1)||(ears===7&&i===0);
      r(edge,x,y,4,height);r(i?light:mid,x+1,y+1,2,height-1);r('#c9a3a2',x+1,y+3,1,Math.max(2,height-5));
      if(fold){r(edge,x-2,y,4,5);r(light,x-2,y+1,3,3);r('#bfa2a1',x-2,y+3,2,1);}
      if(ears===7&&i===1){r(mid,x-1,y+8,1,4);}
    }
    const fluff=mark===6||mark===7;
    r(edge,5,14,12,3);r(edge,3,17,16,8);r(edge,5,25,12,5);r(mid,5,16,12,8);r(light,6,15,9,8);r(light,4,18,3,5);r(mid,16,18,2,5);r(dark,6,23,11,2);
    r(edge,6,27,4,5);r(edge,12,27,4,5);r(mid,7,27,3,3+(frame===1?1:0));r(light,12,27,3,3+(frame===2?1:0));r(mid,6,25,10,3);r(light,7,25,6,3);
    if(fluff){r(light,3,21,2,3);r(mid,17,21,2,3);r(light,6,14,2,1);}
    if(mark===1||mark===5)r(dark,5,16,4,4);if(mark===2||mark===5)r(mid,12,15,4,6);if(mark===3){r(dark,8,15,2,3);r(dark,13,16,2,2);}if(mark===4)r('#e6dfc8',9,24,4,4);
    if(back){r(mid,5,16,12,7);r(light,7,16,6,4);r(light,9,27,4,3);}
    else if(side){r(light,left?3:15,20,4,3);r('#233442',left?5:15,19,1,2);r('#c69b96',left?3:17,22,1,1);r(light,left?16:3,27,3,3);}
    else{
      const blink=frame===3;
      r('#263443',7,blink?20:19,2,blink?1:2);r('#263443',13,blink?20:19,2,blink?1:2);
      if(!blink){r('#eee9d5',7,19,1,1);r('#eee9d5',13,19,1,1);}r('#c69a92',10,22,2,1);
      if(mark%2===0){r('#d4aaa1',5,22,2,1);r('#d4aaa1',15,22,2,1);}
    }
    // Scarves, ribbon, flower, spectacles, satchel, vest, kerchief and tiny star pin.
    if([0,1,6,9].includes(accessory)){r(accent,5,24,12,2);r(accent,left?5:14,26,2,4);r('#e0d8bb',left?5:14,28,2,1);}
    if([2,7].includes(accessory)){r(accent,5,14,3,3);r(accent,9,14,3,3);r('#e6d8ad',8,15,1,1);}
    if([3,8].includes(accessory)){r(accent,15,14,3,5);r(accent,14,15,5,3);r('#eedba0',16,16,1,1);r('#92ab82',16,19,1,2);}
    if([4,7,10].includes(accessory)&&!back){r('#b6c1b6',6,18,4,4);r('#b6c1b6',12,18,4,4);r(mid,7,19,2,2);r(mid,13,19,2,2);r('#b6c1b6',10,19,2,1);}
    if([5,8,10].includes(accessory)){r('#6f6258',5,24,1,4);r('#ae9472',3,26,4,4);r('#d8c39a',4,26,2,1);}
    if([6,9,11].includes(accessory)){r(accent,6,26,3,2);r(accent,13,26,3,2);r('#e4c88e',13,26,1,1);}
    if(accessory===11){r('#d7c79f',5,15,12,2);r('#b5a27e',7,13,8,2);}
    cache.set(key,s);return s;
  }
  function portrait(canvas,p){const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(sprite(look(p)),Math.floor((canvas.width-22)/2),7);}
  return{sprite,look,portrait};
})();
