import {create,THREE as T} from '../everland-engine.js';
import {plaza} from './plaza.js';
import {config,setup,stations,checks} from './stations.js';
const $=id=>document.getElementById(id);
const icons={
  bench:'M3 5h18v6H3zM2 14h20v3H2zM5 17v4M19 17v4M6 11v3M18 11v3',
  guide:'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 1 0 0 9M4 21v-1a8 6 0 0 1 16 0v1',
  parcel:'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C2 9 4 0 9 4l3 4c10 1 8-8 3-4z',
  steps:'M2 19h5v-5h5V9h5V4h5M21 20h-8',wall:'M2 5h20v14H2zM2 12h20M12 5v7M7 12v7M17 12v7',
  sliders:'M3 6h3m6 0h9M3 18h10m6 0h2M9 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  sun:'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12Z',eye:'M2 12Q12-4 22 12Q12 28 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 1 0 0 6',
  box:'M12 2 2 7.5v10L12 23l10-5.5v-10zM2 7.5 12 13l10-5.5M12 13v10',reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',close:'M6 6l12 12M6 18L18 6',
  help:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M9 9a3 3 0 1 1 5 2.2Q12 12 12 14m0 3v.1',
  fast:'M5 5l7 7-7 7M13 5l7 7-7 7',check:'M9 12l3 3 8-9M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  hand:'M9 12V4a1.6 1.6 0 0 1 3.2 0v6-1a1.5 1.5 0 0 1 3 0v2-1a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v4q-1 6-7 6-4 0-6-3l-5-6q0-3 3-2l3 3z'
};
const icon=id=>`<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/></svg></i>`;
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const sheet=$('sheet');let timer;
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2200);}
function modal(title,text){$('heading').textContent=title;$('content').innerHTML=text;sheet.showModal();}
const row=(a,b)=>`<div class="row">${a}<span>${b}</span></div>`;
function timeUI(time){
  $('phase').value=time.phase;
  $('time').innerHTML=icon(time.phase==='night'?'moon':'sun')+`<span>${time.day>1?time.day+'일 ':''}${String(time.hour).padStart(2,'0')}:00</span>`;
}
async function init(){
  const game=create({...config,id:'playground',canvas:$('park'),stick:$('stick'),run:$('run'),flat:new URLSearchParams(location.search).has('flat'),
    onTime:timeUI,onMiss:()=>toast('표지판을 눌러 가까이 이동해 보세요.'),onLoss:lost=>{if(lost){$('loading').textContent='그래픽 연결을 복구하는 중입니다.';$('loading').hidden=false;}else $('loading').hidden=true;}});
  const {world:w,view:v,park,scene}=game;
  const state=setup(w,msg=>msg==='clock'?advance():toast(msg));
  const models=plaza(scene),{hero,guide,parcel}=models;
  const held=parcel.clone();held.children[0].visible=false;held.scale.setScalar(.43);held.position.set(.13,.46,.52);hero.body.add(held);
  if(!v.renderer){const {flat}=await import('./flat.js');game.drawFlat=await flat(game,models,state);}
  $('api').textContent=v.renderer?'WebGL':'간편 2D';
  const pins=[];
  for(const s of stations){
    const btn=document.createElement('button');btn.innerHTML=icon(s.id)+s.label;btn.title=s.label+' 바로 이동';btn.id='go-'+s.id;
    const pin=btn.cloneNode(true);pin.removeAttribute('id');pin.className='pin';pin.tabIndex=-1;
    const jump=()=>{
      if(w.seat&&!w.stand())return;
      w.place({x:s.go[0],z:s.go[1]});w.player.angle=Math.PI;v.yaw=s.id==='wall'&&v.first?Math.PI:0;
      if(!v.renderer)v.yaw=0;
      if(v.first)v.pitch=.23;
      toast(s.id==='steps'?'앞으로 걸어서 네 계단을 올라보세요.':s.id==='wall'?(v.first?'앞으로 걸어 벽과 충돌해 보세요.':'아래로 걸어 벽과 충돌해 보세요.'):s.label+' 앞이에요. '+(s.id==='parcel'&&state.carrying?'반납':s.action)+' 버튼을 눌러 보세요.');
    };
    btn.onclick=pin.onclick=jump;$('shortcuts').append(btn);$('pins').append(pin);pins.push({s,pin,btn});
  }
  function advance(){park.ride();toast('공원 시계가 한 시간 흘렀어요.');}
  $('phase').onchange=e=>park.setPhase(e.target.value);$('time').onclick=advance;
  $('use').onclick=()=>game.act();$('close').onclick=()=>sheet.close();
  sheet.addEventListener('close',()=>game.pause(false));
  function show(title,html){game.pause(true);modal(title,html);}
  function settings(){
    show('엔진 설정',row('화질','<select id="quality" aria-label="화질"><option value="auto">자동 조절</option><option value="high">높음</option><option value="medium">보통</option><option value="low">낮음</option></select>')+
      row('화면',v.renderer?'Three.js r128 · WebGL':'Canvas 2D · 고정 시점')+row('렌더 해상도',`<b id="pixel">${v.canvas.width} × ${v.canvas.height}</b>`)+row('게임패드',game.stats.gamepad?'연결됨':'미연결')+row('공원 시계',park.linked?'지도 연동':'독립 실행')+
      '<p>자동 화질은 2초 연속 32 FPS 미만이면 해상도를 내리고, 8초 연속 53 FPS를 넘으면 다시 높여요.</p><button class="primary" id="switchView">'+(v.renderer?'간편 2D로 다시 열기':'WebGL로 다시 시도')+'</button>');
    $('quality').value=v.quality;$('quality').onchange=e=>{v.setQuality(e.target.value);$('pixel').textContent=`${v.canvas.width} × ${v.canvas.height}`;};
    $('switchView').onclick=()=>{const url=new URL(location.href);if(v.renderer)url.searchParams.set('flat','1');else url.searchParams.delete('flat');if(url.href===location.href)location.reload();else location.assign(url);};
  }
  $('gear').onclick=$('perf').onclick=settings;
  $('help').onclick=()=>show('광장 이용법',[
    ['이동','WASD · 방향키 · 왼쪽 스틱'],['달리기','Shift · 달리기 길게 누르기'],['시점 회전','드래그 · Q / R · 오른쪽 스틱'],['상호작용','E · Space · 패드 A'],['일어나기','Esc · 패드 B'],['시점 / 충돌 / 초기화','C · B · T']].map(a=>row(...a)).join('')+'<p>표지판이나 하단 버튼으로 바로 이동하거나 바닥을 눌러 직선으로 걸어 보세요. 분수 앞 또는 시계에서 한 시간을 진행합니다. 간편 2D는 고정 시점입니다.</p>');
  $('check').onclick=()=>{
    const results=checks(),count=results.filter(r=>r.ok).length;
    show(`자동 점검 · ${count}/${results.length}`,results.map(r=>row(r.label,`<b class="${r.ok?'':'failed'}">${r.ok?'✓ 통과':'실패'}</b>`)).join('')+'<p>별도 광장에서 이동과 상호작용 규칙을 검사했어요. 현재 위치와 소지품은 그대로입니다. 그래픽과 실제 입력 장치는 직접 확인해 주세요.</p>');
  };
  let debug=false;
  $('debug').onclick=()=>{debug=!debug;$('debug').setAttribute('aria-pressed',debug);$('coords').hidden=!debug;};
  $('cam').onclick=()=>{if(!v.renderer){toast('간편 2D에서는 시점이 고정됩니다.');return;}v.toggle();$('cam').setAttribute('aria-pressed',v.first);$('aim').hidden=!v.first;toast(v.first?'1인칭 · 드래그로 둘러보세요.':'3인칭 · 바닥을 눌러 이동하세요.');};
  $('reset').onclick=()=>{game.reset();state.carrying=false;state.talks=0;$('aim').hidden=true;$('cam').setAttribute('aria-pressed','false');toast('위치와 소지품을 초기화했어요.');};
  window.addEventListener('keydown',e=>{if(!sheet.open&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.tagName!=='SELECT')$(({KeyB:'debug',KeyC:'cam',KeyT:'reset'})[e.code])?.click();});
  const ctx=$('lines').getContext('2d');
  function overlay(){
    const c=ctx.canvas;if(c.width!==v.w||c.height!==v.h){c.width=v.w;c.height=v.h;}ctx.clearRect(0,0,c.width,c.height);
    if(debug){
      for(const b of [...w.blocks,...w.surfaces]){
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>v.project(b.x+i*b.w/2,b.h,b.z+j*b.d/2));if(corners.some(p=>!p.visible))continue;
        ctx.strokeStyle='#ee3567';ctx.lineWidth=2;ctx.fillStyle='#ef346425';ctx.beginPath();corners.forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.fill();
      }
    }
    if(!v.first && (w.destination||debug)){const p=w.destination||w.player;const a=v.project(p.x,p.y+.05,p.z);ctx.beginPath();ctx.ellipse(a.x,a.y,.77*v.scale,.77*v.scale*Math.sin(v.pitch),0,0,Math.PI*2);ctx.strokeStyle=w.destination?'#ffd341':'#ffffffdf';ctx.lineWidth=2.5;ctx.stroke();}
  }
  let previous='',lastUI=-1,wasSeated=false;
  game.update=(dt,t)=>{
    const p=w.player,near=w.nearby(),seat=w.seat;
    if (v.first && seat && !wasSeated) {v.yaw=Math.PI;v.pitch=.12;}
    wasSeated=!!seat;
    hero.g.visible=!v.first;hero.g.position.set(p.x,p.y,p.z);hero.g.rotation.y=p.angle;
    // Keep the avatar visible when it passes behind a tree or a building.
    for(const g of models.roots){
      if(!['tree','shop','wheel'].includes(g.name))continue;
      const deltaX=g.position.x-p.x,deltaZ=g.position.z-p.z;
      const side=deltaX*Math.cos(v.yaw)-deltaZ*Math.sin(v.yaw);
      const depth=deltaX*Math.sin(v.yaw)+deltaZ*Math.cos(v.yaw);
      const tree=g.name==='tree';
      g.visible=v.first || !(depth>0 && depth<(tree?5*g.scale.x:7) && Math.abs(side)<(tree?1.5*g.scale.x:3.3));
    }
    hero.body.position.y=game.stats.moving?Math.abs(Math.sin(t*10))*.095:.015*Math.sin(t*3);
    hero.feet.forEach((foot,i)=>{foot.position.z=seat?.32:game.stats.moving?.24*Math.sin(t*10+i*Math.PI):.06;});
    guide.body.rotation.y=.3*Math.sin(t*1.4);guide.body.position.y=.032*Math.sin(t*3);
    parcel.visible=!state.carrying;held.visible=state.carrying;
    models.spin.rotation.z=.13*t;models.cabins.forEach(g=>g.rotation.z=-.13*t);
    models.drops.forEach(([o,curve],i)=>o.position.copy(curve.getPoint((i*.33+t*.76)%1)));
    const action=seat?'일어나기':near?.id==='parcel'&&state.carrying?'반납':near?.action||'사용';
    const hint=seat?'E 또는 Esc · 일어나기':w.blocked?'충돌 감지 · 옆으로 돌아가세요':p.y>0?`계단 ${Math.round(p.y*4)} / 4 · 높이 ${p.y.toFixed(2)} m`:near?`E · ${action}`:state.carrying?'선물 소지 중 · 선물 자리에서 반납':'표지판을 눌러 바로 이동하세요';
    if(hint!==previous){$('hint').textContent=hint;$('use').querySelector('span').textContent=action;previous=hint;}
    for(const {s,pin,btn} of pins){
      const a=v.project(s.x,s.top,s.z);const active=near?.id===s.id || (s.id==='steps'&&p.y>0&&!seat) || (s.id==='wall' && Math.abs(p.z-s.z)<1.2 && Math.abs(p.x)<1.9);
      const hidden=v.first||a.x<42||a.x>v.w-38||a.y<98||a.y>v.h-108||!!(seat&&active);
      pin.hidden=hidden;if(!hidden){pin.style.left=`${a.x}px`;pin.style.top=`${a.y}px`;pin.classList.toggle('active',active);}
      if(btn.ariaPressed!==String(active))btn.setAttribute('aria-pressed',active);
    }
    if(t-lastUI>.2){lastUI=t;$('fps').textContent=game.stats.fps?game.stats.fps+' FPS':'– FPS';$('phase').disabled=park.linked;
      if(debug)$('coords').textContent=`X ${p.x.toFixed(1)}  Y ${p.y.toFixed(2)}  Z ${p.z.toFixed(1)}`;
      models.lamps.forEach(m=>m.color.setHex(park.time.phase==='night'?0xffdd72:0xfffbe3));}
    overlay();
  };
  game.start();$('loading').hidden=true;
}
init().catch(e=>{console.error(e);$('loading').innerHTML='광장을 열 수 없습니다. <a href="?flat=1">간편 2D로 다시 시도</a>';});
