import {outfit} from '../wardrobe.mjs';
import {THREE as T} from '../everland-engine.js';

// Each root can be drawn independently in the lightweight view.
export function plaza(scene){
  const roots=[],materials=new Map(),lamps=[];
  const mint=0x24ad9e, navy=0x293850, cream=0xfff3d5, red=0xed625a, sun=0xffbe38,wood=0xa45c38;
  function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function root(name,x,z){const g=group(scene,x,0,z);g.name=name;roots.push(g);return g;}
  function mesh(g,geo,c,x,y,z){
    if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}));
    const m=new T.Mesh(geo,materials.get(c));m.position.set(x,y,z);g.add(m);return m;
  }
  const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,14,10),poly=new T.DodecahedronGeometry(1,0);
  function box(g,x,y,z,w,h,d,c){const m=mesh(g,cube,c,x,y,z);m.scale.set(w,h,d);return m;}
  function orb(g,x,y,z,w,h,d,c,hard=false){const m=mesh(g,hard?poly:sphere,c,x,y,z);m.scale.set(w,h,d);return m;}
  function drum(g,x,y,z,r,h,c,top=r,n=20){return mesh(g,new T.CylinderGeometry(top,r,h,n),c,x,y,z);}
  function ring(g,x,y,z,r,s,c){return mesh(g,new T.TorusGeometry(r,s,6,40),c,x,y,z);}
  function shadow(g,x,z,w,d){const m=orb(g,x,.035,z,w,.016,d,0x273e4b);m.material=shade;return m;}
  const shade=new T.MeshBasicMaterial({color:0x294e51,transparent:true,opacity:.18,depthWrite:false});
  const ground=root('ground',0,0);
  box(ground,0,-.21,0,80,.34,80,0x8ecb84);
  box(ground,0,-.04,0,5,.06,42,0xf3d49e);
  box(ground,0,-.034,1,46,.06,4.7,0xf3d49e);
  drum(ground,0,-.02,1,7.95,.04,0xf9e2b8,7.95,64);
  drum(ground,0,.002,1,7.63,.012,0xe7b984,7.63,64);
  drum(ground,0,.011,1,7.46,.01,0xf6d9a8,7.46,64);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    box(ground,Math.sin(a)*7.06,.02,1+Math.cos(a)*7.06,.28,.008,.28,i%2?0xffefd2:0xeebd84).rotation.y=a+.785;
  }
  for(let i=-8;i<=8;i++)for(const x of [-1,1]){
    if(Math.abs(i)>3)box(ground,x*2.22,.002,1+i*2,.14,.01,1.9,cream);
    if(Math.abs(i)>4)box(ground,i*2,0,1+x*2.08,1.9,.01,.14,cream);
  }
  let seed=77;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<320;i++){
    const x=rand()*38-19,z=rand()*37-18;
    if(Math.abs(x)>2.6&&Math.abs(z-1)>2.6&&Math.hypot(x,z-1)>8)orb(ground,x,-.021,z,.08+rand()*.12,.04,.075,i%2?0xb9dc78:0x6cb77a,true);
  }
  function tree(x,z,h,c){const g=root('tree',x,z);g.scale.setScalar(h);
    shadow(g,.35,.08,1.48,.98);drum(g,0,1,0,.27,2,wood,.19,8);
    orb(g,0,2.45,0,1.38,1.62,1.3,c,true);orb(g,-.33,3.19,0,1.05,1.18,1.05,c,true);
    orb(g,.61,2.47,.43,.88,1,.74,c,true);return g;
  }
  const leaves=[0x319b78,0x67ba6b,0x9bc954,0x4aae88,0xf89b9a];
  for(let i=-6;i<=6;i++)for(const side of [-1,1]){
    tree(i*3.15+rand(),side*((side>0?17.5:14)+rand()*4),.8+rand()*.7,leaves[Math.floor(rand()*5)]);
    tree(side*(14+rand()*4),i*2.4,.8+rand()*.7,leaves[Math.floor(rand()*4)]);
  }
  for(const [x,z,h,i] of [[-10.3,-4,1.13,1],[-8,-2,.86,4],[-11,6,1.1,0],[-9,8,.93,1],[10.3,-3,1,4],[10,5,1.18,1],[9.4,8,.93,0],[4,-10,1.2,2],[-3.4,-9,1.28,1],[-5.3,12.9,.82,4],[6.6,13,.88,1]])tree(x,z,h,leaves[i]);
  function flowers(x,z,n,angle=0){const g=root('flowers',x,z);g.rotation.y=angle;
    box(g,0,.16,0,n*.5+.3,.39,1,cream);
    for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.5;
      orb(g,a,.48,0,.5,.42,.5,i%2?0x349c69:0x66b851,true);
      for(let k=0;k<3;k++)orb(g,a+rand()*.38-.22,.76+rand()*.18,.33*rand(),.124,.14,.125,[sun,red,0xff90ba,cream][(k+i)%4],true);
    }
  }
  flowers(-6.3,-.76,10);flowers(-8,5.2,7,-.69);flowers(8.7,3.4,8,1.2);flowers(4.3,-3.6,6);flowers(3,9.8,6);flowers(-5,-6,8);
  const wheel=root('wheel',-7.35,-7.35);wheel.scale.setScalar(.83);wheel.rotation.y=.28;shadow(wheel,0,0,3,1.2);
  for(const x of [-1,1])box(wheel,x*.85,2,0,.24,4.7,.32,mint).rotation.z=x*.42;
  const spin=group(wheel,0,4,0),cabins=[];
  ring(spin,0,0,0,3.3,.115,red);ring(spin,0,0,0,2.86,.075,cream);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,c=[red,sun,mint,0x997de1][i%4];
    box(spin,0,0,0,.07,6.5,.07,cream).rotation.z=a;
    const g=group(spin,3.3*Math.cos(a),3.3*Math.sin(a),.13);cabins.push(g);
    box(g,0,-.27,0,.67,.62,.63,c);box(g,0,-.18,0,.69,.29,.65,0xd3f4fe);box(g,0,.03,0,.8,.13,.75,c);
  }
  orb(spin,0,0,.2,.57,.57,.26,sun);
  const shop=root('shop',6.4,-6.8);shop.rotation.y=-.22;shadow(shop,.36,.3,3.7,2.3);
  box(shop,0,1.5,0,5.2,3,3.5,0x42b9b0);box(shop,0,1.6,1.78,4.5,1.6,.11,cream);box(shop,0,1.6,1.87,4.3,1.39,.09,0x305267);
  for(const x of [-1.3,0,1.3]){
    box(shop,x,1.64,1.94,.08,1.42,.08,wood);
    box(shop,x,1.35,2,.56,.43,.25,x===0?red:sun);orb(shop,x,1.63,2,.31,.2,.21,cream);
  }
  box(shop,0,.92,2,5,.22,.78,wood);box(shop,0,3,0,5.7,.3,3.9,0xffb84d);
  for(let i=-5;i<=5;i++){
    const c=i%2?red:cream;
    box(shop,i*.5,2.8,1.92,.51,.14,1.48,c).rotation.x=.35;
    drum(shop,i*.5,2.51,2.6,.25,.15,c,.25,14).rotation.x=Math.PI/2;
  }
  drum(shop,0,3.63,0,3.95,1.15,0xd55353,1.89,4).rotation.y=Math.PI/4;
  drum(shop,0,4.61,0,.13,1.35,cream);
  box(shop,.5,5,0,1,.58,.09,sun);
  // A fan of inlaid bricks around the fountain and paving accents.
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;
    box(ground,Math.sin(a)*2.66,.024,Math.cos(a)*2.66-2.4,.45,.01,.61,i%2?0xeeb77e:0xffedc8).rotation.y=a;
  }
  for(const [x,z] of [[-2.7,2],[3.2,5.1],[2,2.1],[-5.2,4],[1.5,7],[-2.6,-5.3],[6,-1.5],[-1,1.7],[1.2,-6.5],[-1.8,5.7]]){
    for(let i=0;i<3;i++)box(ground,x+(i-1)*.43,.025,z+i%2*.28,.68,.012,.23,i===1?0xeac28c:0xffe4ba);
  }
  const fountain=root('fountain',0,-2.4);shadow(fountain,.1,.08,2.3,2.1);
  drum(fountain,0,.26,0,2,.52,0xb5aeac,2.14);drum(fountain,0,.57,0,2.25,.21,cream);
  drum(fountain,0,.7,0,1.98,.09,0x45c9e5);drum(fountain,0,1.2,0,.56,.96,cream,.34);
  drum(fountain,0,1.64,0,.52,.35,0xb5aeac,1.05);drum(fountain,0,1.83,0,1.12,.16,cream);
  drum(fountain,0,1.93,0,.98,.08,0x4ad1e0);orb(fountain,0,2.14,0,.29,.39,.29,sun);
  const drops=[];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,vec=(r,y)=>new T.Vector3(r*Math.cos(a),y,r*Math.sin(a));
    const curve=new T.CatmullRomCurve3([vec(.16,2.2),vec(.74,2.6),vec(1.34,2.2),vec(1.65,.8)]);
    mesh(fountain,new T.TubeGeometry(curve,14,.045,5),0x83e7f1,0,0,0);
    drops.push([orb(fountain,0,0,0,.088,.102,.088,0xd2ffff),curve]);
  }
  const bench=root('bench',-5.4,1);shadow(bench,0,.1,2,.8);
  for(const x of [-1.23,1.23]){
    box(bench,x,.67,-.39,.14,1.38,.14,navy);box(bench,x,.32,.35,.14,.64,.14,navy);box(bench,x,.91,0,.16,.11,.98,navy);
  }
  for(let i=0;i<3;i++)box(bench,0,.58,i*.28-.28,3.32,.14,.25,0xd48243);
  for(let i=0;i<2;i++)box(bench,0,.99+i*.34,-.41,3.32,.29,.14,0xe3964c);
  const steps=root('steps',5.9,6.1);
  for(let i=0;i<4;i++){
    const h=.25*(i+1);box(steps,0,h/2,.9-i*.6,3,h,.61,0xb09583);box(steps,0,h-.028,.9-i*.6,3.1,.056,.61,cream);
  }
  const parcel=root('parcel',-4.2,6.2);shadow(parcel,.05,0,.91,.68);
  box(parcel,0,.54,0,1.23,1.04,1.13,red);box(parcel,0,1.07,0,1.34,.25,1.23,0xff8578);
  box(parcel,0,.6,0,.23,1.22,1.26,sun);box(parcel,0,.6,0,1.36,1.22,.24,sun);
  for(const s of [-1,1])ring(parcel,s*.22,1.39,0,.24,.071,sun).scale.y=.7;
  const wall=root('wall',0,8.75);
  for(const x of [-1.45,1.45])box(wall,x,.55,0,.21,1.1,.21,wood);
  for(let i=0;i<2;i++)box(wall,0,.5+i*.42,0,3.6,.3,.14,i?red:cream);
  for(const [x,z] of [[-3.4,-3],[3.3,-3],[-7.66,1],[7.8,.5],[-7,7.6],[7.9,7.6]]){
    const l=root('lamp',x,z);shadow(l,.12,0,.48,.36);drum(l,0,1.43,0,.09,2.86,navy,.065);drum(l,0,.25,0,.23,.5,navy,.16);
    drum(l,0,2.97,0,.24,.58,cream,.32,6).material=lampMaterial();drum(l,0,3.38,0,.45,.3,navy,.05,6);
    orb(l,0,3.59,0,.102,.13,.102,sun);
  }
  function lampMaterial(){const m=new T.MeshBasicMaterial({color:cream});lamps.push(m);return m;}
  function buddy(name,x,z,coat,hat,fur){
    const g=root(name,x,z);shadow(g,0,0,.61,.39).name='shadow';
    const body=group(g);const feet=[];
    for(const s of [-1,1]){
      const foot=orb(body,s*.205,.16,.06,.182,.19,.255,navy);
      foot.name=s<0?'rightFoot':'leftFoot';feet.push(foot);
      orb(body,s*.416,.65,.045,.151,.265,.159,fur).name=s<0?'rightArm':'leftArm';
      orb(body,s*.414,1.62,0,.22,.23,.165,fur);orb(body,s*.414,1.62,.09,.136,.14,.101,0xde826c);
    }
    const jacket=orb(body,0,.65,0,.45,.51,.35,coat);orb(body,0,1.302,0,.618,.535,.52,fur);
    jacket.name='jacket';
    orb(body,0,1.19,.437,.302,.196,.134,cream);
    for(const s of [-1,1])orb(body,s*.23,1.37,.493,.048,.071,.044,navy);
    orb(body,0,1.25,.574,.074,.05,.046,navy);
    drum(body,0,.91,0,.45,.144,hat,.445);
    // Let fitting rooms swap the cap without changing the shared atlas or mesh order.
    const cap=group(body);cap.name='cap';
    orb(cap,0,1.73,0,.536,.31,.472,hat);orb(cap,0,1.69,.3,.574,.068,.43,hat);orb(cap,0,2.04,0,.09,.068,.09,coat);
    box(body,0,.678,-.315,.58,.57,.28,hat).name='backpack';
    box(body,0,.6,-.461,.44,.225,.051,coat).name='backpackPocket';
    return {g,body,feet};
  }
  const guide=buddy('guide',4.45,.72,0x216cb2,red,0xffdb9b),hero=buddy('hero',0,4,mint,sun,0xc88154);
  guide.g.rotation.y=-.32;
  hero.g.scale.setScalar(1.12);
  hero.equip=(root=hero.g,id)=>outfit(T,root,id);
  // Batch repeated static geometry within each root; keep animated parts independent.
  for (const g of roots.filter(o=>['ground','flowers','steps','shop'].includes(o.name))) {
    const batches=new Map();
    for (const m of g.children) {
      if (![cube,sphere,poly].includes(m.geometry) || m.material.transparent) continue;
      const key=m.geometry.uuid;
      if (!batches.has(key)) batches.set(key,[]);
      batches.get(key).push(m);
    }
    for (const parts of batches.values()) {
      if(parts.length<4)continue;
      const batch=new T.InstancedMesh(parts[0].geometry,new T.MeshLambertMaterial(),parts.length);
      parts.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);batch.setColorAt(i,m.material.color);g.remove(m);});
      g.add(batch);
    }
  }
  return {roots,hero,guide,parcel,spin,cabins,lamps,drops};
}
