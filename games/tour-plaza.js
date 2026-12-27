import {create,THREE as T} from '../engine/everland-engine.js';
import {plaza} from '../engine/playground/plaza.js';
import frames from '../engine/playground/frames.js';

// The two rides keep their own simulation loops, inputs and first-person cameras.
export function tourPlaza(id,canvas){
  const show=id==='parade', flat=new URLSearchParams(location.search).has('flat');
  let lightingChanged=true;
  const game=create({id,canvas,flat,onTime:time=>{
    lightingChanged=true;
    document.body.dataset.phase=time.phase;
    const button=document.getElementById('btn-time');
    if(button)button.textContent={morning:'🌤 아침',day:'☀️ 낮',sunset:'🌅 노을',night:'🌙 밤'}[time.phase];
  }});
  const {scene,view,park}=game;
  const models=plaza(new T.Group());
  const {roots,hero,guide,spin,cabins,drops,lamps}=models;
  const placements=show?{
    ground:[0,10],wheel:[-14,-24,3.4],shop:[10,-16,1.6],fountain:[-7,-15,1.4],bench:[-10,18]
  }:{ground:[-8,14],wheel:[-23,1,1.9],shop:[-16,4,1.35],fountain:[-15,16],bench:[-13,24]};
  const scenery=[];
  for(const g of roots){
    let place=placements[g.name];
    const {x,z}=g.position;
    if(g.name==='tree'){
      if(Math.abs(x)<14&&Math.abs(z)<14)continue;
      if(show){if(z<0&&z>-14)continue;place=[x*1.35,z<0?z-9:z+8,1.35];}
      else {if(x>5&&z<0)continue;place=[x-9,z+15];}
    }else if(g.name==='lamp'||g.name==='flowers'){
      const side=Math.sign(x),lamp=g.name==='lamp';
      place=show?[side*(lamp?16.2:17.5),z+8]:[-8+side*(lamp?6:7.5),z+15];
    }
    if(!place)continue;
    const [px,pz,s=1]=place;
    g.position.set(px,g.name==='ground'?(show?-.014:.048):0,pz);
    g.scale.multiplyScalar(s);scene.add(g);scenery.push(g);
  }
  // Reuse the rig and materials. Only recoloured items get a new material.
  function bear(role='guest',coat,hat){
    const src=role==='guide'?guide:hero;
    const root=src.g.clone();root.scale.setScalar(role==='hero'?.9:.8);root.rotation.y=0;
    if(role==='hero')hero.equip(root);
    const part=n=>root.getObjectByName(n);
    const torsoGroup=part('jacket').parent;
    const shade=(m,color)=>{if(color!=null){m.material=m.material.clone();m.material.color.setHex(color);}};
    shade(part('jacket'),coat);
    if(role!=='guide')part('cap').children.forEach(m=>shade(m,hat));
    const armRGroup=new T.Group(),headGroup=new T.Group();
    armRGroup.position.set(.416,.86,.045);headGroup.position.y=1.3;
    torsoGroup.add(armRGroup,headGroup);
    const arm=part('leftArm');armRGroup.add(arm);arm.position.set(0,-.21,0);
    for(const m of [...torsoGroup.children]){
      if(m!==headGroup&&(m.name==='cap'||m.position.y>1)){
        headGroup.add(m);m.position.y-=1.3;
      }
    }
    return {root,torsoGroup,headGroup,armRGroup,legL:part('leftFoot'),legR:part('rightFoot'),shadow:part('shadow')};
  }
  const player=bear('hero');scene.add(player.root);player.root.visible=false;
  const change=document.getElementById('btn-view');let first=false;
  function toggle(){first=!first;change.textContent=first?'🐻 곰 보기':'👁 1인칭';}
  change.onclick=toggle;
  window.addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.repeat&&!change.hidden)toggle();},{signal:game.signal});
  let walkTime=0,lastX=0,lastZ=0;
  function follow(camera,walking,pos,yaw,dt){
    change.hidden=!walking;
    player.root.visible=walking&&!first;
    if(!player.root.visible)return;
    const dx=pos.x-lastX,dz=pos.z-lastZ;
    const moving=Math.hypot(dx,dz)>.0001;
    if(Math.hypot(dx,dz)>2)player.root.rotation.y=yaw+Math.PI;
    else if(moving){walkTime+=dt*13;player.root.rotation.y=Math.atan2(dx,dz);}
    lastX=pos.x;lastZ=pos.z;
    const step=moving?Math.sin(walkTime):0;
    player.root.position.set(pos.x,.05+.085*Math.abs(step),pos.z);
    player.legL.position.z=.06+.18*step;player.legR.position.z=.06-.18*step;
    const dist=camera.aspect<.8?5.3:4.6;
    camera.position.x+=Math.sin(yaw)*dist;camera.position.z+=Math.cos(yaw)*dist;
    camera.position.y=3.5;camera.rotation.x=-.31;
  }
  let last=performance.now(),count=0;
  function frame(time){
    const now=performance.now();count++;
    if(now-last>=1000){view.sample(count*1000/(now-last));count=0;last=now;}
    if(lightingChanged){
      lightingChanged=false;
      // Stage lighting is always nocturnal, even for a daytime visit from the map.
      if(show){view.phase('night');scene.background.setHex(0x050817);scene.fog=new T.FogExp2(0x060a1e,.013);}
      else {scene.fog.near=45;scene.fog.far=220;}
      lamps.forEach(m=>m.color.setHex(show||park.time.phase==='night'?0xffcf63:0xfff5d6));
    }
    spin.rotation.z=time*.12;cabins.forEach(g=>g.rotation.z=-spin.rotation.z);
    drops.forEach(([drop,curve],i)=>curve.getPoint((time*.84+i*.27)%1,drop.position));
  }
  const done=document.getElementById('btn-map');
  function result(score,grade){
    done.hidden=!park.linked;done.disabled=false;
    done.onclick=()=>{if(park.end(score,grade))done.disabled=true;};
  }
  function snapshot(camera){
    // Read immediately after rendering. No permanent preserveDrawingBuffer needed.
    if(view.renderer)view.renderer.render(scene,camera);
    const c=document.createElement('canvas'),k=Math.min(1,1440/Math.max(canvas.width,canvas.height));
    c.width=Math.round(k*canvas.width);c.height=Math.round(k*canvas.height);
    c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);
    return c.toDataURL('image/png');
  }
  const api={scene,view,park,bear,follow,frame,result,snapshot};
  if(!view.renderer){
    document.body.classList.add('flat');
    api.flat=flatView({view,roots,scenery,player},id);
  }
  return api;
}

// Canvas fallback projects the same world coordinates as the 3D viewfinder.
function flatView({view,roots,scenery,player},id){
  const ctx=view.ctx,atlas=new Image(),art=new Image();
  atlas.src=new URL('../engine/playground/plaza.webp',import.meta.url);
  art.src=new URL(`./${id}/sprites.webp`,import.meta.url);
  const hero=roots.findIndex(o=>o.name==='hero'),guide=roots.findIndex(o=>o.name==='guide');
  const v=new T.Vector3();let camera,focal,w,h,night;
  function project(pos){
    v.copy(pos).applyMatrix4(camera.matrixWorldInverse);
    if(v.z>-.3||v.z< -120)return null;
    const s=-focal/v.z;return {x:w/2+v.x*s,y:h/2-v.y*s,s};
  }
  function sprite(i,p,size=1){
    if(!p||!atlas.naturalWidth)return;
    const [x,y,a,b,ox,oy,unit]=frames[i],k=p.s*size;
    if(p.x+ox*k>w||p.x+(ox+a/unit)*k<0)return;
    ctx.drawImage(atlas,x,y,a,b,p.x+ox*k,p.y+oy*k,a*k/unit,b*k/unit);
  }
  function actor(o,staff=false){
    if(!o.visible)return;
    const a=Math.round((o.rotation.y-camera.rotation.y)*4/Math.PI);
    sprite(staff?guide:hero+(a%8+8)%8,project(o.position),staff?.85:.76);
  }
  function image(i,pos,width,bob=0){
    const p=project(pos);if(!p||!art.naturalWidth)return;
    const size=art.width,sw=width*p.s;
    ctx.drawImage(art,0,size*i,size,size,p.x-sw/2,p.y-sw/2+bob,sw,sw);
  }
  function begin(cam,show){
    camera=cam;camera.updateMatrixWorld();w=view.w;h=view.h;
    focal=h*camera.projectionMatrix.elements[5]*.5;
    const horizon=h/2+focal*Math.tan(camera.rotation.x);
    ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
    const phase=show?'night':document.body.dataset.phase;night=phase==='night';
    const sky=ctx.createLinearGradient(0,0,0,Math.max(1,horizon));
    sky.addColorStop(0,night?'#070a29':phase==='sunset'?'#ea8079':'#70c9ed');sky.addColorStop(1,night?'#433180':phase==='sunset'?'#ffdf9a':'#fff7db');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    ctx.fillStyle=show?'#252348':night?'#26413d':phase==='sunset'?'#b69052':'#94be60';ctx.fillRect(0,horizon,w,Math.max(0,h-horizon));
    if(night){ctx.fillStyle='#fff9db';for(let i=0;i<100;i++)ctx.fillRect((i*271)%w,(i*331)%Math.max(1,horizon),2,2);}
    const list=[];
    for(const g of scenery){
      if(g.name==='ground')continue;
      const p=project(g.position);if(!p)continue;
      list.push({i:roots.indexOf(g),p,size:g.scale.x/(g.name==='tree'||g.name==='wheel'?1:.95)});
    }
    list.sort((a,b)=>a.p.s-b.p.s);for(const e of list)sprite(e.i,e.p,e.size);
    if(night){ctx.fillStyle='#25165063';ctx.fillRect(0,0,w,h);}
  }
  function path(points,color){
    ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  function drawParade(cam,state,floats,audience,cast,t){
    begin(cam,true);
    const road=project({x:0,y:0,z:-5});
    if(road){ctx.fillStyle='#101735';ctx.fillRect(0,road.y-10,w,road.s*2);ctx.fillStyle='#30e3ff';ctx.fillRect(0,road.y+road.s*2-10,w,3);}
    if(state.paradeTime>=74){
      for(let j=0;j<4;j++){
        const r=(t*.65+j*.24)%1;
        ctx.fillStyle=['#ff7fea','#ffce62','#60f7ff','#e9edff'][j];
        for(let i=0;i<28;i++)ctx.fillRect(w*(j+.5)/4+Math.cos(i*2.4)*r*95,h*.26+Math.sin(i*2.4)*r*95,4,4);
      }
    }
    floats.forEach((f,i)=>{if(f.visible)image(i,{x:f.position.x,y:2.3,z:-5},12,Math.sin(t*6)*3);});
    audience.forEach(o=>actor(o));actor(cast,true);
    const p=project({x:0,y:0,z:state.stage==='EXIT_WALK'?16:3.2});
    if(p&&player.root.visible){ctx.strokeStyle='#ffde65';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(p.x,p.y,p.s,p.s*.31,0,0,7);ctx.stroke();}
    actor(player.root);
    if(state.stage==='PARADE_SHOW'){
      ctx.save();ctx.translate(w*.85,h*.86);ctx.rotate(-.26-Math.sin(state.stickSwing*Math.PI)*.7);
      ctx.shadowBlur=18;ctx.shadowColor=ctx.fillStyle=state.feverActive?'#ff64e1':'#35f7ff';ctx.fillRect(-6,-h*.26,12,h*.26);ctx.restore();
    }
  }
  function drawSafari(cam,state,animals,passengers,guideRig){
    begin(cam,false);
    const ride=['tour','briefing','arrive'].includes(state.phase);
    if(!ride&&state.phase!=='title'){
      image(4,{x:0,y:1.8,z:0},8);
      passengers.forEach(p=>actor(p.rig.root));actor(guideRig.root,true);actor(player.root);return;
    }
    const horizon=h/2+focal*Math.tan(cam.rotation.x);
    const delta=cam.rotation.y,forward=Math.cos(delta)>=0?1:-1;
    if(Math.abs(Math.cos(delta))>.14){
      const start=w/2+focal*Math.tan(delta),near=project({x:0,y:0,z:cam.position.z-3*forward});
      if(near)path([[start-4,horizon],[start+4,horizon],[near.x+5*near.s,near.y],[near.x-5*near.s,near.y]],'#525965');
    }
    for(let i=-6;i<=6;i++)for(const side of [-1,1]){
      const z=(Math.round(cam.position.z/14)+i)*14;
      sprite(1+(i+6)%5,project({x:side*19,y:0,z}),1.6);
    }
    const order=animals.map(a=>({a,p:project(a.worldCenter)})).filter(o=>o.p&&o.p.s>focal/60).sort((a,b)=>a.p.s-b.p.s);
    for(const {a,p} of order){
      if(a.isHammock){ctx.fillStyle='#d3a36b';ctx.fillRect(p.x-p.s*2,p.y+p.s*.6,p.s*4,p.s*.18);}
      image(['tiger','lion','bear','hyena'].indexOf(a.species),a.worldCenter,a.isHammock?4:5.3);
    }
    if(ride){ctx.fillStyle='#253341';ctx.fillRect(0,h*.93,w,h*.07);ctx.fillStyle='#e7ac48';ctx.fillRect(0,h*.93,w,5);}
  }
  return {drawParade,drawSafari};
}
