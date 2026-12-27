import './sound.js';
import * as THREE from './vendor/three-r128.js';
import {World, distance} from './core/world.js';
import {View} from './core/view.js';
import {controls} from './core/controls.js';
import {connectPark} from './core/park.js';
export {THREE,World};
export const version='1.2.0';

// One instance per game. Game-specific models, rules and UI are supplied by the caller.
export function create({canvas,id,stick,run,onBack,onMiss,onLoss,...options}){
  if(!canvas || !id)throw Error('canvas and id required');
  const life=new AbortController(),signal=life.signal;
  const scene=new THREE.Scene(), world=new World(options);
  const view=new View(canvas,scene,signal,{...options,onLoss});
  const park=connectPark({id,signal,change:time=>{globalThis.ParkAudio?.phase(time.phase);view.phase(time.phase);options.onTime?.(time);}});
  let paused=false,frame=0,last=0,elapsed=0,frames=0,period=0,stuck=0;
  const stats={fps:0,gamepad:false,moving:false};
  function act(type='use'){
    if(paused || signal.aborted)return;
    if(type==='back'){if(world.seat)world.stand();else onBack?.();return;}
    if(!world.interact())onMiss?.();
  }
  const input=controls({canvas,stick,run,signal,action:act,look:(x,y)=>{if(!paused)view.look(x,y);},tap:(x,y)=>{
    if(paused||world.seat)return;
    if(options.onTap?.(x,y)===true)return;
    if(view.first){if(options.tapToUse!==false)act();return;}
    const q=view.ground(x,y);if(q && world.free(q)){world.destination=q;stuck=0;}
  }});
  function tick(now){
    const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
    frame=requestAnimationFrame(tick);
    if(paused){draw();return;} // keep the scene visible behind dialogs
    elapsed+=dt;frames++;if(!period)period=now;
    if(now-period>=1000){stats.fps=Math.round(frames*1000/(now-period));period=now;frames=0;view.sample(stats.fps);}
    const p=world.player,control=input.read(dt),angle=view.yaw,step=dt*(control.run?6.2:3.5);
    stats.gamepad=control.pad;
    let dx=step*(control.x*Math.cos(angle)+control.z*Math.sin(angle)),dz=step*(control.z*Math.cos(angle)-control.x*Math.sin(angle));
    if(control.x||control.z)world.destination=null;
    if(world.destination){const q=world.destination,d=distance(p,q);
      if(d<.05)world.destination=null;else{dx=(q.x-p.x)*Math.min(1,step/d);dz=(q.z-p.z)*Math.min(1,step/d);}}
    const oldX=p.x,oldZ=p.z;
    world.move(dx,dz);stats.moving=oldX!==p.x||oldZ!==p.z;
    if(world.destination){stuck=stats.moving?0:stuck+dt;if(stuck>.16)world.destination=null;}
    view.follow(p,world.seat);api.update?.(dt,elapsed);
    draw();
  }
  function draw(){
    if(view.renderer)view.renderer.render(scene,view.camera);
    else if(api.drawFlat){view.ctx.setTransform(view.dpr,0,0,view.dpr,0,0);api.drawFlat(view.ctx,elapsed);}
  }
  function pause(value){paused=value;input.reset();last=period=frames=0;}
  function dispose(){
    if(signal.aborted)return;cancelAnimationFrame(frame);
    const resources=new Set();scene.traverse(o=>{if(o.geometry)resources.add(o.geometry);
      for(const m of [o.material].flat().filter(Boolean)){resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);}});
    resources.forEach(r=>r.dispose());scene.clear();life.abort();
  }
  window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();},{signal});
  document.addEventListener('visibilitychange',()=>{last=period=frames=0;},{signal});
  const api={scene,world,view,park,stats,signal,act,pause,dispose,update:null,drawFlat:null,
    start(){if(!view.renderer&&!api.drawFlat)throw Error('WebGL 미지원: drawFlat 함수를 지정하세요.');
      if(!frame&&!signal.aborted)frame=requestAnimationFrame(tick);return api;},
    reset(){world.reset();view.first=false;view.yaw=0;view.pitch=.57;input.reset();}};
  return api;
}
