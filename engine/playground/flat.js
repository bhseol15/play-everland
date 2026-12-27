import frames from './frames.js';
// Pre-rendered from the same meshes and camera. Only the view is replaced.
export async function flat(game,models,state){
  const img=new Image();img.src=new URL('./plaza.webp',import.meta.url);await img.decode();
  const {view,world}=game;
  const layers=models.roots.map((g,i)=>({g,i}));
  if(frames.length!==layers.length+7)throw Error('광장 이미지와 모델 버전이 다릅니다.');
  let last;
  return (ctx,t)=>{
    const {w,h,scale}=view,p=world.player;
    const key=[p.x,p.y,p.z,p.angle,state.carrying,game.park.time.phase,view.layout].join('|');
    if(last===key && !game.stats.moving)return;
    last=key;
    ctx.fillStyle='#94c980';ctx.fillRect(0,0,w,h);
    function draw(index,x,y,s){const [sx,sy,sw,sh,ox,oy,unit]=frames[index];ctx.drawImage(img,sx,sy,sw,sh,x+ox*s,y+oy*s,sw*s/unit,sh*s/unit);}
    for(const item of layers){const {g}=item;item.depth=g.name==='ground'?-100:g.position.z;}
    layers.sort((a,b)=>a.depth-b.depth);
    for(const {i,g} of layers){
      if(!g.visible)continue;
      const {x,y}=view.project(g.position.x,g.position.y,g.position.z);
      if(g===models.hero.g){const a=(Math.round(p.angle*4/Math.PI)%8+8)%8;
        draw(i+a,x,y+models.hero.body.position.y*-scale,scale);
        if(state.carrying)draw(models.roots.indexOf(models.parcel),x+scale*.33,y-scale*.5,scale*.45);
      }else draw(i,x,y,scale);
    }
    const phase=game.park.time.phase;
    ctx.fillStyle={morning:'#fff1a308',day:'#d3faff12',sunset:'#ed664751',night:'#0f225894'}[phase];ctx.fillRect(0,0,w,h);
    if(phase==='night'||phase==='sunset')for(const {g} of layers)if(g.name==='lamp'){
      const {x,y}=view.project(g.position.x,3,g.position.z);const r=scale*(1.5+.09*Math.sin(t*2));
      const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'#ffefae');glow.addColorStop(.22,'#ffcb6e75');glow.addColorStop(1,'#ffbc5600');ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
  };
}
