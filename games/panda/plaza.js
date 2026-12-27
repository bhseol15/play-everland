import {THREE as T} from '../../engine/everland-engine.js';
import {plaza} from '../../engine/playground/plaza.js';

export function pandaPark(scene){
  const {roots,hero,guide,spin,cabins,lamps,drops}=plaza(new T.Group());
  const scenery=[],guides=[];
  const place={ground:[10,-27],wheel:[17,-33],shop:[11,-18],bench:[7,-24],fountain:[10,-30]};
  function add(g,x,z,index=roots.indexOf(g)){
    g.position.set(x,g.name==='ground'?-.13:0,z);
    scene.add(g);scenery.push({g,index});
  }
  for(const g of roots){
    const {x,z}=g.position;
    if(place[g.name])add(g,...place[g.name]);
    else if(g.name==='tree'){
      const side=x<0?-1:1;
      add(g,side<0?-19-Math.abs(x)*.26:12+x*.5,2*z-27);
    }else if(g.name==='lamp'||g.name==='flowers'){
      add(g,5.6+Math.abs(x)*.13,z*2.25+(x<0?-16:-47));
    }
  }
  // Extend the plaza lawn to cover both ends of the walking route.
  const lawn=new T.Mesh(new T.PlaneGeometry(160,180),new T.MeshLambertMaterial({color:0x8ecb84}));
  lawn.rotation.x=-Math.PI/2;lawn.position.set(0,-.24,-27);scene.add(lawn);
  const player=hero.g;hero.equip();player.scale.setScalar(.83);player.rotation.y=Math.PI;
  scene.add(player);player.visible=false;
  const visitor=color=>{
    const g=player.clone();hero.equip(g,null);g.visible=true;g.scale.setScalar(.75);
    const dye=m=>{m.material=m.material.clone();m.material.color.setHex(color);};
    dye(g.getObjectByName('jacket'));dye(g.getObjectByName('backpack'));
    g.getObjectByName('cap').children.forEach(dye);
    return g;
  };
  function staff(){
    const g=guide.g.clone();g.scale.setScalar(.8);guides.push(g);return g;
  }
  let lastX,lastZ;
  function follow(cam,state,first,t){
    const {yaw,pitch,playerPos:{x,y,z}}=state;
    player.visible=!first;
    const dx=x-lastX,dz=z-lastZ;lastX=x;lastZ=z;
    const moving=Math.hypot(dx,dz)>.0001;
    const step=moving?Math.sin(t*13):0;
    player.position.set(x,.02+Math.abs(step)*.07,z);
    player.rotation.y=moving?Math.atan2(dx,dz):yaw+Math.PI;
    hero.feet[0].position.z=.06+step*.18;hero.feet[1].position.z=.06-step*.18;
    if(first){cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ');}
    else {
      const d=cam.aspect<.8?4.7:4.1;
      cam.position.set(x+d*Math.sin(yaw),3.25,z+d*Math.cos(yaw));
      cam.rotation.set(-.36+pitch*.36,yaw,0,'YXZ');
    }
  }
  function update(t,phase){
    spin.rotation.z=t*.1;cabins.forEach(g=>g.rotation.z=-spin.rotation.z);
    drops.forEach(([m,c],i)=>c.getPoint((t*.84+i*.27)%1,m.position));
    lamps.forEach(m=>m.color.setHex(phase==='night'?0xffc758:0xfff6cf));
  }
  return {roots,scenery,player,guides,visitor,guide:staff,follow,update};
}
