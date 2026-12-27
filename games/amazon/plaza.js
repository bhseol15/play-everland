import {THREE as T} from '../../engine/everland-engine.js';
import {plaza} from '../../engine/playground/plaza.js';

// Keep the shared model and atlas order intact. The river runs around the plaza.
export function riverPark(scene){
  const {roots,hero,guide,lamps,drops,spin,cabins}=plaza(new T.Group());
  const places={ground:[0,23],shop:[9,14],bench:[-6,29],wheel:[-13,13],fountain:[-7,20]};
  const scenery=[];
  for(const g of roots){
    const {x,z}=g.position;
    let place=places[g.name];
    if(g.name==='tree'){
      if(Math.abs(x)<9||z< -12||z>16)continue;
      place=[x,z+23];
    }
    if(['lamp','flowers'].includes(g.name))place=[Math.sign(x)*(Math.abs(x)+1),z+24];
    if(!place)continue;
    g.position.set(place[0],0,place[1]);
    if(g.name==='ground')g.scale.set(.65,1,.65);
    if(g.name==='wheel')g.scale.setScalar(1.65);
    scene.add(g);scenery.push(g);
  }
  const variants=new Map();
  function tint(m,color){
    const key=m.material.uuid+':'+color;
    if(!variants.has(key)){
      const mat=m.material.clone();mat.color.setHex(color);variants.set(key,mat);
    }
    m.material=variants.get(key);
  }
  function bear(role,profile,seated=false){
    const g=(role==='guide'?guide:hero).g.clone();
    if(role==='hero')hero.equip(g);
    const part=name=>g.getObjectByName(name);
    g.position.set(0,0,0);g.rotation.y=0;g.scale.setScalar(seated?.63:.8);
    if(profile){
      tint(part('jacket'),profile.color);
      const color=profile.hat&&profile.hat!==0xfacc15?profile.hat:profile.color;
      part('cap').children.forEach(m=>tint(m,color));
      tint(part('backpack'),color);
    }
    // Shoulder pivots let the cast dance and passengers react to splashes.
    const body=part('jacket').parent;
    for(const [name,x] of [['leftArm',-.416],['rightArm',.416]]){
      const arm=part(name),pivot=new T.Group();
      pivot.position.set(x,.87,.045);body.add(pivot);pivot.add(arm);arm.position.set(0,-.22,0);
      g.userData[name]=pivot;
    }
    if(seated){
      body.position.y=.32;part('shadow').visible=false;
      for(const name of ['leftFoot','rightFoot'])part(name).position.z=.43;
      if(role==='hero')part('backpack').visible=part('backpackPocket').visible=false;
    }
    return g;
  }
  const player=bear('hero'),passenger=bear('hero',null,true);
  scene.add(player);player.visible=false;
  const feet=['leftFoot','rightFoot'].map(n=>player.getObjectByName(n));
  function wait(z,bob,now){
    player.position.set(0,bob+.025,z);player.rotation.y=Math.PI;
    feet.forEach((foot,i)=>foot.position.z=.06+(i?1:-1)*(bob?Math.sin(now*.012)*.2:0));
  }
  function update(t,state,first,boat){
    spin.rotation.z=t*.105;cabins.forEach(g=>g.rotation.z=-spin.rotation.z);
    drops.forEach(([m,c],i)=>c.getPoint((t*.84+i*.27)%1,m.position));
    player.visible=state.stage==='waiting'&&!first;
    const aboard=state.stage==='riding'||state.stage==='disembark';
    passenger.visible=aboard&&(!first||state.stage==='disembark');
    if(passenger.visible){
      if(passenger.parent!==boat.group)boat.group.add(passenger);
      const seat=boat.npcMeshes[state.selectedSeat];
      passenger.position.copy(seat.position);passenger.rotation.copy(seat.rotation);
    }
  }
  return {roots,scenery,lamps,bear,wait,update};
}
