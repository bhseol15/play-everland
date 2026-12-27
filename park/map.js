// Shared canvas/world coordinates and interactions live in index.html. No second game loop.
const atlas=new Image();
atlas.src='park/tiles.webp';
const districts={
  european:{x:363,y:79,color:'#26689a',grass:'#a4ddba',icon:20,detail:'모니모RUSH (T-express) · 퍼레이드'},
  magic:{x:797,y:104,color:'#7750ab',grass:'#c9dca0',icon:16,detail:'로얄 쥬빌리 캐로셀 · 관람차'},
  american:{x:818,y:317,color:'#b1434c',grass:'#e8d797',icon:25,detail:'허리케인'},
  zootopia:{x:256,y:363,color:'#146851',grass:'#94d886',icon:21,detail:'판다월드 · 사파리'},
  global:{x:670,y:499,color:'#9e5319',grass:'#f0d493',icon:17,detail:'그랜드 엠포리엄 · 캔디&쿠키 샵'}
};
const rideTiles={coaster:20,safari:22,panda:21,jeep:23,raft:24,hurricane:26,carousel:19,ferris:16,bumper:25,parade:27,shop:18,snack:17};
const storeNames={shop:'그랜드 엠포리엄','snack-zootopia':'판다 스낵바','snack-global':'캔디&쿠키 샵','snack-magic':'간식 매점'};
const nameOf=r=>storeNames[r.id]||r.name;
const destinations=document.getElementById('destinations');
const samePlace=(a,b)=>a===b||!!a?.from&&a.from===b?.from;
function updateDirectory(){
  const overview=mode==='overview';
  destinations.dataset.mode=mode;
  const items=overview?Object.keys(districts).map(zoneById):[...ridesIn(currentZone),...stationsIn(currentZone)];
  destinations.inert=false;destinations.replaceChildren();
  document.getElementById('directoryTitle').textContent=overview?'어디로 갈까요?':'목적지를 골라요';
  document.getElementById('total').textContent=items.length+(overview?'개 구역':'곳');
  for(const item of items){
    const z=overview?item:currentZone,info=districts[z.id],lift=item.lift;
    const i=overview?info.icon:rideTiles[item.icon];
    const button=document.createElement('button');button.className='destination';button.place=item;
    const art=document.createElement('span');art.className='tile';art.setAttribute('aria-hidden','true');art.style.setProperty('--tint',z.fill);
    if(lift){art.style.backgroundImage='none';art.textContent=lift.emoji;}
    else art.style.backgroundPosition=`${(i%8)*100/7}% ${Math.floor(i/8)*100/3}%`;
    const text=document.createElement('span'),title=document.createElement('b'),detail=document.createElement('small');
    title.textContent=lift?lift.name:nameOf(item);
    const best=!overview&&!lift?getBest(item.id):null;
    detail.textContent=overview?info.detail:lift?'→ '+zoneById(item.to.zone).name:best!=null?'최고 '+best.toLocaleString()+'점':`${item.type} · ${item.wait==='-'?'바로 입장':item.wait}`;
    text.append(title,detail);button.append(art,text);
    button.onmouseenter=button.onfocus=()=>{hover=item;};
    button.onmouseleave=button.onblur=()=>{if(hover===item)hover=null;};
    button.onclick=()=>onTap(overview?info:lift?item.from:item);
    destinations.append(button);
  }
  destinations.scrollTop=0;
}
canvas.addEventListener('mouseleave',()=>hover=null);
function sprite(c,i,x,y,w){
  c.drawImage(atlas,(i%8)*256,Math.floor(i/8)*256,256,256,x-w/2,y-w/2,w,w);
}
// Bake the miniature landscape once; camera, signs, visitors and lighting remain live.
let scenery;
function landscape(){
  const img=document.createElement('canvas');img.width=2400;img.height=1800;
  const c=img.getContext('2d');c.scale(2,2);c.translate(100,100);
  let seed=94;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function oval(x,y,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill();}
  function island(points,fill,offset=0){
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2+offset];
    c.beginPath();c.moveTo(...mid(points.at(-1),points[0]));
    points.forEach(([x,y],i)=>c.quadraticCurveTo(x,y+offset,...mid(points[i],points[(i+1)%points.length])));
    c.closePath();c.fillStyle=fill;c.fill();
  }
  c.fillStyle='#53ae94';c.fillRect(-100,-100,1200,900);
  for(let y=-90;y<820;y+=34)for(let x=-80;x<1120;x+=29){
    const a=x+random()*18,b=y+random()*20;
    if(!inPoly({x:a,y:b},PARK))sprite(c,8+Math.floor(random()*3),a,b,45+random()*38);
  }
  island(PARK,'#376f52',13);island(PARK,'#77b454',8);island(PARK,'#b0df87');
  for(const z of ZONES){island(z.poly,'#80bf6d',5);island(z.poly,districts[z.id].grass);}
  for(let i=0;i<1650;i++){
    const x=random()*W,y=random()*H;
    if(!inPoly({x,y},PARK))continue;
    oval(x,y,1+random()*2.7,1.5,i%5?'#ffffff44':'#48975d48');
    if(i%6===0){oval(x+3,y-2,2,2,i%4?'#ffd65d':'#fffad7');oval(x-3,y-3,2,2,'#f38e72');}
  }
  for(const [x,y,w,h] of [[468,166,88,48],[858,149,77,38],[170,573,97,42],[140,223,42,25]]){
    oval(x,y,w+6,h+6,'#fff0ba');oval(x,y,w,h,'#47b5d8');oval(x,y+3,w-4,h-5,'#7cdfed');
    for(let i=0;i<15;i++)oval(x+(random()-.5)*w*1.53,y+(random()-.5)*h,4+random()*6,1.6,'#b9f3ff');
  }
  c.lineJoin=c.lineCap='round';
  for(const [line,width] of [
    ['M612 687Q612 632 664 597C717 562 576 521 630 455L657 422',31],
    ['M664 597Q764 569 713 526L630 455M664 597L555 520',17],
    ['M657 422Q582 414 525 438C448 468 479 548 383 530L288 487Q250 471 264 414L307 310Q320 269 377 251L430 225',23],
    ['M525 438L476 375Q447 338 478 293L528 230Q569 203 601 214L667 188',21],
    ['M264 414Q200 398 140 430L93 472Q65 511 104 550T200 560L288 487M264 414L300 420Q399 364 408 442L383 530M408 442L525 438',16],
    ['M307 310L227 271Q198 235 240 201L300 170M377 251L342 180Q352 132 392 111L465 77L566 151Q597 177 528 230L430 225L369 172L465 101L550 155L475 209L398 159L465 101',15],
    ['M566 151Q636 111 698 166L755 136Q822 121 895 171L856 222L800 195L749 227L667 188L698 166M667 188L703 237L748 308',20],
    ['M657 422L708 386Q738 358 748 308L805 256L856 222M708 386Q754 431 818 401L887 365Q917 331 873 301L805 256M818 401L870 450M657 422L622 335L670 288L703 237',22]
  ]){
    const path=new Path2D(line);
    for(const [w,col] of [[width+6,'#bdac74'],[width+4,'#fff2ce'],[width,'#f7d595']]){c.strokeStyle=col;c.lineWidth=w;c.stroke(path);}
    c.setLineDash([3,13]);c.lineWidth=2;c.strokeStyle='#fff5cc';c.stroke(path);c.setLineDash([]);
  }
  for(const [x,y,w] of [[657,422,38],[667,188,25],[307,310,27],[264,414,32],[664,597,29]]){
    oval(x,y,w,w*.66,'#ffedbd');oval(x,y,w-4,w*.66-4,'#e9b570');oval(x,y,w-6,w*.66-6,'#ffe3ac');
  }
  // Parade route through the garden and past China Moon.
  c.save();c.strokeStyle='#cf4654';c.lineWidth=3;c.setLineDash([7,6]);
  c.stroke(new Path2D('M342 180Q352 132 392 111L465 77L566 151Q597 177 528 230L430 225L369 172L465 101L550 155L475 209L398 159'));c.restore();
  // Foliage, benches and garden details from the Playground models.
  const woods=[[120,134],[203,125],[355,105],[586,107],[599,177],[377,302],[236,305],[72,400],[78,488],[288,604],[389,611],[481,500],[537,392],[499,341],[886,86],[942,149],[916,253],[928,349],[879,409],[798,478],[795,582],[743,611],[547,589],[493,622],[76,580],[208,640],[689,623],[635,171],[526,296]];
  for(const [x,y] of woods){
    for(const s of [-1,1,0])sprite(c,8+Math.floor(random()*4),x+s*22,y+(s?0:9),38+random()*27);
  }
  for(const [x,y] of [[200,220],[315,268],[406,205],[530,111],[778,253],[883,227],[250,491],[117,503],[368,482],[410,580],[669,606],[539,455],[684,443],[843,334]])sprite(c,12,x,y,51);
  for(const [x,y] of [[252,272],[94,448],[294,572],[775,424],[726,246],[537,233],[646,610],[580,480]])sprite(c,13,x,y,40);
  for(const [x,y] of [[481,208],[217,506],[779,356],[572,607]])sprite(c,30,x,y,32);
  sprite(c,28,178,165,94);sprite(c,14,469,165,77);sprite(c,11,604,410,84);sprite(c,29,612,661,94);
  for(const ride of RIDES){
    const {x,y,icon}=ride;
    const size={coaster:162,safari:106,panda:73,raft:95,jeep:95,hurricane:75,carousel:87,ferris:101,bumper:73,snack:70,shop:58,parade:62}[icon]||65;
    oval(x+3,y+size*.24,size*.4,size*.108,'#1e513c33');
    sprite(c,rideTiles[icon],x,y-3,size);
    if(ride.id==='snack-zootopia')sprite(c,21,x,y-21,28);
  }
  return img;
}
function badge(x,y,text,color,size,active){
  ctx.save();ctx.translate(x,y-(active?3:0));ctx.font=`${size}px Jua, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  const w=ctx.measureText(text).width+size*1.38,h=size*1.65;
  ctx.fillStyle='#263c4840';rr(-w/2,-h/2+3,w,h,h*.45);ctx.fill();
  ctx.fillStyle=active?'#ffe17e':color;ctx.strokeStyle='#fffbed';ctx.lineWidth=size*.13;
  rr(-w/2,-h/2,w,h,h*.45);ctx.fill();ctx.stroke();ctx.fillStyle=active?'#243a46':'#fffdf1';ctx.fillText(text,0,.08*size);ctx.restore();
}
function visitor(){
  const {x,y,riding,moving,frame}=player;
  const size=mode==='overview'?66:38;
  if(riding){
    ctx.save();ctx.translate(x,y-26);ctx.fillStyle=riding.lift.color;ctx.fillRect(-2,0,4,14);
    sprite(ctx,0,0,18,35);rr(-19,19,38,13,5);ctx.fill();ctx.restore();return;
  }
  const bob=moving?Math.abs(Math.sin(frame))*size*.08:Math.sin(t*2)*.8;
  const foot=y+(mode==='overview' ? 5 : size*.26);
  ctx.fillStyle='#28464442';ctx.beginPath();ctx.ellipse(x,foot,size*.26,size*.09,0,0,7);ctx.fill();
  sprite(ctx,moving?player.bearing||0:0,x,foot-size*.46-bob,size);
  const icon=document.getElementById('wardrobe').dataset.icon;
  if(icon){ctx.save();ctx.font=`${size*.32}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(icon,x,foot-size*.81-bob);ctx.restore();}
  if(!moving&&mode==='overview'){
    const top=foot-size-3+Math.sin(t*3)*3;
    ctx.fillStyle='#ffbe28';ctx.strokeStyle='white';ctx.lineWidth=2;poly([[x-9,top-9],[x+9,top-9],[x,top]]);ctx.fill();ctx.stroke();
  }
}
function drawPark(){
  t+=.02;scenery ||= landscape();
  ctx.save();ctx.translate(W/2,H/2);ctx.scale(cam.s,cam.s);ctx.translate(-cam.cx,-cam.cy);
  ctx.fillStyle='#78b78d';ctx.fillRect(-W,-H,3*W,3*H);
  ctx.drawImage(scenery,-100,-100,1200,900);
  const dim=Math.min(1,Math.max(0,(cam.s-1)/.4));
  if(park.phase!=='day'){
    ctx.fillStyle={morning:'#ffd6750c',sunset:'#ee633441',night:'#11204e85'}[park.phase];ctx.fillRect(-W,-H,3*W,3*H);
    if(park.phase!=='morning'){
      for(const [x,y] of [[252,263],[94,439],[294,563],[775,415],[726,237],[537,224],[646,601],[580,471],[612,645],[799,180],[342,525],[725,530],[469,152],[612,389],[899,175],[700,125]]){
        const glow=ctx.createRadialGradient(x,y,0,x,y,34);glow.addColorStop(0,'#fff6aa');glow.addColorStop(1,'#ffc13c00');ctx.fillStyle=glow;ctx.fillRect(x-34,y-34,68,68);
      }
    }
  }
  const focus=hover||player.targetZone||player.target||player.targetStation;
  if(mode==='overview'&&focus?.poly){
    ctx.strokeStyle='#fffef1';ctx.lineWidth=4;ctx.lineJoin='round';ctx.setLineDash([9,6]);poly(focus.poly);ctx.stroke();ctx.setLineDash([]);
  }
  ctx.globalAlpha=.74;LIFTS.forEach(drawCable);ctx.globalAlpha=1;
  if(mode!=='overview')LIFTS.forEach(drawStations);
  if(dim<1){
    ctx.globalAlpha=1-dim;
    for(const z of ZONES){const d=districts[z.id];badge(d.x,d.y,z.name,d.color,scale<.55?29:23,focus===z);}
    ctx.globalAlpha=1;
  }
  if(mode==='zone'){
    ctx.globalAlpha=dim;
    for(const r of ridesIn(currentZone)){
      const small=scale<.55;
      const font=Math.min(small?16:13,(r.w-4)/(nameOf(r).length+1));
      badge(r.x,r.y+r.h*.37,nameOf(r),districts[currentZone.id].color,font,focus===r);
    }
    ctx.globalAlpha=1;
  }
  visitor();ctx.restore();
  for(const b of destinations.children)b.classList.toggle('lit',samePlace(b.place,focus));
}
