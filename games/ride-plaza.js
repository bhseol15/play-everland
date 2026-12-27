import {create,THREE as T} from '../engine/everland-engine.js';
import {plaza} from '../engine/playground/plaza.js';
import frames from '../engine/playground/frames.js';

// The three simulations own their RAF, walking constraints and vehicle cameras.
// Use the engine's scene, adaptive renderer and park bridge without starting a second loop.
export function ridePlaza(id,canvas){
  let dirty=true;
  const game=create({id,canvas,flat:new URLSearchParams(location.search).get('flat')==='1',onTime:()=>dirty=true});
  const {scene,view,park,signal}=game;
  const {roots,hero,guide,spin,cabins,lamps,drops}=plaza(new T.Group());
  const atlas=new Image();
  if(!view.renderer)atlas.src=new URL('../engine/playground/plaza.webp',import.meta.url);
  const sprites=new Map();
  const [cx,cz,side]={lostvalley:[0,15,9],hurricane:[0,14,16],texpress:[-13,21,12]}[id];
  const points={wheel:[cx-side-10,cz-12,2.4],shop:[cx+side,cz+2,1.25],bench:[cx-side+2,cz+3,1],fountain:[cx-side,cz-4,1.3]};
  // Magic Land lies northwest of Hurricane. Keep the wheel behind the swing plane.
  if(id==='hurricane') points.wheel=[-32,-34,2.4];
  let n=0;
  for(const [i,g] of roots.entries()){
    let pos=points[g.name];
    if(g.name==='tree' && n<18){pos=[cx+(n%2?1:-1)*(side+5+n%3),cz+14-4*Math.floor(n/2),1.25];n++;}
    if(['lamp','flowers'].includes(g.name))pos=[cx+Math.sign(g.position.x)*(side-(g.name==='lamp'?3:2)),cz+g.position.z,1];
    if(!pos)continue;
    g.position.set(pos[0],.025,pos[1]);g.scale.setScalar(pos[2]);scene.add(g);sprites.set(g,i);
  }
  function bear(color,staff=false,scale=.78){
    const src=staff?guide.g:hero.g, g=src.clone();
    if(!staff)hero.equip(g,null);
    g.rotation.set(0,0,0);g.position.set(0,0,0);g.scale.setScalar(scale);
    const coat=g.getObjectByName('jacket');
    coat.material=coat.material.clone();coat.material.color.setHex(color);
    for(const name of ['leftArm','rightArm']){
      const arm=g.getObjectByName(name),joint=new T.Group();
      joint.position.copy(arm.position);joint.position.y+=.21;
      arm.parent.add(joint);joint.add(arm);arm.position.set(0,-.21,0);g.userData[name]=joint;
    }
    sprites.set(g,roots.indexOf(src));return g;
  }
  scene.add(hero.g);sprites.set(hero.g,roots.indexOf(hero.g));hero.g.visible=false;
  hero.g.scale.setScalar(.86);hero.equip();
  const toggle=document.createElement('button');toggle.hidden=true;toggle.textContent='1인칭';
  toggle.style.cssText='position:fixed;z-index:45;right:12px;top:45%;background:#17354bea;color:white;border:2px solid #fff9;border-radius:24px;padding:9px 13px;font:bold 13px system-ui;cursor:pointer';
  document.body.append(toggle);
  let first=false,last=performance.now(),count=0,step=0;
  toggle.onclick=()=>{first=!first;toggle.textContent=first?'곰 보기':'1인칭';};
  window.addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyV'&&!toggle.hidden)toggle.click();},{signal});
  function frame(camera,walking,eyeHeight=1.7){
    const now=performance.now();count++;
    if(now-last>=1000){view.sample(count*1000/(now-last));count=0;last=now;}
    if(dirty){
      dirty=false;scene.fog.near=65;scene.fog.far=240;
      lamps.forEach(m=>m.color.setHex(park.time.phase==='night'?0xffc252:0xfff7dc));
      api.lighting?.(park.time.phase);
    }
    spin.rotation.z=now*.00013;cabins.forEach(c=>c.rotation.z=-spin.rotation.z);
    drops.forEach(([drop,curve],i)=>curve.getPoint((now*.00082+i*.27)%1,drop.position));
    toggle.hidden=!walking;hero.g.visible=walking&&!first;
    if(!hero.g.visible)return;
    const p=camera.position,g=hero.g,dx=p.x-g.position.x,dz=p.z-g.position.z,d=Math.hypot(dx,dz);
    const yaw=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').y;
    if(d>1)g.rotation.y=yaw+Math.PI;else if(d>.0001)g.rotation.y=Math.atan2(dx,dz);
    step+=d*3;const swing=d>.0001?Math.sin(step):0;
    g.position.set(p.x,p.y-eyeHeight+.075*Math.abs(swing),p.z);
    hero.feet.forEach((f,i)=>f.position.z=.06+(i?1:-1)*swing*.18);
    const back=camera.aspect<.8?4.9:3.8;
    p.x+=Math.sin(yaw)*back;p.z+=Math.cos(yaw)*back;p.y+=1.25;
    camera.rotation.set(-.33+camera.rotation.x*.28,yaw,0,'YXZ');
  }
  function stamp(ctx,i,x,y,s){
    if(!atlas.naturalWidth)return;
    const [u,v,w,h,ox,oy,unit]=frames[i];ctx.drawImage(atlas,u,v,w,h,x+s*ox,y+s*oy,w*s/unit,h*s/unit);
  }
  function projectSprites(project){
    for(const [obj,i] of sprites){
      let root=obj;while(root.visible&&root.parent)root=root.parent;
      if(root!==scene)continue;
      const a=new T.Vector3().setFromMatrixPosition(obj.matrixWorld);
      project({a,b:a,width:new T.Vector3().setFromMatrixScale(obj.matrixWorld).x,stamp:i});
    }
  }
  function quit(){if(!park.quit()&&parent===window)location.href='../../index.html';}
  const replay=document.getElementById('btn-replay');
  if(replay){const exit=replay.cloneNode(false);exit.id='ride-map';exit.textContent='지도로 돌아가기';exit.onclick=quit;replay.after(exit);}
  const api={view,scene,park,frame,bear,quit,stamp,projectSprites,
    render(camera){if(view.renderer)view.renderer.render(scene,camera);else paint(view.ctx,camera,scene,sprites,projectSprites,stamp,park.time.phase);},
    forget(obj){sprites.delete(obj);}};
  return api;
}

// Software view: project the actual moving vehicle, animal and station geometry.
// Approximate curved surfaces with ellipses and rigid structures with box faces.
function paint(ctx,cam,scene,sprites,projectSprites,stamp,phase){
  scene.updateMatrixWorld();cam.updateMatrixWorld();
  const {width:w,height:h}=ctx.canvas,f=h*.5*cam.projectionMatrix.elements[5],list=[];
  const inv=cam.matrixWorldInverse,matrix=new T.Matrix4();
  ctx.fillStyle=scene.background.getStyle();ctx.fillRect(0,0,w,h);
  const horizon=h/2+f*Math.tan(new T.Euler().setFromQuaternion(cam.quaternion,'YXZ').x);
  ctx.fillStyle=phase==='night'?'#31444c':'#a9be75';ctx.fillRect(0,horizon,w,Math.max(0,h-horizon));
  const point=v=>[w/2-v.x*f/v.z,h/2+v.y*f/v.z];
  projectSprites(({a,width,stamp})=>{a.applyMatrix4(inv);if(a.z<-.3)list.push({z:a.z,stamp,p:point(a),s:-width*f/a.z});});
  const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
  function visit(o){
    if(!o.visible||sprites.has(o))return;
    o.children.forEach(visit);
    if(!o.isMesh||!o.material.color)return;
    const geo=o.geometry;if(!geo.boundingBox)geo.computeBoundingBox();
    matrix.multiplyMatrices(inv,o.matrixWorld);
    const box=geo.boundingBox,c=box.getCenter(new T.Vector3()).applyMatrix4(matrix);
    const size=box.getSize(new T.Vector3()).multiply(new T.Vector3().setFromMatrixScale(matrix));
    const r=Math.max(size.x,size.y,size.z);
    if(r>150||c.z>r||c.z< -140||Math.abs(c.x)>-c.z*w/(2*f)+r||Math.abs(c.y)>-c.z*h/(2*f)+r||r*f< -c.z)return;
    const color=o.material.color.getStyle();
    if(!['BoxGeometry','PlaneGeometry'].includes(geo.type)){
      const disc=geo.type==='CircleGeometry'||geo.type==='RingGeometry'||geo.type==='TorusGeometry';
      if(c.z<-.25){
        const scale=-f/(2*c.z),radius=scale*Math.max(size.x,size.z);
        const tilt=Math.min(1,Math.max(.04,Math.abs(o.matrixWorld.elements[9]) * Math.abs(cam.position.y-o.matrixWorld.elements[13])/-c.z));
        list.push({z:c.z,color,p:point(c),rx:radius,ry:disc?radius*tilt:size.y*scale,ring:disc&&geo.type!=='CircleGeometry'});
      }
      return;
    }
    const vertices=Array.from({length:8},(_,i)=>new T.Vector3((i&1?box.max:box.min).x,(i&2?box.max:box.min).y,(i&4?box.max:box.min).z).applyMatrix4(matrix));
    for(const face of faces){
      const pts=face.map(i=>vertices[i]);
      if(pts.every(p=>p.z<-.08))list.push({z:pts.reduce((s,p)=>s+p.z,0)/4,color,poly:pts.map(point),art:o.material.map?.image});
      if(geo.type==='PlaneGeometry')break;
    }
  }
  visit(scene);
  for(const a of list.sort((a,b)=>a.z-b.z)){
    if(a.stamp!=null){stamp(ctx,a.stamp,...a.p,a.s);continue;}
    ctx.fillStyle=a.color;ctx.beginPath();
    if(a.poly){
      if(a.art){const xs=a.poly.map(p=>p[0]),ys=a.poly.map(p=>p[1]);ctx.drawImage(a.art,Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));continue;}
      for(const p of a.poly)ctx.lineTo(...p);
    }else ctx.ellipse(...a.p,a.rx,a.ry,0,0,Math.PI*2);
    if(a.ring){ctx.lineWidth=Math.max(2,a.rx*.08);ctx.strokeStyle=a.color;ctx.stroke();}else ctx.fill();
  }
  if(phase==='night'||phase==='sunset'){ctx.fillStyle=phase==='night'?'#12255b55':'#ff832724';ctx.fillRect(0,0,w,h);}
}
