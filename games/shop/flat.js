import frames from '../../engine/playground/frames.js';

// Playground roots retain the baked frame order. fitting.webp adds 5 looks ×
// 8 directions (256px) and the 16 catalog models in order (128px).
export async function flatShop(game,models,state,catalog,queue,guests,cashier){
  const {world,view}=game;
  const [atlas,extras]=await Promise.all(['../../engine/playground/plaza.webp','./fitting.webp'].map(async src=>{
    const img=new Image();img.src=new URL(src,import.meta.url);await img.decode();return img;
  }));
  const angle=a=>(Math.round(a*4/Math.PI)%8+8)%8;
  const outfit=()=>catalog.findIndex(t=>t.id===state.wearingId)+1;
  function portrait(ctx,x,s,a){ctx.drawImage(extras,angle(a)*256,outfit()*256,256,256,x,0,s,s);}
  const layers=[];
  function add(g,paint){layers.push({g,paint});}
  function frame(ctx,i,x,y,s){
    const [sx,sy,w,h,ox,oy,unit]=frames[i];
    ctx.drawImage(atlas,sx,sy,w,h,x+ox*s,y+oy*s,w*s/unit,h*s/unit);
  }
  const hi=models.roots.indexOf(models.hero.g);
  models.roots.forEach((g,i)=>add(g,(ctx,x,y,s)=>{
    if(i!==hi)return frame(ctx,i,x,y,s);
    const a=world.player.angle;
    y-=models.hero.body.position.y*s;
    if(outfit())portrait(ctx,x-1.72*s,3.44*s,a);
    else frame(ctx,i+angle(a),x,y,s);
    if(state.hasBasket){ctx.font=`${.5*s}px sans-serif`;ctx.fillText(state.hasBag?'🛍️':'🧺',x+.56*s,y-.5*s);}
  }));
  for(const npc of [...guests,...queue,cashier])add(npc,(ctx,x,y,s)=>frame(ctx,npc===cashier?hi-1:hi+angle(npc.rotation.y),x,y,s*.83));
  function box(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill();}
  function sign(c,text,y,color){
    c.font='bold 15px sans-serif';const w=c.measureText(text).width+24;
    box(c,0,y+2,w,29,12,'#15263835');box(c,0,y,w,28,12,color);c.fillStyle='white';c.fillText(text,0,y+5);
  }
  const colors=['#ae4177','#94501a','#116c60','#2c609d','#835699'];
  for(let i=0;i<catalog.length;i+=4){
    const t=world.targets.get(catalog[i].id);
    add({position:{x:t.x+1.35,z:t.z}},(c,x,y,s)=>{
      c.save();c.translate(x,y);const color=colors[i/4];
      box(c,0,0,4*s,.75*s,8,'#75462744');box(c,0,-.37*s,3.85*s,1.34*s,8,'#c88b5a');
      box(c,0,-.68*s,3.98*s,.96*s,8,color);box(c,0,-.8*s,3.98*s,.84*s,8,'#fff0c6');
      for(let j=0;j<4;j++){
        const dx=(j-1.5)*.9*s;
        box(c,dx,-.81*s,.84*s,.49*s,14,'white');
        if(i>=16){const blanket=j<2;box(c,dx,-1.16*s,.76*s,.61*s,blanket?5:.28*s,['#88daca','#ffb691','#ff9661','#fff6db'][j]);c.font=`${.44*s}px sans-serif`;c.fillText(catalog[i+j].emoji,dx,-1.02*s);continue;}
        c.drawImage(extras,(i+j)*128,1280,128,128,dx-.45*s,-1.61*s,.9*s,.9*s);
      }
      sign(c,catalog[i].zone,-1.72*s-14,color);c.restore();
    });
  }
  for(const [id,label,icon] of [['mirror','피팅 거울','🪞'],['basket_stack','바구니','🧺'],['checkout','계산대','💳'],['exit','출구','🚪']]){
    const t=world.targets.get(id);
    add({position:{x:id==='checkout'?7.4:t.x,z:t.z}},(c,x,y,s)=>{
      c.save();c.translate(x,y);
      if(id==='checkout')box(c,0,-.24*s,1.5*s,2.75*s,8,'#a66139');
      box(c,0,-.45*s,1.45*s,id==='checkout'?2.45*s:1.05*s,8,id==='exit'?'#2d987d':'#fff0cd');
      c.font=`${s*.74}px sans-serif`;c.fillText(icon,0,-.24*s);
      sign(c,label,-1.33*s-13,'#175956');c.restore();
    });
  }
  let last;
  function draw(c){
    const p=world.player,{w,h,scale}=view,phase=game.park.time.phase;
    const key=[p.x,p.z,p.angle,models.hero.body.position.y,view.layout,phase,state.hasBasket,state.hasBag,state.wearingId,...queue.map(n=>n.visible)].join('|');
    if(key===last)return;last=key;
    c.fillStyle='#edc59b';c.fillRect(0,0,w,h);c.fillStyle='#dfb48c';for(let x=0;x<w;x+=60)c.fillRect(x,0,30,h);c.fillStyle='#17675f';c.fillRect(0,0,w,12);c.textAlign='center';
    const depth=g=>g.name==='ground'?-100:g.position.z;
    layers.sort((a,b)=>depth(a.g)-depth(b.g));
    for(const {g,paint} of layers){
      if(g.visible===false)continue;
      const {x,y}=view.project(g.position.x,0,g.position.z);paint(c,x,y,scale);
    }
    c.fillStyle={morning:'#fff1a308',day:'#d3faff12',sunset:'#ed66473a',night:'#0f22586a'}[phase];c.fillRect(0,0,w,h);
  }
  return {draw,portrait};
}
