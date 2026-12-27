import {THREE as T} from '../../engine/everland-engine.js';
import frames from '../../engine/playground/frames.js';

// Use the very same camera as the scoring ray. poses.webp contains the game's
// 24 panda poses in roster order followed by five visitors (6 columns, 3.6 m/tile).
export async function photoView({view,park},plaza,pandas,visitors){
  const {ctx:c,pov:cam}=view,atlas=new Image(),poses=new Image();
  atlas.src=new URL('../../engine/playground/plaza.webp',import.meta.url);
  poses.src=new URL('./poses.webp',import.meta.url);
  await Promise.all([atlas.decode(),poses.decode()]);
  const cell=poses.width/6,hero=plaza.roots.indexOf(plaza.player),guide=plaza.roots.findIndex(g=>g.name==='guide');
  const tree=plaza.roots.findIndex(g=>g.name==='tree');
  let count=0;
  const starts=pandas.map(p=>{const start=count;count+=p.poses.length;return start;});
  const v=new T.Vector3();let w,h,f;
  function project(x,y,z){
    v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);
    if(v.z>-.28||v.z< -60)return null;
    const s=-f/v.z;return {x:w*.5+v.x*s,y:h*.5-v.y*s,s};
  }
  function ellipse(x,y,a,b,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();}
  function line(a,b,width,color){
    if(!a||!b)return;
    c.strokeStyle=color;c.lineWidth=width*(a.s+b.s)*.5;
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  }
  function tile(i,p){
    const size=3.6*p.s;
    c.drawImage(poses,(i%6)*cell,Math.floor(i/6)*cell,cell,cell,p.x-size/2,p.y-size/2,size,size);
  }
  function sprite(i,p,scale){
    const [x,y,a,b,ox,oy,k]=frames[i],s=p.s*scale;
    c.drawImage(atlas,x,y,a,b,p.x+ox*s,p.y+oy*s,a*s/k,b*s/k);
  }
  // Clip the path and habitat rectangles against the near plane before projection.
  function floor(x1,x2,z1,z2,color){
    const points=[[x1,z1],[x2,z1],[x2,z2],[x1,z2]].map(([x,z])=>new T.Vector3(x,0,z).applyMatrix4(cam.matrixWorldInverse));
    c.fillStyle=color;c.beginPath();
    const add=p=>c.lineTo(w/2-f*p.x/p.z,h/2+f*p.y/p.z);
    points.forEach((p,i)=>{
      const prev=points[(i+3)%4];
      if((p.z<-.12)!==(prev.z<-.12))add(prev.clone().lerp(p,(-.12-prev.z)/(p.z-prev.z)));
      if(p.z<-.12)add(p);
    });c.closePath();c.fill();
  }
  return t=>{
    w=view.w;h=view.h;f=h*cam.projectionMatrix.elements[5]*.5;
    cam.updateMatrixWorld();c.setTransform(view.dpr,0,0,view.dpr,0,0);
    const phase=park.time.phase;
    const horizon=h*.5+f*Math.tan(cam.rotation.x);
    const sky=c.createLinearGradient(0,0,0,Math.max(1,horizon));
    sky.addColorStop(0,{day:'#83dafa',morning:'#a1dfef',sunset:'#df7883',night:'#14294a'}[phase]);
    sky.addColorStop(1,phase==='night'?'#50638d':phase==='sunset'?'#ffc88e':'#e6ffe4');
    c.fillStyle=sky;c.fillRect(0,0,w,h);c.fillStyle='#91bc6b';c.fillRect(0,horizon,w,Math.max(0,h-horizon));
    floor(-19,-4,-12,12,'#abc568');floor(-19,-4,-40,-12,'#82b25b');floor(-19,-4,-68,-40,'#75bc72');
    floor(-4,4,-69,13,'#f3d49e');
    for(const x of [-3.75,3.75])floor(x-.07,x+.07,-69,13,'#d4a365');
    const layers=[];
    function layer(x,y,z,draw){const p=project(x,y,z);if(p&&p.x>-6*p.s&&p.x<w+6*p.s)layers.push({p,draw});}
    for(const {g,index} of plaza.scenery){
      if(g.name==='ground')continue;
      layer(g.position.x,0,g.position.z,p=>sprite(index,p,g.name==='wheel'?1.8:1));
    }
    for(let z=-65;z<13;z+=3){
      layer(-15,0,z,p=>{
        for(let i=-2;i<=2;i++){
          const x=p.x+i*p.s*.33,y=p.y-p.s*(3.7+Math.sin(z+i)*.7);
          c.fillStyle='#397646';c.fillRect(x,y,.09*p.s,p.y-y);
          for(let k=0;k<4;k++)ellipse(x+Math.sin(k*3+i)*.31*p.s,y+k*.62*p.s,.5*p.s,.22*p.s,k%2?'#589e50':'#77b441');
        }
      });
    }
    for(let z=-68;z<13;z++){
      layer(-4,0,z,p=>{
        const a=project(-4,.85,z),b=project(-4,.85,z+1);
        line(a,b,.12,'#834626');line(a,p,.11,'#693f2c');
      });
      if(z>=-57&&z< -49)layer(-8.2,1.85,z,p=>{line(p,project(-8.2,1.85,z+1),.24,'#8d522d');if(z%3===0)line(p,project(-8.2,0,z),.14,'#72412b');});
      if(z>=-7&&z< -2)layer(-9.4,.32,z,p=>line(p,project(-9.4,.32,z+1),.62,'#a86534'));
    }
    for(const [z,text,color] of [[-12,'야외 방사장','#0369a1'],[-40,'레서판다 구역','#b74a1d'],[-66,'출구 · 앨범','#047857']]){
      layer(0,3.7,z,p=>{c.fillStyle=color;c.fillRect(p.x-2.4*p.s,p.y-.55*p.s,4.8*p.s,1.1*p.s);c.fillStyle='white';c.textAlign='center';c.font=`${p.s*.5}px Jua, sans-serif`;c.fillText(text,p.x,p.y+.16*p.s);});
    }
    layer(-10.6,0,-25,p=>{line(p,project(-10.6,4,-25),.6,'#71442b');sprite(tree,p,.9);});
    layer(-9,.55,-31.5,p=>ellipse(p.x,p.y,1.8*p.s,.68*p.s,'#687984'));
    layer(-8.6,.4,-18.2,p=>line(project(-8.6,.4,-20),project(-8.6,.4,-16.4),.75,'#985530'));
    layer(-11.2,.45,-34.2,p=>ellipse(p.x,p.y,p.s*.45,p.s*.45,'#fd5261'));
    pandas.forEach((animal,i)=>{
      if(!animal.isActive)return;
      const {x,y,z}=animal.mesh.position;
      layer(x,y+.9,z,p=>{
        ellipse(p.x,p.y+.87*p.s,p.s*.65,p.s*.11,'#22432155');
        const shift=Math.sin(t*3+i)*.018*p.s;
        tile(starts[i]+animal.poseIdx,{...p,y:p.y+shift});
      });
    });
    visitors.forEach((g,i)=>layer(g.position.x,g.position.y+.9,g.position.z,p=>tile(count+i,p)));
    for(const g of plaza.guides)layer(g.position.x,0,g.position.z,p=>sprite(guide,p,.8));
    const player=plaza.player;
    if(player.visible){
      const a=Math.round((player.rotation.y-cam.rotation.y)*4/Math.PI);
      layer(player.position.x,player.position.y,player.position.z,p=>sprite(hero+(a%8+8)%8,p,.76));
    }
    layers.sort((a,b)=>a.p.s-b.p.s);for(const {p,draw} of layers)draw(p);
    c.fillStyle={morning:'#f9e1890a',day:'#fffef405',sunset:'#ef734828',night:'#16244777'}[phase];c.fillRect(0,0,w,h);
  };
}
