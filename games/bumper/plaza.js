import {THREE as T} from '../../engine/everland-engine.js';
import {plaza} from '../../engine/playground/plaza.js';
import frames from '../../engine/playground/frames.js';

// Keep the original root order: it is also the sprite index in the Playground atlas.
export function bumperPark(){
  const models=plaza(new T.Group());
  const {hero,guide,roots,lamps,spin,cabins,drops}=models;
  const index=name=>roots.findIndex(g=>g.name===name);
  const atlas=new Image();
  atlas.src=new URL('../../engine/playground/plaza.webp',import.meta.url);
  const ready=()=>atlas.complete && atlas.naturalWidth>0;
  // Keep yellow exclusive to the player. Recolour just the cap once per guest frame.
  const caps=new Map();
  function guestFrame(sx,sy,w,h,coat){
    const key=`${sx}:${sy}:${coat}`;
    if(caps.has(key))return caps.get(key);
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d');ctx.drawImage(atlas,sx,sy,w,h,0,0,w,h);
    const image=ctx.getImageData(0,0,w,Math.floor(h*.45)),d=image.data;
    const color=new T.Color(coat);
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2];
      if(g<r*.62||g<b*1.5||g>r)continue;
      d[i]=r*color.r;d[i+1]=r*color.g;d[i+2]=r*color.b;
    }
    ctx.putImageData(image,0,0);caps.set(key,c);return c;
  }
  function sprite(ctx,name,x,y,scale,angle=0,coat=null){
    if(!ready())return;
    const direction=name==='hero'?(Math.round(angle*4/Math.PI)%8+8)%8:0;
    const [sx,sy,w,h,ox,oy,unit]=frames[index(name)+direction];
    const dest=[x+ox*scale,y+oy*scale,w*scale/unit,h*scale/unit];
    if(coat)ctx.drawImage(guestFrame(sx,sy,w,h,coat),...dest);
    else ctx.drawImage(atlas,sx,sy,w,h,...dest);
  }
  function landscape(ctx,w,h){
    if(!ready())return;
    const scale=w/20;
    sprite(ctx,'ground',w/2,h*.56,Math.max(w/28,h/20));
    for(let n=0;n<=10;n++)sprite(ctx,'tree',n*w/10,h*.21,scale*.83);
    sprite(ctx,'wheel',w*.17,h*.29,scale*.76);
    sprite(ctx,'shop',w*.86,h*.27,scale*.86);
    sprite(ctx,'flowers',w*.15,h*.32,scale);
    sprite(ctx,'lamp',w*.72,h*.35,scale);
  }
  atlas.onload=()=>{
    for(const c of document.querySelectorAll('[data-bear]')){
      const [x,y,w,h]=frames[index(c.dataset.bear)];
      c.width=w;c.height=h;c.getContext('2d').drawImage(atlas,x,y,w,h,0,0,w,h);
    }
    const c=document.getElementById('plazaBackdrop');
    landscape(c.getContext('2d'),c.width,c.height);
    document.body.classList.add('atlas');
  };

  // Bake each pose into the ride's vertex-colour buffer, not 20+ draws per guest.
  // Playground faces +Z; the vehicle's local forward axis is +X.
  function actor(batch,parent,role,{coat,seat=false,bag=false}={}){
    const body=(role==='guide'?guide.body:hero.body).clone();
    if(role==='hero')hero.equip(body);
    const root=new T.Group();parent.add(root);
    const size=seat?16:role==='hero'?20:18;
    const pose=new T.Group();pose.rotation.y=Math.PI/2;pose.scale.setScalar(size);root.add(pose);
    const parts=[[],[]];
    body.updateMatrixWorld(true);
    body.traverseVisible(m=>{
      if(!m.isMesh)return;
      const pack=m.name==='backpack'||m.name==='backpackPocket';
      if(pack&&!bag)return;
      const p=new T.Vector3().setFromMatrixPosition(m.matrixWorld);
      const n=m.name;
      if(seat&&n.endsWith('Foot')){p.y=.09;p.z=.38;}
      if(seat&&n.endsWith('Arm')){p.y=.59;p.z=.25;}
      let color=m.material.color.getHex();
      if(coat && (n==='jacket'||m.parent.name==='cap'))color=coat;
      parts[Number(pack)].push([m.geometry,color,...p.toArray(),...m.scale.toArray(),seat&&n.endsWith('Arm')?-.95:0]);
    });
    const bake=list=>batch(pose,({part})=>list.forEach(args=>part(...args)));
    bake(parts[0]);
    if(bag)root.userData.bag=bake(parts[1]);
    return root;
  }

  function decorate(scene,lineScene){
    const positions={wheel:[340,-170,55],shop:[1060,-135,38],bench:[745,-28,27],fountain:[660,420,25]};
    const fountain=roots[index('fountain')];
    let flower=0,lamp=0;
    const queue=new T.Group();lineScene.add(queue);
    queue.position.y=-1;queue.scale.setScalar(31);
    for(const g of roots){
      const {x,z}=g.position;
      if(g.name==='ground'){queue.add(g);continue;}
      let place=positions[g.name];
      if(g.name==='tree'){
        if(Math.abs(x)<14 && Math.abs(z)<14)continue;
        place=[660+x*57,420+z*48,38];
      }else if(g.name==='flowers')place=[145+flower++*206,-12,30];
      else if(g.name==='lamp'){
        place=[110+(lamp%3)*550,lamp<3?-10:875,33];lamp++;
      }
      if(!place)continue;
      const [px,pz,s]=place;
      g.position.set(px,g===fountain?16:0,pz);g.scale.multiplyScalar(s);scene.add(g);
      if(g.name==='wheel'||g.name==='shop'||g.name==='lamp'&&lamp<=2){
        const copy=g.clone();copy.scale.setScalar(.9);
        copy.position.set(g.name==='wheel'?-6:g.name==='shop'?6:lamp===1?-3.4:3.4,0,-5.7);
        queue.add(copy);
      }
    }
    return fountain;
  }
  function animate(t){
    spin.rotation.z=t*.09;
    cabins.forEach(g=>g.rotation.z=-spin.rotation.z);
    drops.forEach(([drop,curve],i)=>curve.getPoint((t*.84+i*.27)%1,drop.position));
  }
  function lights(phase){lamps.forEach(m=>m.color.setHex(phase==='night'?0xffce63:0xfff5d6));}
  return {actor,decorate,animate,lights,sprite,landscape,ready};
}
