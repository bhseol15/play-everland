// Static postcard rendered from the same 8 × 4 atlas as the park directory.
// Coordinates are in a 560 × 250 frame. No WebGL, animation or extra image downloads.
let postcardLayout;
function showPostcard(ride,zone,phase){
  postcardLayout?.disconnect();
  const art=document.getElementById('introArt');
  const canvas=document.createElement('canvas');
  canvas.width=1120;canvas.height=500;
  const c=canvas.getContext('2d');
  const fallback=()=>{if(art.firstChild===canvas)art.innerHTML=ART[ride.icon];};
  art.replaceChildren(canvas);
  if(!c){fallback();return;}
  function paint(){
    if(art.firstChild!==canvas||!art.clientWidth)return;
    // Leave at least 440 scene units visible on narrow landscape screens.
    const extra=Math.max(0,Math.ceil((440*art.clientHeight/art.clientWidth-250)/2));
    canvas.height=2*(250+2*extra);
    c.scale(2,2);c.translate(0,extra);
    c.imageSmoothingQuality='high';
    const night=phase==='night'||ride.id==='parade',sunset=!night&&phase==='sunset';
    const grove=zone.id==='zootopia'?[8,9,10]:zone.id==='magic'?[11,9,10]:[9,10,8];
    const sky=c.createLinearGradient(0,-extra,0,174);
    sky.addColorStop(0,night?'#252b68':sunset?'#fa978c':phase==='morning'?'#85d8ff':'#63c2f5');
    sky.addColorStop(1,night?'#a575bc':sunset?'#ffe6af':'#f7fefa');
    c.fillStyle=sky;c.fillRect(0,-extra,560,250+2*extra);
    const oval=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();};
    const tile=(i,x,y,size)=>sprite(c,i,x,y,size);
    function burst(x,y,r,color){
      c.strokeStyle=color;c.lineWidth=2.5;c.lineCap='round';
      for(let i=0;i<14;i++){
        const a=i*Math.PI/7,dx=r*Math.cos(a),dy=r*Math.sin(a);
        c.beginPath();c.moveTo(x+dx*.5,y+dy*.5);c.lineTo(x+dx*.8,y+dy*.8);c.stroke();
        oval(x+dx,y+dy,1.6,1.6,color);
      }
    }
    if(night){
      for(let i=1;i<=60;i++)oval(i*137%560,i*i*29%131,1,1,'#fffadc');
      if(ride.id==='parade'){burst(166,57,38,'#ffe483');burst(409,51,32,'#ffcfdc');burst(95,37,18,'#69f7ec');}
      else oval(411,49,20,20,'#fff4c2');
    }else{
      oval(417,51,32,32,'#fff5b852');oval(417,51,23,23,'#fff4b5');
      for(const [x,y,s] of [[133,51,1],[455,75,.75],[352,30,.5]]){
        const color='#ffffffdb';oval(x,y,44*s,7*s,color);oval(x-10*s,y-8*s,17*s,15*s,color);oval(x+9*s,y-6*s,14*s,10*s,color);
      }
    }
    oval(75,177,210,81,night?'#546594':'#84cdbb');oval(490,172,220,83,night?'#575680':'#98d8b3');
    c.fillStyle=night?'#586b77':districts[zone.id].grass;c.fillRect(0,153,560,97);
    for(let i=0;i<14;i++){
      const x=6+i*43,s=50+(i*31)%48;
      tile(grove[i%3],x,163-s*.45,s);
    }
    // The three snack stops use the same stand but different nearby landmarks.
    const landmark={texpress:28,safari:29,panda:30,lostvalley:29,amazon:14,hurricane:16,carousel:16,ferris:28,bumper:16,shop:17,parade:28,'snack-magic':19,'snack-global':18,'snack-zootopia':21}[ride.id];
    tile(landmark,426,120,ride.id.startsWith('snack-')?108:91);
    tile(grove[0],26,100,170);tile(grove[1],88,127,104);
    tile(grove[1],543,102,173);tile(grove[2],495,132,96);
    if(night||sunset){c.fillStyle=night?'#25236166':'#ff8e482b';c.fillRect(0,0,560,250);}
    oval(283,256+extra,325+extra,104+extra,night?'#73659e':'#f6d99a');
    oval(283,263+extra,319+extra,103+extra,night?'#9281b8':'#fff0ba');
    for(const [x,y] of [[174,226],[233,212],[302,233],[377,221],[426,242],[201,244]])oval(x,y,16,3,'#ad784323');
    if(ride.id==='amazon'){
      oval(286,174,146,36,'#49c5dc');oval(285,174,113,29,'#2db3d2');
      for(const [x,y] of [[175,180],[222,194],[366,191],[394,167]])oval(x,y,10,2,'#ccfaff');
    }
    const [size,y,base]=({coaster:[316,103,191],bumper:[318,122,181],hurricane:[261,110,189],raft:[245,108,175],panda:[188,103,171],snack:[266,107,181],shop:[202,109,186],safari:[201,111,190],jeep:[201,111,190]})[ride.icon]||[190,101,187];
    oval(283,base,size*.39,12,'#1938412e');
    tile(rideTiles[ride.icon],283,y,size);
    if(ride.icon==='panda'){tile(9,211,139,105);tile(10,355,147,88);}
    for(const x of [57,505]){
      tile(13,x,141,120);
      if(night||sunset){const glow=c.createRadialGradient(x,98,1,x,98,40);glow.addColorStop(0,'#fff69cbb');glow.addColorStop(1,'#ffce5100');oval(x,98,40,40,glow);}
    }
    tile(12,36,221,128);tile(12,519,224,144);
    tile(15,435,169,103);tile(1,132,160,165);
    // Flags echo the entrance ticket without obscuring the ride silhouette.
    for(const side of [0,1]){
      c.save();if(side){c.translate(560,0);c.scale(-1,1);}
      c.translate(0,-extra);c.rotate(-.17);c.translate(-10,26);c.fillStyle='#fff4ce';c.fillRect(0,0,168,2);
      ['#ff7167','#ffce42','#19b3a1','#fff6d0','#ff7990','#ffce42'].forEach((col,i)=>{
        const x=13+i*26;c.fillStyle=col;c.beginPath();c.moveTo(x,1);c.lineTo(x+19,1);c.lineTo(x+9,21);c.fill();
      });c.restore();
    }
  }
  function observe(){
    if(art.firstChild!==canvas)return;
    postcardLayout=new ResizeObserver(paint);
    postcardLayout.observe(art);
  }
  if(atlas.naturalWidth)observe();else atlas.decode().then(observe,fallback);
}
